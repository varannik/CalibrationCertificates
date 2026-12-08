#!/usr/bin/env bash
# People in the Cognito user pool for ENV (used when Entra ID is not connected).
#
#   scripts/users.sh set <email> <role> <site[,site...]>   create the person if new, then set their role and sites
#   scripts/users.sh list                                   everyone, with status, role and sites
#
# Role and site groups are set exactly: calib.role.* and calib.site.* groups that are not named are removed, so the
# same command also changes someone's access. A new person gets a temporary password, valid 7 days; at first sign-in
# they choose their own password and set up an authenticator app with a QR code.
#   INVITE=email (default)  Cognito emails the temporary password (from no-reply@verificationemail.com)
#   INVITE=manual           no email: the password is printed once, for you to hand over yourself. Run it again on
#                           someone who has not finished first sign-in to give them a fresh one.
set -euo pipefail
ENV="${ENV:-dev}"
REGION="${REGION:-eu-west-2}"
export ENV REGION PROFILE="${PROFILE:-}"
INVITE="${INVITE:-email}"
aws_() { aws --region "$REGION" ${PROFILE:+--profile "$PROFILE"} "$@"; }
pool=$("$(dirname "$0")/param.sh" auth/user-pool-id)

temp_password() { # four groups of four, easy to read out (no 0/O, 1/l/I); the hyphens are the pool's required symbol
  local p
  while :; do
    p=$(head -c 512 /dev/urandom | LC_ALL=C tr -dc 'A-HJ-NP-Za-km-z2-9' | head -c 16 | sed -E 's/(....)(....)(....)(....)/\1-\2-\3-\4/' || true)
    if [[ ${#p} == 19 && $p =~ [A-Z] && $p =~ [a-z] && $p =~ [0-9] ]]; then echo "$p"; return; fi
  done
}

handover() { # what to give the person, once
  local url
  url=$("$(dirname "$0")/param.sh" web/url 2>/dev/null || true)
  echo "No email was sent. Give the person these, by different routes (the password by phone or in person):"
  echo "  Sign in at:          ${url:-the platform address}${url:+/sign-in}"
  echo "  Email:               $1"
  echo "  Temporary password:  $2   (valid 7 days; they choose their own at first sign-in, then scan a QR code)"
}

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
  if [[ "$INVITE" != email && "$INVITE" != manual ]]; then echo "INVITE is email or manual, not '$INVITE'." >&2; exit 1; fi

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

  password=""
  if status=$(aws_ cognito-idp admin-get-user --user-pool-id "$pool" --username "$email" --query UserStatus --output text 2>&1); then
    echo "$email already exists ($status); updating access"
    if [[ "$INVITE" == manual ]]; then
      if [[ "$status" == FORCE_CHANGE_PASSWORD ]]; then # first sign-in not finished: a fresh temporary password, 7 more days
        password=$(temp_password)
        aws_ cognito-idp admin-set-user-password --user-pool-id "$pool" --username "$email" --password "$password" --no-permanent
      else
        echo "  $email has already chosen a password, so none was set. If they forgot it, they use 'Forgot your password?'." >&2
      fi
    fi
  elif grep -q UserNotFoundException <<<"$status"; then
    if [[ "$INVITE" == manual ]]; then
      password=$(temp_password)
      aws_ cognito-idp admin-create-user --user-pool-id "$pool" --username "$email" \
        --user-attributes Name=email,Value="$email" Name=email_verified,Value=true \
        --temporary-password "$password" --message-action SUPPRESS >/dev/null
      echo "Created $email."
    else
      aws_ cognito-idp admin-create-user --user-pool-id "$pool" --username "$email" \
        --user-attributes Name=email,Value="$email" Name=email_verified,Value=true \
        --desired-delivery-mediums EMAIL >/dev/null
      echo "Created $email. Cognito is emailing a temporary password (check spam for no-reply@verificationemail.com)."
    fi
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
  if [[ -n "$password" ]]; then echo; handover "$email" "$password"; fi
  ;;
*)
  sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//' >&2
  exit 1
  ;;
esac
