-- 360 Captures & Events: core schema. All times timestamptz (UTC); money integer pence (GBP).
create extension if not exists btree_gist;
create schema if not exists app;

create table app.staff_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique,                       -- auth.users.id (Supabase) or dev auth id
  email text not null,
  display_name text not null,
  role text not null check (role in ('owner','manager','event_staff','viewer')),
  active boolean not null default true,
  viewer_scope text not null default 'assigned' check (viewer_scope in ('assigned','all')),
  invited_by uuid references app.staff_members(id),
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  check ((active and revoked_at is null) or (not active and revoked_at is not null))
);
create index on app.staff_members (role) where active;

create table app.staff_invites (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  role text not null check (role in ('owner','manager','event_staff','viewer')),
  token_hash text not null unique,                    -- sha256 hex of the token; token itself never stored
  expires_at timestamptz not null,
  accepted_at timestamptz,
  accepted_by uuid,
  revoked_at timestamptz,
  created_by uuid not null references app.staff_members(id),
  created_at timestamptz not null default now()
);

create table app.site_settings (
  id boolean primary key default true check (id),     -- single row
  business_email text not null default 'info@360captures-events.co.uk',
  setup_minutes int not null default 45 check (setup_minutes >= 0),
  teardown_minutes int not null default 30 check (teardown_minutes >= 0),
  travel_minutes int not null default 60 check (travel_minutes >= 0),
  hold_hours int not null default 72 check (hold_hours > 0),
  notification_recipients text[] not null default '{}',
  feed_include_venue boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into app.site_settings default values;

create table app.contacts (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 200),
  email text not null check (length(email) between 3 and 320),
  phone text not null check (length(phone) between 5 and 40),
  created_at timestamptz not null default now()
);
create index on app.contacts (lower(email));

create table app.packages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  duration_minutes int not null check (duration_minutes > 0),
  price_pence int check (price_pence is null or price_pence >= 0),   -- null => "Enquire for pricing"
  summary text not null default '',
  published boolean not null default false,
  archived boolean not null default false,
  sort_order int not null default 0,
  updated_at timestamptz not null default now(),
  check (not (published and archived))
);

create table app.resources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  active boolean not null default true
);

create table app.enquiries (
  id uuid primary key default gen_random_uuid(),
  public_ref text not null unique,
  contact_id uuid not null references app.contacts(id),
  package_id uuid references app.packages(id),
  package_snapshot jsonb,
  event_type text not null check (event_type in ('wedding','corporate','private','other')),
  venue_name text not null check (length(venue_name) between 1 and 200),
  venue_postcode text,
  guest_count int check (guest_count is null or guest_count > 0),
  guest_count_unknown boolean not null default false,
  preferred_date date,
  date_not_set boolean not null default false,
  preferred_start time,
  message text not null default '' check (length(message) <= 4000),
  source text not null default 'website',
  status text not null default 'new' check (status in ('new','contacted','awaiting_confirmation','confirmed','declined','closed')),
  quote_pence int check (quote_pence is null or quote_pence >= 0),
  assigned_to uuid references app.staff_members(id),
  idempotency_key text not null unique,
  version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (guest_count is not null or guest_count_unknown),
  check (preferred_date is not null or date_not_set)
);
create index on app.enquiries (status, created_at desc);
create index on app.enquiries (preferred_date);

create table app.bookings (
  id uuid primary key default gen_random_uuid(),
  public_ref text not null unique,
  enquiry_id uuid references app.enquiries(id),
  contact_id uuid not null references app.contacts(id),
  resource_id uuid not null references app.resources(id),
  status text not null check (status in ('tentative','confirmed','completed','cancelled','expired')),
  event_type text not null check (event_type in ('wedding','corporate','private','other')),
  start_at timestamptz not null,
  end_at timestamptz not null,
  setup_minutes int not null check (setup_minutes >= 0),
  teardown_minutes int not null check (teardown_minutes >= 0),
  travel_minutes int not null check (travel_minutes >= 0),
  reserved_from timestamptz not null,
  reserved_until timestamptz not null,
  arrival_at timestamptz,
  venue_name text not null,
  venue_address text,
  venue_postcode text,
  guest_count int check (guest_count is null or guest_count > 0),
  package_id uuid references app.packages(id),
  package_snapshot jsonb,
  quote_pence int check (quote_pence is null or quote_pence >= 0),     -- FINANCIAL: never staff-visible
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','deposit_paid','paid')),
  hold_expires_at timestamptz,
  staff_instructions text not null default '',                          -- staff-visible operational notes
  version int not null default 1,
  ics_sequence int not null default 0,
  cancelled_at timestamptz,
  cancel_reason text,
  created_by uuid references app.staff_members(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_at > start_at),
  check (reserved_from <= start_at and reserved_until >= end_at)
);
create index on app.bookings (start_at);
create index on app.bookings (status, start_at);
-- one live booking per enquiry
create unique index bookings_one_live_per_enquiry on app.bookings (enquiry_id)
  where enquiry_id is not null and status in ('tentative','confirmed','completed');

