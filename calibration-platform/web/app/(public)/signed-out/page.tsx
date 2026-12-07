import Link from "next/link";

export default function SignedOut() {
  return (
    <div className="auth-wrap">
        <section className="card-dark enter">
          <h1>You're signed out</h1>
          <p className="sub">Your session has ended on this device.</p>
          <p style={{ marginTop: 22 }}><Link href="/sign-in" className="btn-light wide">Log in again</Link></p>
        </section>
    </div>
  );
}
