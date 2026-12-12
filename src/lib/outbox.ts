import 'server-only';
import { pool } from './db';
import { EVENT_TYPES, fDate, fTime, venueParts } from './format';
import { renderHtml, siteBase, type Feature, type Mail } from './email-template';
import { SITE } from './site';

export type Transport = { name: string; configured: boolean; send(to: string, subject: string, text: string, html?: string): Promise<void> };

export function getTransport(): Transport {
  const mode = process.env.MAIL_TRANSPORT ?? 'none';
  if (mode === 'test-failing') return { name: 'test-failing', configured: true, send: async () => { throw new Error('simulated provider outage'); } };
  if (mode === 'resend' && process.env.RESEND_API_KEY && process.env.MAIL_FROM) {
    return {
      name: 'resend', configured: true,
      async send(to, subject, text, html) {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST', headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ from: process.env.MAIL_FROM, to, subject, text, ...(html ? { html } : {}) }),
        });
        if (!res.ok) throw new Error(`Resend responded ${res.status}`);
      },
    };
  }
  return { name: 'none', configured: false, send: async () => { throw new Error('not configured'); } };
}

type Q = { query: (sql: string, args?: unknown[]) => Promise<{ rows: Record<string, any>[] }> };   // eslint-disable-line @typescript-eslint/no-explicit-any
const evType = (t?: string) => (t && t in EVENT_TYPES ? EVENT_TYPES[t as keyof typeof EVENT_TYPES] : 'Event');
const firstName = (n?: string) => (n ?? '').trim().split(/\s+/)[0] || 'there';
const lines = (rows: Array<[string, string | string[]]>) => rows.filter(([, v]) => (Array.isArray(v) ? v.length : v)).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join('\n');
const when = (p: Record<string, string>) => p.date_not_set === 'true' || !p.preferred_date ? 'Not decided yet' : `${fDate(`${p.preferred_date}T12:00:00Z`)}${p.preferred_start ? `, from ${p.preferred_start.slice(0, 5)}` : ''}`;
const venueOf = (p: Record<string, string | null>) => venueParts({ venue_name: p.venue_name, venue_address: p.venue_address, venue_town: p.venue_town, venue_postcode: p.venue_postcode });

const dp = (d: Date | string) => {
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', ...o }).format(new Date(d));
  return { day: f({ day: 'numeric' }), monthYear: f({ month: 'short', year: 'numeric' }).toUpperCase(), weekday: f({ weekday: 'long' }) };
};
const enquiryFeature = (p: Record<string, string>): Feature => {
  const known = p.date_not_set !== 'true' && !!p.preferred_date;
  const d = known ? dp(`${p.preferred_date}T12:00:00Z`) : { day: 'TBC', monthYear: 'DATE NOT SET', weekday: 'To be agreed' };
  return { ...d, heading: evType(p.event_type), lines: [...(known && p.preferred_start ? [`From ${p.preferred_start.slice(0, 5)}`] : []), ...venueOf(p)] };
};
const bookingFeature = (b: Record<string, any>): Feature => ({ ...dp(b.start_at), heading: evType(b.event_type), lines: [`${fTime(b.start_at)} to ${fTime(b.end_at)}${b.arrival_at ? `, crew arrive ${fTime(b.arrival_at)}` : ''}`, ...venueOf(b)] });   // eslint-disable-line @typescript-eslint/no-explicit-any

async function bookingInfo(c: Q, id?: string) {
  if (!id) return null;
  return (await c.query(`select public_ref, event_type, start_at, end_at, arrival_at, venue_name, venue_address, venue_town, venue_postcode, staff_instructions from app.bookings where id = $1`, [id])).rows[0] ?? null;
}

