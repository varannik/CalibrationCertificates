import {
  AdminAddUserToGroupCommand, AdminCreateUserCommand, AdminDeleteUserCommand, AdminDisableUserCommand, AdminEnableUserCommand,
  AdminGetUserCommand, AdminListGroupsForUserCommand, AdminRemoveUserFromGroupCommand, AdminSetUserPasswordCommand, AdminUserGlobalSignOutCommand, CognitoIdentityProviderClient, ListUsersCommand, ListUsersInGroupCommand,
  type AttributeType, type UserType,
} from "@aws-sdk/client-cognito-identity-provider";
import { authorize, type PeopleAction, type Resource } from "../shared/authz";
import { transaction, type Db } from "../shared/db";
import { HttpError, badRequest, conflict, json, notFound, optionalString } from "../shared/http";
import { logger } from "../shared/logger";
import {
  ROLE_PREFIX, SITE_PREFIX, accessOf, groupPlan, groupsFor, parseAccess, parseEmail, parseUsername, signedInRecently, sitesText, statusOf,
  temporaryPassword, type Status,
} from "../shared/people";
import { ADMIN_GROUP, ROLES, type Principal, type Role } from "../shared/principal";
import { allSites } from "../shared/sites";
import type { Route } from "./route";

/**
 * The People page: a super admin (Cognito group calib.admin, up to three, set only with `make admin`) invites people, sets their
 * role and sites, and handles their accounts. Each change is checked by Verified Permissions (policies 12 and 13), made in
 * Cognito, and written to access_event in the same transaction, so a change that fails leaves no record and a record
 * always means the change was made. (A lost authenticator is the exception: see its route.)
 */
const cognito = new CognitoIdentityProviderClient({});
const POOL = () => {
  const id = process.env.USER_POOL_ID;
  if (!id) throw new Error("USER_POOL_ID is not set");
  return id;
};
/** The welcome email's sender: the SES address once it is verified and switched on, otherwise Cognito's own. */
const EMAIL_FROM = () => process.env.INVITE_SENDER || "no-reply@verificationemail.com";

const DIRECTORY: Resource = { type: "Directory", id: "people" };
const db = <T>(who: Principal, fn: (d: Db) => Promise<T>) => transaction(fn, { sites: who.sites });

type Action = "invite" | "change_access" | "new_password" | "reset_authenticator" | "sign_out" | "disable" | "enable" | "delete";
type Change = { field: string; from?: string | null; to: string | null };

/** Cognito's refusals in words for the super admin; anything unexpected stays a 500 and is logged. */
function translate(err: unknown): unknown {
  const name = (err as { name?: string })?.name ?? "";
  const message = (err as { message?: string })?.message ?? "";
  switch (name) {
    case "UserNotFoundException": return notFound("No such person in this environment");
    case "UsernameExistsException": return conflict("That email is already on the platform");
    case "LimitExceededException":
      return /email/i.test(message)
        ? new HttpError(429, "The built-in email sender allows 50 emails a day and today's are used up. Choose \"Show it to me\" to see the password instead.", "email_limit")
        : new HttpError(429, "Too many changes at once. Wait a minute and try again.");
    case "TooManyRequestsException": return new HttpError(429, "Too many changes at once. Wait a minute and try again.");
    case "CodeDeliveryFailureException": return new HttpError(502, "The email could not be sent. Choose \"Show it to me\" to see the password instead.");
    case "UnsupportedUserStateException": return conflict("That isn't possible for this account in its current state. Reload and try again.");
    case "InvalidParameterException": return badRequest(message || "Cognito refused the request");
    default: return err;
  }
}
const send = <T>(p: Promise<T>): Promise<T> => p.catch((e) => { throw translate(e); });

// ---------------------------------------------------------------- reading people

interface Account {
  username: string;
  attrs: Record<string, string>;
  enabled: boolean;
  cognitoStatus: string;
  createdAt: Date | null;
  modifiedAt: Date | null;
  groups: string[];
}

