#!/usr/bin/env bash
# Print a deployed value by name: scripts/param.sh fn/seed  ->  the value of /calib/$ENV/fn/seed.
# Reads the SSM parameter; without ssm:GetParameter on /calib/*, reads the stack output that carries the same value
# (its description is the parameter name; see infra/lib/constructs/published-value.ts). Exits non-zero if neither works.
set -euo pipefail
name="${1:?usage: scripts/param.sh <name>, e.g. fn/seed}"
ENV="${ENV:-dev}"
REGION="${REGION:-eu-west-2}"
aws_() { aws --region "$REGION" ${PROFILE:+--profile "$PROFILE"} "$@"; }
path="/calib/$ENV/$name"

if value=$(aws_ ssm get-parameter --name "$path" --query Parameter.Value --output text 2>&1); then
  echo "$value"
  exit 0
fi
ssm_error=$(echo "$value" | tr -s '\n' ' ')

value=$(aws_ cloudformation describe-stacks \
  --query "Stacks[?starts_with(StackName, 'calib-$ENV-')].Outputs[] | [?Description=='$path'].OutputValue | [0]" \
  --output text) || true
if [[ -n "$value" && "$value" != "None" ]]; then
  echo "$value"
  exit 0
fi

echo "Cannot read $path." >&2
echo "  SSM: ${ssm_error:-no error text}" >&2
echo "  CloudFormation: no output in calib-$ENV-* stacks with that description. Run make deploy ENV=$ENV (it adds the outputs)," >&2
echo "  or ask for ssm:GetParameter on arn:aws:ssm:$REGION:<account>:parameter/calib/*." >&2
exit 1
