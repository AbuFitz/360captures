-- The live server connects as app_server (and the admin API as service_role); the new table needs the same access as the other app tables.
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'app_server') then grant select, insert, update, delete on app.business_hours to app_server; end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then grant select, insert, update, delete on app.business_hours to service_role; end if;
end $$;