export interface PersonView {
  id: string;
  sub: string | null;
  email: string;
  name: string | null;
  status: Status;
  enabled: boolean;
  role: Role | null;
  sites: "all" | string[];
  admin: boolean;
  you: boolean;
  external: boolean;
  createdAt: string | null;
  changedAt: string | null;
  lastSeen: string | null;
}

const attrMap = (list: AttributeType[] | undefined) => Object.fromEntries((list ?? []).map((a) => [a.Name ?? "", a.Value ?? ""]));

const fromListed = (u: UserType): Omit<Account, "groups"> => ({
  username: u.Username ?? "",
  attrs: attrMap(u.Attributes),
  enabled: u.Enabled !== false,
  cognitoStatus: u.UserStatus ?? "UNKNOWN",
  createdAt: u.UserCreateDate ?? null,
  modifiedAt: u.UserLastModifiedDate ?? null,
});

function view(a: Account, who: Principal, seen: Map<string, string>): PersonView {
  const sub = a.attrs.sub || null;
  const access = accessOf(a.groups);
  return {
    id: a.username,
    sub,
    email: a.attrs.email ?? "",
    name: a.attrs.name || [a.attrs.given_name, a.attrs.family_name].filter(Boolean).join(" ") || null,
    status: statusOf(a),
    enabled: a.enabled,
    role: access.role,
    sites: access.sites,
    admin: access.admin,
    you: !!sub && sub === who.sub,
    external: a.cognitoStatus === "EXTERNAL_PROVIDER",
    createdAt: a.createdAt?.toISOString() ?? null,
    changedAt: a.modifiedAt?.toISOString() ?? null,
    lastSeen: (sub && seen.get(sub)) || null,
  };
}

/** One person, with their groups. (Cognito doesn't say whether an authenticator is set up: UserMFASettingList stays empty
 * after the MFA_SETUP step of first log-in. With MFA required, everyone who has logged in has one.) */
async function load(username: string): Promise<Account> {
  const [u, g] = await Promise.all([
    send(cognito.send(new AdminGetUserCommand({ UserPoolId: POOL(), Username: username }))),
    send(cognito.send(new AdminListGroupsForUserCommand({ UserPoolId: POOL(), Username: username, Limit: 60 }))),
  ]);
  return {
    username: u.Username ?? username,
    attrs: attrMap(u.UserAttributes),
    enabled: u.Enabled !== false,
    cognitoStatus: u.UserStatus ?? "UNKNOWN",
    createdAt: u.UserCreateDate ?? null,
    modifiedAt: u.UserLastModifiedDate ?? null,
    groups: (g.Groups ?? []).map((x) => x.GroupName ?? ""),
  };
}

/** Everyone in the pool. Groups come from one call per group, not one per person. */
async function everyone(): Promise<Account[]> {
  const users: UserType[] = [];
  let token: string | undefined;
  do {
    const out = await send(cognito.send(new ListUsersCommand({ UserPoolId: POOL(), Limit: 60, PaginationToken: token })));
    users.push(...(out.Users ?? []));
    token = out.PaginationToken;
  } while (token);

  const groupNames = [ADMIN_GROUP, ...ROLES.map((r) => ROLE_PREFIX + r), ...[...allSites(), "all"].map((s) => SITE_PREFIX + s)];
  const members = new Map<string, string[]>();
  await Promise.all(groupNames.map(async (group) => {
    let next: string | undefined;
    do {
      const out = await cognito.send(new ListUsersInGroupCommand({ UserPoolId: POOL(), GroupName: group, Limit: 60, NextToken: next }))
        .catch((e) => { if ((e as { name?: string }).name === "ResourceNotFoundException") return { Users: [], NextToken: undefined }; throw translate(e); });
      for (const u of out.Users ?? []) members.set(u.Username ?? "", [...(members.get(u.Username ?? "") ?? []), group]);
      next = out.NextToken;
    } while (next);
  }));

  return users.map((u) => ({ ...fromListed(u), groups: members.get(u.Username ?? "") ?? [] }));
}

async function lastSeen(who: Principal, subs: (string | undefined)[]): Promise<Map<string, string>> {
  const wanted = subs.filter((s): s is string => !!s);
  if (wanted.length === 0) return new Map();
  const rows = await db(who, (d) =>
    d.query<{ sub: string; seen_at: string }>("select sub, seen_at from person where sub = any (string_to_array(:subs, ','))", { subs: wanted.join(",") }),
  );
  return new Map(rows.map((r) => [r.sub, r.seen_at]));
}

