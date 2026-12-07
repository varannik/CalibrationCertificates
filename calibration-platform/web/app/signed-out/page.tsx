import Link from "next/link";

export default function SignedOut() {
  return (
    <main className="scene auth">
      <header className="topbar">
        <Link href="/" className="mark" aria-label="44.01 Calibration, home">44.01<span>Calibration</span></Link>
      </header>
      <div className="auth-wrap">
        <section className="card-dark">
          <h1>You're signed out</h1>
          <p className="sub">Your session has ended on this device.</p>
          <p style={{ marginTop: 22 }}><Link href="/sign-in" className="btn-light wide">Log in again</Link></p>
        </section>
      </div>
    </main>
  );
}
