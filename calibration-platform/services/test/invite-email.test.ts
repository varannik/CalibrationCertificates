import type { CustomMessageTriggerEvent } from "aws-lambda";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { inviteEmail } from "../shared/invite-email";
import { handler } from "../workers/custom-message";

const input = { appUrl: "https://calib.example.com/", email: "o'neil+qa@example.com", password: "{####}", account: "{username}" };

describe("welcome email", () => {
  const { emailSubject, emailMessage } = inviteEmail(input);

  it("carries both placeholders Cognito requires, once each", () => {
    assert.equal(emailMessage.split("{####}").length - 1, 1);
    assert.equal(emailMessage.split("{username}").length - 1, 1);
  });

  it("fits Cognito's limits: 140 characters of subject, 20,000 of message", () => {
    assert.ok(emailSubject.length <= 140);
    assert.ok(emailMessage.length < 20_000, `${emailMessage.length} characters`);
  });

  it("links to the log-in page with the email filled in, and escapes the address", () => {
    assert.match(emailMessage, /href="https:\/\/calib\.example\.com\/sign-in\?email=o&#39;neil%2Bqa%40example\.com"/);
    assert.ok(emailMessage.includes("o&#39;neil+qa@example.com"));
    assert.ok(!emailMessage.includes("o'neil"));
  });
});

describe("custom message trigger", () => {
  const event = (triggerSource: string) =>
    ({
      triggerSource,
      request: { userAttributes: { email: "a@example.com" }, codeParameter: "{####}", usernameParameter: "{username}" },
      response: { smsMessage: null, emailMessage: null, emailSubject: null },
    }) as unknown as CustomMessageTriggerEvent;
  const run = (e: CustomMessageTriggerEvent) => (handler as unknown as (e: CustomMessageTriggerEvent) => Promise<CustomMessageTriggerEvent>)(e);

  it("writes the welcome email for an invitation", async () => {
    process.env.APP_URL = "https://calib.example.com";
    const out = await run(event("CustomMessage_AdminCreateUser"));
    assert.match(out.response.emailSubject ?? "", /Welcome to 44\.01 Calibration/);
    assert.ok(out.response.emailMessage?.includes("https://calib.example.com/sign-in?email=a%40example.com"));
  });

  it("leaves every other message to Cognito", async () => {
    const out = await run(event("CustomMessage_ForgotPassword"));
    assert.equal(out.response.emailMessage, null);
    assert.equal(out.response.emailSubject, null);
  });
});
