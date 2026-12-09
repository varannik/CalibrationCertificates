import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { AnthropicBedrock } from "@anthropic-ai/bedrock-sdk";
import { modelFailure, readSites, readTurns } from "../shared/ask";

const bedrock = (status: number, message: string) => AnthropicBedrock.APIError.generate(status, { message }, message, new Headers());

describe("modelFailure", () => {
  it("reports a model the account may not use as Ask being off, not as a crash", () => {
    const f = modelFailure(bedrock(403, "anthropic.claude-opus-5-5 is not available for this account."));
    assert.equal(f?.status, 503);
    assert.match(f!.message, /not switched on yet/);
    assert.doesNotMatch(f!.message, /\/v1\//);
  });

  it("asks the person to retry when Bedrock throttles or fails", () => {
    for (const status of [429, 500, 529]) assert.match(modelFailure(bedrock(status, "busy"))!.message, /Try again/);
    assert.match(modelFailure(new AnthropicBedrock.APIConnectionTimeoutError())!.message, /Try again/);
  });

  it("leaves a bad request and our own errors to the 500 handler", () => {
    assert.equal(modelFailure(bedrock(400, "tool_choice is invalid")), null);
    assert.equal(modelFailure(new Error("database down")), null);
  });
});

describe("readTurns", () => {
  it("keeps alternating turns that end on the question", () => {
    assert.deepEqual(readTurns([{ role: "user", content: " What is due? " }]), [{ role: "user", content: "What is due?" }]);
  });

  it("refuses a conversation that ends on the advisor's answer", () => {
    assert.throws(() => readTurns([{ role: "user", content: "Hi" }, { role: "assistant", content: "Hello" }]), /last message/);
  });
});

describe("readSites", () => {
  it("takes one to ten site ids, each once", () => {
    assert.deepEqual(readSites(["holcim", "fujairah", "holcim"]), ["holcim", "fujairah"]);
  });

  it("refuses no sites, too many, or anything that is not a site id", () => {
    for (const bad of [undefined, [], "holcim", Array(11).fill("holcim"), ["holcim", "x' or 1=1"], ["Holcim"], [3]]) {
      assert.throws(() => readSites(bad), /sites must be/, JSON.stringify(bad));
    }
  });
});
