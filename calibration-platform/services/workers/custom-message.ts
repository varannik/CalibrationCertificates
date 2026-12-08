import type { CustomMessageTriggerHandler } from "aws-lambda";
import { inviteEmail } from "../shared/invite-email";

/**
 * Cognito custom message trigger: turns the plain invitation that AdminCreateUser sends (`make user`, INVITE=email)
 * into the platform's welcome email. It runs here rather than as a template on the pool because the email needs the
 * person's address, and in a pool that signs in with email Cognito's {username} can be the internal UUID instead.
 * Every other message (forgotten password, verification) keeps Cognito's default.
 */
export const handler: CustomMessageTriggerHandler = async (event) => {
  if (event.triggerSource === "CustomMessage_AdminCreateUser") {
    const { emailSubject, emailMessage } = inviteEmail({
      appUrl: process.env.APP_URL ?? "",
      email: event.request.userAttributes.email ?? "",
      password: event.request.codeParameter,
      account: event.request.usernameParameter ?? "{username}",
    });
    event.response.emailSubject = emailSubject;
    event.response.emailMessage = emailMessage;
  }
  return event;
};
