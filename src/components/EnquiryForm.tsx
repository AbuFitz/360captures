'use client';
import { VenueFinder } from './VenueFinder';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { PublicPackage } from '@/lib/public';
import { londonToday } from '@/lib/enquiry-date';
import { gbpWhole, hoursLabel, type HireOption } from '@/lib/pricing-shared';

type Fields = Record<string, string>;
const EMPTY: Fields = { name: '', email: '', phone: '', event_type: '', venue_name: '', venue_address: '', venue_town: '', venue_postcode: '', guest_count: '', preferred_date: '', preferred_start: '', hire: '', enclosure: '', message: '', package_id: '' };
const dur = (m: number) => (m % 60 === 0 ? `${m / 60} ${m === 60 ? 'hour' : 'hours'}` : `${m} minutes`);
const money = (p: number | null) => (p == null ? 'Enquire for pricing' : new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(p / 100));
const TYPES = [['wedding', 'Wedding'], ['corporate', 'Corporate event'], ['private', 'Birthday or party'], ['other', 'Something else']] as const;

const UK_PC = /^[A-Z]{1,2}\d[A-Z\d]? \d[A-Z]{2}$/;
type StepKey = 'package_id' | 'hire' | 'enclosure' | 'event_type' | 'preferred_date' | 'venue_name' | 'guest_count' | 'name' | 'email' | 'phone' | 'message';

function Q({ t, hint, children }: { t: string; hint?: string; children: React.ReactNode }) { return (<div className="q"><h3 tabIndex={-1} id="q-h">{t}</h3>{hint && <p className="hint">{hint}</p>}{children}</div>); }

const SLOTS = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00'];
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const t12 = (t: string) => { const h = Number(t.slice(0, 2)); return `${h % 12 || 12}${t.slice(2)} ${h < 12 ? 'am' : 'pm'}`; };

/** Month calendar, then start-time chips once a day is chosen. */
function DatePicker({ date, time, onDate, onTime }: { date: string; time: string; onDate: (d: string) => void; onTime: (t: string) => void }) {
  const today = new Date(`${londonToday()}T00:00:00`);
  const [m, setM] = useState(() => { const d = date ? new Date(date + 'T12:00:00') : today; return new Date(d.getFullYear(), d.getMonth(), 1); });
  const first = (m.getDay() + 6) % 7; // Monday first
  const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => new Date(m.getFullYear(), m.getMonth(), i + 1))];
  const canPrev = m > new Date(today.getFullYear(), today.getMonth(), 1);
  return (
    <div className="dp">
      <div className="dp-head">
        <button type="button" onClick={() => setM(new Date(m.getFullYear(), m.getMonth() - 1, 1))} disabled={!canPrev} aria-label="Previous month">‹</button>
        <b aria-live="polite">{m.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</b>
        <button type="button" onClick={() => setM(new Date(m.getFullYear(), m.getMonth() + 1, 1))} aria-label="Next month">›</button>
      </div>
      <div className="dp-grid" role="grid" aria-label="Choose a date">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} className="dp-dow" aria-hidden="true">{d}</span>)}
        {cells.map((d, i) => d ? (
          <button key={i} type="button" className="dp-day" disabled={d < today} aria-pressed={date === iso(d)} aria-label={d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} onClick={() => onDate(iso(d))}>{d.getDate()}</button>
        ) : <span key={i} />)}
      </div>
      {date && (<div className="dp-times"><p className="dp-sub">Preferred start time <span>(we&rsquo;ll confirm)</span></p>
        <div className="dp-slots" role="group" aria-label="Preferred start time">{SLOTS.map((t) => <button key={t} type="button" aria-pressed={time === t} onClick={() => onTime(time === t ? '' : t)}>{t12(t)}</button>)}</div></div>)}
    </div>
  );
}

