import {
  AssociateSoftwareTokenCommand, ConfirmForgotPasswordCommand, ForgotPasswordCommand, InitiateAuthCommand,
  RespondToAuthChallengeCommand, VerifySoftwareTokenCommand, type AuthenticationResultType, type ChallengeNameType,
} from "@aws-sdk/client-cognito-identity-provider";
import { NextResponse, type NextRequest } from "next/server";
import { clearFlow, clientId, explain, idp, otpauthUri, readFlow, sameOrigin, setFlow, setSession, type Flow } from "@/lib/session";

/**
 * One sign-in, step by step. The page posts { step, ... } and gets back the next step to show:
 *   password → (new-password) → totp-setup on the first sign-in, or totp after that → done
 *   forgot → reset → password
 * Cognito's session string and the username travel between steps in an HttpOnly cookie scoped to /api/auth.
 */
interface Out { AuthenticationResult?: AuthenticationResultType; ChallengeName?: ChallengeNameType | string; Session?: string; ChallengeParameters?: Record<string, string> }

const CODE = /^\d{6}$/;
const json = (body: Record<string, unknown>, status = 200) => NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });
const expired = () => json({ error: "That took too long, so this sign-in has expired. Start again.", step: "password" }, 401);

/** Turn Cognito's answer into the next screen, remembering the challenge session for the step after. */
async function advance(out: Out, email: string, username: string, depth = 0): Promise<NextResponse> {
  if (out.AuthenticationResult) {
    const res = json({ step: "done" });
    setSession(res, out.AuthenticationResult);
    clearFlow(res);
    return res;
  }
  const u = out.ChallengeParameters?.USER_ID_FOR_SRP || username;
  const keep = (body: Record<string, unknown>, flow: Flow) => { const res = json(body); setFlow(res, flow); return res; };
  switch (out.ChallengeName) {
    case "NEW_PASSWORD_REQUIRED":
      return keep({ step: "new-password" }, { s: out.Session!, u, e: email });
    case "MFA_SETUP": {
      const a = await idp().send(new AssociateSoftwareTokenCommand({ Session: out.Session }));
      return keep({ step: "totp-setup", secret: a.SecretCode, uri: otpauthUri(email, a.SecretCode!) }, { s: a.Session!, u, e: email });
    }
    case "SOFTWARE_TOKEN_MFA":
      return keep({ step: "totp" }, { s: out.Session!, u, e: email });
    case "SELECT_MFA_TYPE":
      if (depth > 0) break;
      return advance(await idp().send(new RespondToAuthChallengeCommand({
        ClientId: clientId(), ChallengeName: "SELECT_MFA_TYPE", Session: out.Session, ChallengeResponses: { USERNAME: u, ANSWER: "SOFTWARE_TOKEN_MFA" },
      })), email, u, depth + 1);
  }
  console.warn(`sign-in: unsupported challenge ${out.ChallengeName}`);
  return json({ error: "This account needs a sign-in step this page doesn't offer. Ask an administrator.", step: "password" }, 400);
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return json({ error: "Requests must come from this app." }, 403);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Check the details and try again." }, 400); }
  const step = String(body.step ?? "");
  const text = (k: string) => String(body[k] ?? "").trim();
  const email = text("email").toLowerCase();
  const code = text("code").replace(/\s/g, "");
  const password = String(body.password ?? "");

  try {
    switch (step) {
      case "password": {
        if (!email || !password) return json({ error: "Enter your email and password." }, 400);
        const out = await idp().send(new InitiateAuthCommand({ AuthFlow: "USER_PASSWORD_AUTH", ClientId: clientId(), AuthParameters: { USERNAME: email, PASSWORD: password } }));
        return advance(out, email, email);
      }
      case "new-password": {
        const f = readFlow(req);
        if (!f) return expired();
        const out = await idp().send(new RespondToAuthChallengeCommand({
          ClientId: clientId(), ChallengeName: "NEW_PASSWORD_REQUIRED", Session: f.s, ChallengeResponses: { USERNAME: f.u, NEW_PASSWORD: password },
        }));
        return advance(out, f.e, f.u);
      }
      case "totp-setup": {
        const f = readFlow(req);
        if (!f) return expired();
        if (!CODE.test(code)) return json({ error: "Enter the 6-digit code from your authenticator app." }, 400);
        const v = await idp().send(new VerifySoftwareTokenCommand({ Session: f.s, UserCode: code, FriendlyDeviceName: "Authenticator app" }));
        if (v.Status !== "SUCCESS") return json({ error: "That code didn't match. Use the newest code." }, 400);
        const out = await idp().send(new RespondToAuthChallengeCommand({ ClientId: clientId(), ChallengeName: "MFA_SETUP", Session: v.Session, ChallengeResponses: { USERNAME: f.u } }));
        return advance(out, f.e, f.u);
      }
      case "totp": {
        const f = readFlow(req);
        if (!f) return expired();
        if (!CODE.test(code)) return json({ error: "Enter the 6-digit code from your authenticator app." }, 400);
        const out = await idp().send(new RespondToAuthChallengeCommand({
          ClientId: clientId(), ChallengeName: "SOFTWARE_TOKEN_MFA", Session: f.s, ChallengeResponses: { USERNAME: f.u, SOFTWARE_TOKEN_MFA_CODE: code },
        }));
        return advance(out, f.e, f.u);
      }
      case "forgot": {
        if (!email) return json({ error: "Enter your email." }, 400);
        await idp().send(new ForgotPasswordCommand({ ClientId: clientId(), Username: email }));
        return json({ step: "reset", email, info: "If an account uses that email, a reset code is on its way." });
      }
      case "reset": {
        if (!email || !CODE.test(code) || !password) return json({ error: "Enter the code from the email and a new password." }, 400);
        await idp().send(new ConfirmForgotPasswordCommand({ ClientId: clientId(), Username: email, ConfirmationCode: code, Password: password }));
        return json({ step: "password", email, info: "Password changed. Log in with the new one." });
      }
      case "restart": {
        const res = json({ step: "password" });
        clearFlow(res);
        return res;
      }
      default:
        return json({ error: "Unknown step." }, 400);
    }
  } catch (e) {
    const f = explain(e);
    console.warn(`sign-in step ${step} failed: ${(e as { name?: string })?.name ?? "error"}`); // never the email, password or code
    const res = json({ error: f.error, ...(f.step ? { step: f.step } : {}) }, f.status);
    if (f.step === "password") clearFlow(res);
    return res;
  }
}