/** Builds the subject, plain text and HTML for one outbox job. Staff mail never carries customer identity or money. */
async function render(c: Q, kind: string, p: Record<string, string>): Promise<{ subject: string; text: string; html: string }> {
  const base = siteBase();
  /** The management portal may live on its own hostname (MANAGE_HOST); links to it use that. */
  const pbase = process.env.MANAGE_HOST ? `https://${process.env.MANAGE_HOST}` : base;
  const done = (subject: string, m: Mail) => ({ subject, text: m.text, html: renderHtml(m) });
  switch (kind) {
    case 'enquiry_acknowledgement': {
      const rows: Array<[string, string | string[]]> = [['Reference', p.ref], ['Guests', p.guest_count || 'Not sure yet'], ['Package', p.package || '']];
      const full: Array<[string, string | string[]]> = [['Reference', p.ref], ['Event', evType(p.event_type)], ['Date', when(p)], ['Venue', venueOf(p)], ['Guests', p.guest_count || 'Not sure yet'], ['Package', p.package || '']];
      const steps = ['We check the booth is free on your date.', 'We reply by email to talk through the details and answer any questions.', 'Once everything is agreed, we confirm your booking in writing.'];
      return done(`We've got your enquiry (${p.ref})`, {
        preheader: 'Your enquiry is with us. This is not a confirmed booking yet.', kicker: 'Enquiry received',
        title: `Thanks ${firstName(p.name)}. We've got your enquiry.`,
        intro: ['Here is what you sent us. If anything is wrong, just reply to this email and we will fix it.'],
        feature: enquiryFeature(p), rows, notice: 'This is an enquiry, not a confirmed booking yet.',
        steps: { title: 'What happens next', steps }, button: { label: 'Reply with any changes', url: `mailto:${SITE.email}?subject=${encodeURIComponent(`Enquiry ${p.ref}`)}` }, outro: ['We confirm your booking separately, in writing, once the details are agreed.'],
        text: `Hi ${firstName(p.name)},\n\nThanks for your enquiry. Here is what you sent us:\n\n${lines(full)}\n\nThis is an enquiry, not a confirmed booking. We will check availability, reply to talk through the details, and confirm separately once everything is agreed.\n\nQuestions? Email ${SITE.email}\n\n${SITE.name}`,
      });
    }
    case 'enquiry_owner_alert': {
      const rows: Array<[string, string | string[]]> = [['Name', p.name ?? ''], ['Email', p.email ?? ''], ['Phone', p.phone ?? ''], ['Guests', p.guest_count || 'Not sure yet'], ['Package', p.package || ''], ['Reference', p.ref]];
      const full: Array<[string, string | string[]]> = [['Reference', p.ref], ['Name', p.name ?? ''], ['Email', p.email ?? ''], ['Phone', p.phone ?? ''], ['Event', evType(p.event_type)], ['Date', when(p)], ['Venue', venueOf(p)], ['Guests', p.guest_count || 'Not sure yet'], ['Package', p.package || '']];
      const url = pbase ? `${pbase}/admin/enquiries/${p.enquiry_id}` : '';
      return done(`New enquiry: ${evType(p.event_type)}, ${when(p)}`, {
        preheader: `${p.name ?? 'Someone'} enquired about a ${evType(p.event_type).toLowerCase()}.`,
        kicker: 'New enquiry', title: `${p.name ?? 'Someone'} would like a quote`, feature: enquiryFeature(p), rows, quote: p.message ? { label: 'Their message', text: p.message } : undefined,
        button: url ? { label: 'Open enquiry', url } : undefined,
        text: `New enquiry ${p.ref}\n\n${lines(full)}${p.message ? `\n\nTheir message:\n${p.message}` : ''}${url ? `\n\nOpen it: ${url}` : ''}`,
      });
    }
    case 'booking_confirmed_owner': {
      const b = await bookingInfo(c, p.booking_id);
      const rows: Array<[string, string | string[]]> = b ? [['Reference', b.public_ref], ['Event', evType(b.event_type)], ['Date', fDate(b.start_at)], ['Time', `${fTime(b.start_at)} to ${fTime(b.end_at)}`], ['Venue', venueOf(b)]] : [['Reference', p.ref]];
      const url = pbase && p.booking_id ? `${pbase}/admin/bookings/${p.booking_id}` : '';
      return done(`Booking ${p.ref} confirmed`, { preheader: `Booking ${p.ref} is now confirmed in the calendar.`, kicker: 'Booking confirmed', title: `Booking ${p.ref} is confirmed`, feature: b ? bookingFeature(b) : undefined, rows: [['Reference', p.ref]], button: url ? { label: 'Open booking', url } : undefined,
        text: `Booking ${p.ref} is now confirmed in the calendar.\n\n${lines(rows)}${url ? `\n\nOpen it: ${url}` : ''}` });
    }
    case 'assignment_staff': case 'booking_rescheduled_staff': case 'booking_cancelled_staff': {
      const b = await bookingInfo(c, p.booking_id);
      const rows: Array<[string, string | string[]]> = b ? [['Reference', b.public_ref], ['Event', evType(b.event_type)], ['Date', fDate(b.start_at)], ['Time', `${fTime(b.start_at)} to ${fTime(b.end_at)}`], ['Arrive by', b.arrival_at ? fTime(b.arrival_at) : ''], ['Venue', venueOf(b)]] : [['Reference', p.ref]];
      const url = base && p.booking_id ? `${pbase}/staff/events/${p.booking_id}` : '';
      const cfg = kind === 'assignment_staff'
        ? { subject: `You have been assigned to ${p.ref}`, title: 'You have been assigned to an event', intro: 'Please open the event and confirm whether you can do it.', btn: 'Open event' }
        : kind === 'booking_rescheduled_staff'
          ? { subject: `Event ${p.ref} was rescheduled`, title: 'An event has new timings', intro: 'The details below replace the earlier ones.', btn: 'Open event' }
          : { subject: `Event ${p.ref} was cancelled`, title: 'An event was cancelled', intro: 'You no longer need to attend this event.', btn: 'Open workspace' };
      return done(cfg.subject, { preheader: cfg.intro, kicker: kind === 'booking_cancelled_staff' ? 'Cancelled' : kind === 'booking_rescheduled_staff' ? 'Updated' : 'New assignment', title: cfg.title, intro: [cfg.intro], feature: b ? bookingFeature(b) : undefined, rows: [['Reference', p.ref]], button: url ? { label: cfg.btn, url } : undefined,
        text: `${cfg.title}\n\n${cfg.intro}\n\n${lines(rows)}${url ? `\n\nOpen it: ${url}` : ''}` });
    }
    default: return done('Notification', { preheader: kind, title: 'Notification', intro: [kind], text: kind });
  }
}

