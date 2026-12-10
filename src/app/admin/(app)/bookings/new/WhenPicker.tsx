'use client';
import { useState } from 'react';

const STARTS = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00'];
const DURS = [2, 3, 4, 5, 6, 8];
const t12 = (t: string) => { const h = Number(t.slice(0, 2)); return `${h % 12 || 12}${t.slice(2)}${h < 12 ? 'am' : 'pm'}`; };
const pad = (n: number) => String(n).padStart(2, '0');

/** Date, start-time chips and duration chips. Emits `start` / `end` as local datetime strings (UK time), as the server action expects. */
export function WhenPicker({ defaultDate, defaultTime }: { defaultDate: string; defaultTime: string }) {
  const [date, setDate] = useState(defaultDate);
  const [time, setTime] = useState(STARTS.includes(defaultTime) ? defaultTime : '14:00');
  const [hrs, setHrs] = useState(4);
  const start = date ? `${date}T${time}` : '';
  let end = '', endLabel = '';
  if (date) {
    const d = new Date(`${date}T${time}:00Z`); d.setUTCHours(d.getUTCHours() + hrs);
    end = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
    endLabel = `${t12(end.slice(11))}${end.slice(0, 10) !== date ? ' (next day)' : ''}`;
  }
  return (
    <div className="wp">
      <input type="hidden" name="start" value={start} required /><input type="hidden" name="end" value={end} />
      <div className="field"><label htmlFor="wp-date">Event date</label><input id="wp-date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></div>
      <div className="wp-l" id="wp-s">Start time</div>
      <div className="wp-chips" role="group" aria-labelledby="wp-s">{STARTS.map((t) => <button key={t} type="button" aria-pressed={time === t} onClick={() => setTime(t)}>{t12(t)}</button>)}</div>
      <div className="wp-l" id="wp-d">Length of hire</div>
      <div className="wp-chips" role="group" aria-labelledby="wp-d">{DURS.map((h) => <button key={h} type="button" aria-pressed={hrs === h} onClick={() => setHrs(h)}>{h} hours</button>)}</div>
      <p className="wp-sum" aria-live="polite">{date ? <>Event runs <b>{t12(time)} – {endLabel}</b> · {new Date(date + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</> : 'Choose a date to continue.'}</p>
    </div>
  );
}
