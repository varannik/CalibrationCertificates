import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PROMPT_VERSION, SYSTEM_PROMPT, recommendationSchema } from "../prompts/audit-plan";

describe("audit-plan prompt", () => {
  it("only lets the model choose a computed candidate date", () => {
    const schema = recommendationSchema(["2027-03-01", "2027-03-08"]);
    assert.deepEqual(schema.properties.recommended_audit_on.enum, ["2027-03-01", "2027-03-08"]);
    assert.equal(schema.additionalProperties, false);
  });

  it("is versioned and asks for a spoken script", () => {
    assert.match(PROMPT_VERSION, /^audit-plan\/\d{4}-\d{2}-\d{2}$/);
    assert.match(SYSTEM_PROMPT, /Good morning/);
  });
});
