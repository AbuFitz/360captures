// LOCAL ONLY demo data for visual/functional QA: fictional people and events across every part of the portal.
// Refuses any database that is not on localhost, so it can never put made-up customers into the live system.
// Usage: node scripts/demo-seed.mjs [postgres url]   (default: the e2e portal database)
import pg from 'pg';
import crypto from 'node:crypto';
const url = process.argv[2] || 'postgres://postgres@localhost:54329/captures_e2e_portal';
if (!/localhost|127\.0\.0\.1/.test(url)) throw new Error('demo seed refuses non-local databases');
const c = new pg.Client({ connectionString: url }); await c.connect();
const hash = (pw) => { const s = crypto.randomBytes(16); return `scrypt$${s.toString('hex')}$${crypto.scryptSync(pw, s, 64).toString('hex')}`; };
const person = async (email, name, role) => { const id = crypto.randomUUID();
  await c.query(`insert into app.credentials (user_id,email,password_hash) values ($1,$2,$3)`, [id, email, hash('demo-password-1')]);
  if (role === 'owner') await c.query(`select app.bootstrap_owner($1,$2,$3)`, [id, email, name]);
  else await c.query(`insert into app.staff_members (user_id,email,display_name,role) values ($1,$2,$3,$4)`, [id, email, name, role]);
  return id; };
const owner = await person('demo-owner@example.test', 'Test owner', 'owner');
await person('demo-manager@example.test', 'Maya Patel', 'manager');
await person('demo-crew1@example.test', 'Jordan Reeves', 'event_staff');
await person('demo-crew2@example.test', 'Priya Shah', 'event_staff');
await person('demo-crew3@example.test', 'Callum Doyle', 'event_staff');
const member = async (email) => (await c.query(`select id from app.staff_members where email=$1`, [email])).rows[0].id;
const crew = [await member('demo-crew1@example.test'), await member('demo-crew2@example.test'), await member('demo-crew3@example.test')];

// opening hours (confirmed) and a couple of published prices
const hrs = [['09:00', '17:00', true], ['09:00', '17:00', true], ['09:00', '17:00', true], ['09:00', '17:00', true], ['09:00', '19:00', true], ['10:00', '23:00', true], ['10:00', '20:00', false]];
for (const [i, [o, cl, open]] of hrs.entries()) await c.query(`update app.business_hours set opens=$2, closes=$3, is_open=$4 where weekday=$1`, [i, o, cl, open]);
await c.query(`update app.site_settings set hours_confirmed=true`);
for (const [h, p, l] of [[2, 18000, 22000], [3, 23000, 28000], [4, 28000, 34000], [6, 38000, 46000]]) await c.query(`select app.save_hire_option($1,$2,$3,$4,true,$2)`, [owner, h, p, l]).catch(() => {});

