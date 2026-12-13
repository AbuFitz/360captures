import type { DayHours } from './hours';
import 'server-only';
import type pg from 'pg';

type C = Pick<pg.PoolClient, 'query'>;
/** pg forbids overlapping queries on one client; this runs them strictly in order while keeping Promise.all call sites readable. */
function serial(c: C): C {
  let last: Promise<unknown> = Promise.resolve();
  return { query: ((t: any, p?: any) => { const r = last.then(() => (c.query as any)(t, p)); last = r.catch(() => {}); return r; }) as C['query'] };
}
export async function dashboard(c0: C) {
  const c = serial(c0);
  const [newEnq, upcoming, tentative, outbox, activity] = await Promise.all([
    c.query(`select count(*)::int n from app.enquiries where status = 'new'`),
    c.query(`select b.id, b.public_ref, b.start_at, b.venue_name, b.event_type, ct.name from app.bookings b join app.contacts ct on ct.id=b.contact_id where b.status='confirmed' and b.end_at > now() order by b.start_at limit 6`),
    c.query(`select b.id, b.public_ref, b.start_at, b.hold_expires_at, ct.name from app.bookings b join app.contacts ct on ct.id=b.contact_id where b.status='tentative' order by b.hold_expires_at limit 5`),
    c.query(`select state, count(*)::int n from app.notification_outbox where state <> 'sent' group by state`),
    c.query(`select a.created_at, a.action, a.enquiry_id, a.booking_id, s.display_name from app.activity a left join app.staff_members s on s.id=a.actor_id order by a.id desc limit 8`),
  ]);
  const recent = await c.query(`select e.id, e.public_ref, e.created_at, e.event_type, e.preferred_date, ct.name from app.enquiries e join app.contacts ct on ct.id=e.contact_id where e.status='new' order by e.created_at desc limit 5`);
  const nocrew = await c.query(`select b.id, b.public_ref, b.start_at, ct.name from app.bookings b join app.contacts ct on ct.id=b.contact_id where b.status='confirmed' and b.start_at > now() and b.start_at < now() + interval '21 days' and not exists (select 1 from app.booking_assignments ba where ba.booking_id=b.id and ba.status in ('assigned','acknowledged')) order by b.start_at limit 5`);
  return { nocrew: nocrew.rows, newCount: newEnq.rows[0].n, upcoming: upcoming.rows, tentative: tentative.rows, outbox: outbox.rows, activity: activity.rows, recent: recent.rows };
}
export async function listEnquiries(c0: C, f: { q?: string; status?: string; from?: string; to?: string }) {
  const c = serial(c0);
  const w: string[] = []; const a: unknown[] = [];
  if (f.q) { a.push(`%${f.q.toLowerCase()}%`); w.push(`(lower(ct.name) like $${a.length} or lower(ct.email) like $${a.length} or lower(e.public_ref) like $${a.length} or lower(e.venue_name) like $${a.length})`); }
  if (f.status) { a.push(f.status); w.push(`e.status = $${a.length}`); }
  if (f.from) { a.push(f.from); w.push(`e.created_at >= $${a.length}::date`); }
  if (f.to) { a.push(f.to); w.push(`e.created_at < $${a.length}::date + 1`); }
  return (await c.query(`select e.id, e.public_ref, e.status, e.event_type, e.venue_name, e.guest_count, e.guest_count_unknown, e.preferred_date, e.date_not_set, e.created_at,
      e.package_snapshot->>'name' as package_name, ct.name, ct.email from app.enquiries e join app.contacts ct on ct.id=e.contact_id
      ${w.length ? 'where ' + w.join(' and ') : ''} order by e.created_at desc limit 200`, a)).rows;
}
export async function getEnquiry(c0: C, id: string) {
  const c = serial(c0);
  const e = (await c.query(`select e.*, ct.name, ct.email, ct.phone, s.display_name as assignee_name from app.enquiries e join app.contacts ct on ct.id=e.contact_id left join app.staff_members s on s.id=e.assigned_to where e.id=$1`, [id])).rows[0];
  if (!e) return null;
  const [notes, activity, booking, dupes, managers] = await Promise.all([
    c.query(`select n.*, s.display_name from app.notes n join app.staff_members s on s.id=n.author_id where n.enquiry_id=$1 order by n.created_at desc`, [id]),
    c.query(`select a.*, s.display_name from app.activity a left join app.staff_members s on s.id=a.actor_id where a.enquiry_id=$1 order by a.id desc`, [id]),
    c.query(`select id, public_ref, status, start_at from app.bookings where enquiry_id=$1 and status in ('tentative','confirmed','completed')`, [id]),
    c.query(`select e2.id, e2.public_ref, e2.created_at from app.enquiries e2 join app.contacts c2 on c2.id=e2.contact_id where e2.id<>$1 and (lower(c2.email)=lower($2) or regexp_replace(c2.phone,'\\D','','g')=regexp_replace($3,'\\D','','g')) order by e2.created_at desc limit 5`, [id, e.email, e.phone]),
    c.query(`select id, display_name from app.staff_members where active and role in ('owner','manager') order by display_name`),
  ]);
  return { e, notes: notes.rows, activity: activity.rows, booking: booking.rows[0] ?? null, dupes: dupes.rows, managers: managers.rows };
}
export async function listBookings(c0: C, scope: 'upcoming' | 'past' | 'all', q?: string) {
  const c = serial(c0);
  const base = scope === 'upcoming' ? `b.end_at >= now() and b.status in ('tentative','confirmed')` : scope === 'past' ? `(b.end_at < now() or b.status in ('completed','cancelled','expired'))` : 'true';
  const a: unknown[] = []; let extra = '';
  if (q) { a.push(`%${q.toLowerCase()}%`); extra = ` and (lower(ct.name) like $1 or lower(b.public_ref) like $1 or lower(b.venue_name) like $1 or lower(ct.email) like $1)`; }
  const w = `where ${base}${extra}`;
  return (await c.query(`select b.id, b.public_ref, b.status, b.start_at, b.end_at, b.venue_name, b.guest_count, b.quote_pence, b.hold_expires_at, b.package_snapshot->>'name' as package_name, ct.name,
      (select count(*)::int from app.booking_assignments ba where ba.booking_id=b.id and ba.status in ('assigned','acknowledged')) as crew
      from app.bookings b join app.contacts ct on ct.id=b.contact_id ${w} order by b.start_at ${scope === 'past' ? 'desc' : 'asc'} limit 300`, a)).rows;
}
export async function getBooking(c0: C, id: string) {
  const c = serial(c0);
  const b = (await c.query(`select b.*, ct.name, ct.email, ct.phone, r.name as resource_name, e.public_ref as enquiry_ref from app.bookings b join app.contacts ct on ct.id=b.contact_id join app.resources r on r.id=b.resource_id left join app.enquiries e on e.id=b.enquiry_id where b.id=$1`, [id])).rows[0];
  if (!b) return null;
  const [crew, tasks, notes, activity, staff] = await Promise.all([
    c.query(`select ba.*, s.display_name, s.email from app.booking_assignments ba join app.staff_members s on s.id=ba.staff_id where ba.booking_id=$1 and ba.status<>'removed' order by s.display_name`, [id]),
    c.query(`select * from app.event_tasks where booking_id=$1 order by sort_order`, [id]),
    c.query(`select n.*, s.display_name from app.notes n join app.staff_members s on s.id=n.author_id where n.booking_id=$1 order by n.created_at desc`, [id]),
    c.query(`select a.*, s.display_name from app.activity a left join app.staff_members s on s.id=a.actor_id where a.booking_id=$1 order by a.id desc`, [id]),
    c.query(`select id, display_name, role from app.staff_members where active and role in ('owner','manager','event_staff') order by display_name`),
  ]);
  return { b, crew: crew.rows, tasks: tasks.rows, notes: notes.rows, activity: activity.rows, staff: staff.rows };
}
export async function calendarItems(c0: C) {
  const c = serial(c0);
  const bookings = (await c.query(`select b.id, b.public_ref, b.status, b.start_at, b.end_at, b.reserved_from, b.reserved_until, b.venue_name, b.venue_postcode, b.event_type, b.guest_count, ct.name, ct.phone,
      (select string_agg(s.display_name, ', ') from app.booking_assignments ba join app.staff_members s on s.id=ba.staff_id where ba.booking_id=b.id and ba.status in ('assigned','acknowledged')) as crew
      from app.bookings b join app.contacts ct on ct.id=b.contact_id where b.status in ('tentative','confirmed','completed') and b.end_at > now() - interval '120 days'`)).rows;
  const blocks = (await c.query(`select id, kind, reserved_from, reserved_until, private_note from app.resource_reservations where kind<>'booking' and released_at is null and reserved_until > now() - interval '120 days'`)).rows;
  const leave = (await c.query(`select cc.id, cc.kind, cc.reserved_from, cc.reserved_until, s.display_name from app.crew_commitments cc join app.staff_members s on s.id=cc.staff_id where cc.kind in ('leave','unavailable') and cc.released_at is null and cc.reserved_until > now() - interval '120 days'`)).rows;
  return { bookings, blocks, leave };
}
export async function listCustomers(c0: C, q?: string) {
  const c = serial(c0);
  const a: unknown[] = []; let w = '';
  if (q) { a.push(`%${q.toLowerCase()}%`); w = `where lower(ct.name) like $1 or lower(ct.email) like $1 or ct.phone like $1`; }
  return (await c.query(`select ct.id, ct.name, ct.email, ct.phone, ct.created_at,
      (select count(*)::int from app.enquiries e where e.contact_id=ct.id) as enquiries, (select count(*)::int from app.bookings b where b.contact_id=ct.id and b.status in ('confirmed','completed')) as bookings,
      (select count(*)::int from app.contacts c2 where lower(c2.email)=lower(ct.email) and c2.id<>ct.id) as dupes
      from app.contacts ct ${w} order by ct.created_at desc limit 300`, a)).rows;
}
export async function listPackages(c0: C) {
  const c = serial(c0); return (await c.query(`select * from app.packages order by archived, sort_order, duration_minutes`)).rows; }
