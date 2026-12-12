-- Profile photos for team members only (never customers). Small, already-resized images kept in the database.
create table app.staff_photos (
  staff_id uuid primary key references app.staff_members(id) on delete cascade,
  mime text not null check (mime in ('image/jpeg', 'image/png', 'image/webp')),
  data bytea not null check (octet_length(data) between 100 and 262144),
  updated_at timestamptz not null default now()
);
alter table app.staff_photos enable row level security;
revoke all on app.staff_photos from public, anon, authenticated;
do $$ declare r text; begin
  foreach r in array array['service_role', 'app_server'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('grant all on app.staff_photos to %I', r);
    end if;
  end loop;
end $$;
