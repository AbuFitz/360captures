-- LOCAL DEVELOPMENT ONLY credential store (AUTH_MODE=local). Production uses Supabase Auth.
create table if not exists app.dev_credentials (
  user_id uuid primary key, email text not null unique, password_hash text not null, created_at timestamptz not null default now()
);
create table if not exists app.dev_sessions (
  token_hash text primary key, user_id uuid not null, expires_at timestamptz not null, created_at timestamptz not null default now()
);
alter table app.dev_credentials enable row level security;
alter table app.dev_sessions enable row level security;
