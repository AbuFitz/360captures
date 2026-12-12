-- Portal sign-in (built-in, server-side only) and owner-editable hire pricing.
-- Nothing here is exposed to anon/authenticated; the Next.js server is the only caller.

create table app.credentials (
  user_id uuid primary key,
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table app.sessions (
  token_hash text primary key,
  user_id uuid not null references app.credentials(user_id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index on app.sessions (user_id);
create index on app.sessions (expires_at);

-- Sign-in throttling (per email and per address), pruned as it is read.
create table app.login_attempts (
  id bigint generated always as identity primary key,
  email_lc text not null,
  ip text not null,
  ok boolean not null,
  at timestamptz not null default now()
);
create index on app.login_attempts (email_lc, at);
create index on app.login_attempts (ip, at);

-- One-time "set your password" links issued by the owner (no email service needed).
create table app.password_links (
  token_hash text primary key,
  user_id uuid not null,
  purpose text not null check (purpose in ('reset')),
  expires_at timestamptz not null,
  used_at timestamptz,
  created_by uuid references app.staff_members(id),
  created_at timestamptz not null default now()
);

-- Hire pricing shown on the website. price_pence per length of hire; led_pence null = no LED option.
create table app.hire_options (
  hours int primary key check (hours between 1 and 24),
  plain_pence int not null check (plain_pence >= 0 and plain_pence <= 10000000),
  led_pence int check (led_pence is null or (led_pence >= 0 and led_pence <= 10000000)),
  published boolean not null default true,
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);
-- Starting values are the prices the client approved from their own Instagram price list.
insert into app.hire_options (hours, plain_pence, led_pence, sort_order) values (4, 40000, 60000, 1), (6, 55000, 75000, 2);

create or replace function app.save_hire_option(p_user uuid, p_hours int, p_plain int, p_led int, p_published boolean, p_sort int)
returns void language plpgsql volatile set search_path = app, pg_temp as $$
declare m app.staff_members; old app.hire_options;
begin
  m := app.require_role(p_user, array['owner']);
  if p_hours is null or p_hours < 1 or p_hours > 24 then raise exception 'invalid:hours'; end if;
  if p_plain is null or p_plain < 0 or p_plain > 10000000 then raise exception 'invalid:price'; end if;
  if p_led is not null and (p_led < 0 or p_led > 10000000) then raise exception 'invalid:price'; end if;
  select * into old from app.hire_options where hours = p_hours for update;
  insert into app.hire_options (hours, plain_pence, led_pence, published, sort_order)
  values (p_hours, p_plain, p_led, coalesce(p_published, true), coalesce(p_sort, 0))
  on conflict (hours) do update set plain_pence = excluded.plain_pence, led_pence = excluded.led_pence,
    published = excluded.published, sort_order = excluded.sort_order, updated_at = now();
  perform app.log(null, null, m.id, case when old.hours is null then 'pricing.added' else 'pricing.changed' end,
    jsonb_build_object('hours', p_hours, 'plain_pence', p_plain, 'led_pence', p_led, 'published', coalesce(p_published, true),
                       'was', case when old.hours is null then null else jsonb_build_object('plain_pence', old.plain_pence, 'led_pence', old.led_pence, 'published', old.published) end));
end $$;

create or replace function app.delete_hire_option(p_user uuid, p_hours int) returns void
language plpgsql volatile set search_path = app, pg_temp as $$
declare m app.staff_members;
begin
  m := app.require_role(p_user, array['owner']);
  delete from app.hire_options where hours = p_hours;
  if not found then raise exception 'not_found'; end if;
  perform app.log(null, null, m.id, 'pricing.removed', jsonb_build_object('hours', p_hours));
end $$;

-- Owner issues a one-time password link for an existing team member (or for themselves).
create or replace function app.issue_password_link(p_user uuid, p_staff uuid, p_hash text, p_expires timestamptz) returns void
language plpgsql volatile set search_path = app, pg_temp as $$
declare m app.staff_members; t app.staff_members;
begin
  m := app.require_role(p_user, array['owner']);
  if p_expires <= now() or p_expires > now() + interval '7 days' then raise exception 'invalid:expiry'; end if;
  select * into t from app.staff_members where id = p_staff and active;
  if not found then raise exception 'not_found'; end if;
  update app.password_links set used_at = now() where user_id = t.user_id and used_at is null;   -- only the newest link works
  insert into app.password_links (token_hash, user_id, purpose, expires_at, created_by) values (p_hash, t.user_id, 'reset', p_expires, m.id);
  perform app.log(null, null, m.id, 'team.password_link', jsonb_build_object('staff_id', p_staff));
end $$;

alter table app.credentials enable row level security;
alter table app.sessions enable row level security;
alter table app.login_attempts enable row level security;
alter table app.password_links enable row level security;
alter table app.hire_options enable row level security;

revoke all on app.credentials, app.sessions, app.login_attempts, app.password_links, app.hire_options from public, anon, authenticated;
revoke all on function app.save_hire_option(uuid, int, int, int, boolean, int), app.delete_hire_option(uuid, int),
  app.issue_password_link(uuid, uuid, text, timestamptz) from public, anon, authenticated;

do $$ declare r text; begin
  foreach r in array array['service_role', 'app_server'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('grant all on app.credentials, app.sessions, app.login_attempts, app.password_links, app.hire_options to %I', r);
      execute format('grant usage on all sequences in schema app to %I', r);
      execute format('grant execute on function app.save_hire_option(uuid, int, int, int, boolean, int), app.delete_hire_option(uuid, int), app.issue_password_link(uuid, uuid, text, timestamptz) to %I', r);
    end if;
  end loop;
end $$;
