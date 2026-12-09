import 'server-only';
import { pool } from './db';

export type Transport = { name: string; configured: boolean; send(to: string, subject: string, text: string): Promise<void> };

export function getTransport(): Transport {
  const mode = process.env.MAIL_TRANSPORT ?? 'none';
  if (mode === 'test-failing') return { name: 'test-failing', configured: true, send: async () => { throw new Error('simulated provider outage'); } };
  if (mode === 'resend' && process.env.RESEND_API_KEY && process.env.MAIL_FROM) {
    return {
      name: 'resend', configured: true,
      async send(to, subject, text) {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST', headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ from: process.env.MAIL_FROM, to, subject, text }),
        });
        if (!res.ok) throw new Error(`Resend responded ${res.status}`);
      },
    };
  }
  return { name: 'none', configured: false, send: async () => { throw new Error('not configured'); } };
}

function render(kind: string, p: Record<string, string>): { subject: string; text: string } {
  switch (kind) {
    case 'enquiry_acknowledgement':
      return { subject: `We've received your enquiry (${p.ref})`, text: `Hi ${p.name ?? ''},\n\nThanks for your enquiry. We've received your event details and will be in touch to discuss availability.\n\nYour booking is not confirmed yet.\nReference: ${p.ref}\n\n360 Captures & Events` };
    case 'enquiry_owner_alert': return { subject: `New enquiry ${p.ref}`, text: `A new enquiry (${p.ref}) is waiting in the management workspace.` };
    case 'booking_confirmed_owner': return { subject: `Booking ${p.ref} confirmed`, text: `Booking ${p.ref} is now confirmed in the calendar.` };
    case 'assignment_staff': return { subject: `You have been assigned to ${p.ref}`, text: `You have been assigned to event ${p.ref}. Open the staff workspace to acknowledge it.` };
    case 'booking_rescheduled_staff': return { subject: `Event ${p.ref} was rescheduled`, text: `Event ${p.ref} has new timings. Check the staff workspace.` };
    case 'booking_cancelled_staff': return { subject: `Event ${p.ref} was cancelled`, text: `Event ${p.ref} has been cancelled. You no longer need to attend.` };
    default: return { subject: 'Notification', text: kind };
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
        const { subject, text } = render(j.kind, j.payload);
        await t.send(j.recipient, subject, text);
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
