import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { appEnv, getAccessLog, getMe, getPeople, today as todayAt } from "@/lib/data";
import { PeopleView } from "./view";
import "../certificates/register.css";
import "../certificates/reg-app.css";
import "./people.css";

export const metadata: Metadata = { title: "People · 44.01 Calibration" };

const ENV_TEXT = { dev: "development", test: "test", prod: "production" } as const;

/** Who can use the platform in this environment. Only super admins (make admin, up to three) reach it; anyone else gets a 404. */
export default function PeoplePage() {
  return (
    <Suspense fallback={<header className="ph"><div><h1>People</h1><p>Loading the people in this environment…</p></div></header>}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  const me = await getMe();
  if (!me.admin) notFound();
  const [{ people, sites, emailFrom }, events, today] = await Promise.all([getPeople(), getAccessLog(), todayAt()]);
  const env = appEnv();
  return (
    <>
      <header className="ph">
        <div>
          <h1 className="pph">People <span className={`envb env-${env}`} title={`The ${ENV_TEXT[env]} environment`}>{env.toUpperCase()}</span></h1>
          <p>Who can log in to the {ENV_TEXT[env]} environment, with which role and at which sites. Only super admins see this page; there can be up to three. Every change is kept in Activity.</p>
        </div>
      </header>
      <PeopleView people={people} sites={sites} events={events} emailFrom={emailFrom} env={env} today={today} />
    </>
  );
}
