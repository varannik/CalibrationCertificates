/**
 * The welcome email a person gets when they are added with `make user` (INVITE=email): their temporary password and a
 * button to the log-in page, where they choose their own password and set up an authenticator app.
 *
 * Mail apps keep little CSS, so the layout is tables with inline styles, and fonts are set property by property (Outlook
 * ignores the `font` shorthand). There are no images, so nothing is lost where images are blocked. Colours are the
 * log-in page's. Cognito replaces {####} with the temporary password and {username} with the account's internal name,
 * and sends the email only if both are present; it allows 20,000 characters.
 */
export interface InviteEmailInput {
  /** The platform's address, e.g. https://d1a2anso8n8c4z.cloudfront.net */
  appUrl: string;
  /** The person's email address: where the email goes and what they log in with. */
  email: string;
  /** Cognito's placeholder for the temporary password, "{####}". */
  password: string;
  /** Cognito's placeholder for the account's internal name, "{username}": a UUID in this pool, shown as a reference. */
  account: string;
}

/** How long a temporary password works: the user pool's TemporaryPasswordValidityDays (Cognito's default). */
export const TEMPORARY_PASSWORD_DAYS = 7;

const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const MONO = "'SF Mono',SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace";
const C = {
  page: "#ebe8df", earth: "#0d1802", offWhite: "#f1f0f0", sand: "#beb290", olive: "#b2be8b", oliveInk: "#414f1b",
  oliveTint: "#eef0e3", well: "#f6f4ee", line: "#e4ddcc", body: "#4f4c43", muted: "#6b6550", ochreTint: "#f8f0dc", ochreInk: "#6e4c05",
};

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

/** Inline text style: size, weight and line height, then colour and anything else. */
const text = (size: number, weight: number, lineHeight: number | string, color: string, more = "", family = SANS) =>
  `font-family:${family};font-size:${size}px;font-weight:${weight};line-height:${lineHeight};color:${color};${more}`;

const label = (s: string) =>
  `<div style="${text(11, 600, 1, C.muted, "letter-spacing:0.08em;text-transform:uppercase;")}">${s}</div>`;

const step = (n: number, lead: string, rest: string) => `
<tr>
  <td width="36" valign="top" style="padding:0 0 16px;"><div style="width:24px;height:24px;border-radius:12px;background:${C.oliveTint};text-align:center;${text(12, 700, "24px", C.oliveInk)}">${n}</div></td>
  <td valign="top" style="padding:2px 0 16px;${text(15, 400, 1.55, C.body)}"><strong style="font-weight:600;color:${C.earth};">${lead}</strong> ${rest}</td>
</tr>`;

export function inviteEmail({ appUrl, email, password, account }: InviteEmailInput): { emailSubject: string; emailMessage: string } {
  const base = appUrl.replace(/\/+$/, "");
  const signIn = `${base}/sign-in?email=${encodeURIComponent(email)}`; // the log-in page fills in the email
  const emailSubject = "Welcome to 44.01 Calibration: your temporary password";

  const emailMessage = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>Welcome to 44.01 Calibration</title>
<style>
@media (max-width:520px){.pad{padding-left:24px!important;padding-right:24px!important}.h1{font-size:28px!important}.pw{font-size:21px!important}.btnt{width:100%!important}.btn{display:block!important;text-align:center!important;padding:17px 16px!important}}
</style>
</head>
<body style="margin:0;padding:0;background:${C.page};-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">Your account is ready. Log in with the temporary password inside, then choose your own.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.page}" style="background:${C.page};">
<tr><td align="center" style="padding:40px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">

<tr><td class="pad" bgcolor="${C.earth}" style="background:${C.earth};border-radius:20px 20px 0 0;padding:30px 40px 40px;">
  <div style="${text(18, 600, 1, C.offWhite, "letter-spacing:-0.02em;")}">44.01&nbsp;<span style="font-weight:400;color:${C.sand};">Calibration</span></div>
  <div style="width:44px;height:3px;margin:40px 0 20px;background:${C.olive};border-radius:2px;font-size:0;line-height:0;">&nbsp;</div>
  <h1 class="h1" style="margin:0;${text(34, 600, 1.12, C.offWhite, "letter-spacing:-0.03em;")}">Welcome to the calibration platform</h1>
  <p style="margin:14px 0 0;${text(16, 400, 1.55, C.sand)}">Your account is ready. This is your temporary password to the platform: use it to log in for the first time, then choose your own.</p>
</td></tr>

<tr><td class="pad" bgcolor="#ffffff" style="background:#ffffff;border-radius:0 0 20px 20px;padding:36px 40px 34px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.well}" style="background:${C.well};border:1px solid ${C.line};border-radius:14px;">
    <tr><td style="padding:18px 22px 16px;">
      ${label("Email")}
      <div style="margin-top:8px;${text(16, 500, 1.4, C.earth, "word-break:break-all;")}">${esc(email)}</div>
    </td></tr>
    <tr><td style="padding:0 22px;"><div style="height:1px;background:${C.line};font-size:0;line-height:0;">&nbsp;</div></td></tr>
    <tr><td style="padding:16px 22px 20px;">
      ${label("Temporary password")}
      <div class="pw" style="margin-top:10px;${text(24, 600, 1.2, C.earth, "letter-spacing:0.04em;", MONO)}">${password}</div>
    </td></tr>
  </table>

  <table role="presentation" class="btnt" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px;">
    <tr><td bgcolor="${C.oliveInk}" style="background:${C.oliveInk};border-radius:999px;">
      <a class="btn" href="${esc(signIn)}" target="_blank" style="display:inline-block;padding:17px 30px;border-radius:999px;text-decoration:none;${text(16, 600, 1.25, "#ffffff")}">Log in and change your password&nbsp;&rarr;</a>
    </td></tr>
  </table>
  <p style="margin:14px 0 0;${text(13, 400, 1.5, C.muted)}">Button not working? Copy this address into your browser:<br><a href="${esc(signIn)}" target="_blank" style="color:${C.oliveInk};word-break:break-all;">${esc(base)}/sign-in</a></p>

  <h2 style="margin:34px 0 16px;${text(15, 600, 1.3, C.earth)}">What happens when you log in</h2>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
    ${step(1, "Log in", "with your email and the temporary password above.")}
    ${step(2, "Choose your own password:", "at least 14 characters, with upper- and lower-case letters, a number and a symbol.")}
    ${step(3, "Scan a QR code", "with an authenticator app such as Microsoft Authenticator or Google Authenticator, so have your phone ready. From then on, each log-in also asks for the 6-digit code the app shows.")}
  </table>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.ochreTint}" style="margin-top:6px;background:${C.ochreTint};border-radius:12px;">
    <tr><td style="padding:14px 18px;${text(14, 400, 1.5, C.ochreInk)}">The temporary password works for <strong>${TEMPORARY_PASSWORD_DAYS}&nbsp;days</strong>. If it expires, ask your platform administrator for a new one.</td></tr>
  </table>
</td></tr>

<tr><td align="center" style="padding:26px 24px 0;${text(12, 400, 1.6, C.muted)}">
  You are receiving this because an administrator added you to 44.01 Calibration.<br>
  Keep your password to yourself: no one from 44.01 will ever ask for it.<br>
  <span style="color:#9a937c;">Account reference ${account}</span>
</td></tr>

</table>
</td></tr>
</table>
</body>
</html>`;

  return { emailSubject, emailMessage };
}