/** One question per screen. Choice questions advance on tap; everything else on Continue / Enter. */
export function EnquiryForm({ packages, hireOptions = [], initialPackage, initialType, initialHours, onClose, onDone, onBusy }: { packages: PublicPackage[]; hireOptions?: HireOption[]; initialPackage: string; initialType: string; initialHours?: number; onClose?: () => void; onDone?: () => void; onBusy?: (b: boolean) => void }) {
  const [v, setV] = useState<Fields>({ ...EMPTY, hire: initialHours ? String(initialHours) : '', package_id: initialPackage, event_type: initialType });
  const [guestUnknown, setGuestUnknown] = useState(false);
  const [dateNotSet, setDateNotSet] = useState(false);
  const [venueUndecided, setVenueUndecided] = useState(false);
  const [pcNote, setPcNote] = useState<{ tone: 'ok' | 'warn'; text: string } | null>(null);
  const [pcBusy, setPcBusy] = useState(false);
  const [errors, setErrors] = useState<Fields>({});
  const [state, setState] = useState<'idle' | 'submitting' | 'failed' | 'done'>('idle');
  const [formError, setFormError] = useState('');
  const [ref, setRef] = useState('');
  const steps = useMemo<StepKey[]>(() => [...(packages.length ? ['package_id' as const] : ['hire' as const]), ...(initialType ? [] : ['event_type' as const]), 'preferred_date', 'venue_name', 'guest_count', 'name', 'email', 'message'], [packages.length, initialType]);
  const [i, setI] = useState(() => (initialPackage ? 1 : 0) && packages.length ? 1 : 0);
  const key = useRef(''); const lock = useRef(false);
  useEffect(() => { key.current = crypto.randomUUID(); }, []);
  const cur = steps[i]; const last = i === steps.length - 1;
  useEffect(() => { // move focus to the new question so keyboard and screen-reader users follow along
    const el = document.querySelector<HTMLElement>('.q input:not([type=radio]):not([type=checkbox]), .q textarea');
    (el ?? document.getElementById('q-h'))?.focus({ preventScroll: true });
  }, [i]);

  const put = (k: string, val: string) => { setV((o) => ({ ...o, [k]: val })); if (errors[k]) setErrors((o) => { const n = { ...o }; delete n[k]; return n; }); };
  const pkg = packages.find((p) => p.id === v.package_id);

  function check(k: string): string {
    const t = v[k]?.trim() ?? '';
    switch (k) {
      case 'venue_address': return venueUndecided || t.length >= 3 ? '' : 'Enter the street address';
      case 'venue_town': return t.length >= 2 ? '' : 'Enter the town or city';
      case 'venue_postcode': return (venueUndecided && !t) || UK_PC.test(t.toUpperCase().replace(/\s+/g, '').replace(/^(.+)(\d[A-Z]{2})$/, '$1 $2')) ? '' : 'Enter a UK postcode, for example WD17 1AB';
      case 'event_type': return t ? '' : 'Choose an event type';
      case 'preferred_date': return dateNotSet || t ? '' : 'Choose a date, or tap “I don’t have a date yet”';
      case 'venue_name': return venueUndecided || t.length >= 2 ? '' : 'Enter the venue name';
      case 'guest_count': return guestUnknown || (Number(t) >= 1) ? '' : 'Enter a guest count, or tap “I’m not sure of numbers yet”';
      case 'name': return t.length >= 2 ? '' : 'Enter your name';
      case 'email': return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t) ? '' : 'Enter a valid email address';
      case 'phone': return t.replace(/\D/g, '').length >= 9 ? '' : 'Enter a phone number we can reach you on';
      default: return '';
    }
  }
  async function lookup() {
    const pc = v.venue_postcode.trim();
    if (!pc) return;
    if (check('venue_postcode')) { setErrors((o) => ({ ...o, venue_postcode: check('venue_postcode') })); return; }
    setPcBusy(true); setPcNote(null);
    try {
      const r = await (await fetch(`/api/postcode?q=${encodeURIComponent(pc)}`)).json();
      if (r.ok) {
        setV((o) => ({ ...o, venue_postcode: r.postcode, venue_town: o.venue_town.trim() ? o.venue_town : r.area }));
        setPcNote({ tone: 'ok', text: r.area ? `Postcode found${r.area ? ` (${r.area})` : ''}. Add the street address below.` : 'Postcode found. Add the street address below.' });
      } else if (r.error === 'unknown') setPcNote({ tone: 'warn', text: 'We couldn’t find that postcode. Check it, or carry on if you’re sure.' });
    } catch { /* offline or blocked: the form still works by hand */ }
    setPcBusy(false);
  }
  const go = (n: number) => { setI(Math.max(0, Math.min(steps.length - 1, n))); };
  function next(e?: React.FormEvent) {
    e?.preventDefault();
    const keys: string[] = cur === 'email' ? ['email', 'phone'] : cur === 'venue_name' ? ['venue_name', 'venue_address', 'venue_town', 'venue_postcode'] : [cur];
    const bad = Object.fromEntries(keys.map((k) => [k, check(k)]).filter(([, m]) => m));
    if (Object.keys(bad).length) { setErrors((o) => ({ ...o, ...bad })); return; }
    if (!last) go(i + 1); else void send();
  }
  const pick = (k: string, val: string) => { put(k, val); setTimeout(() => setI((n) => Math.min(steps.length - 1, n + 1)), 160); };

  async function send() {
    if (lock.current) return;
    lock.current = true; setState('submitting'); setFormError(''); onBusy?.(true);
    const prefs = !v.package_id && (v.hire || v.enclosure) ? `Hire preference: ${v.hire && v.hire !== 'unsure' ? v.hire + ' hours' : 'to discuss'}; LED enclosure: ${v.enclosure || 'to discuss'}.` : '';
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...v, message: [prefs, v.message.trim()].filter(Boolean).join('\n\n'), idempotency_key: key.current, guest_count: guestUnknown ? '' : v.guest_count, guest_count_unknown: guestUnknown, venue_undecided: venueUndecided, preferred_date: dateNotSet ? '' : v.preferred_date, preferred_start: dateNotSet ? '' : v.preferred_start, date_not_set: dateNotSet, website: (document.getElementById('website') as HTMLInputElement | null)?.value ?? '' }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) { setRef(data.ref); setState('done'); onDone?.(); document.querySelector('.sheet-body')?.scrollTo({ top: 0 }); return; }
      if (res.status === 422 && data.fields) { setErrors(data.fields); setState('idle'); const first = Math.min(...Object.keys(data.fields).map((k) => { const x = steps.indexOf((k === 'phone' ? 'email' : k.startsWith('venue') ? 'venue_name' : k) as StepKey); return x < 0 ? steps.length - 1 : x; })); setI(first); return; }
      setFormError(data.error || 'Something went wrong. Nothing was sent.'); setState('failed');
    } catch { setFormError('We couldn’t reach the server. Check your connection and try again. Nothing was sent.'); setState('failed'); }
    finally { lock.current = false; onBusy?.(false); }
  }

  if (state === 'done') {
    return (
      <div className="success" role="status">
        <h2>Thanks, we&rsquo;ve got it.</h2>
        <p className="lede">Our team will be in touch to talk through availability for your date.</p>
        <div className="notice"><strong>This isn&rsquo;t a confirmed booking yet.</strong> We&rsquo;ll confirm separately once we&rsquo;ve agreed the details.</div>
        <div><div className="label">Your reference</div><div className="ref">{ref}</div></div>
        {onClose ? <button type="button" className="btn btn-primary" onClick={onClose}>Close</button> : <Link href="/" className="tlink">Back to home</Link>}
      </div>
    );
  }

  const busy = state === 'submitting';
  const err = (k: string) => errors[k] ? <p className="err" id={`${k}-err`} role="alert">{errors[k]}</p> : null;
  const inv = (k: string) => ({ 'aria-invalid': errors[k] ? true : undefined, 'aria-describedby': errors[k] ? `${k}-err` : undefined } as const);

  return (
    <form className="wiz" onSubmit={next} noValidate aria-busy={busy} aria-labelledby="q-h">
      <div className="wiz-top">
        <span className="wiz-n">Step {i + 1} of {steps.length}</span>
        <div className="wiz-bar" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={i + 1} aria-label={`Step ${i + 1} of ${steps.length}`}><span style={{ width: `${((i + 1) / steps.length) * 100}%` }} /></div>
      </div>

      {state === 'failed' && <div className="notice bad" role="alert"><strong>Your enquiry wasn&rsquo;t sent.</strong> {formError} Your answers are still here, so tap <em>Send enquiry</em> to retry.</div>}

      {cur === 'package_id' && (
        <Q t="Which package are you thinking of?" hint="You can change this later.">
          <div className="opts">
            {packages.map((p) => <button type="button" key={p.id} className="opt" aria-pressed={v.package_id === p.id} onClick={() => pick('package_id', p.id)}><b>{p.name}</b><span>{dur(p.duration_minutes)} · {money(p.price_pence)}</span></button>)}
            <button type="button" className="opt" aria-pressed={v.package_id === ''} onClick={() => pick('package_id', '')}><b>Not sure yet</b><span>Talk it through with me</span></button>
          </div>{err('package_id')}
        </Q>)}

      {cur === 'hire' && (
        <Q t="Tell us about the hire" hint="Both include props and custom filters. You can change this later.">
          <div className="grp-l" id="g-hire">Length of hire</div>
          <div className="chipsel" role="group" aria-labelledby="g-hire">{[...hireOptions.map((o) => [String(o.hours), hoursLabel(o.hours), `from ${gbpWhole(o.plain)}`]), ['unsure', 'Not sure', '']].map(([val, t, sub]) => <button type="button" key={val} className={`opt${val === 'unsure' ? ' unsure' : ''}`} aria-pressed={v.hire === val} onClick={() => put('hire', val)}><b>{t}</b>{sub && <span>{sub}</span>}</button>)}</div>
          {hireOptions.some((o) => o.led != null) && <><div className="grp-l" id="g-enc">LED enclosure</div>
          <div className="chipsel" role="group" aria-labelledby="g-enc">{[['with', 'With enclosure', 'The full lit look'], ['without', 'Without', 'Platform and arm'], ['unsure', 'Not sure', '']].map(([val, t, sub]) => <button type="button" key={val} className={`opt${val === 'unsure' ? ' unsure' : ''}`} aria-pressed={v.enclosure === val} onClick={() => put('enclosure', val)}><b>{t}</b>{sub && <span>{sub}</span>}</button>)}</div></>}
        </Q>)}

      {cur === 'event_type' && (
        <Q t="What are you celebrating?">
          <div className="opts" role="group" aria-labelledby="q-h">{TYPES.map(([val, label]) => <button type="button" key={val} className="opt" aria-pressed={v.event_type === val} onClick={() => pick('event_type', val)}><b>{label}</b></button>)}</div>{err('event_type')}
        </Q>)}

      {cur === 'preferred_date' && (
        <Q t="When is it?" hint="A rough date is fine. We’ll check availability.">
          {!dateNotSet && <DatePicker date={v.preferred_date} time={v.preferred_start} onDate={(d) => put('preferred_date', d)} onTime={(t) => put('preferred_start', t)} />}
          <button type="button" className="notsure" aria-pressed={dateNotSet} onClick={() => { setDateNotSet(!dateNotSet); setErrors((o) => { const n = { ...o }; delete n.preferred_date; return n; }); }}><i aria-hidden="true" />I don&rsquo;t have a date yet</button>{err('preferred_date')}
        </Q>)}

      {cur === 'venue_name' && (
        <Q t="Where is it?" hint="So we can plan travel and set-up. Search for the venue, or fill it in below.">
          {!venueUndecided && <VenueFinder onPick={(p) => { setV((o) => ({ ...o, venue_name: p.venue_name || o.venue_name, venue_address: p.venue_address || o.venue_address, venue_town: p.venue_town || o.venue_town, venue_postcode: p.venue_postcode || o.venue_postcode })); setErrors((o) => { const n = { ...o }; for (const k of ['venue_name', 'venue_address', 'venue_town', 'venue_postcode']) delete n[k]; return n; }); setPcNote(null); }} />}
          <div className="field"><label htmlFor="venue_postcode">Postcode{venueUndecided ? ' (optional)' : ''}</label>
            <div className="pc-row"><input id="venue_postcode" type="text" autoComplete="postal-code" autoCapitalize="characters" value={v.venue_postcode} onChange={(e) => { put('venue_postcode', e.target.value); setPcNote(null); }} onBlur={() => { if (v.venue_postcode.trim() && !pcNote) void lookup(); }} {...inv('venue_postcode')} />
              <button type="button" className="btn btn-outline pc-go" onClick={() => void lookup()} disabled={pcBusy || !v.venue_postcode.trim()}>{pcBusy ? 'Checking…' : 'Check'}</button></div>
            {pcNote && <p className={`pc-note ${pcNote.tone}`} role="status">{pcNote.text}</p>}{err('venue_postcode')}</div>
          {!venueUndecided && <>
            <div className="field"><label htmlFor="venue_name">Venue name</label><input id="venue_name" type="text" autoComplete="off" value={v.venue_name} onChange={(e) => put('venue_name', e.target.value)} {...inv('venue_name')} />{err('venue_name')}</div>
            <div className="field"><label htmlFor="venue_address">Street address</label><input id="venue_address" type="text" autoComplete="address-line1" value={v.venue_address} onChange={(e) => put('venue_address', e.target.value)} {...inv('venue_address')} />{err('venue_address')}</div></>}
          <div className="field"><label htmlFor="venue_town">Town or city</label><input id="venue_town" type="text" autoComplete="address-level2" value={v.venue_town} onChange={(e) => put('venue_town', e.target.value)} {...inv('venue_town')} />{err('venue_town')}</div>
          <button type="button" className="notsure" aria-pressed={venueUndecided} onClick={() => { setVenueUndecided(!venueUndecided); setErrors((o) => { const n = { ...o }; delete n.venue_name; delete n.venue_address; delete n.venue_postcode; return n; }); }}><i aria-hidden="true" />The venue isn&rsquo;t booked yet</button>
        </Q>)}

      {cur === 'guest_count' && (
        <Q t="Roughly how many guests?">
          <input id="guest_count" type="number" inputMode="numeric" min={1} disabled={guestUnknown} value={guestUnknown ? '' : v.guest_count} onChange={(e) => put('guest_count', e.target.value)} {...inv('guest_count')} aria-label="Number of guests" />
          <button type="button" className="notsure" aria-pressed={guestUnknown} onClick={() => { setGuestUnknown(!guestUnknown); setErrors((o) => { const n = { ...o }; delete n.guest_count; return n; }); }}><i aria-hidden="true" />I&rsquo;m not sure of numbers yet</button>{err('guest_count')}
        </Q>)}

      {cur === 'name' && <Q t="What’s your name?"><input id="name" type="text" autoComplete="name" value={v.name} onChange={(e) => put('name', e.target.value)} {...inv('name')} aria-label="Full name" />{err('name')}</Q>}
      {cur === 'email' && (
        <Q t="How can we reach you?" hint="We’ll reply by email. Your number is only used to talk about your event.">
          <div className="field"><label htmlFor="email">Email</label><input id="email" type="email" autoComplete="email" inputMode="email" value={v.email} onChange={(e) => put('email', e.target.value)} {...inv('email')} />{err('email')}</div>
          <div className="field"><label htmlFor="phone">Phone</label><input id="phone" type="tel" autoComplete="tel" inputMode="tel" value={v.phone} onChange={(e) => put('phone', e.target.value)} {...inv('phone')} />{err('phone')}</div>
        </Q>)}
      {cur === 'message' && (
        <Q t="Anything else we should know?" hint="Optional: music, theme, timings, questions.">
          <textarea id="message" value={v.message} onChange={(e) => put('message', e.target.value)} maxLength={2000} aria-label="Message" />
          <div className="hp" aria-hidden="true"><label htmlFor="website">Leave this empty</label><input id="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" /></div>
        </Q>)}

      {last && <p className="small muted">Sending an enquiry doesn&rsquo;t confirm a booking. We use your details only to reply. <Link className="tlink" href="/privacy">Privacy notice</Link>.</p>}
      <div className="wiz-foot">
        {i > 0 && <button type="button" className="wiz-back" onClick={() => go(i - 1)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>Back</button>}
        {cur !== 'package_id' && cur !== 'event_type' && (
          <button type="submit" className="btn btn-primary wiz-next" disabled={busy} aria-disabled={busy}>
            {busy ? (<><span className="spinner" aria-hidden="true" /> Sending…</>) : last ? (state === 'failed' ? 'Send enquiry again' : 'Send enquiry') : 'Continue'}
          </button>)}
      </div>
      {(cur === 'package_id' || cur === 'event_type') && pkg && <p className="small muted">{pkg.name} selected.</p>}
    </form>
  );
}
