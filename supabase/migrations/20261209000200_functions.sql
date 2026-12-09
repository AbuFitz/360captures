-- Business rules enforced inside the database so every caller (UI, API, script) obeys them.
-- Convention: errors are raised as 'forbidden', 'not_found', 'invalid:<why>' or 'conflict:<why>'.

create or replace function app.require_role(p_user uuid, p_roles text[])
returns app.staff_members language plpgsql volatile set search_path = app, pg_temp as $$
declare m app.staff_members;
begin
  select * into m from app.staff_members where user_id = p_user and active and revoked_at is null;
  if not found or not (m.role = any (p_roles)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return m;
end $$;

create or replace function app.new_ref(p_prefix text) returns text language sql volatile as $$
  select p_prefix || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
$$;

create or replace function app.log(p_enquiry uuid, p_booking uuid, p_actor uuid, p_action text, p_meta jsonb default '{}')
returns void language sql volatile as $$
  insert into app.activity (enquiry_id, booking_id, actor_id, action, metadata) values (p_enquiry, p_booking, p_actor, p_action, p_meta);
$$;

create or replace function app.enqueue(p_key text, p_kind text, p_recipient text, p_payload jsonb)
returns void language sql volatile as $$
  insert into app.notification_outbox (event_key, kind, recipient, payload) values (p_key, p_kind, p_recipient, p_payload)
  on conflict (event_key) do nothing;
$$;

create or replace function app.owner_recipients() returns text[] language sql stable as $$
  select case when cardinality(notification_recipients) > 0 then notification_recipients else array[business_email] end
  from app.site_settings;
$$;

create or replace function app.describe_conflict(p_resource uuid, p_from timestamptz, p_until timestamptz)
returns text language sql stable as $$
  select coalesce(string_agg(
    case r.kind when 'booking' then 'booking ' || b.public_ref || ' (' || b.status || ')' else r.kind end
    || ' ' || to_char(r.reserved_from at time zone 'Europe/London', 'DD Mon HH24:MI') || '–'
    || to_char(r.reserved_until at time zone 'Europe/London', 'DD Mon HH24:MI'), '; '), 'another reservation')
  from app.resource_reservations r left join app.bookings b on b.id = r.booking_id
  where r.resource_id = p_resource and r.released_at is null
    and tstzrange(r.reserved_from, r.reserved_until, '[)') && tstzrange(p_from, p_until, '[)');
$$;

-- Holds that have lapsed stop blocking. Called at the start of every scheduling write.
create or replace function app.expire_holds() returns int language plpgsql volatile as $$
declare n int := 0; r record;
begin
  for r in
    with e as (
      update app.bookings set status = 'expired', version = version + 1, updated_at = now()
      where status = 'tentative' and hold_expires_at is not null and hold_expires_at < now()
      returning id, enquiry_id)
    select * from e
  loop
    update app.resource_reservations set released_at = now() where booking_id = r.id and released_at is null;
    update app.crew_commitments set released_at = now() where booking_id = r.id and released_at is null;
    perform app.log(r.enquiry_id, r.id, null, 'booking.hold_expired');
    n := n + 1;
  end loop;
  return n;
end $$;

-- ---------- Public enquiry (called by the server endpoint only) ----------
create or replace function app.submit_enquiry(p jsonb) returns jsonb
language plpgsql volatile set search_path = app, pg_temp as $$
declare
  v_existing app.enquiries; v_contact uuid; v_pkg app.packages; v_snapshot jsonb; v_id uuid; v_ref text; v_rcpt text;
begin
  select * into v_existing from app.enquiries where idempotency_key = p->>'idempotency_key';
  if found then return jsonb_build_object('ref', v_existing.public_ref, 'duplicate', true); end if;

  if p->>'package_id' is not null then
    select * into v_pkg from app.packages where id = (p->>'package_id')::uuid and published and not archived;
    if not found then raise exception 'invalid:package'; end if;
    v_snapshot := jsonb_build_object('id', v_pkg.id, 'name', v_pkg.name, 'duration_minutes', v_pkg.duration_minutes,
                                     'price_pence', v_pkg.price_pence, 'captured_at', now());
  end if;

  select id into v_contact from app.contacts
   where lower(email) = lower(p->>'email') and regexp_replace(phone, '\D', '', 'g') = regexp_replace(p->>'phone', '\D', '', 'g') limit 1;
  if v_contact is null then
    insert into app.contacts (name, email, phone) values (p->>'name', p->>'email', p->>'phone') returning id into v_contact;
  end if;

  v_ref := app.new_ref('ENQ');
  begin
    insert into app.enquiries (public_ref, contact_id, package_id, package_snapshot, event_type, venue_name, venue_postcode,
      guest_count, guest_count_unknown, preferred_date, date_not_set, preferred_start, message, source, idempotency_key)
    values (v_ref, v_contact, v_pkg.id, v_snapshot, p->>'event_type', p->>'venue_name', nullif(p->>'venue_postcode',''),
      nullif(p->>'guest_count','')::int, coalesce((p->>'guest_count_unknown')::boolean, false),
      nullif(p->>'preferred_date','')::date, coalesce((p->>'date_not_set')::boolean, false),
      nullif(p->>'preferred_start','')::time, coalesce(p->>'message',''), coalesce(p->>'source','website'), p->>'idempotency_key')
    returning id into v_id;
  exception when unique_violation then
    -- concurrent double submit with the same key: return the winner
    select * into v_existing from app.enquiries where idempotency_key = p->>'idempotency_key';
    return jsonb_build_object('ref', v_existing.public_ref, 'duplicate', true);
  end;

  perform app.log(v_id, null, null, 'enquiry.created', jsonb_build_object('source', coalesce(p->>'source','website')));
  foreach v_rcpt in array app.owner_recipients() loop
    perform app.enqueue('enquiry:' || v_id || ':owner:' || v_rcpt, 'enquiry_owner_alert', v_rcpt, jsonb_build_object('enquiry_id', v_id, 'ref', v_ref));
  end loop;
  perform app.enqueue('enquiry:' || v_id || ':ack', 'enquiry_acknowledgement', p->>'email',
    jsonb_build_object('enquiry_id', v_id, 'ref', v_ref, 'name', p->>'name'));
  return jsonb_build_object('ref', v_ref, 'duplicate', false);
end $$;

-- ---------- Enquiry management ----------
create or replace function app.set_enquiry_status(p_user uuid, p_id uuid, p_status text, p_version int)
returns void language plpgsql volatile set search_path = app, pg_temp as $$
declare m app.staff_members; e app.enquiries;
begin
  m := app.require_role(p_user, array['owner','manager']);
  select * into e from app.enquiries where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if e.version <> p_version then raise exception 'conflict:stale'; end if;
  if p_status not in ('new','contacted','awaiting_confirmation','declined','closed') then
    raise exception 'invalid:status_not_settable';       -- "confirmed" only happens via a booking transaction
  end if;
  if e.status = 'confirmed' then raise exception 'invalid:enquiry_confirmed_cancel_booking_first'; end if;
  update app.enquiries set status = p_status, version = version + 1, updated_at = now() where id = p_id;
  perform app.log(p_id, null, m.id, case when e.status in ('declined','closed') then 'enquiry.reopened' else 'enquiry.status' end,
                  jsonb_build_object('from', e.status, 'to', p_status));
end $$;

create or replace function app.update_enquiry(p_user uuid, p_id uuid, p_quote int, p_assignee uuid, p_version int)
returns void language plpgsql volatile set search_path = app, pg_temp as $$
declare m app.staff_members; e app.enquiries;
begin
  m := app.require_role(p_user, array['owner','manager']);
  select * into e from app.enquiries where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if e.version <> p_version then raise exception 'conflict:stale'; end if;
  if p_assignee is not null and not exists (select 1 from app.staff_members where id = p_assignee and active and role in ('owner','manager')) then
    raise exception 'invalid:assignee';
  end if;
  update app.enquiries set quote_pence = p_quote, assigned_to = p_assignee, version = version + 1, updated_at = now() where id = p_id;
  perform app.log(p_id, null, m.id, 'enquiry.updated', jsonb_build_object('quote_pence', p_quote, 'assigned_to', p_assignee));
end $$;

create or replace function app.add_note(p_user uuid, p_enquiry uuid, p_booking uuid, p_body text)
returns void language plpgsql volatile set search_path = app, pg_temp as $$
declare m app.staff_members;
begin
  m := app.require_role(p_user, array['owner','manager']);
  insert into app.notes (enquiry_id, booking_id, author_id, body) values (p_enquiry, p_booking, m.id, p_body);
  perform app.log(p_enquiry, p_booking, m.id, 'note.added');
end $$;

-- ---------- Bookings ----------
create or replace function app.create_booking(p_user uuid, p jsonb) returns jsonb
language plpgsql volatile set search_path = app, pg_temp as $$
declare
  m app.staff_members; s app.site_settings; e app.enquiries; v_enq uuid := nullif(p->>'enquiry_id','')::uuid;
  v_contact uuid; v_res uuid; v_status text := coalesce(p->>'status','tentative');
  v_start timestamptz := (p->>'start_at')::timestamptz; v_end timestamptz := (p->>'end_at')::timestamptz;
  v_setup int; v_tear int; v_travel int; v_from timestamptz; v_until timestamptz; v_id uuid; v_ref text; v_hold timestamptz;
  v_pkg app.packages; v_snapshot jsonb; v_event text; v_venue text; v_pc text; v_guests int; v_quote int;
begin
  m := app.require_role(p_user, array['owner','manager']);
  if v_status not in ('tentative','confirmed') then raise exception 'invalid:status'; end if;
  if v_start is null or v_end is null or v_end <= v_start then raise exception 'invalid:times'; end if;
  perform app.expire_holds();
  select * into s from app.site_settings;
  v_setup := coalesce((p->>'setup_minutes')::int, s.setup_minutes);
  v_tear := coalesce((p->>'teardown_minutes')::int, s.teardown_minutes);
  v_travel := coalesce((p->>'travel_minutes')::int, s.travel_minutes);

  if v_enq is not null then
    select * into e from app.enquiries where id = v_enq for update;
    if not found then raise exception 'not_found'; end if;
    if e.status in ('declined','closed') then raise exception 'invalid:enquiry_closed_reopen_first'; end if;
    v_contact := e.contact_id; v_snapshot := e.package_snapshot; v_event := e.event_type;
    v_venue := e.venue_name; v_pc := e.venue_postcode; v_guests := e.guest_count; v_quote := e.quote_pence;
  else
    if p->'contact' is not null and p->>'contact_id' is null then
      insert into app.contacts (name, email, phone) values (p->'contact'->>'name', p->'contact'->>'email', p->'contact'->>'phone')
      returning id into v_contact;
    else v_contact := (p->>'contact_id')::uuid; end if;
    if v_contact is null then raise exception 'invalid:contact'; end if;
  end if;
  v_event := coalesce(p->>'event_type', v_event, 'other');
  v_venue := coalesce(nullif(p->>'venue_name',''), v_venue);
  if v_venue is null then raise exception 'invalid:venue'; end if;
  v_pc := coalesce(nullif(p->>'venue_postcode',''), v_pc);
  v_guests := coalesce(nullif(p->>'guest_count','')::int, v_guests);
  v_quote := coalesce(nullif(p->>'quote_pence','')::int, v_quote);
  if p->>'package_id' is not null then
    select * into v_pkg from app.packages where id = (p->>'package_id')::uuid and not archived;
    if not found then raise exception 'invalid:package'; end if;
    v_snapshot := jsonb_build_object('id', v_pkg.id, 'name', v_pkg.name, 'duration_minutes', v_pkg.duration_minutes,
                                     'price_pence', v_pkg.price_pence, 'captured_at', now());
  end if;

  v_res := coalesce(nullif(p->>'resource_id','')::uuid, (select id from app.resources where active order by name limit 1));
  if v_res is null then raise exception 'invalid:resource'; end if;
  v_from := v_start - make_interval(mins => v_setup + v_travel);
  v_until := v_end + make_interval(mins => v_tear + v_travel);
  v_hold := case when v_status = 'tentative'
                 then coalesce(nullif(p->>'hold_expires_at','')::timestamptz, now() + make_interval(hours => s.hold_hours)) end;
  v_ref := app.new_ref('BK');

  begin
    insert into app.bookings (public_ref, enquiry_id, contact_id, resource_id, status, event_type, start_at, end_at,
      setup_minutes, teardown_minutes, travel_minutes, reserved_from, reserved_until, arrival_at, venue_name, venue_address,
      venue_postcode, guest_count, package_id, package_snapshot, quote_pence, hold_expires_at, staff_instructions, created_by)
    values (v_ref, v_enq, v_contact, v_res, v_status, v_event, v_start, v_end, v_setup, v_tear, v_travel, v_from, v_until,
      nullif(p->>'arrival_at','')::timestamptz, v_venue, nullif(p->>'venue_address',''), v_pc, v_guests, v_pkg.id, v_snapshot,
      v_quote, v_hold, coalesce(p->>'staff_instructions',''), m.id)
    returning id into v_id;
    insert into app.resource_reservations (resource_id, booking_id, kind, reserved_from, reserved_until, created_by)
    values (v_res, v_id, 'booking', v_from, v_until, m.id);
  exception
    when exclusion_violation then
      raise exception 'conflict:resource' using detail = app.describe_conflict(v_res, v_from, v_until);
    when unique_violation then
      raise exception 'conflict:enquiry_has_booking';
  end;

  if v_enq is not null then
    update app.enquiries set status = case when v_status = 'confirmed' then 'confirmed' else 'awaiting_confirmation' end,
      version = version + 1, updated_at = now() where id = v_enq;
  end if;
  perform app.log(v_enq, v_id, m.id, 'booking.created', jsonb_build_object('status', v_status, 'start_at', v_start, 'end_at', v_end));
  if v_status = 'confirmed' then
    perform app.enqueue('booking:' || v_id || ':confirmed:1', 'booking_confirmed_owner', r, jsonb_build_object('booking_id', v_id, 'ref', v_ref))
      from unnest(app.owner_recipients()) r;
  end if;
  return jsonb_build_object('id', v_id, 'ref', v_ref);
end $$;

create or replace function app.confirm_booking(p_user uuid, p_id uuid, p_version int) returns void
language plpgsql volatile set search_path = app, pg_temp as $$
declare m app.staff_members; b app.bookings;
begin
  m := app.require_role(p_user, array['owner','manager']);
  perform app.expire_holds();
  select * into b from app.bookings where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if b.version <> p_version then raise exception 'conflict:stale'; end if;
  if b.status = 'expired' then raise exception 'conflict:hold_expired'; end if;
  if b.status <> 'tentative' then raise exception 'invalid:not_tentative'; end if;
  update app.bookings set status = 'confirmed', hold_expires_at = null, version = version + 1, ics_sequence = ics_sequence + 1, updated_at = now()
   where id = p_id;
  if b.enquiry_id is not null then
    update app.enquiries set status = 'confirmed', version = version + 1, updated_at = now() where id = b.enquiry_id;
  end if;
  perform app.log(b.enquiry_id, p_id, m.id, 'booking.confirmed');
  perform app.enqueue('booking:' || p_id || ':confirmed:' || (b.version + 1), 'booking_confirmed_owner', r,
    jsonb_build_object('booking_id', p_id, 'ref', b.public_ref)) from unnest(app.owner_recipients()) r;
end $$;

create or replace function app.reschedule_booking(p_user uuid, p_id uuid, p_start timestamptz, p_end timestamptz, p_version int) returns void
language plpgsql volatile set search_path = app, pg_temp as $$
declare m app.staff_members; b app.bookings; v_from timestamptz; v_until timestamptz; v_delta interval; v_rec record;
begin
  m := app.require_role(p_user, array['owner','manager']);
  if p_end <= p_start then raise exception 'invalid:times'; end if;
  perform app.expire_holds();
  select * into b from app.bookings where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if b.version <> p_version then raise exception 'conflict:stale'; end if;
  if b.status not in ('tentative','confirmed') then raise exception 'invalid:not_active'; end if;
  v_from := p_start - make_interval(mins => b.setup_minutes + b.travel_minutes);
  v_until := p_end + make_interval(mins => b.teardown_minutes + b.travel_minutes);
  v_delta := p_start - b.start_at;
  begin
    update app.resource_reservations set reserved_from = v_from, reserved_until = v_until
     where booking_id = p_id and released_at is null;
  exception when exclusion_violation then
    raise exception 'conflict:resource' using detail = app.describe_conflict(b.resource_id, v_from, v_until);
  end;
  begin
    update app.crew_commitments set reserved_from = v_from, reserved_until = v_until where booking_id = p_id and released_at is null;
  exception when exclusion_violation then
    raise exception 'conflict:crew';
  end;
  -- leave / unavailability also blocks reschedule of an assigned person
  if exists (select 1 from app.crew_commitments c join app.crew_commitments a on a.staff_id = c.staff_id and a.id <> c.id
             where c.booking_id = p_id and c.released_at is null and a.released_at is null and a.kind <> 'assignment'
               and tstzrange(a.reserved_from, a.reserved_until, '[)') && tstzrange(v_from, v_until, '[)')) then
    raise exception 'conflict:crew';
  end if;
  update app.bookings set start_at = p_start, end_at = p_end, reserved_from = v_from, reserved_until = v_until,
    arrival_at = case when arrival_at is null then null else arrival_at + v_delta end,
    version = version + 1, ics_sequence = ics_sequence + 1, updated_at = now() where id = p_id;
  perform app.log(b.enquiry_id, p_id, m.id, 'booking.rescheduled',
    jsonb_build_object('from_start', b.start_at, 'from_end', b.end_at, 'to_start', p_start, 'to_end', p_end));
  for v_rec in select sm.email, sm.id from app.booking_assignments ba join app.staff_members sm on sm.id = ba.staff_id
            where ba.booking_id = p_id and ba.status in ('assigned','acknowledged') loop
    perform app.enqueue('booking:' || p_id || ':rescheduled:' || (b.version + 1) || ':' || v_rec.id, 'booking_rescheduled_staff', v_rec.email,
      jsonb_build_object('booking_id', p_id, 'ref', b.public_ref));
  end loop;
end $$;

create or replace function app.cancel_booking(p_user uuid, p_id uuid, p_reason text, p_version int) returns void
language plpgsql volatile set search_path = app, pg_temp as $$
declare m app.staff_members; b app.bookings; v_rec record;
begin
  m := app.require_role(p_user, array['owner','manager']);
  select * into b from app.bookings where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if b.version <> p_version then raise exception 'conflict:stale'; end if;
  if b.status not in ('tentative','confirmed') then raise exception 'invalid:not_active'; end if;
  update app.bookings set status = 'cancelled', cancelled_at = now(), cancel_reason = p_reason, version = version + 1,
    ics_sequence = ics_sequence + 1, hold_expires_at = null, updated_at = now() where id = p_id;
  update app.resource_reservations set released_at = now() where booking_id = p_id and released_at is null;
  update app.crew_commitments set released_at = now() where booking_id = p_id and released_at is null;
  if b.enquiry_id is not null then
    update app.enquiries set status = 'closed', version = version + 1, updated_at = now() where id = b.enquiry_id;
  end if;
  perform app.log(b.enquiry_id, p_id, m.id, 'booking.cancelled', jsonb_build_object('reason', p_reason));
  for v_rec in select sm.email, sm.id from app.booking_assignments ba join app.staff_members sm on sm.id = ba.staff_id
            where ba.booking_id = p_id and ba.status in ('assigned','acknowledged') loop
    perform app.enqueue('booking:' || p_id || ':cancelled:' || v_rec.id, 'booking_cancelled_staff', v_rec.email,
      jsonb_build_object('booking_id', p_id, 'ref', b.public_ref));
  end loop;
end $$;

create or replace function app.complete_booking(p_user uuid, p_id uuid, p_version int) returns void
language plpgsql volatile set search_path = app, pg_temp as $$
declare m app.staff_members; b app.bookings;
begin
  m := app.require_role(p_user, array['owner','manager']);
  select * into b from app.bookings where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if b.version <> p_version then raise exception 'conflict:stale'; end if;
  if b.status <> 'confirmed' then raise exception 'invalid:not_confirmed'; end if;
  update app.bookings set status = 'completed', version = version + 1, updated_at = now() where id = p_id;
  perform app.log(b.enquiry_id, p_id, m.id, 'booking.completed');
end $$;

create or replace function app.update_booking_details(p_user uuid, p_id uuid, p jsonb, p_version int) returns void
language plpgsql volatile set search_path = app, pg_temp as $$
declare m app.staff_members; b app.bookings;
begin
  m := app.require_role(p_user, array['owner','manager']);
  select * into b from app.bookings where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if b.version <> p_version then raise exception 'conflict:stale'; end if;
  update app.bookings set
    venue_name = coalesce(nullif(p->>'venue_name',''), venue_name),
    venue_address = case when p ? 'venue_address' then nullif(p->>'venue_address','') else venue_address end,
    venue_postcode = case when p ? 'venue_postcode' then nullif(p->>'venue_postcode','') else venue_postcode end,
    guest_count = case when p ? 'guest_count' then nullif(p->>'guest_count','')::int else guest_count end,
    quote_pence = case when p ? 'quote_pence' then nullif(p->>'quote_pence','')::int else quote_pence end,
    payment_status = coalesce(p->>'payment_status', payment_status),
    staff_instructions = coalesce(p->>'staff_instructions', staff_instructions),
    arrival_at = case when p ? 'arrival_at' then nullif(p->>'arrival_at','')::timestamptz else arrival_at end,
    version = version + 1, updated_at = now(),
    ics_sequence = ics_sequence + case when (p ? 'venue_name' or p ? 'arrival_at') then 1 else 0 end
  where id = p_id;
  perform app.log(b.enquiry_id, p_id, m.id, 'booking.updated', jsonb_build_object('fields', (select jsonb_agg(k) from jsonb_object_keys(p) k)));
end $$;

-- ---------- Blocks (maintenance / blackout) ----------
create or replace function app.create_resource_block(p_user uuid, p_resource uuid, p_from timestamptz, p_until timestamptz, p_kind text, p_note text)
returns uuid language plpgsql volatile set search_path = app, pg_temp as $$
declare m app.staff_members; v_id uuid;
begin
  m := app.require_role(p_user, array['owner','manager']);
  if p_kind not in ('maintenance','blackout') then raise exception 'invalid:kind'; end if;
  if p_until <= p_from then raise exception 'invalid:times'; end if;
  perform app.expire_holds();
  begin
    insert into app.resource_reservations (resource_id, kind, reserved_from, reserved_until, private_note, created_by)
    values (p_resource, p_kind, p_from, p_until, p_note, m.id) returning id into v_id;
  exception when exclusion_violation then
    raise exception 'conflict:resource' using detail = app.describe_conflict(p_resource, p_from, p_until);
  end;
  perform app.log(null, null, m.id, 'block.created', jsonb_build_object('kind', p_kind, 'from', p_from, 'until', p_until));
  return v_id;
end $$;

create or replace function app.release_resource_block(p_user uuid, p_id uuid) returns void
language plpgsql volatile set search_path = app, pg_temp as $$
declare m app.staff_members;
begin
  m := app.require_role(p_user, array['owner','manager']);
  update app.resource_reservations set released_at = now() where id = p_id and kind <> 'booking' and released_at is null;
  if not found then raise exception 'not_found'; end if;
  perform app.log(null, null, m.id, 'block.released', jsonb_build_object('id', p_id));
end $$;

-- ---------- Crew ----------
create or replace function app.assign_staff(p_user uuid, p_booking uuid, p_staff uuid, p_role text) returns void
language plpgsql volatile set search_path = app, pg_temp as $$
declare m app.staff_members; b app.bookings; st app.staff_members; v_clash text;
begin
  m := app.require_role(p_user, array['owner','manager']);
  select * into st from app.staff_members where id = p_staff for update;      -- serialises concurrent assignments of one person
  if not found or not st.active or st.role = 'viewer' then raise exception 'invalid:staff'; end if;
  select * into b from app.bookings where id = p_booking for update;
  if not found then raise exception 'not_found'; end if;
  if b.status not in ('tentative','confirmed') then raise exception 'invalid:not_active'; end if;
  select string_agg(c.kind || ' ' || to_char(c.reserved_from at time zone 'Europe/London','DD Mon HH24:MI'), '; ') into v_clash
    from app.crew_commitments c
   where c.staff_id = p_staff and c.released_at is null and (c.booking_id is distinct from p_booking)
     and tstzrange(c.reserved_from, c.reserved_until, '[)') && tstzrange(b.reserved_from, b.reserved_until, '[)');
  if v_clash is not null then raise exception 'conflict:crew' using detail = v_clash; end if;
  begin
    insert into app.booking_assignments (booking_id, staff_id, role_on_event, assigned_by)
    values (p_booking, p_staff, coalesce(p_role,'crew'), m.id)
    on conflict (booking_id, staff_id) do update set status = 'assigned', role_on_event = excluded.role_on_event,
      assigned_by = m.id, acknowledged_at = null;
    if not exists (select 1 from app.crew_commitments where booking_id = p_booking and staff_id = p_staff and released_at is null) then
      insert into app.crew_commitments (staff_id, booking_id, kind, reserved_from, reserved_until)
      values (p_staff, p_booking, 'assignment', b.reserved_from, b.reserved_until);
    end if;
  exception when exclusion_violation then
    raise exception 'conflict:crew';
  end;
  perform app.log(b.enquiry_id, p_booking, m.id, 'assignment.added', jsonb_build_object('staff_id', p_staff));
  perform app.enqueue('assignment:' || p_booking || ':' || p_staff || ':' || b.version, 'assignment_staff', st.email,
    jsonb_build_object('booking_id', p_booking, 'ref', b.public_ref));
end $$;

create or replace function app.unassign_staff(p_user uuid, p_booking uuid, p_staff uuid) returns void
language plpgsql volatile set search_path = app, pg_temp as $$
declare m app.staff_members; b app.bookings;
begin
  m := app.require_role(p_user, array['owner','manager']);
  select * into b from app.bookings where id = p_booking;
  update app.booking_assignments set status = 'removed' where booking_id = p_booking and staff_id = p_staff and status <> 'removed';
  if not found then raise exception 'not_found'; end if;
  update app.crew_commitments set released_at = now() where booking_id = p_booking and staff_id = p_staff and released_at is null;
  perform app.log(b.enquiry_id, p_booking, m.id, 'assignment.removed', jsonb_build_object('staff_id', p_staff));
end $$;

create or replace function app.add_staff_block(p_user uuid, p_staff uuid, p_from timestamptz, p_until timestamptz, p_kind text, p_note text)
returns void language plpgsql volatile set search_path = app, pg_temp as $$
declare m app.staff_members; st app.staff_members;
begin
  m := app.require_role(p_user, array['owner','manager','event_staff']);
  if m.role = 'event_staff' and m.id <> p_staff then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_kind not in ('leave','unavailable') then raise exception 'invalid:kind'; end if;
  if p_until <= p_from then raise exception 'invalid:times'; end if;
  select * into st from app.staff_members where id = p_staff and active for update;
  if not found then raise exception 'not_found'; end if;
  if exists (select 1 from app.crew_commitments where staff_id = p_staff and released_at is null and kind = 'assignment'
             and tstzrange(reserved_from, reserved_until, '[)') && tstzrange(p_from, p_until, '[)')) then
    raise exception 'conflict:crew_assigned';
  end if;
  insert into app.crew_commitments (staff_id, kind, reserved_from, reserved_until, private_note) values (p_staff, p_kind, p_from, p_until, p_note);
  perform app.log(null, null, m.id, 'staff_block.created', jsonb_build_object('staff_id', p_staff, 'kind', p_kind));
end $$;

-- Staff operations (SECURITY DEFINER; callable by the restricted app_staff role). They verify membership themselves.
create or replace function app.staff_acknowledge(p_user uuid, p_booking uuid, p_status text) returns void
language plpgsql volatile security definer set search_path = app, pg_temp as $$
declare m app.staff_members; ba app.booking_assignments;
begin
  m := app.require_role(p_user, array['owner','manager','event_staff']);
  if p_status not in ('acknowledged','declined') then raise exception 'invalid:status'; end if;
  select * into ba from app.booking_assignments where booking_id = p_booking and staff_id = m.id and status in ('assigned','acknowledged') for update;
  if not found then raise exception 'forbidden' using errcode = '42501'; end if;
  update app.booking_assignments set status = p_status, acknowledged_at = case when p_status = 'acknowledged' then now() end where id = ba.id;
  if p_status = 'declined' then
    update app.crew_commitments set released_at = now() where booking_id = p_booking and staff_id = m.id and released_at is null;
  end if;
  perform app.log(null, p_booking, m.id, 'assignment.' || p_status);
end $$;

create or replace function app.staff_set_task(p_user uuid, p_task uuid, p_done boolean) returns void
language plpgsql volatile security definer set search_path = app, pg_temp as $$
declare m app.staff_members;
begin
  m := app.require_role(p_user, array['owner','manager','event_staff']);
  update app.event_tasks t set completed_at = case when p_done then now() end, completed_by = case when p_done then m.id end
   where t.id = p_task and t.staff_visible
     and exists (select 1 from app.booking_assignments ba where ba.booking_id = t.booking_id and ba.staff_id = m.id
                  and ba.status in ('assigned','acknowledged'));
  if not found then raise exception 'forbidden' using errcode = '42501'; end if;
end $$;

create or replace function app.add_task(p_user uuid, p_booking uuid, p_title text, p_staff_visible boolean) returns void
language plpgsql volatile set search_path = app, pg_temp as $$
declare m app.staff_members;
begin
  m := app.require_role(p_user, array['owner','manager']);
  insert into app.event_tasks (booking_id, title, staff_visible, sort_order)
  select p_booking, p_title, p_staff_visible, coalesce(max(sort_order), 0) + 1 from app.event_tasks where booking_id = p_booking;
end $$;

-- ---------- Team ----------
create or replace function app.bootstrap_owner(p_user uuid, p_email text, p_name text) returns uuid
language plpgsql volatile set search_path = app, pg_temp as $$
declare v_id uuid;
begin
  lock table app.staff_members in exclusive mode;
  if exists (select 1 from app.staff_members) then raise exception 'invalid:already_bootstrapped'; end if;
  insert into app.staff_members (user_id, email, display_name, role) values (p_user, lower(p_email), p_name, 'owner') returning id into v_id;
  perform app.log(null, null, v_id, 'team.bootstrap_owner');
  return v_id;
end $$;

create or replace function app.create_invite(p_user uuid, p_email text, p_role text, p_hash text, p_expires timestamptz) returns uuid
language plpgsql volatile set search_path = app, pg_temp as $$
declare m app.staff_members; v_id uuid;
begin
  m := app.require_role(p_user, array['owner']);
  if p_expires <= now() then raise exception 'invalid:expiry'; end if;
  insert into app.staff_invites (email, role, token_hash, expires_at, created_by) values (lower(p_email), p_role, p_hash, p_expires, m.id)
  returning id into v_id;
  perform app.log(null, null, m.id, 'team.invited', jsonb_build_object('email', lower(p_email), 'role', p_role));
  return v_id;
end $$;

create or replace function app.revoke_invite(p_user uuid, p_id uuid) returns void
language plpgsql volatile set search_path = app, pg_temp as $$
declare m app.staff_members;
begin
  m := app.require_role(p_user, array['owner']);
  update app.staff_invites set revoked_at = now() where id = p_id and accepted_at is null and revoked_at is null;
  perform app.log(null, null, m.id, 'team.invite_revoked', jsonb_build_object('invite_id', p_id));
end $$;

create or replace function app.accept_invite(p_user uuid, p_email text, p_hash text, p_name text) returns uuid
language plpgsql volatile set search_path = app, pg_temp as $$
declare inv app.staff_invites; v_id uuid;
begin
  select * into inv from app.staff_invites where token_hash = p_hash for update;       -- row lock = replay protection
  if not found then raise exception 'invalid:invite'; end if;
  if inv.revoked_at is not null then raise exception 'invalid:invite_revoked'; end if;
  if inv.accepted_at is not null then raise exception 'invalid:invite_used'; end if;
  if inv.expires_at < now() then raise exception 'invalid:invite_expired'; end if;
  if lower(inv.email) <> lower(p_email) then raise exception 'invalid:invite_email_mismatch'; end if;
  select id into v_id from app.staff_members where user_id = p_user;
  if v_id is not null then
    if exists (select 1 from app.staff_members where id = v_id and active) then raise exception 'invalid:already_member'; end if;
    update app.staff_members set active = true, revoked_at = null, role = inv.role, display_name = p_name where id = v_id;
  else
    insert into app.staff_members (user_id, email, display_name, role, invited_by)
    values (p_user, lower(p_email), p_name, inv.role, inv.created_by) returning id into v_id;
  end if;
  update app.staff_invites set accepted_at = now(), accepted_by = p_user where id = inv.id;
  perform app.log(null, null, v_id, 'team.invite_accepted', jsonb_build_object('role', inv.role));
  return v_id;
end $$;

create or replace function app.set_member_role(p_user uuid, p_staff uuid, p_role text) returns void
language plpgsql volatile set search_path = app, pg_temp as $$
declare m app.staff_members; t app.staff_members; v_owners int;
begin
  m := app.require_role(p_user, array['owner']);
  perform 1 from app.staff_members where role = 'owner' and active for update;          -- lock owners: no concurrent demotions
  select * into t from app.staff_members where id = p_staff;
  if not found or not t.active then raise exception 'not_found'; end if;
  select count(*) into v_owners from app.staff_members where role = 'owner' and active;
  if t.role = 'owner' and p_role <> 'owner' and v_owners <= 1 then raise exception 'conflict:last_owner'; end if;
  update app.staff_members set role = p_role where id = p_staff;
  perform app.log(null, null, m.id, 'team.role_changed', jsonb_build_object('staff_id', p_staff, 'from', t.role, 'to', p_role));
end $$;

create or replace function app.revoke_member(p_user uuid, p_staff uuid) returns void
language plpgsql volatile set search_path = app, pg_temp as $$
declare m app.staff_members; t app.staff_members; v_owners int;
begin
  m := app.require_role(p_user, array['owner']);
  perform 1 from app.staff_members where role = 'owner' and active for update;
  select * into t from app.staff_members where id = p_staff;
  if not found or not t.active then raise exception 'not_found'; end if;
  select count(*) into v_owners from app.staff_members where role = 'owner' and active;
  if t.role = 'owner' and v_owners <= 1 then raise exception 'conflict:last_owner'; end if;
  update app.staff_members set active = false, revoked_at = now() where id = p_staff;
  update app.booking_assignments set status = 'removed' where staff_id = p_staff and status in ('assigned','acknowledged');
  update app.crew_commitments set released_at = now() where staff_id = p_staff and released_at is null;
  update app.feed_tokens set revoked_at = now() where staff_id = p_staff and revoked_at is null;
  perform app.log(null, null, m.id, 'team.revoked', jsonb_build_object('staff_id', p_staff));
end $$;

-- ---------- Calendar feeds ----------
create or replace function app.create_feed_token(p_user uuid, p_scope text, p_staff uuid, p_label text, p_hash text) returns uuid
language plpgsql volatile set search_path = app, pg_temp as $$
declare m app.staff_members; v_id uuid; v_staff uuid;
begin
  m := app.require_role(p_user, array['owner','manager','event_staff','viewer']);
  if p_scope = 'all' then
    if not (m.role in ('owner','manager') or (m.role = 'viewer' and m.viewer_scope = 'all')) then raise exception 'forbidden' using errcode='42501'; end if;
    v_staff := null;
  else
    v_staff := m.id;                                       -- a personal feed always belongs to the caller
  end if;
  insert into app.feed_tokens (token_hash, scope, staff_id, label, created_by) values (p_hash, p_scope, v_staff, p_label, m.id) returning id into v_id;
  perform app.log(null, null, m.id, 'feed.created', jsonb_build_object('scope', p_scope));
  return v_id;
end $$;

create or replace function app.revoke_feed_token(p_user uuid, p_id uuid) returns void
language plpgsql volatile set search_path = app, pg_temp as $$
declare m app.staff_members;
begin
  m := app.require_role(p_user, array['owner','manager','event_staff','viewer']);
  update app.feed_tokens set revoked_at = now()
   where id = p_id and revoked_at is null and (m.role in ('owner','manager') or created_by = m.id);
  if not found then raise exception 'not_found'; end if;
  perform app.log(null, null, m.id, 'feed.revoked', jsonb_build_object('id', p_id));
end $$;

-- Resolves a feed by token hash and returns ONLY sanitised schedule fields: no customer, price or notes.
create or replace function app.feed_events(p_hash text)
returns table (uid text, booking_ref text, status text, start_at timestamptz, end_at timestamptz, venue_name text, sequence int, updated_at timestamptz)
language plpgsql volatile security definer set search_path = app, pg_temp as $$
declare t app.feed_tokens; sm app.staff_members; s app.site_settings;
begin
  select * into t from app.feed_tokens where token_hash = p_hash and revoked_at is null;
  if not found then return; end if;
  if t.staff_id is not null then
    select * into sm from app.staff_members where id = t.staff_id and active and revoked_at is null;
    if not found then return; end if;
  end if;
  update app.feed_tokens set last_used_at = now() where id = t.id;
  select * into s from app.site_settings;
  return query
    select b.id::text, b.public_ref, b.status, b.start_at, b.end_at,
           case when s.feed_include_venue then b.venue_name end, b.ics_sequence, b.updated_at
      from app.bookings b
     where b.status in ('confirmed','completed','cancelled') and b.end_at > now() - interval '90 days'
       and (t.staff_id is null or exists (select 1 from app.booking_assignments ba
                                           where ba.booking_id = b.id and ba.staff_id = t.staff_id and ba.status in ('assigned','acknowledged')))
     order by b.start_at;
end $$;
