-- Core register: sites, instruments, certificate versions, the history, audit plans and spoken briefings.
-- Statements are separated by "-- statement-break" lines; the file runs in one transaction.

create table site (
  id    text primary key,                        -- 'holcim', 'fujairah'
  name  text not null
);
-- statement-break
create table instrument (
  id               uuid primary key default gen_random_uuid(),
  site_id          text not null references site,
  unit             text not null,               -- Carbon Capture, Liquefaction, Injection
  area             text,
  tag              text not null,
  type             text not null,
  description      text,
  make             text,
  range_text       text,
  units            text,
  serial           text,
  class            text not null default 'P'
                   check (class in ('S1', 'S2', 'M', 'Q', 'A', 'P', 'I')), -- gas, relief, CO2 accounting, quality, analyser, process, indication
  interval_months  int  not null check (interval_months between 1 and 60),
  last_calibrated  date,
  due_on           date,
  row_version      int  not null default 1,     -- optimistic locking: update ... where row_version = :seen
  updated_at       timestamptz not null default now(),
  unique (site_id, tag)
);
-- statement-break
create index instrument_due on instrument (site_id, due_on);
-- statement-break
create table certificate_version (
  id              uuid primary key default gen_random_uuid(),
  instrument_id   uuid not null references instrument,
  version         int  not null,
  s3_key          text not null unique,
  s3_version_id   text,                          -- set when the upload lands
  sha256          char(64) not null,             -- S3 rejects an upload whose SHA-256 differs
  size_bytes      bigint not null,
  certificate_no  text,
  laboratory      text,
  calibrated_on   date,
  status          text not null default 'pending'
                  check (status in ('pending', 'current', 'superseded', 'rejected')),
  scan_status     text not null default 'pending'
                  check (scan_status in ('pending', 'clean', 'infected', 'not_scanned', 'failed')),
  scanned_at      timestamptz,
  replace_reason  text,
  uploaded_by     text not null,                 -- Cognito subject
  uploaded_at     timestamptz not null default now(),
  approved_by     text,
  approved_at     timestamptz,
  unique (instrument_id, version)
);
-- statement-break
create unique index one_current_certificate on certificate_version (instrument_id) where status = 'current';
-- statement-break
create table calibration_event (                 -- the history: rows are only ever added
  id              bigint generated always as identity primary key,
  instrument_id   uuid not null references instrument,
  kind            text not null check (kind in ('import', 'created', 'calibration', 'certificate', 'scan', 'edit', 'approval')),
  occurred_at     timestamptz not null default now(),
  actor           text not null,
  result          text check (result in ('pass', 'adjusted', 'fail')),
  changes         jsonb not null default '[]',   -- [{"field": "due_on", "from": "2026-12-04", "to": "2027-12-03"}]
  certificate_id  uuid references certificate_version,
  note            text
);
-- statement-break
create index calibration_event_instrument on calibration_event (instrument_id, occurred_at desc);
-- statement-break
create table audit_recommendation (
  id                     uuid primary key default gen_random_uuid(),
  site_id                text not null references site,
  generated_at           timestamptz not null default now(),
  audit_on               date not null,
  window_start           date not null,
  window_end             date not null,
  campaign_start         date not null,
  campaign_end           date not null,
  readiness_without_pct  int not null,
  readiness_with_pct     int not null,
  facts                  jsonb not null,         -- exactly what the model was given
  narrative              jsonb,                  -- validated model output; null means the computed plan alone
  model_id               text,
  prompt_version         text not null,
  status                 text not null default 'proposed' check (status in ('proposed', 'accepted', 'dismissed')),
  decided_by             text,
  decided_at             timestamptz
);
-- statement-break
create index audit_recommendation_latest on audit_recommendation (site_id, generated_at desc);
-- statement-break
create table briefing (
  id                 uuid primary key default gen_random_uuid(),
  site_id            text not null references site,
  recommendation_id  uuid references audit_recommendation,
  script             text not null,
  audio_key          text not null,
  voice              text not null,
  created_at         timestamptz not null default now()
);
-- statement-break
create index briefing_latest on briefing (site_id, created_at desc);
