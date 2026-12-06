#!/usr/bin/env bash
# After a deploy: the web app answers, the API answers, and the API refuses a request without a token.
# In the pipeline API_URL and WEB_URL come from stack outputs; on a laptop they are read from SSM for ENV.
set -euo pipefail
ENV="${ENV:-dev}"
REGION="${REGION:-eu-west-2}"
aws_() { aws --region "$REGION" ${PROFILE:+--profile "$PROFILE"} "$@"; }
param() { aws_ ssm get-parameter --name "/calib/$ENV/$1" --query Parameter.Value --output text; }

API_URL="${API_URL:-$(param api/url)}"
WEB_URL="${WEB_URL:-$(param web/url)}"
API_URL="${API_URL%/}"
WEB_URL="${WEB_URL%/}"

fail=0
check() { # name, expected status, url
  local got
  got=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 --retry 5 --retry-delay 6 --retry-all-errors "$3" || true)
  if [[ "$got" == "$2" ]]; then echo "ok    $1 ($got)"; else echo "FAIL  $1: expected $2, got $got"; fail=1; fi
}

check "web health"            200 "$WEB_URL/api/health"
check "web asks for sign-in"  307 "$WEB_URL/"
check "api health"            200 "$API_URL/health"
check "api without a token"   401 "$API_URL/v1/instruments?site=holcim"
exit "$fail"
