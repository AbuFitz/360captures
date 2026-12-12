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