-- THE conflict authority for equipment. Bookings, holds, maintenance, blackouts and imported
-- external busy time all live here, so one exclusion constraint governs every kind of collision.
create table app.resource_reservations (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid not null references app.resources(id),
  booking_id uuid references app.bookings(id) on delete cascade,
  kind text not null check (kind in ('booking','maintenance','blackout','external')),
  reserved_from timestamptz not null,
  reserved_until timestamptz not null,
  private_note text,
  created_by uuid references app.staff_members(id),
  created_at timestamptz not null default now(),
  released_at timestamptz,
  check (reserved_until > reserved_from),
  check ((kind = 'booking') = (booking_id is not null)),
  constraint resource_no_overlap exclude using gist (
    resource_id with =,
    tstzrange(reserved_from, reserved_until, '[)') with &&
  ) where (released_at is null)
);

create table app.booking_assignments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references app.bookings(id) on delete cascade,
  staff_id uuid not null references app.staff_members(id),
  role_on_event text not null default 'crew',
  status text not null default 'assigned' check (status in ('assigned','acknowledged','declined','removed')),
  assigned_by uuid references app.staff_members(id),
  acknowledged_at timestamptz,
  created_at timestamptz not null default now(),
  unique (booking_id, staff_id)
);

-- Crew time commitments. Assignment-vs-assignment overlap is blocked by the exclusion constraint;
-- leave/unavailability is checked under a per-staff row lock in app.assign_staff / app.add_staff_block.
create table app.crew_commitments (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references app.staff_members(id),
  booking_id uuid references app.bookings(id) on delete cascade,
  kind text not null check (kind in ('assignment','leave','unavailable','external_busy')),
  reserved_from timestamptz not null,
  reserved_until timestamptz not null,
  private_note text,
  external_event_key text,
  created_at timestamptz not null default now(),
  released_at timestamptz,
  check (reserved_until > reserved_from),
  check ((kind = 'assignment') = (booking_id is not null)),
  constraint crew_no_assignment_overlap exclude using gist (
    staff_id with =,
    tstzrange(reserved_from, reserved_until, '[)') with &&
  ) where (released_at is null and kind = 'assignment')
);

create table app.event_tasks (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references app.bookings(id) on delete cascade,
  title text not null,
  assignee_id uuid references app.staff_members(id),
  staff_visible boolean not null default true,
  sort_order int not null default 0,
  completed_at timestamptz,
  completed_by uuid references app.staff_members(id)
);

create table app.notes (                                   -- internal management notes; never staff-visible
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid references app.enquiries(id) on delete cascade,
  booking_id uuid references app.bookings(id) on delete cascade,
  author_id uuid not null references app.staff_members(id),
  body text not null check (length(body) between 1 and 4000),
  created_at timestamptz not null default now(),
  check (enquiry_id is not null or booking_id is not null)
);

create table app.activity (
  id bigint generated always as identity primary key,
  enquiry_id uuid,
  booking_id uuid,
  actor_id uuid,
  action text not null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index on app.activity (enquiry_id, created_at);
create index on app.activity (booking_id, created_at);

create table app.notification_outbox (
  id uuid primary key default gen_random_uuid(),
  event_key text not null unique,                          -- dedupes retries of the same logical event
  kind text not null,
  recipient text not null,
  payload jsonb not null default '{}',
  state text not null default 'pending' check (state in ('pending','sent','failed','dead')),
  attempts int not null default 0,
  next_attempt_at timestamptz not null default now(),
  last_error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index on app.notification_outbox (state, next_attempt_at);

create table app.feed_tokens (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  scope text not null check (scope in ('all','staff')),
  staff_id uuid references app.staff_members(id),
  label text not null default '',
  created_by uuid not null references app.staff_members(id),
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  last_used_at timestamptz,
  check ((scope = 'staff') = (staff_id is not null))
);

create table app.calendar_connections (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('google','microsoft')),
  account_label text,
  external_calendar_id text,
  secret_ref text,                                         -- reference to server-side secret store; never the token itself in clear
  direction text not null default 'outbound' check (direction in ('outbound','busy_in','both')),
  status text not null default 'disconnected' check (status in ('disconnected','connected','paused','error')),
  last_sync_at timestamptz,
  last_error text,
  sync_cursor text,
  scopes text[] not null default '{}',
  created_by uuid references app.staff_members(id),
  created_at timestamptz not null default now()
);
create table app.calendar_event_links (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references app.calendar_connections(id) on delete cascade,
  booking_id uuid not null references app.bookings(id) on delete cascade,
  external_id text not null,
  etag text,
  last_synced_hash text,
  needs_review boolean not null default false,
  unique (connection_id, booking_id),
  unique (connection_id, external_id)
);
create table app.sync_jobs (
  id uuid primary key default gen_random_uuid(),
  idempotency_key text not null unique,
  connection_id uuid not null references app.calendar_connections(id) on delete cascade,
  booking_id uuid references app.bookings(id) on delete cascade,
  action text not null check (action in ('upsert','cancel','full_sync')),
  state text not null default 'pending' check (state in ('pending','done','failed','dead')),
  attempts int not null default 0,
  next_attempt_at timestamptz not null default now(),
  last_error text,
  created_at timestamptz not null default now()
);
