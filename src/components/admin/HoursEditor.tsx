'use client';
import { useState } from 'react';
import { Copy } from 'lucide-react';
import { DAYS, TIMES, t12, type DayHours } from '@/lib/hours';

const PRESETS: { label: string; apply: (d: DayHours[]) => DayHours[] }[] = [
  { label: 'Mon–Fri 9am–5pm', apply: () => DAYS.map((_, i) => ({ is_open: i < 5, opens: '09:00', closes: '17:00' })) },
  { label: 'Every day 9am–6pm', apply: () => DAYS.map(() => ({ is_open: true, opens: '09:00', closes: '18:00' })) },
  { label: 'Mon–Sat 10am–7pm', apply: () => DAYS.map((_, i) => ({ is_open: i < 6, opens: '10:00', closes: '19:00' })) },
  { label: 'Weekends only', apply: () => DAYS.map((_, i) => ({ is_open: i >= 5, opens: '10:00', closes: '20:00' })) },
];

/** Opening hours per day: open/closed switch, from/to, quick presets and "copy this day to…". Emits h{n}_open / h{n}_from / h{n}_to form fields. */
export function HoursEditor({ initial }: { initial: DayHours[] }) {
  const [h, setH] = useState<DayHours[]>(initial);
  const [src, setSrc] = useState(0);
  const set = (i: number, p: Partial<DayHours>) => setH((x) => x.map((d, k) => (k === i ? { ...d, ...p } : d)));
  const copy = (to: number[]) => setH((x) => x.map((d, k) => (to.includes(k) && k !== src ? { ...x[src] } : d)));
  const bad = (d: DayHours) => d.is_open && d.closes <= d.opens;
  return (
    <div className="hrs">
      <div className="hrs-quick" role="group" aria-label="Quick fill">
        <span className="hrs-l">Start from</span>
        {PRESETS.map((p) => <button key={p.label} type="button" className="chip" onClick={() => setH((x) => p.apply(x))}>{p.label}</button>)}
      </div>
      <div className="hrs-copy">
        <Copy size={16} aria-hidden="true" />
        <label htmlFor="hrs-src">Copy</label>
        <select id="hrs-src" value={src} onChange={(e) => setSrc(Number(e.target.value))}>{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select>
        <span>to</span>
        <button type="button" className="chip" onClick={() => copy([0, 1, 2, 3, 4])}>Weekdays</button>
        <button type="button" className="chip" onClick={() => copy([5, 6])}>Weekend</button>
        <button type="button" className="chip" onClick={() => copy([0, 1, 2, 3, 4, 5, 6])}>Every day</button>
      </div>
      <ul className="hrs-list">
        {DAYS.map((name, i) => { const d = h[i]; return (
          <li key={name} className={d.is_open ? '' : 'closed'}>
            <label className="hrs-day"><input type="checkbox" role="switch" name={`h${i}_open`} checked={d.is_open} onChange={(e) => set(i, { is_open: e.target.checked })} /><span className="sw" aria-hidden="true" /><b>{name}</b></label>
            {d.is_open ? (
              <div className="hrs-times">
                <select aria-label={`${name} opens`} name={`h${i}_from`} value={d.opens} onChange={(e) => set(i, { opens: e.target.value })}>{TIMES.slice(0, -1).map((t) => <option key={t} value={t}>{t12(t)}</option>)}</select>
                <span>to</span>
                <select aria-label={`${name} closes`} name={`h${i}_to`} value={d.closes} onChange={(e) => set(i, { closes: e.target.value })} aria-invalid={bad(d)}>{TIMES.slice(1).map((t) => <option key={t} value={t}>{t12(t)}</option>)}</select>
              </div>
            ) : <span className="hrs-off">Closed<input type="hidden" name={`h${i}_from`} value={d.opens} /><input type="hidden" name={`h${i}_to`} value={d.closes} /></span>}
            {bad(d) && <p className="hrs-err" role="alert">Closing time must be after opening time.</p>}
          </li>); })}
      </ul>
    </div>
  );
}
