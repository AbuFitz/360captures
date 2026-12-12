-- Advisor follow-ups: nothing is served through the Supabase public API; the Next.js server is the only caller.
revoke all on public.published_packages from anon, authenticated;
alter function app.new_ref(text) set search_path = pg_temp;
alter function app.log(uuid, uuid, uuid, text, jsonb) set search_path = app, pg_temp;
alter function app.enqueue(text, text, text, jsonb) set search_path = app, pg_temp;
alter function app.owner_recipients() set search_path = app, pg_temp;
alter function app.describe_conflict(uuid, timestamptz, timestamptz) set search_path = app, pg_temp;
alter function app.expire_holds() set search_path = app, pg_temp;
create schema if not exists extensions;
alter extension btree_gist set schema extensions;