export async function teamData(c0: C) {
  const c = serial(c0);
  const [members, invites, feeds] = await Promise.all([
    c.query(`select id, display_name, email, role, active, viewer_scope, revoked_at, created_at from app.staff_members order by active desc, role, display_name`),
    c.query(`select id, email, role, expires_at, accepted_at, revoked_at from app.staff_invites order by created_at desc limit 20`),
    c.query(`select f.id, f.scope, f.label, f.created_at, f.last_used_at, f.revoked_at, s.display_name from app.feed_tokens f left join app.staff_members s on s.id=f.staff_id order by f.created_at desc limit 20`),
  ]);
  return { members: members.rows, invites: invites.rows, feeds: feeds.rows };
}
export const hoursSql = `select is_open, to_char(opens,'HH24:MI') as opens, to_char(closes,'HH24:MI') as closes from app.business_hours order by weekday`;
export async function settingsData(c0: C) {
  const c = serial(c0);
  const [s, res, blocks, outbox, conns, hrs] = await Promise.all([
    c.query(`select * from app.site_settings`), c.query(`select * from app.resources order by name`),
    c.query(`select r.id, r.kind, r.reserved_from, r.reserved_until, r.private_note from app.resource_reservations r where r.kind<>'booking' and r.released_at is null and r.reserved_until > now() order by r.reserved_from`),
    c.query(`select id, kind, recipient, state, attempts, last_error, created_at, next_attempt_at from app.notification_outbox order by created_at desc limit 25`),
    c.query(`select * from app.calendar_connections order by created_at`),
    c.query(hoursSql),
  ]);
  return { settings: s.rows[0], resources: res.rows, blocks: blocks.rows, outbox: outbox.rows, connections: conns.rows, hours: hrs.rows as DayHours[] };
}

/** One customer with everything linked to them: enquiries, bookings, and other records that share the email. */
export async function getCustomer(c0: C, id: string) {
  const c = serial(c0);
  const ct = (await c.query(`select id, name, email, phone, created_at from app.contacts where id=$1`, [id])).rows[0];
  if (!ct) return null;
  const enquiries = (await c.query(`select id, public_ref, status, event_type, preferred_date, date_not_set, venue_name, venue_town, created_at from app.enquiries where contact_id=$1 order by created_at desc`, [id])).rows;
  const bookings = (await c.query(`select id, public_ref, status, event_type, start_at, end_at, venue_name, venue_town, quote_pence from app.bookings where contact_id=$1 order by start_at desc`, [id])).rows;
  const same = (await c.query(`select id, name, phone, created_at from app.contacts where lower(email)=lower($1) and id<>$2 order by created_at`, [ct.email, id])).rows;
  return { ct, enquiries, bookings, same };
}
