#!/usr/bin/env bash
# People in the Cognito user pool for ENV (used when Entra ID is not connected).
#
#   scripts/users.sh set <email> <role> <site[,site...]>   create the person if new, then set their role and sites
#   scripts/users.sh list                                   everyone, with status, role and sites
#   scripts/users.sh remove <email>                         end their sessions and disable the account (DELETE=yes: delete it)
#   scripts/users.sh enable <email>                         let a disabled person sign in again, with the same role and sites
#   scripts/users.sh admin [email]                          make them a super admin (up to three per environment); no email: show who
#   scripts/users.sh admin-remove <email>                   stop them being a super admin, and sign them out
#
# Role and site groups are set exactly: calib.role.* and calib.site.* groups that are not named are removed, so the
# same command also changes someone's access. A new person gets a temporary password, valid 7 days; at first sign-in
# they choose their own password and set up an authenticator app with a QR code.
#   INVITE=email (default)  a welcome email brings the temporary password and a log-in link (from no-reply@verificationemail.com)
#   INVITE=manual           no email: the password is printed once, for you to hand over yourself. Run it again on
#                           someone who has not finished first sign-in to give them a fresh one.
# Removing disables by default: the account, its role and sites stay, and enable undoes it. DELETE=yes deletes the
# account for good (their name stays in the history); inviting the same email again makes a new account.
# Super admins see People in the app and do all of the above there, and they hold every role at every site. admin and
# admin-remove change only that: the person's own role and sites stay, and apply again once they are not a super admin.
set -euo pipefail
ENV="${ENV:-dev}"
REGION="${REGION:-eu-west-2}"
export ENV REGION PROFILE="${PROFILE:-}"
INVITE="${INVITE:-email}"
DELETE="${DELETE:-no}"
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
    if [[ $(aws_ cognito-idp admin-get-user --user-pool-id "$pool" --username "$email" --query Enabled --output text) != True ]]; then
      echo "  $email is disabled, so cannot sign in. make user-enable EMAIL=$email lets them back in." >&2
    fi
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
    else # the welcome email (services/workers/custom-message.ts) carries a password as easy to read as the manual one
      aws_ cognito-idp admin-create-user --user-pool-id "$pool" --username "$email" \
        --user-attributes Name=email,Value="$email" Name=email_verified,Value=true \
        --temporary-password "$(temp_password)" --desired-delivery-mediums EMAIL >/dev/null
      echo "Created $email. The welcome email with a temporary password is on its way (from no-reply@verificationemail.com: check spam)."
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
remove | enable)
  email="${2:?email}"
  if [[ "$DELETE" != yes && "$DELETE" != no ]]; then echo "DELETE is yes or no, not '$DELETE'." >&2; exit 1; fi
  if ! status=$(aws_ cognito-idp admin-get-user --user-pool-id "$pool" --username "$email" --query UserStatus --output text 2>&1); then
    if grep -q UserNotFoundException <<<"$status"; then echo "No $email in $ENV. make users lists everyone." >&2; else echo "$status" >&2; fi
    exit 1
  fi
  if [[ "$1" == enable ]]; then
    aws_ cognito-idp admin-enable-user --user-pool-id "$pool" --username "$email"
    echo "Enabled $email ($status). They sign in as before, with: $(groups_of "$email" | sed 's/^calib\.//' | paste -sd ' ' -)"
  else
    # sign-out revokes their refresh tokens, so no new access token is issued; one already issued works until it expires (60 min)
    aws_ cognito-idp admin-user-global-sign-out --user-pool-id "$pool" --username "$email"
    if [[ "$DELETE" == yes ]]; then
      aws_ cognito-idp admin-delete-user --user-pool-id "$pool" --username "$email"
      echo "Deleted $email from $ENV. Their name stays in the history; inviting this email again makes a new account."
    else
      aws_ cognito-idp admin-disable-user --user-pool-id "$pool" --username "$email"
      echo "Disabled $email and ended their sessions. Role and sites are kept: $(groups_of "$email" | sed 's/^calib\.//' | paste -sd ' ' -)"
      echo "make user-enable EMAIL=$email lets them back in; DELETE=yes on make user-remove deletes the account."
    fi
    echo "A page they already have open keeps working for at most 60 minutes, until its access token expires."
  fi
  ;;
admin | admin-remove)
  email="${2:-}"
  max=3 # super admins per environment
  admins() { # username<TAB>email of everyone in calib.admin
    aws_ cognito-idp list-users-in-group --user-pool-id "$pool" --group-name calib.admin \
      --query "Users[].[Username, Attributes[?Name=='email'].Value | [0]]" --output text
  }
  if ! current=$(admins 2>&1); then
    if grep -q ResourceNotFoundException <<<"$current"; then echo "No calib.admin group in $ENV yet: it comes with the next deploy." >&2; else echo "$current" >&2; fi
    exit 1
  fi
  count=$(grep -c . <<<"$current" || true)
  if [[ -z "$email" ]]; then
    [[ "$1" == admin-remove ]] && { echo "usage: make admin-remove ENV=$ENV EMAIL=you@company.com" >&2; exit 1; }
    if [[ -z "$current" ]]; then echo "$ENV has no super admin. make admin ENV=$ENV EMAIL=you@company.com adds one (up to $max)."
    else echo "Super admins in $ENV ($count of $max): $(cut -f2 <<<"$current" | paste -sd ' ' -)"; fi
    exit 0
  fi
  if ! status=$(aws_ cognito-idp admin-get-user --user-pool-id "$pool" --username "$email" --query UserStatus --output text 2>&1); then
    if grep -q UserNotFoundException <<<"$status"; then echo "No $email in $ENV. make user adds them first." >&2; else echo "$status" >&2; fi
    exit 1
  fi
  holds=$(awk -F'\t' -v e="$email" 'tolower($2) == tolower(e) { print $1 }' <<<"$current")
  own="$(groups_of "$email" | grep -v '^calib\.admin$' | sed 's/^calib\.//' | paste -sd ' ' -)"
  if [[ "$1" == admin-remove ]]; then
    [[ -z "$holds" ]] && { echo "$email is not a super admin in $ENV."; exit 0; }
    aws_ cognito-idp admin-remove-user-from-group --user-pool-id "$pool" --username "$holds" --group-name calib.admin
    # signed out, so no token still says admin; their next log-in has their own role and sites again
    aws_ cognito-idp admin-user-global-sign-out --user-pool-id "$pool" --username "$holds" 2>/dev/null || true
    echo "$email is no longer a super admin in $ENV, and is signed out. Their own role and sites apply again: ${own:-none}"
    [[ "$count" -le 1 ]] && echo "$ENV has no super admin now: nobody sees People until make admin adds one."
    exit 0
  fi
  [[ -n "$holds" ]] && { echo "$email is already a super admin in $ENV ($count of $max)."; exit 0; }
  if [[ "$count" -ge "$max" ]]; then
    echo "$ENV already has $max super admins: $(cut -f2 <<<"$current" | paste -sd ' ' -)" >&2
    echo "make admin-remove ENV=$ENV EMAIL=... takes one off first." >&2
    exit 1
  fi
  aws_ cognito-idp admin-add-user-to-group --user-pool-id "$pool" --username "$email" --group-name calib.admin
  echo "$email is a super admin in $ENV ($((count + 1)) of $max)."
  echo "From their next log-in they hold every role at every site and see People in the menu. Their own role and sites stay"
  echo "as they are (${own:-none}) and apply again if make admin-remove takes them off."
  ;;
*)
  sed -n '2,19p' "$0" | sed 's/^# \{0,1\}//' >&2
  exit 1
  ;;
esac
