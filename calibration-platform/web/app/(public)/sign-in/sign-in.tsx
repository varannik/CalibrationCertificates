"use client";

import QRCode from "qrcode";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useScene } from "../scene";

/**
 * Log in with email and password, then a code from an authenticator app (MFA is required on the pool). The first
 * sign-in also sets a new password and enrols the app with a QR code. Every step posts to /api/auth/flow, which talks
 * to Cognito; the tokens end up in HttpOnly cookies this page never sees.
 */
type Step = "password" | "new-password" | "totp-setup" | "totp" | "forgot" | "reset";
interface Reply { step?: Step | "done"; error?: string; info?: string; secret?: string; uri?: string; email?: string }

const POLICY: [string, (p: string) => boolean][] = [
  ["At least 14 characters", (p) => p.length >= 14],
  ["A lower-case letter", (p) => /[a-z]/.test(p)],
  ["An upper-case letter", (p) => /[A-Z]/.test(p)],
  ["A number", (p) => /\d/.test(p)],
  ["A symbol", (p) => /[^A-Za-z0-9\s]/.test(p)],
];

async function post(body: Record<string, string>): Promise<Reply> {
  try {
    const r = await fetch("/api/auth/flow", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return (await r.json()) as Reply;
  } catch {
    return { error: "Can't reach the server. Check your connection and try again." };
  }
}
function nextPath() {
  const n = new URLSearchParams(window.location.search).get("next");
  return n && n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/sign-in") ? n : "/dashboard";
}

export default function SignIn() {
  const { setLaunch } = useScene();
  const [step, setStep] = useState<Step>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [code, setCode] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [setup, setSetup] = useState<{ secret: string; uri: string } | null>(null);
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  const first = useRef<HTMLInputElement>(null);
  const pwField = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => { first.current?.focus(); }, [step]);
  useEffect(() => { // the welcome email links here with ?email=, so a new person only pastes the temporary password
    const given = new URLSearchParams(window.location.search.replace(/\+/g, "%2B")).get("email");
    if (given && /^[^\s@]+@[^\s@]+$/.test(given)) { setEmail(given); pwField.current?.focus(); }
  }, []);
  useEffect(() => {
    if (!setup) return;
    QRCode.toDataURL(setup.uri, { margin: 1, width: 440, color: { dark: "#0d1802", light: "#f1f0f0" } }).then(setQr, () => setQr(""));
  }, [setup]);

  function apply(r: Reply) {
    setBusy(false);
    if (r.error) {
      setError(r.error);
      if (r.step && r.step !== "done" && r.step !== step) { setStep(r.step); setInfo(""); }
      return;
    }
    setError("");
    setInfo(r.info ?? "");
    if (r.email) setEmail(r.email);
    if (r.step === "done") {
      // signed in: the same rings fly towards the viewer while the register loads
      setDone(true);
      setLaunch(true);
      window.location.assign(nextPath());
      return;
    }
    if (r.step === "totp-setup" && r.secret && r.uri) setSetup({ secret: r.secret, uri: r.uri });
    if (r.step) { setStep(r.step); setCode(""); setPassword(""); setConfirm(""); setShow(false); }
  }
  async function send(e: FormEvent | null, body: Record<string, string>) {
    e?.preventDefault();
    if (busy || done) return;
    setBusy(true);
    setError("");
    apply(await post(body));
  }
  const restart = () => { setSetup(null); setQr(""); setInfo(""); setError(""); void post({ step: "restart" }); setStep("password"); };
  const go = (s: Step) => { setError(""); setInfo(""); setCode(""); setPassword(""); setConfirm(""); setStep(s); };

  const policyOk = POLICY.every(([, ok]) => ok(password)) && password === confirm;
  const onCode = (v: string) => {
    const d = v.replace(/\D/g, "").slice(0, 6);
    setCode(d);
    if (d.length === 6) window.setTimeout(() => form.current?.requestSubmit(), 0); // submit as soon as the sixth digit lands
  };
  const stage = step === "totp" || step === "totp-setup" ? 2 : step === "password" || step === "new-password" ? 1 : 0;

  const codeField = (
    <div className="field">
      <label htmlFor="code">6-digit code</label>
      <input ref={first} id="code" className="input code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6}
        value={code} onChange={(e) => onCode(e.target.value)} placeholder="000000" required />
    </div>
  );
  const newPasswordFields = (
    <>
      <div className="field">
        <label htmlFor="newpw">New password</label>
        <div className="pw">
          <input id="newpw" className="input" type={show ? "text" : "password"} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required ref={step === "new-password" ? first : undefined} />
          <button type="button" className="peek" onClick={() => setShow(!show)} aria-pressed={show}>{show ? "Hide" : "Show"}</button>
        </div>
      </div>
      <div className="field">
        <label htmlFor="confirm">Confirm it</label>
        <input id="confirm" className="input" type={show ? "text" : "password"} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
      </div>
      <ul className="policy" aria-label="Password rules">
        {POLICY.map(([label, ok]) => <li key={label} className={ok(password) ? "ok" : ""}>{label}</li>)}
        <li className={password && password === confirm ? "ok" : ""}>Both entries match</li>
      </ul>
    </>
  );

  let title = "", sub: ReactNode = "", body: ReactNode = null;
  switch (step) {
    case "password":
      title = "Log in";
      sub = "Use your 44.01 account. You'll confirm it's you with your authenticator app next.";
      body = (
        <form onSubmit={(e) => send(e, { step: "password", email, password })}>
          <div className="field">
            <label htmlFor="email">Work email</label>
            <input ref={first} id="email" className="input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="pw">Password</label>
            <div className="pw">
              <input ref={pwField} id="pw" className="input" type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              <button type="button" className="peek" onClick={() => setShow(!show)} aria-pressed={show}>{show ? "Hide" : "Show"}</button>
            </div>
          </div>
          <button className="btn-light wide" disabled={busy}>{busy ? "Checking…" : "Continue"}</button>
          <p className="links"><button type="button" className="linkbtn" onClick={() => go("forgot")}>Forgot your password?</button></p>
        </form>
      );
      break;
    case "new-password":
      title = "Choose your password";
      sub = "This is your first log-in, so replace the temporary password you were given.";
      body = (
        <form onSubmit={(e) => send(e, { step: "new-password", password })}>
          {newPasswordFields}
          <button className="btn-light wide" disabled={busy || !policyOk}>{busy ? "Saving…" : "Save password"}</button>
        </form>
      );
      break;
    case "totp-setup":
      title = "Set up two-step verification";
      sub = "Scan this code with an authenticator app such as Microsoft Authenticator, Google Authenticator or 1Password, then enter the 6-digit code it shows.";
      body = (
        <form ref={form} onSubmit={(e) => send(e, { step: "totp-setup", code })}>
          <div className="qr">{qr ? <img src={qr} alt="QR code for your authenticator app" width={220} height={220} /> : <span>Preparing the code…</span>}</div>
          {setup && (
            <details className="secret">
              <summary>Can't scan it? Enter the key instead</summary>
              <p><code>{setup.secret.replace(/(.{4})/g, "$1 ").trim()}</code></p>
              <button type="button" className="linkbtn" onClick={() => navigator.clipboard?.writeText(setup.secret).then(() => setCopied(true), () => setCopied(false))}>{copied ? "Copied" : "Copy the key"}</button>
            </details>
          )}
          {codeField}
          <button className="btn-light wide" disabled={busy || code.length !== 6}>{busy ? "Verifying…" : "Verify and finish"}</button>
          <p className="links"><button type="button" className="linkbtn" onClick={restart}>Start again</button></p>
        </form>
      );
      break;
    case "totp":
      title = "Enter your code";
      sub = <>Open your authenticator app and enter the 6-digit code for <b>{"44.01 Calibration"}</b>.</>;
      body = (
        <form ref={form} onSubmit={(e) => send(e, { step: "totp", code })}>
          {codeField}
          <button className="btn-light wide" disabled={busy || code.length !== 6}>{busy ? "Verifying…" : "Verify"}</button>
          <p className="links"><button type="button" className="linkbtn" onClick={restart}>Use a different account</button></p>
        </form>
      );
      break;
    case "forgot":
      title = "Reset your password";
      sub = "Enter your work email and we'll send a reset code to it.";
      body = (
        <form onSubmit={(e) => send(e, { step: "forgot", email })}>
          <div className="field">
            <label htmlFor="femail">Work email</label>
            <input ref={first} id="femail" className="input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <button className="btn-light wide" disabled={busy}>{busy ? "Sending…" : "Send the code"}</button>
          <p className="links"><button type="button" className="linkbtn" onClick={() => go("password")}>Back to log in</button></p>
        </form>
      );
      break;
    case "reset":
      title = "Enter the reset code";
      sub = <>Check <b>{email}</b> for a 6-digit code, then choose a new password.</>;
      body = (
        <form onSubmit={(e) => send(e, { step: "reset", email, code, password })}>
          <div className="field">
            <label htmlFor="rcode">Code from the email</label>
            <input ref={first} id="rcode" className="input code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} required />
          </div>
          {newPasswordFields}
          <button className="btn-light wide" disabled={busy || !policyOk || code.length !== 6}>{busy ? "Saving…" : "Change password"}</button>
          <p className="links"><button type="button" className="linkbtn" onClick={() => go("password")}>Back to log in</button></p>
        </form>
      );
      break;
  }

  return (
    <div className="auth-wrap">
        <section className="card-dark enter" aria-labelledby="authTitle">
          {stage > 0 && (
            <ol className="stages" aria-label="Sign-in steps">
              <li className={stage === 1 ? "on" : "past"}>Password</li>
              <li className={stage === 2 ? "on" : ""}>Verification</li>
            </ol>
          )}
          <h1 id="authTitle">{done ? "You're in" : title}</h1>
          <p className="sub">{done ? "Opening the register…" : sub}</p>
          <div aria-live="polite">
            {info && !done && <p className="info">{info}</p>}
            {error && <p className="err" role="alert">{error}</p>}
          </div>
          {!done && body}
        </section>
    </div>
  );
}
