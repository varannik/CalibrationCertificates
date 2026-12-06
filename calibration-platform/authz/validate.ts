// Strict validation of every policy against the schema, as Verified Permissions does on deploy. Run by `make lint`.
import { cedar, policies, schema } from "./cedar";

const answer = cedar.validate({ schema, policies: { staticPolicies: policies() }, validationSettings: { mode: "strict" } });
if (answer.type === "failure") {
  console.error(answer.errors.map((e) => e.message).join("\n"));
  process.exit(1);
}
if (answer.validationErrors.length) {
  for (const e of answer.validationErrors) console.error(`${e.policyId}: ${e.error.message}`);
  process.exit(1);
}
console.log(`Cedar: ${Object.keys(policies()).length} policies valid against the schema`);
