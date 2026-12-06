#!/usr/bin/env bash
# People in the Cognito user pool for ENV (used when Entra ID is not connected).
#
#   scripts/users.sh set <email> <role> <site[,site...]>   create the person if new, then set their role and sites
#   scripts/users.sh list                                   everyone, with status, role and sites
#
# Role and site groups are set exactly: calib.role.* and calib.site.* groups that are not named are removed, so the
# same command also changes someone's access. A new person gets an email from Cognito (no-reply@verificationemail.com)
# with a temporary password, valid 7 days. At first sign-in they choose a password and set up an authenticator app.
set -euo pipefail
ENV="${ENV:-dev}"
REGION="${REGION:-eu-west-2}"
export ENV REGION PROFILE="${PROFILE:-}"
aws_() { aws --region "$REGION" ${PROFILE:+--profile "$PROFILE"} "$@"; }
pool=$("$(dirname "$0")/param.sh" auth/user-pool-id)

groups_of() { # email -> calib.* groups, one per line
  aws_ cognito-idp admin-list-groups-for-user --user-pool-id "$pool" --username "$1" --query "Groups[].GroupName" --output text |
    tr '\t' '\n' | grep '^calib\.' | sort || true
}

case "${1:-}" in
list)
  aws_ cognito-idp list-users --user-pool-id "$pool" --query "Users[].[Attributes[?Name=='email'].Value | [0], UserStatus, Enabled]" --output text |
    while IFS=$'\t' read -r email status enabled; do
      [[ -z "$email" ]] && continue
      printf '%-40s %-22s %-8s %s\n' "$email" "$status" "$([[ $enabled == True ]] && echo enabled || echo disabled)" \
        "$(groups_of "$email" | sed 's/^calib\.//' | paste -sd ' ' -)"
    done
  ;;
set)
  email="${2:?email}"
  role="${3:?role}"
  sites="${4:?sites}"

  # the valid names come from the pool, so they follow ROLES in identity-stack.ts and each environment's sites
  existing=$(aws_ cognito-idp list-groups --user-pool-id "$pool" --query "Groups[].GroupName" --output text | tr '\t' '\n' | sort)
  want=("calib.role.$role")
  IFS=',' read -ra site_list <<<"$sites"
  for s in "${site_list[@]}"; do want+=("calib.site.${s// /}"); done
  for g in "${want[@]}"; do
    if ! grep -qx "$g" <<<"$existing"; then
      echo "No group $g in this environment." >&2
      echo "  ROLE: $(grep '^calib\.role\.' <<<"$existing" | sed 's/^calib\.role\.//' | paste -sd ' ' -)" >&2
      echo "  SITE: $(grep '^calib\.site\.' <<<"$existing" | sed 's/^calib\.site\.//' | paste -sd ' ' -) (or a comma-separated list)" >&2
      exit 1
    fi
  done

  if status=$(aws_ cognito-idp admin-get-user --user-pool-id "$pool" --username "$email" --query UserStatus --output text 2>&1); then
    echo "$email already exists ($status); updating access"
  elif grep -q UserNotFoundException <<<"$status"; then
    aws_ cognito-idp admin-create-user --user-pool-id "$pool" --username "$email" \
      --user-attributes Name=email,Value="$email" Name=email_verified,Value=true \
      --desired-delivery-mediums EMAIL >/dev/null
    echo "Created $email. Cognito is emailing a temporary password (check spam for no-reply@verificationemail.com)."
  else
    echo "$status" >&2
    exit 1
  fi

  current=$(groups_of "$email")
  for g in $current; do
    if [[ " ${want[*]} " != *" $g "* ]]; then
      aws_ cognito-idp admin-remove-user-from-group --user-pool-id "$pool" --username "$email" --group-name "$g"
      echo "  removed $g"
    fi
  done
  for g in "${want[@]}"; do
    if ! grep -qx "$g" <<<"$current"; then
      aws_ cognito-idp admin-add-user-to-group --user-pool-id "$pool" --username "$email" --group-name "$g"
      echo "  added   $g"
    fi
  done
  echo "$email now has: $(groups_of "$email" | sed 's/^calib\.//' | paste -sd ' ' -)"
  echo "Group changes take effect at the next sign-in (or token refresh)."
  ;;
*)
  sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//' >&2
  exit 1
  ;;
esac
