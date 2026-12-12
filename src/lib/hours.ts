export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
export type DayHours = { is_open: boolean; opens: string; closes: string };
export const DEFAULT_HOURS: DayHours[] = DAYS.map(() => ({ is_open: true, opens: '09:00', closes: '18:00' }));
/** Monday = 0 … Sunday = 6, from a YYYY-MM-DD date. */
export const weekdayOf = (ymd: string) => (new Date(`${ymd}T12:00:00Z`).getUTCDay() + 6) % 7;
export const t12 = (t: string) => { const h = Number(t.slice(0, 2)); return `${h % 12 || 12}${t.slice(2, 5)}${h < 12 ? 'am' : 'pm'}`.replace(':00', ''); };
export const TIMES = Array.from({ length: 37 }, (_, i) => { const m = 5 * 60 + i * 30; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }); // 05:00 … 23:00
/** Plain-English summary, e.g. "Mon–Fri 9am–5pm · Sat 10am–4pm · Sun closed". */
export function summarise(h: DayHours[]) {
  const rows: string[] = []; let i = 0;
  while (i < 7) {
    let j = i; const key = (d: DayHours) => (d.is_open ? `${d.opens}-${d.closes}` : 'x');
    while (j + 1 < 7 && key(h[j + 1]) === key(h[i])) j++;
    const d = DAYS[i].slice(0, 3), e = DAYS[j].slice(0, 3);
    rows.push(`${i === j ? d : `${d}–${e}`} ${h[i].is_open ? `${t12(h[i].opens)}–${t12(h[i].closes)}` : 'closed'}`); i = j + 1;
  }
  return rows.join(' · ');
}