// ---------------------------------------------------------------- changing people

const personResource = (a: Account): Resource => ({ type: "Person", id: a.username, user: a.attrs.sub || "unknown", admin: accessOf(a.groups).admin });

/** Loads the person and asks Verified Permissions whether this super admin may do this to them. */
async function target(who: Principal, id: string | undefined, action: PeopleAction): Promise<Account> {
  const a = await load(parseUsername(id));
  await authorize(who, action, personResource(a));
  return a;
}

/** Disable, delete and reset an authenticator need a log-in within the last 15 minutes: a left-open laptop can't do them. */
function requireRecentSignIn(who: Principal) {
  if (!signedInRecently(who)) {
    throw new HttpError(403, "For this, log in again first. It confirms it's you: your last log-in was more than 15 minutes ago.", "recent_sign_in");
  }
}

/** Writes the record, then makes the change; if the change fails the record is rolled back with it. */
async function recorded<T>(who: Principal, a: { sub: string | null; email: string }, action: Action, changes: Change[], change: () => Promise<T>): Promise<T> {
  const out = await db(who, async (d) => {
    await d.exec(
      "insert into access_event (actor, target_sub, target_email, action, changes) values (:actor, :sub, :email, :action, cast(:changes as jsonb))",
      { actor: who.sub, sub: a.sub, email: a.email, action, changes },
    );
    return change();
  });
  logger.info("People change", { action, actor: who.sub, target: a.sub ?? "new" });
  return out;
}

/** A record on its own, for the one change that can't share a transaction with its record (a lost authenticator). */
async function record(who: Principal, a: { sub: string | null; email: string }, action: Action, changes: Change[]) {
  await db(who, (d) => d.exec(
    "insert into access_event (actor, target_sub, target_email, action, changes) values (:actor, :sub, :email, :action, cast(:changes as jsonb))",
    { actor: who.sub, sub: a.sub, email: a.email, action, changes },
  ));
  logger.info("People change", { action, actor: who.sub, target: a.sub ?? "new" });
}

/** A Cognito account with a temporary password: emailed with the welcome email, or kept back to be shown once. */
async function createAccount(email: string, name: string | null, password: string, how: "email" | "manual") {
  const out = await send(cognito.send(new AdminCreateUserCommand({
    UserPoolId: POOL(),
    Username: email,
    UserAttributes: [{ Name: "email", Value: email }, { Name: "email_verified", Value: "true" }, ...(name ? [{ Name: "name", Value: name }] : [])],
    TemporaryPassword: password,
    ...(how === "manual" ? { MessageAction: "SUPPRESS" as const } : { DesiredDeliveryMediums: ["EMAIL" as const] }),
  })));
  return { username: out.User?.Username ?? email, sub: attrMap(out.User?.Attributes).sub ?? null };
}

/**
 * Work that the four-eyes rule ties to this person's Cognito subject: replacements they uploaded that wait for approval,
 * and out-of-tolerance reviews opened by a calibration they recorded. A new account has a new subject, so it would count
 * as someone else and could approve its own earlier upload. Read across every site, whatever the super admin's own.
 */
async function openWork(sub: string | undefined): Promise<string | null> {
  if (!sub) return null;
  const row = await transaction((d) => d.one<{ pending: number; reviews: number }>(
    `select (select count(*)::int from certificate_version where uploaded_by = :sub and status = 'pending') as pending,
            (select count(*)::int from instrument i join calibration_event e on e.id = i.review_event_id where e.actor = :sub) as reviews`,
    { sub },
  ), { sites: allSites() });
  const parts = [
    row?.pending ? `${row.pending} replacement${row.pending === 1 ? "" : "s"} they uploaded waiting for approval` : "",
    row?.reviews ? `${row.reviews} out-of-tolerance review${row.reviews === 1 ? "" : "s"} from a calibration they recorded` : "",
  ].filter(Boolean);
  return parts.length ? parts.join(" and ") : null;
}

