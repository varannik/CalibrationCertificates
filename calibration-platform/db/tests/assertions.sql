-- Run as the owner first to create data in both sites, then as app_rw to check what the application can and cannot do.
\set ON_ERROR_STOP on

insert into instrument (site_id, unit, tag, type, class, interval_months, last_calibrated, due_on)
values ('holcim', 'Liquefaction', 'PT-1', 'Pressure Transmitter', 'P', 12, '2026-01-01', '2026-12-31'),
       ('fujairah', 'Injection', 'PT-9', 'Pressure Transmitter', 'P', 12, '2026-01-01', '2026-12-31');
insert into calibration_event (instrument_id, kind, actor) select id, 'import', 'test' from instrument;
insert into certificate_version (instrument_id, version, s3_key, sha256, size_bytes, uploaded_by)
select id, 1, 'certificates/' || tag || '.pdf', repeat('a', 64), 100, 'tech' from instrument where tag = 'PT-1';

set role app_rw;
select set_config('app.sites', 'holcim', false);

do $$
declare n int;
begin
  -- Row security: only Holcim is visible
  select count(*) into n from instrument;
  if n <> 1 then raise exception 'expected 1 visible instrument, saw %', n; end if;
  select count(*) into n from calibration_event;
  if n <> 1 then raise exception 'expected 1 visible event, saw %', n; end if;

  -- Cannot write into another site
  begin
    insert into instrument (site_id, unit, tag, type, interval_months) values ('fujairah', 'Injection', 'X', 'Gauge', 12);
    raise exception 'insert into another site was allowed';
  exception when insufficient_privilege then null; -- new row violates row-level security policy
  end;

  -- History is append-only: the application role has no update privilege at all
  begin
    update calibration_event set note = 'changed';
    raise exception 'history update was allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from calibration_event;
    raise exception 'history delete was allowed';
  exception when insufficient_privilege then null;
  end;

  -- A certificate's file facts cannot change; its status can
  begin
    update certificate_version set sha256 = repeat('b', 64);
    raise exception 'sha256 update was allowed';
  exception when insufficient_privilege then null; -- no column privilege on sha256
  end;
  update certificate_version set status = 'current', scan_status = 'clean';
  begin
    delete from certificate_version;
    raise exception 'certificate delete was allowed';
  exception when insufficient_privilege then null;
  end;

  -- Only one current certificate per instrument
  begin
    insert into certificate_version (instrument_id, version, s3_key, sha256, size_bytes, uploaded_by, status)
    select id, 2, 'certificates/PT-1-v2.pdf', repeat('c', 64), 100, 'tech', 'current' from instrument where tag = 'PT-1';
    raise exception 'two current certificates were allowed';
  exception when unique_violation then null;
  end;

  -- No sites set means nothing is visible
  perform set_config('app.sites', '', false);
  select count(*) into n from instrument;
  if n <> 0 then raise exception 'expected no rows without sites, saw %', n; end if;
end $$;

reset role;

-- Even the owner (migrations, operators) cannot rewrite history: the trigger stops it
do $$
begin
  begin
    update calibration_event set note = 'changed';
    raise exception 'owner history update was allowed';
  exception when raise_exception then
    if sqlerrm not like '%append-only%' then raise; end if;
  end;
  begin
    delete from certificate_version;
    raise exception 'owner certificate delete was allowed';
  exception when raise_exception then
    if sqlerrm not like '%append-only%' then raise; end if;
  end;
  begin
    update certificate_version set s3_key = 'other.pdf';
    raise exception 'owner file-fact update was allowed';
  exception when raise_exception then
    if sqlerrm not like '%cannot change%' then raise; end if;
  end;
end $$;

-- The People page's access log: the app role adds rows and reads them, and no one changes or removes one
set role app_rw;
do $$
declare n int;
begin
  insert into access_event (actor, target_sub, target_email, action, changes)
    values ('admin-sub', 'person-sub', 'person@example.com', 'change_access', '[{"field": "role", "from": "viewer", "to": "quality"}]');
  select count(*) into n from access_event;
  if n <> 1 then raise exception 'expected 1 access event, saw %', n; end if;
  begin
    update access_event set action = 'enable';
    raise exception 'access log update was allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from access_event;
    raise exception 'access log delete was allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into access_event (actor, target_email, action) values ('admin-sub', 'x@example.com', 'promote');
    raise exception 'an unknown access action was allowed';
  exception when check_violation then null;
  end;
end $$;
reset role;
do $$
begin
  begin
    delete from access_event;
    raise exception 'owner access log delete was allowed';
  exception when raise_exception then
    if sqlerrm not like '%append-only%' then raise; end if;
  end;
end $$;

-- Adding instruments and pinning them on the plant model: the app role adds one at its own site and moves its pin,
-- and a position is whole or empty, never half set
set role app_rw;
select set_config('app.sites', 'holcim', false);
do $$
declare n int;
begin
  insert into instrument (site_id, unit, area, tag, type, class, interval_months, pos_x, pos_y, pos_z)
    values ('holcim', 'Liquefaction', 'Gas Washer', 'PT-NEW', 'Pressure Transmitter', 'P', 12, 7.5, 2.0, -3.2);
  update instrument set pos_x = 8.0, pos_y = 2.5, pos_z = -3.0, row_version = row_version + 1 where tag = 'PT-NEW';
  select count(*) into n from instrument where tag = 'PT-NEW' and pos_x = 8.0;
  if n <> 1 then raise exception 'the moved pin was not saved'; end if;
  begin
    update instrument set pos_y = null where tag = 'PT-NEW';
    raise exception 'a half-set position was allowed';
  exception when check_violation then null;
  end;
  update instrument set pos_x = null, pos_y = null, pos_z = null where tag = 'PT-NEW';
end $$;
reset role;

-- The due date POST /v1/instruments computes for a new instrument (services/api/router.ts), with the interval typed as
-- the Data API sends a whole number: bigint, which make_interval does not take without a cast
do $$
declare months bigint := 12; last date := date '2026-01-31';
begin
  if (last + make_interval(months => cast(months as integer)) - interval '1 day')::date <> date '2027-01-30' then
    raise exception 'the due date of a new instrument is wrong';
  end if;
  if (cast(null as date) + make_interval(months => cast(months as integer)) - interval '1 day')::date is not null then
    raise exception 'a new instrument with no calibration got a due date';
  end if;
end $$;