/** Claims due jobs with SKIP LOCKED (safe across concurrent workers), sends, records success or backoff. Failures never touch bookings. */
export async function processOutbox(limit = 20) {
  const t = getTransport();
  if (!t.configured) return { transport: t.name, processed: 0, sent: 0, failed: 0, note: 'Mail transport not configured; jobs remain pending.' };
  const c = await pool.connect();
  let sent = 0, failed = 0;
  try {
    await c.query('begin');
    const jobs = (await c.query(
      `select * from app.notification_outbox where state in ('pending','failed') and next_attempt_at <= now()
        order by created_at limit $1 for update skip locked`, [limit])).rows;
    for (const j of jobs) {
      try {
        const { subject, text, html } = await render(c, j.kind, j.payload);
        await t.send(j.recipient, subject, text, html);
        await c.query(`update app.notification_outbox set state='sent', sent_at=now(), attempts=attempts+1, last_error=null where id=$1`, [j.id]); sent++;
      } catch (e) {
        const attempts = j.attempts + 1;
        const dead = attempts >= 6;
        await c.query(
          `update app.notification_outbox set state=$2, attempts=$3, last_error=$4, next_attempt_at = now() + ($5 || ' minutes')::interval where id=$1`,
          [j.id, dead ? 'dead' : 'failed', attempts, String((e as Error).message).slice(0, 300), String(Math.min(2 ** attempts, 360))]); failed++;
      }
    }
    await c.query('commit');
    return { transport: t.name, processed: jobs.length, sent, failed, note: '' };
  } catch (e) { await c.query('rollback').catch(() => {}); throw e; } finally { c.release(); }
}