const signOut = (username: string) => send(cognito.send(new AdminUserGlobalSignOutCommand({ UserPoolId: POOL(), Username: username })));
const subjectOf = (a: Account) => ({ sub: a.attrs.sub || null, email: a.attrs.email ?? "" });

async function setGroups(username: string, current: string[], want: string[]) {
  const plan = groupPlan(current, want);
  // add first, so the person is never left without a role while the change runs
  for (const g of plan.add) await send(cognito.send(new AdminAddUserToGroupCommand({ UserPoolId: POOL(), Username: username, GroupName: g })));
  for (const g of plan.remove) await send(cognito.send(new AdminRemoveUserFromGroupCommand({ UserPoolId: POOL(), Username: username, GroupName: g })));
  return plan;
}

const delivery = (v: unknown): "email" | "manual" => {
  if (v === undefined || v === "email") return "email";
  if (v === "manual") return "manual";
  throw badRequest("delivery must be email or manual");
};

async function fresh(who: Principal, username: string) {
  const a = await load(username);
  return view(a, who, await lastSeen(who, [a.attrs.sub]));
}

// ---------------------------------------------------------------- routes

const ID = "(?<id>[\\w.@+-]{1,128})";
const person = (suffix: string) => new RegExp(`^/v1/people/${ID}${suffix}$`);

