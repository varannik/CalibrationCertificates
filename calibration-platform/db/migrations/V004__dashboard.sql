-- What the dashboard needs: the audit date a quality engineer enters for each site (with its own history),
-- names for the people in the history, rejected replacements, and out-of-tolerance reviews.
-- Every change is additive; existing rows keep their meaning.

alter table site add column audit_on date;
-- statement-break
alter table site add column audit_kind text;
-- statement-break
alter table site add column audit_set_by text;              -- Cognito subject
-- statement-break
alter table site add column audit_set_at timestamptz;
-- statement-break
grant update (audit_on, audit_kind, audit_set_by, audit_set_at) on site to app_rw;
-- statement-break
create table site_event (                                   -- changes to a site's audit date: rows are only ever added
  id           bigint generated always as identity primary key,
  site_id      text not null references site,
  kind         text not null check (kind in ('audit_date')),
  occurred_at  timestamptz not null default now(),
  actor        text not null,
  changes      jsonb not null default '[]'
);
-- statement-break
create index site_event_latest on site_event (site_id, occurred_at desc);
-- statement-break
create trigger site_event_append_only
  before update or delete on site_event
  for each row execute function forbid_change();
-- statement-break
alter table site_event enable row level security;
-- statement-break
create policy site_event_by_site on site_event
  using (site_id = any (app_sites())) with check (site_id = any (app_sites()));
-- statement-break
grant select, insert on site_event to app_rw;
-- statement-break
create table person (                                       -- display names for the subjects in the history
  sub      text primary key,
  name     text,
  email    text,
  seen_at  timestamptz not null default now()
);
-- statement-break
grant select, insert, update on person to app_rw;
-- statement-break
alter table certificate_version add column rejected_by text;
-- statement-break
alter table certificate_version add column rejected_at timestamptz;
-- statement-break
alter table certificate_version add column reject_reason text;
-- statement-break
grant update (rejected_by, rejected_at, reject_reason) on certificate_version to app_rw;
-- statement-break
alter table calibration_event drop constraint calibration_event_kind_check;
-- statement-break
alter table calibration_event add constraint calibration_event_kind_check
  check (kind in ('import', 'created', 'calibration', 'certificate', 'scan', 'edit', 'approval', 'rejection', 'review'));
-- statement-break
-- An adjusted or failed calibration opens an out-of-tolerance review; closing it clears this and adds a 'review' event
alter table instrument add column review_event_id bigint references calibration_event;
-- statement-break
grant usage on all sequences in schema public to app_rw;