const res = (await c.query(`select id from app.resources limit 1`)).rows[0]?.id;
const day = (d) => { const x = new Date(); x.setDate(x.getDate() + d); return x; };
const ymd = (d) => day(d).toISOString().slice(0, 10);
const at = (d, h, m = 0) => { const x = day(d); x.setHours(h, m, 0, 0); return x.toISOString(); };
const NAMES = ['Sophie Bennett', 'Daniel Okafor', 'Amelia Clarke', 'Marcus Webb', 'Hannah Lewis', 'Tom Hargreaves', 'Aisha Rahman', 'Ben Fitzgerald', 'Chloe Morgan', 'Raj Mehta', 'Lucy Anderson', 'Oliver Grant', 'Emma Walsh', 'Jack Turner', 'Zara Ahmed', 'Sam Holloway', 'Isla Murray', 'Noah Stevens', 'Grace Kelly', 'Harry Cooper', 'Freya Dixon', 'Leo Pearce', 'Megan Foster', 'Arjun Nair'];
const TYPES = ['wedding', 'corporate', 'private', 'wedding', 'private', 'other'];
const VENUES = [['The Grove', 'WD3 4EH', 'Watford'], ['Hilton Watford', 'WD18 8YZ', 'Watford'], ['The Old Barn', 'AL3 6QT', 'St Albans'], ['Elstree Studios Suite', 'WD6 1JG', 'Borehamwood'], ['Bushey Hall Golf Club', 'WD23 2EP', 'Bushey'], ['Rickmansworth Park Hall', 'WD3 1HP', 'Rickmansworth'], ['The Pavilion', 'HA1 1BQ', 'Harrow'], ['Luton Hoo Marquee', 'LU1 3TQ', 'Luton']];
const GUESTS = [40, 60, 80, 100, 120, 150, 200, 250];
const enq = async (i, d) => { const v = VENUES[i % VENUES.length]; const name = NAMES[i % NAMES.length];
  return (await c.query(`select app.submit_enquiry($1::jsonb) r`, [JSON.stringify({ idempotency_key: crypto.randomUUID(), name, email: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.test`, phone: `07700 90${String(1000 + i * 37).slice(-4)}`, event_type: TYPES[i % TYPES.length], preferred_date: d == null ? null : ymd(d), date_not_set: d == null, preferred_start: '14:00', guest_count: GUESTS[i % GUESTS.length], venue_name: v[0], venue_address: `${10 + i} High Street`, venue_town: v[2], venue_postcode: v[1], message: ['Looking for something fun for the dance floor.', 'Would love props and a custom overlay with our names.', 'Is a 4 hour hire enough for a reception?', ''][i % 4] })])).rows[0].r; };
const latest = async () => (await c.query(`select id, version from app.enquiries order by created_at desc limit 1`)).rows[0];

// enquiries: 14 open (some old), 4 contacted/awaiting, 2 declined
const open = [3, 5, 9, 12, 18, 25, 33, 41, 52, 66, 80, 95, 110, null];
for (const [i, d] of open.entries()) { await enq(i, d); }
const states = ['contacted', 'contacted', 'awaiting_confirmation', 'awaiting_confirmation', 'declined', 'closed'];
for (const [k, st] of states.entries()) { await enq(20 + k, 20 + k * 11); const e = await latest(); await c.query(`select app.set_enquiry_status($1,$2,$3,$4)`, [owner, e.id, st, e.version]); }
await c.query(`update app.enquiries set created_at = now() - (random() * interval '9 days') where status = 'new'`);
await c.query(`update app.enquiries set created_at = now() - interval '2 days 3 hours' where public_ref = (select public_ref from app.enquiries where status='new' order by created_at limit 1)`);
const first = (await c.query(`select id from app.enquiries where status='new' order by created_at desc limit 1`)).rows[0].id;
await c.query(`select app.add_note($1,$2,null,'Rang back, wants a custom gold overlay. Sending a quote.')`, [owner, first]);

// bookings: upcoming confirmed/tentative, converted from enquiries, plus past completed and a cancelled one
const contacts = (await c.query(`select id from app.contacts order by created_at`)).rows.map((r) => r.id);
let n = 0;
const mk = async (d, h, hours, status, enquiry = null) => { const v = VENUES[n % VENUES.length]; const t = TYPES[n % TYPES.length];
  try { const r = (await c.query(`select app.create_booking($1,$2::jsonb) r`, [owner, JSON.stringify({ enquiry_id: enquiry, contact_id: contacts[n % contacts.length], resource_id: res, status, event_type: t, start_at: at(d, h), end_at: at(d, h + hours), venue_name: v[0], venue_address: `${3 + n} Station Road`, venue_town: v[2], venue_postcode: v[1], quote_pence: [28000, 34000, 46000, 23000][n % 4], staff_instructions: 'Arrive 60 minutes early for setup. Ask for the venue manager at reception.' })])).rows[0].r; n++; return r; }
  catch (e) { console.log('skip booking', d, status, e.message.slice(0, 80)); n++; return null; } };
const up = [[4, 18, 5, 'confirmed'], [7, 14, 4, 'confirmed'], [8, 19, 5, 'tentative'], [13, 13, 4, 'confirmed'], [16, 17, 6, 'tentative'], [22, 15, 4, 'confirmed'], [27, 18, 5, 'confirmed'], [34, 14, 4, 'tentative'], [41, 12, 6, 'confirmed'], [55, 16, 5, 'confirmed']];
const made = []; for (const [d, h, hr, st] of up) made.push(await mk(d, h, hr, st));
for (const [d, h, hr] of [[-3, 14, 4], [-9, 18, 5], [-16, 13, 4], [-24, 17, 6], [-33, 14, 4], [-47, 19, 5]]) { const b = await mk(d, h, hr, 'confirmed'); if (b) await c.query(`select app.complete_booking($1,$2,$3)`, [owner, b.id, b.version ?? 1]).catch((e) => console.log('complete', e.message.slice(0, 60))); }
const cx = await mk(19, 16, 4, 'confirmed'); if (cx) await c.query(`select app.cancel_booking($1,$2,'Customer changed the date',$3)`, [owner, cx.id, cx.version ?? 1]).catch((e) => console.log('cancel', e.message.slice(0, 60)));

// crew, tasks, availability blocks
for (const [k, b] of made.filter(Boolean).entries()) { if (k % 3 !== 2) await c.query(`select app.assign_staff($1,$2,$3,$4)`, [owner, b.id, crew[k % 3], ['operator', 'photographer', 'host'][k % 3]]).catch((e) => console.log('assign', e.message.slice(0, 60)));
  if (k < 6) for (const t of ['Charge the booth batteries', 'Pack props box', 'Confirm venue load-in time']) await c.query(`select app.add_task($1,$2,$3,$4)`, [owner, b.id, t, k % 2 === 0]).catch(() => {}); }
await c.query(`select app.create_resource_block($1,$2,$3,$4,'maintenance','Annual service of the camera arm')`, [owner, res, at(30, 9), at(30, 17)]).catch((e) => console.log('block', e.message.slice(0, 60)));
await c.query(`select app.create_resource_block($1,$2,$3,$4,'blackout','Family holiday')`, [owner, res, at(70, 0), at(77, 0)]).catch((e) => console.log('block', e.message.slice(0, 60)));
const counts = (await c.query(`select (select count(*) from app.enquiries) enq, (select count(*) from app.bookings) bk, (select count(*) from app.contacts) cu, (select count(*) from app.staff_members) staff`)).rows[0];
console.log('seeded', JSON.stringify(counts), '· sign in: demo-owner@example.test / demo-password-1 (manager and crew accounts use the same password)');
await c.end();
