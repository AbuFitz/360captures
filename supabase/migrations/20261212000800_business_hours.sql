-- Opening hours per weekday (Monday = 0 … Sunday = 6). Used to guide start times when booking.
-- Until the owner confirms them (hours_confirmed) the portal prompts for them; the placeholder values are not shown anywhere public.
create table app.business_hours (
  weekday smallint primary key check (weekday between 0 and 6),
  is_open boolean not null default true,
  opens time not null default '09:00',
  closes time not null default '18:00',
  check (not is_open or closes > opens)
);
insert into app.business_hours (weekday) select g from generate_series(0, 6) g;
alter table app.business_hours enable row level security;
alter table app.site_settings add column hours_confirmed boolean not null default false;
