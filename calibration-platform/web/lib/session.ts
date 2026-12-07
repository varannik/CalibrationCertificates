import { CognitoIdentityProviderClient, type AuthenticationResultType } from "@aws-sdk/client-cognito-identity-provider";
import { AUTH_KEY_PREFIX, createKeysForAuthStorage } from "aws-amplify/adapter-core";
import type { NextRequest, NextResponse } from "next/server";

/**
 * Server-side sign-in. The browser posts each step to /api/auth/flow; this server talks to Cognito and, on success,
 * writes the same HttpOnly token cookies the Amplify adapter writes after its OAuth flow, so fetchAuthSession, the
 * proxy check and the API calls work unchanged. Tokens never reach page scripts.
 */
export const TOKEN_MAX_AGE = 60 * 60 * 12; // matches the client's 12-hour refresh token
const FLOW_COOKIE = "calib.signin";
const FLOW_MAX_AGE = 15 * 60; // the client's auth session validity: long enough to install an authenticator app
export const ISSUER = "44.01 Calibration";

function env(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment: ${name}`);
  return v;
}
export const clientId = () => env("USER_POOL_CLIENT_ID");
const origin = () => env("AMPLIFY_APP_ORIGIN");
const secure = () => origin().startsWith("https://");

let cognito: CognitoIdentityProviderClient | undefined;
export function idp() {
  // the pool id starts with its region (eu-west-2_…); these Cognito calls are public and need no AWS credentials
  cognito ??= new CognitoIdentityProviderClient({ region: env("USER_POOL_ID").split("_")[0] });
  return cognito;
}

/** Refuse cross-site posts: browsers always send Origin on POST, and it must be this app. */
export function sameOrigin(req: NextRequest) {
  const o = req.headers.get("origin");
  return !o || o === origin();
}

export const appUrl = (path: string) => new URL(path, origin());

/* ---------- the session: Amplify's cookie names, HttpOnly ---------- */
const tokenUsername = (jwt: string) =>
  String(JSON.parse(Buffer.from(jwt.split(".")[1], "base64url").toString("utf8")).username ?? "");

export function sessionCookieKeys(username: string) {
  return { ...createKeysForAuthStorage(AUTH_KEY_PREFIX, `${clientId()}.${username}`), lastAuthUser: `${AUTH_KEY_PREFIX}.${clientId()}.LastAuthUser` };
}

export function setSession(res: NextResponse, r: AuthenticationResultType) {
  if (!r.AccessToken || !r.IdToken) throw new Error("Cognito returned no tokens");
  const username = tokenUsername(r.AccessToken);
  const keys = sessionCookieKeys(username);
  const opts = { httpOnly: true, secure: secure(), sameSite: "lax" as const, path: "/", maxAge: TOKEN_MAX_AGE };
  res.cookies.set(keys.accessToken, r.AccessToken, opts);
  res.cookies.set(keys.idToken, r.IdToken, opts);
  if (r.RefreshToken) res.cookies.set(keys.refreshToken, r.RefreshToken, opts);
  res.cookies.set(keys.lastAuthUser, username, opts);
}

/* ---------- the half-finished sign-in between steps: Cognito's session string, who, and their email ---------- */
export interface Flow { s: string; u: string; e: string }

export function setFlow(res: NextResponse, flow: Flow) {
  res.cookies.set(FLOW_COOKIE, Buffer.from(JSON.stringify(flow)).toString("base64url"), {
    httpOnly: true, secure: secure(), sameSite: "strict", path: "/api/auth", maxAge: FLOW_MAX_AGE,
  });
}
export function readFlow(req: NextRequest): Flow | null {
  const raw = req.cookies.get(FLOW_COOKIE)?.value;
  if (!raw) return null;
  try {
    const f = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as Flow;
    return typeof f.s === "string" && typeof f.u === "string" && typeof f.e === "string" ? f : null;
  } catch { return null; }
}
export function clearFlow(res: NextResponse) {
  res.cookies.set(FLOW_COOKIE, "", { path: "/api/auth", maxAge: 0 });
}

/** The link an authenticator app reads from the QR code. */
export const otpauthUri = (email: string, secret: string) =>
  `otpauth://totp/${encodeURIComponent(ISSUER)}:${encodeURIComponent(email)}?secret=${secret}&issuer=${encodeURIComponent(ISSUER)}&algorithm=SHA1&digits=6&period=30`;

/* ---------- Cognito errors in plain words; never echo anything that would confirm an account exists ---------- */
export interface Failure { error: string; status: number; step?: string }
export function explain(e: unknown): Failure {
  const name = (e as { name?: string })?.name ?? "";
  const msg = String((e as { message?: string })?.message ?? "");
  switch (name) {
    case "NotAuthorizedException":
      if (/attempts exceeded/i.test(msg)) return { error: "Too many attempts. Wait a few minutes, then try again.", status: 429 };
      if (/session/i.test(msg)) return { error: "That took too long, so this sign-in has expired. Start again.", status: 401, step: "password" };
      return { error: "That email and password don't match an account.", status: 401 };
    case "UserNotFoundException":
      return { error: "That email and password don't match an account.", status: 401 };
    case "PasswordResetRequiredException":
      return { error: "Your password has to be reset first. Enter your email and we'll send a code.", status: 409, step: "forgot" };
    case "UserNotConfirmedException":
      return { error: "Your account isn't active yet. Ask an administrator to check it.", status: 403 };
    case "CodeMismatchException":
    case "EnableSoftwareTokenMFAException":
      return { error: "That code didn't match. Use the newest code, and check your phone sets its time automatically.", status: 400 };
    case "ExpiredCodeException":
      return { error: "That code has expired. Ask for a new one.", status: 400 };
    case "InvalidPasswordException":
      return { error: msg.replace(/^.*?:\s*/, "") || "That password doesn't meet the policy.", status: 400 };
    case "LimitExceededException":
    case "TooManyRequestsException":
    case "TooManyFailedAttemptsException":
      return { error: "Too many attempts. Wait a few minutes, then try again.", status: 429 };
    case "InvalidParameterException":
      if (/flow not enabled/i.test(msg)) return { error: "Password sign-in isn't switched on for this app yet. Deploy the identity stack.", status: 503 };
      return { error: "Check the details and try again.", status: 400 };
    default:
      return { error: "Something went wrong on our side. Try again in a moment.", status: 500 };
  }
}
