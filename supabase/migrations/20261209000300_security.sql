-- Defence in depth. The Next.js server is the only intended caller; nothing here is exposed to anon/authenticated.

-- 1. RLS on every table with NO policies = deny-all for any role that is not a table owner / bypassrls.
do $$ declare t record; begin
  for t in select tablename from pg_tables where schemaname = 'app' loop
    execute format('alter table app.%I enable row level security', t.tablename);
  end loop;
end $$;

revoke all on schema app from public, anon, authenticated;
revoke all on all tables in schema app from public, anon, authenticated;
revoke all on all functions in schema app from public, anon, authenticated;
alter default privileges in schema app revoke all on tables from public, anon, authenticated;
alter default privileges in schema app revoke execute on functions from public, anon, authenticated;

-- 2. Restricted role used for every event-staff / viewer read. It can ONLY see the views below.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'app_staff') then create role app_staff nologin; end if;
end $$;
grant usage on schema app to app_staff;

-- The current user id is set per transaction by the server: select set_config('app.user_id', '<uuid>', true).
create or replace function app.current_member() returns uuid language sql stable security definer set search_path = app, pg_temp as $$
  select id from app.staff_members
   where user_id = nullif(current_setting('app.user_id', true), '')::uuid and active and revoked_at is null
$$;

-- Event staff: ONLY events they are assigned to; no customer identity, no price, no notes, no enquiry data.
create view app.staff_events with (security_invoker = false) as
select b.id as booking_id, b.public_ref, b.status, b.event_type, b.start_at, b.end_at, b.arrival_at,
       b.venue_name, b.venue_address, b.venue_postcode, b.guest_count, b.staff_instructions,
       ba.role_on_event, ba.status as assignment_status
  from app.bookings b
  join app.booking_assignments ba on ba.booking_id = b.id
  join app.staff_members sm on sm.id = ba.staff_id
 where sm.id = app.current_member() and sm.role in ('event_staff','manager','owner')
   and ba.status in ('assigned','acknowledged')
   and (b.status in ('confirmed','completed') or (b.status = 'cancelled' and b.cancelled_at > now() - interval '14 days'));

create view app.staff_event_tasks with (security_invoker = false) as
select t.id as task_id, t.booking_id, t.title, t.completed_at, t.sort_order
  from app.event_tasks t
  join app.booking_assignments ba on ba.booking_id = t.booking_id
 where ba.staff_id = app.current_member() and ba.status in ('assigned','acknowledged') and t.staff_visible;

create view app.staff_event_crew with (security_invoker = false) as
select ba.booking_id, sm.display_name, ba.role_on_event, ba.status as assignment_status
  from app.booking_assignments mine
  join app.booking_assignments ba on ba.booking_id = mine.booking_id and ba.status in ('assigned','acknowledged')
  join app.staff_members sm on sm.id = ba.staff_id
 where mine.staff_id = app.current_member() and mine.status in ('assigned','acknowledged');

-- Schedule viewer: sanitised, no customer PII, scope per viewer_scope.
create view app.viewer_schedule with (security_invoker = false) as
select b.id as booking_id, b.status, b.event_type, b.start_at, b.end_at, b.venue_name
  from app.bookings b
  join app.staff_members v on v.id = app.current_member() and v.role = 'viewer'
 where b.status in ('confirmed','completed')
   and (v.viewer_scope = 'all' or exists (select 1 from app.booking_assignments ba where ba.booking_id = b.id and ba.staff_id = v.id and ba.status in ('assigned','acknowledged')));

create view app.my_membership with (security_invoker = false) as
select id, display_name, role, viewer_scope from app.staff_members where id = app.current_member();

grant select on app.staff_events, app.staff_event_tasks, app.staff_event_crew, app.viewer_schedule, app.my_membership to app_staff;
grant execute on function app.staff_acknowledge(uuid, uuid, text), app.staff_set_task(uuid, uuid, boolean) to app_staff;
grant execute on function app.current_member() to app_staff;

-- 3. Public read surface: published package fields only (usable through Supabase's public API if ever desired).
create or replace view public.published_packages with (security_invoker = false) as
select id, name, duration_minutes, price_pence, summary, sort_order
  from app.packages where published and not archived;
revoke all on public.published_packages from public;
grant select on public.published_packages to anon, authenticated;

-- 4. Server role: the application connects as postgres/service_role. Grant explicitly so the surface is auditable.
grant usage on schema app to service_role;
grant all on all tables in schema app to service_role;
grant execute on all functions in schema app to service_role;
