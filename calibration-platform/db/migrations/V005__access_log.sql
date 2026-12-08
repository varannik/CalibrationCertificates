-- The People page's activity log: every change the super admin makes to someone's access, with what it was before
-- and after. Rows are only ever added; no one, the super admin included, can change or remove one.

create table access_event (
  id            bigint generated always as identity primary key,
  occurred_at   timestamptz not null default now(),
  actor         text not null,                             -- Cognito subject of the super admin
  target_sub    text,                                      -- Cognito subject of the person, once the account exists
  target_email  text not null,
  action        text not null check (action in ('invite', 'change_access', 'new_password', 'reset_authenticator',
                                                'sign_out', 'disable', 'enable', 'delete')),
  changes       jsonb not null default '[]'
);
-- statement-break
create index access_event_latest on access_event (occurred_at desc);
-- statement-break
create index access_event_target on access_event (target_email, occurred_at desc);
-- statement-break
create trigger access_event_append_only
  before update or delete on access_event
  for each row execute function forbid_change();
-- statement-break
grant select, insert on access_event to app_rw;
