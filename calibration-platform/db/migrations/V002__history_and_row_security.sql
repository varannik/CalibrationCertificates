-- History cannot change, and every query from the application sees only the caller's sites.
-- app_rw is created by the migrate function (its password comes from Secrets Manager) before this runs.

create function forbid_change() returns trigger language plpgsql as $$
begin
  raise exception '% is append-only', tg_table_name;
end $$;
-- statement-break
create trigger calibration_event_append_only
  before update or delete on calibration_event
  for each row execute function forbid_change();
-- statement-break
-- A certificate's file facts never change; only its status, scan result and approval move forward
create function certificate_version_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'certificate_version is append-only';
  end if;
  if (new.instrument_id, new.version, new.s3_key, new.sha256, new.size_bytes, new.uploaded_by, new.uploaded_at)
     is distinct from (old.instrument_id, old.version, old.s3_key, old.sha256, old.size_bytes, old.uploaded_by, old.uploaded_at) then
    raise exception 'certificate file details cannot change; upload a new version';
  end if;
  if old.s3_version_id is not null and new.s3_version_id is distinct from old.s3_version_id then
    raise exception 'certificate S3 version cannot change';
  end if;
  return new;
end $$;
-- statement-break
create trigger certificate_version_guard
  before update or delete on certificate_version
  for each row execute function certificate_version_guard();
-- statement-break
create function app_sites() returns text[] language sql stable as $$
  select string_to_array(coalesce(nullif(current_setting('app.sites', true), ''), '-'), ',')
$$;
-- statement-break
grant usage on schema public to app_rw;
-- statement-break
grant select on site to app_rw;
-- statement-break
grant select, insert, update on instrument to app_rw;
-- statement-break
grant select, insert on certificate_version to app_rw;
-- statement-break
grant update (status, scan_status, scanned_at, s3_version_id, approved_by, approved_at) on certificate_version to app_rw;
-- statement-break
grant select, insert on calibration_event to app_rw;
-- statement-break
grant select, insert on audit_recommendation to app_rw;
-- statement-break
grant update (status, decided_by, decided_at) on audit_recommendation to app_rw;
-- statement-break
grant select, insert on briefing to app_rw;
-- statement-break
grant usage on all sequences in schema public to app_rw;
-- statement-break
grant execute on function app_sites() to app_rw;
-- statement-break
alter table instrument enable row level security;
-- statement-break
create policy instrument_by_site on instrument
  using (site_id = any (app_sites())) with check (site_id = any (app_sites()));
-- statement-break
alter table certificate_version enable row level security;
-- statement-break
create policy certificate_by_site on certificate_version
  using (exists (select 1 from instrument i where i.id = certificate_version.instrument_id));
-- statement-break
alter table calibration_event enable row level security;
-- statement-break
create policy event_by_site on calibration_event
  using (exists (select 1 from instrument i where i.id = calibration_event.instrument_id));
-- statement-break
alter table audit_recommendation enable row level security;
-- statement-break
create policy recommendation_by_site on audit_recommendation
  using (site_id = any (app_sites())) with check (site_id = any (app_sites()));
-- statement-break
alter table briefing enable row level security;
-- statement-break
create policy briefing_by_site on briefing
  using (site_id = any (app_sites())) with check (site_id = any (app_sites()));