export const peopleRoutes: Route[] = [
  ["GET", /^\/v1\/people$/, async ({ who }) => {
    await authorize(who, "ListPeople", DIRECTORY);
    const accounts = await everyone();
    const seen = await lastSeen(who, accounts.map((a) => a.attrs.sub));
    const people = accounts.map((a) => view(a, who, seen)).sort((x, y) => x.email.localeCompare(y.email));
    return json(200, { people, sites: allSites(), emailFrom: EMAIL_FROM() });
  }],

  // Recent changes, newest first; ?email= narrows them to one person
  ["GET", /^\/v1\/people\/activity$/, async ({ who, query }) => {
    await authorize(who, "ReadAccessLog", DIRECTORY);
    const email = query.email ? parseEmail(query.email) : null;
    const limit = Math.min(500, Math.max(1, Number(query.limit) || 200));
    const nameOf = (col: string) => `(select coalesce(p.name, p.email) from person p where p.sub = ${col})`;
    const rows = await db(who, (d) =>
      d.query<Record<string, unknown>>(
        `select e.id, e.occurred_at, e.actor, ${nameOf("e.actor")} as actor_name, e.target_sub, e.target_email, e.action, e.changes
           from access_event e where (cast(:email as text) is null or e.target_email = :email)
          order by e.occurred_at desc, e.id desc limit :limit`,
        { email, limit },
      ),
    );
    return json(200, { events: rows.map((r) => ({ ...r, changes: typeof r.changes === "string" ? JSON.parse(r.changes) : (r.changes ?? []) })) });
  }],

  // Invite: a Cognito account with a temporary password (valid 7 days), the role and the sites
  ["POST", /^\/v1\/people$/, async ({ who, body }) => {
    await authorize(who, "InvitePerson", DIRECTORY);
    const b = body();
    const email = parseEmail(b.email);
    const access = parseAccess(b, allSites());
    const how = delivery(b.delivery);
    const name = optionalString(b.name, "name", 120);
    const password = temporaryPassword();
    const { username, sub } = await createAccount(email, name, password, how);
    // the account exists now; the groups and the record follow, and the record names what was asked for
    await recorded(who, { sub, email }, "invite", [
      { field: "role", to: access.role }, { field: "sites", to: sitesText(access.sites) }, { field: "delivery", to: how },
    ], () => setGroups(username, [], groupsFor(access)));
    return json(201, { person: await fresh(who, username), ...(how === "manual" ? { password } : {}), emailFrom: EMAIL_FROM() });
  }],

  // Set role and sites exactly; signOut ends their sessions so the change shows at their next log-in
  ["PUT", person("/access"), async ({ who, params, body }) => {
    const a = await target(who, params.id, "ChangeAccess");
    if (a.cognitoStatus === "EXTERNAL_PROVIDER") throw conflict("Entra ID sets this person's access. Change it there.");
    const b = body();
    const access = parseAccess(b, allSites());
    const before = accessOf(a.groups);
    const want = groupsFor(access);
    const plan = groupPlan(a.groups, want);
    const end = b.signOut === true && a.attrs.sub !== who.sub;
    if (plan.add.length || plan.remove.length || end) {
      const changes: Change[] = [
        { field: "role", from: before.role, to: access.role },
        { field: "sites", from: sitesText(before.sites), to: sitesText(access.sites) },
      ].filter((c) => c.from !== c.to);
      if (end) changes.push({ field: "sessions", to: "ended" });
      await recorded(who, subjectOf(a), "change_access", changes, async () => {
        await setGroups(a.username, a.groups, want);
        if (end) await signOut(a.username);
      });
    }
    return json(200, { person: await fresh(who, a.username) });
  }],

  // A new temporary password: emailed with the welcome email, or shown once to hand over
  ["POST", person("/password"), async ({ who, params, body }) => {
    const a = await target(who, params.id, "ResetPassword");
    if (a.cognitoStatus === "EXTERNAL_PROVIDER") throw conflict("This person logs in with Entra ID; their password is managed there.");
    if (!a.enabled) throw conflict("Enable the account first.");
    const how = delivery(body().delivery);
    const password = temporaryPassword();
    const invited = a.cognitoStatus === "FORCE_CHANGE_PASSWORD";
    await recorded(who, subjectOf(a), "new_password", [{ field: "delivery", to: how }], async () => {
      // someone who has finished first log-in goes back to "must choose a password"; their authenticator stays
      if (!invited || how === "manual") {
        await send(cognito.send(new AdminSetUserPasswordCommand({ UserPoolId: POOL(), Username: a.username, Password: password, Permanent: false })));
      }
      if (how === "email") {
        await send(cognito.send(new AdminCreateUserCommand({
          UserPoolId: POOL(), Username: a.username, MessageAction: "RESEND", TemporaryPassword: password, DesiredDeliveryMediums: ["EMAIL"],
        })));
      }
      if (!invited) await signOut(a.username);
    });
    return json(200, { person: await fresh(who, a.username), ...(how === "manual" ? { password } : {}), emailFrom: EMAIL_FROM() });
  }],

  // A lost or replaced phone. Cognito can't clear an authenticator in a pool that requires MFA: AdminSetUserMFAPreference
  // is accepted, but the next log-in still asks for the old code (checked on dev, 2026-12-08). So the person gets a fresh
  // account with the same email, role and sites; at first log-in they choose a password and scan a new QR code.
  ["POST", person("/authenticator"), async ({ who, params, body }) => {
    requireRecentSignIn(who);
    const a = await target(who, params.id, "ResetAuthenticator");
    if (a.cognitoStatus === "EXTERNAL_PROVIDER") throw conflict("This person logs in with Entra ID; their second factor is managed there.");
    if (!a.enabled) throw conflict("Enable the account first.");
    if (a.cognitoStatus === "FORCE_CHANGE_PASSWORD") throw conflict("They haven't set up an authenticator yet; they do it at first log-in. Give them a new temporary password instead.");
    const how = delivery(body().delivery);
    const work = await openWork(a.attrs.sub);
    if (work) throw conflict(`${a.attrs.email} has ${work}. A fresh account counts as a different person for the four-eyes rule, so another quality engineer should decide those first.`);
    const email = a.attrs.email ?? "";
    const name = a.attrs.name || null;
    const keep = a.groups.filter((g) => g.startsWith(ROLE_PREFIX) || g.startsWith(SITE_PREFIX));
    const password = temporaryPassword();

    await signOut(a.username);
    await send(cognito.send(new AdminDeleteUserCommand({ UserPoolId: POOL(), Username: a.username })));
    let renewed: { username: string; sub: string | null } | null = null;
    let handOver = how === "manual";
    try {
      renewed = await createAccount(email, name, password, how);
    } catch (err) {
      if (how === "email") { // the old account is gone: never leave them without one because an email failed
        renewed = await createAccount(email, name, password, "manual").catch(() => null);
        handOver = !!renewed;
      }
      if (!renewed) {
        await record(who, subjectOf(a), "delete", [{ field: "account", from: "enabled", to: "deleted" }, { field: "authenticator", from: "set up", to: "lost" }]);
        logger.error("Lost authenticator: account deleted but not created again", { error: err as Error, target: a.attrs.sub });
        const was = accessOf(a.groups);
        throw new HttpError(502, `The old account is deleted but a new one couldn't be created. Invite ${email} again as ${was.role ?? "before"} at ${sitesText(was.sites) ?? "their sites"}.`);
      }
    }
    const groupsSet = await setGroups(renewed.username, [], keep).then(() => true, (err) => {
      logger.error("Lost authenticator: role and sites not set on the new account", { error: err as Error, target: renewed?.sub });
      return false;
    });
    await record(who, { sub: renewed.sub, email }, "reset_authenticator", [
      { field: "authenticator", from: "lost", to: "new one at next log-in" },
      { field: "account", from: "previous account", to: "new account, same email, role and sites" },
      { field: "delivery", to: handOver ? "manual" : "email" },
    ]);
    if (!groupsSet) throw new HttpError(502, `${email} has a fresh account, but their role and sites couldn't be set. Set them under Access.`);
    return json(200, {
      person: await fresh(who, renewed.username),
      ...(handOver ? { password } : {}),
      emailFrom: EMAIL_FROM(),
      ...(handOver && how === "email" ? { note: "The email couldn't be sent, so the password is shown here to hand over." } : {}),
    });
  }],

  ["POST", person("/sign-out"), async ({ who, params }) => {
    const a = await target(who, params.id, "SignOutPerson");
    await recorded(who, subjectOf(a), "sign_out", [{ field: "sessions", to: "ended" }], () => signOut(a.username));
    return json(200, { person: await fresh(who, a.username) });
  }],

  // Disable: sessions end and they can't log in; role and sites are kept for Enable
  ["POST", person("/disable"), async ({ who, params }) => {
    requireRecentSignIn(who);
    const a = await target(who, params.id, "DisablePerson");
    if (a.enabled) {
      await recorded(who, subjectOf(a), "disable", [{ field: "account", from: "enabled", to: "disabled" }], async () => {
        await signOut(a.username); // before disabling: Cognito refuses to sign out a disabled account
        await send(cognito.send(new AdminDisableUserCommand({ UserPoolId: POOL(), Username: a.username })));
      });
    }
    return json(200, { person: await fresh(who, a.username) });
  }],

  ["POST", person("/enable"), async ({ who, params }) => {
    const a = await target(who, params.id, "EnablePerson");
    if (!a.enabled) {
      await recorded(who, subjectOf(a), "enable", [{ field: "account", from: "disabled", to: "enabled" }], () =>
        send(cognito.send(new AdminEnableUserCommand({ UserPoolId: POOL(), Username: a.username }))));
    }
    return json(200, { person: await fresh(who, a.username) });
  }],

  // Delete for good: only a disabled account, and only with its email typed out. Their name stays in the history.
  ["POST", person("/delete"), async ({ who, params, body }) => {
    requireRecentSignIn(who);
    const a = await target(who, params.id, "DeletePerson");
    if (a.enabled) throw conflict("Disable the account before deleting it.");
    const email = (a.attrs.email ?? "").toLowerCase();
    if (String(body().confirm ?? "").trim().toLowerCase() !== email) throw badRequest("Type the person's email exactly to confirm.");
    const work = await openWork(a.attrs.sub);
    if (work) throw conflict(`${email} has ${work}. If they were invited again, the new account would count as a different person for the four-eyes rule, so another quality engineer should decide those first. Disabled, they can't act on them.`);
    const before = accessOf(a.groups);
    await recorded(who, subjectOf(a), "delete", [
      { field: "account", from: "disabled", to: "deleted" },
      { field: "role", from: before.role, to: null },
      { field: "sites", from: sitesText(before.sites), to: null },
    ], () => send(cognito.send(new AdminDeleteUserCommand({ UserPoolId: POOL(), Username: a.username }))));
    return json(200, { deleted: true });
  }],
];
