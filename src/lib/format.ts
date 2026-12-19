export const TZ = 'Europe/London';
const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: TZ, ...o });
const safe = (d: Date | string | null | undefined, f: (v: Date) => string) => { if (d == null || d === '') return '—'; const v = new Date(d); return Number.isNaN(v.getTime()) ? '—' : f(v); };
export const fDate = (d: Date | string | null | undefined) => safe(d, (v) => fmt({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(v));
export const fDay = (d: Date | string | null | undefined) => safe(d, (v) => fmt({ day: 'numeric', month: 'short' }).format(v));
export const fTime = (d: Date | string | null | undefined) => safe(d, (v) => fmt({ hour: '2-digit', minute: '2-digit', hour12: false }).format(v));
export const fDateTime = (d: Date | string | null | undefined) => `${fDate(d)}, ${fTime(d)}`;
export const gbp = (pence: number | null | undefined) => pence == null ? '—' : new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(pence / 100);
export const duration = (mins: number) => (mins % 60 === 0 ? `${mins / 60} hour${mins === 60 ? '' : 's'}` : `${Math.floor(mins / 60)}h ${mins % 60}m`);

/** Convert a Europe/London wall-clock "YYYY-MM-DD" + "HH:MM" into a UTC ISO string, rejecting nonexistent (spring-forward gap) times. */
export function londonToUtc(date: string, time: string): string {
  const [y, mo, d] = date.split('-').map(Number); const [h, mi] = time.split(':').map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  for (const off of [0, 60]) {                       // GMT, BST (minutes)
    const t = guess - off * 60000;
    const back = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(t));
    const want = `${String(d).padStart(2, '0')}/${String(mo).padStart(2, '0')}/${y}, ${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
    if (back === want) return new Date(t).toISOString();
  }
  throw new Error('That local time does not exist (clocks change).');
}
/** UTC ISO → value for <input type=datetime-local> in Europe/London. */
export function utcToLocalInput(d: Date | string): string {
  const p = Object.fromEntries(fmt({ hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(d)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
export const localInputToUtc = (v: string) => { const [d, t] = v.split('T'); return londonToUtc(d, t); };
export const EVENT_TYPES = { wedding: 'Wedding', corporate: 'Corporate event', private: 'Birthday or private celebration', other: 'Other event' } as const;

export type Venue = { venue_name?: string | null; venue_address?: string | null; venue_town?: string | null; venue_postcode?: string | null };
/** Address parts in reading order, blanks removed. */
export const venueParts = (v: Venue) => [v.venue_name, v.venue_address, v.venue_town, v.venue_postcode].map((x) => (x ?? '').trim()).filter(Boolean);
export const venueLine = (v: Venue) => venueParts(v).join(', ');
/** Directions link built from the whole address, not just the postcode. */
export const mapsUrl = (v: Venue) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venueLine(v))}`;

/** "Add to calendar" links that need no API or login: each opens the calendar's own add-event page, pre-filled. The .ics link covers Apple and anything else. */
export function calendarLinks(b: { public_ref: string; start_at: Date | string; end_at: Date | string; venue_name?: string | null; venue_address?: string | null; venue_town?: string | null; venue_postcode?: string | null }) {
  const start = new Date(b.start_at), end = new Date(b.end_at);
  const title = `360 booth: ${b.public_ref}`, where = venueLine(b as never) || '';
  const g = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const q = (o: Record<string, string>) => new URLSearchParams(o).toString();
  return {
    google: `https://calendar.google.com/calendar/render?${q({ action: 'TEMPLATE', text: title, dates: `${g(start)}/${g(end)}`, location: where })}`,
    outlook: `https://outlook.live.com/calendar/0/deeplink/compose?${q({ path: '/calendar/action/compose', rru: 'addevent', subject: title, startdt: start.toISOString(), enddt: end.toISOString(), location: where })}`,
    microsoft365: `https://outlook.office.com/calendar/0/deeplink/compose?${q({ path: '/calendar/action/compose', rru: 'addevent', subject: title, startdt: start.toISOString(), enddt: end.toISOString(), location: where })}`,
  };
}
