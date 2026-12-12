-- Capture the full venue address: street line and town (postcode already existed), on enquiries and bookings.
alter table app.enquiries add column if not exists venue_address text check (venue_address is null or length(venue_address) <= 300);
alter table app.enquiries add column if not exists venue_town text check (venue_town is null or length(venue_town) <= 120);
alter table app.bookings  add column if not exists venue_town text check (venue_town is null or length(venue_town) <= 120);

create or replace function app.submit_enquiry(p jsonb) returns jsonb
language plpgsql volatile set search_path = app, pg_temp as $$
declare
  v_existing app.enquiries; v_contact uuid; v_pkg app.packages; v_snapshot jsonb; v_id uuid; v_ref text; v_rcpt text; v_info jsonb;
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
    insert into app.enquiries (public_ref, contact_id, package_id, package_snapshot, event_type, venue_name, venue_address, venue_town, venue_postcode,
      guest_count, guest_count_unknown, preferred_date, date_not_set, preferred_start, message, source, idempotency_key)
    values (v_ref, v_contact, v_pkg.id, v_snapshot, p->>'event_type', p->>'venue_name', nullif(p->>'venue_address',''), nullif(p->>'venue_town',''), nullif(p->>'venue_postcode',''),
      nullif(p->>'guest_count','')::int, coalesce((p->>'guest_count_unknown')::boolean, false),
      nullif(p->>'preferred_date','')::date, coalesce((p->>'date_not_set')::boolean, false),
      nullif(p->>'preferred_start','')::time, coalesce(p->>'message',''), coalesce(p->>'source','website'), p->>'idempotency_key')
    returning id into v_id;
  exception when unique_violation then
    -- concurrent double submit with the same key: return the winner
    select * into v_existing from app.enquiries where idempotency_key = p->>'idempotency_key';
    return jsonb_build_object('ref', v_existing.public_ref, 'duplicate', true);
  end;

  v_info := jsonb_build_object('event_type', p->>'event_type', 'venue_name', p->>'venue_name', 'venue_address', coalesce(p->>'venue_address',''),
    'venue_town', coalesce(p->>'venue_town',''), 'venue_postcode', coalesce(p->>'venue_postcode',''), 'preferred_date', coalesce(p->>'preferred_date',''),
    'preferred_start', coalesce(p->>'preferred_start',''), 'date_not_set', coalesce(p->>'date_not_set','false'), 'guest_count', coalesce(p->>'guest_count',''),
    'package', coalesce(v_pkg.name,''), 'message', left(coalesce(p->>'message',''), 600));
  perform app.log(v_id, null, null, 'enquiry.created', jsonb_build_object('source', coalesce(p->>'source','website')));
  foreach v_rcpt in array app.owner_recipients() loop
    perform app.enqueue('enquiry:' || v_id || ':owner:' || v_rcpt, 'enquiry_owner_alert', v_rcpt, jsonb_build_object('enquiry_id', v_id, 'ref', v_ref, 'name', p->>'name', 'email', p->>'email', 'phone', p->>'phone') || v_info);
  end loop;
  perform app.enqueue('enquiry:' || v_id || ':ack', 'enquiry_acknowledgement', p->>'email',
    jsonb_build_object('enquiry_id', v_id, 'ref', v_ref, 'name', p->>'name') || v_info);
  return jsonb_build_object('ref', v_ref, 'duplicate', false);
end $$;

create or replace function app.create_booking(p_user uuid, p jsonb) returns jsonb
language plpgsql volatile set search_path = app, pg_temp as $$
declare
  m app.staff_members; s app.site_settings; e app.enquiries; v_enq uuid := nullif(p->>'enquiry_id','')::uuid;
  v_contact uuid; v_res uuid; v_status text := coalesce(p->>'status','tentative');
  v_start timestamptz := (p->>'start_at')::timestamptz; v_end timestamptz := (p->>'end_at')::timestamptz;
  v_setup int; v_tear int; v_travel int; v_from timestamptz; v_until timestamptz; v_id uuid; v_ref text; v_hold timestamptz;
  v_pkg app.packages; v_snapshot jsonb; v_event text; v_venue text; v_addr text; v_town text; v_pc text; v_guests int; v_quote int;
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
    v_venue := e.venue_name; v_addr := e.venue_address; v_town := e.venue_town; v_pc := e.venue_postcode; v_guests := e.guest_count; v_quote := e.quote_pence;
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
  v_addr := coalesce(nullif(p->>'venue_address',''), v_addr);
  v_town := coalesce(nullif(p->>'venue_town',''), v_town);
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
      venue_town, venue_postcode, guest_count, package_id, package_snapshot, quote_pence, hold_expires_at, staff_instructions, created_by)
    values (v_ref, v_enq, v_contact, v_res, v_status, v_event, v_start, v_end, v_setup, v_tear, v_travel, v_from, v_until,
      nullif(p->>'arrival_at','')::timestamptz, v_venue, v_addr, v_town, v_pc, v_guests, v_pkg.id, v_snapshot,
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
    venue_town = case when p ? 'venue_town' then nullif(p->>'venue_town','') else venue_town end,
    venue_postcode = case when p ? 'venue_postcode' then nullif(p->>'venue_postcode','') else venue_postcode end,
    guest_count = case when p ? 'guest_count' then nullif(p->>'guest_count','')::int else guest_count end,
    quote_pence = case when p ? 'quote_pence' then nullif(p->>'quote_pence','')::int else quote_pence end,
    payment_status = coalesce(p->>'payment_status', payment_status),
    staff_instructions = coalesce(p->>'staff_instructions', staff_instructions),
    arrival_at = case when p ? 'arrival_at' then nullif(p->>'arrival_at','')::timestamptz else arrival_at end,
    version = version + 1, updated_at = now(),
    ics_sequence = ics_sequence + case when (p ? 'venue_name' or p ? 'venue_address' or p ? 'venue_town' or p ? 'venue_postcode' or p ? 'arrival_at') then 1 else 0 end
  where id = p_id;
  perform app.log(b.enquiry_id, p_id, m.id, 'booking.updated', jsonb_build_object('fields', (select jsonb_agg(k) from jsonb_object_keys(p) k)));
end $$;

-- Event staff see where to go, including the town.
create or replace view app.staff_events with (security_invoker = false) as
select b.id as booking_id, b.public_ref, b.status, b.event_type, b.start_at, b.end_at, b.arrival_at,
       b.venue_name, b.venue_address, b.venue_postcode, b.guest_count, b.staff_instructions,
       ba.role_on_event, ba.status as assignment_status, b.venue_town
  from app.bookings b
  join app.booking_assignments ba on ba.booking_id = b.id
  join app.staff_members sm on sm.id = ba.staff_id
 where sm.id = app.current_member() and sm.role in ('event_staff','manager','owner')
   and ba.status in ('assigned','acknowledged')
   and (b.status in ('confirmed','completed') or (b.status = 'cancelled' and b.cancelled_at > now() - interval '14 days'));

-- Calendar feeds (when the owner allows venues) carry the full address as the location.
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
           case when s.feed_include_venue then concat_ws(', ', b.venue_name, b.venue_address, b.venue_town, b.venue_postcode) end, b.ics_sequence, b.updated_at
      from app.bookings b
     where b.status in ('confirmed','completed','cancelled') and b.end_at > now() - interval '90 days'
       and (t.staff_id is null or exists (select 1 from app.booking_assignments ba
                                           where ba.booking_id = b.id and ba.staff_id = t.staff_id and ba.status in ('assigned','acknowledged')))
     order by b.start_at;
end $$;
