'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { PublicPackage } from '@/lib/public';

type Fields = Record<string, string>;
const EMPTY = { name: '', email: '', phone: '', event_type: '', venue_name: '', venue_postcode: '', guest_count: '', preferred_date: '', preferred_start: '', message: '', package_id: '' };
const dur = (m: number) => (m % 60 === 0 ? `${m / 60} ${m === 60 ? 'hour' : 'hours'}` : `${m} minutes`);
const money = (p: number | null) => (p == null ? 'Enquire for pricing' : new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(p / 100));

export function EnquiryForm({ packages, initialPackage, initialType, onClose, onDone }: { packages: PublicPackage[]; initialPackage: string; initialType: string; onClose?: () => void; onDone?: () => void }) {
  const [v, setV] = useState<Fields>({ ...EMPTY, package_id: initialPackage, event_type: initialType });
  const [guestUnknown, setGuestUnknown] = useState(false);
  const [dateNotSet, setDateNotSet] = useState(false);
  const [errors, setErrors] = useState<Fields>({});
  const [state, setState] = useState<'idle' | 'submitting' | 'failed' | 'done'>('idle');
  const [formError, setFormError] = useState('');
  const [ref, setRef] = useState('');
  const [step, setStep] = useState(1);
  const STEP_OF: Record<string, number> = { package_id: 1, event_type: 1, venue_name: 1, venue_postcode: 1, preferred_date: 1, preferred_start: 1, guest_count: 2, message: 2, name: 3, email: 3, phone: 3 };
  const key = useRef<string>('');
  const lock = useRef(false);                       // blocks accidental double submit before React re-renders
  const errBox = useRef<HTMLDivElement>(null);
  useEffect(() => { key.current = crypto.randomUUID(); }, []);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => { setV((o) => ({ ...o, [k]: e.target.value })); if (errors[k]) setErrors((o) => { const n = { ...o }; delete n[k]; return n; }); };
  const pkg = packages.find((p) => p.id === v.package_id);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (step < 3) { setStep((n) => n + 1); return; }
    if (lock.current) return;
    lock.current = true; setState('submitting'); setFormError('');
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...v, idempotency_key: key.current, guest_count: guestUnknown ? '' : v.guest_count, guest_count_unknown: guestUnknown, preferred_date: dateNotSet ? '' : v.preferred_date, date_not_set: dateNotSet, website: (document.getElementById('website') as HTMLInputElement | null)?.value ?? '' }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) { setRef(data.ref); setState('done'); onDone?.(); if (onClose) document.querySelector('.sheet-body')?.scrollTo({ top: 0 }); else window.scrollTo({ top: 0 }); return; }
      if (res.status === 422 && data.fields) { setErrors(data.fields); setState('idle'); setStep(Math.min(...Object.keys(data.fields).map((k) => STEP_OF[k] ?? 3))); setTimeout(() => (document.querySelector('[aria-invalid="true"]') as HTMLElement | null)?.focus(), 0); return; }
      setFormError(data.error || 'Something went wrong. Nothing was sent.'); setState('failed'); setTimeout(() => errBox.current?.focus(), 0);
    } catch {
      setFormError('We couldn’t reach the server. Check your connection and try again — nothing was sent.'); setState('failed'); setTimeout(() => errBox.current?.focus(), 0);
    } finally { lock.current = false; }
  }

  if (state === 'done') {
    return (
      <div className="success" role="status">
        <h2 className="h2">Thanks — we&rsquo;ve received your enquiry.</h2>
        <p className="lede">We&rsquo;ve received your event details. Our team will be in touch to discuss availability.</p>
        <div className="notice warn"><strong>Your booking is not confirmed yet.</strong> We&rsquo;ll confirm separately once we&rsquo;ve agreed the details.</div>
        <div><div className="label">Reference</div><div className="ref">{ref}</div></div>
        <p>{onClose ? <button type="button" className="btn btn-primary" onClick={onClose}>Close</button> : <Link href="/" className="tlink">Back to home</Link>}</p>
      </div>
    );
  }
  const f = (k: string) => ({ 'aria-invalid': errors[k] ? true : undefined, 'aria-describedby': errors[k] ? `${k}-err` : undefined } as const);
  const E = ({ k }: { k: string }) => (errors[k] ? <div className="err" id={`${k}-err`}>{errors[k]}</div> : null);
  const busy = state === 'submitting';

  return (
    <div className="book-grid">
      <form className="form" onSubmit={submit} noValidate aria-busy={busy}>
        {state === 'failed' && <div className="notice bad" role="alert" tabIndex={-1} ref={errBox}><strong>Your enquiry wasn&rsquo;t sent.</strong> {formError} Your answers are still here — use <em>Send enquiry</em> to retry.</div>}
        {Object.keys(errors).length > 0 && <div className="notice bad" role="alert">Please fix the highlighted fields.</div>}

        <ol className="stepper" aria-label="Progress">{['Event', 'Details', 'You'].map((l, i) => <li key={l} aria-current={step === i + 1 ? 'step' : undefined} className={step > i + 1 ? 'done' : ''}><span>{i + 1}</span>{l}</li>)}</ol>

        <div hidden={step !== 1} className="stepbox">
        {packages.length > 0 && (
          <fieldset>
            <legend>Hire package</legend>
            <div className="choice">
              {packages.map((p) => (
                <label key={p.id}><input type="radio" name="package" checked={v.package_id === p.id} onChange={() => setV((o) => ({ ...o, package_id: p.id }))} /><span>{p.name} — {dur(p.duration_minutes)} <span className="muted">· {money(p.price_pence)}</span></span></label>
              ))}
              <label><input type="radio" name="package" checked={v.package_id === ''} onChange={() => setV((o) => ({ ...o, package_id: '' }))} /><span>Not sure yet — talk it through with me</span></label>
            </div>
            <E k="package_id" />
          </fieldset>
        )}

        <fieldset>
          <legend>Your event</legend>
          <div className="field">
            <span className="lbl" id="type-l">Event type</span>
            <div className="choice c3" role="radiogroup" aria-labelledby="type-l" {...f('event_type')}>
              {[['wedding', 'Wedding'], ['corporate', 'Corporate event'], ['other', 'Something else']].map(([val, label]) => (
                <label key={val}><input type="radio" name="event_type" value={val} checked={v.event_type === val} onChange={set('event_type')} />{label}</label>
              ))}
            </div>
            <E k="event_type" />
          </div>
          <div className="row2">
            <div className="field"><label htmlFor="venue_name">Venue name</label><input id="venue_name" type="text" autoComplete="off" value={v.venue_name} onChange={set('venue_name')} {...f('venue_name')} /><span className="hint">Or the town, if the venue isn&rsquo;t decided.</span><E k="venue_name" /></div>
            <div className="field"><label htmlFor="venue_postcode">Venue postcode <span className="muted">(optional)</span></label><input id="venue_postcode" type="text" autoComplete="postal-code" value={v.venue_postcode} onChange={set('venue_postcode')} {...f('venue_postcode')} /><E k="venue_postcode" /></div>
          </div>
          <div className="row2">
            <div className="field"><label htmlFor="preferred_date">Event date</label><input id="preferred_date" type="date" disabled={dateNotSet} value={dateNotSet ? '' : v.preferred_date} onChange={set('preferred_date')} {...f('preferred_date')} /><label className="check"><input type="checkbox" checked={dateNotSet} onChange={(e) => setDateNotSet(e.target.checked)} />Date not set yet</label><E k="preferred_date" /></div>
            <div className="field"><label htmlFor="preferred_start">Preferred start time <span className="muted">(optional)</span></label><input id="preferred_start" type="time" value={v.preferred_start} onChange={set('preferred_start')} {...f('preferred_start')} /></div>
          </div>
        </fieldset>
        </div>

        <div hidden={step !== 2} className="stepbox">
        <fieldset>
          <legend>A little more</legend>
          <div className="field" style={{ maxWidth: 320 }}><label htmlFor="guest_count">Number of guests</label><input id="guest_count" type="number" inputMode="numeric" min={1} disabled={guestUnknown} value={guestUnknown ? '' : v.guest_count} onChange={set('guest_count')} {...f('guest_count')} /><label className="check"><input type="checkbox" checked={guestUnknown} onChange={(e) => setGuestUnknown(e.target.checked)} />Not sure yet</label><E k="guest_count" /></div>
          <div className="field"><label htmlFor="message">Anything else we should know? <span className="muted">(optional)</span></label><textarea id="message" value={v.message} onChange={set('message')} maxLength={2000} /></div>
        </fieldset>

        </div>

        <div hidden={step !== 3} className="stepbox">
        <fieldset>
          <legend>Your details</legend>
          <div className="field"><label htmlFor="name">Full name</label><input id="name" type="text" autoComplete="name" value={v.name} onChange={set('name')} {...f('name')} /><E k="name" /></div>
          <div className="row2">
            <div className="field"><label htmlFor="email">Email</label><input id="email" type="email" autoComplete="email" inputMode="email" value={v.email} onChange={set('email')} {...f('email')} /><E k="email" /></div>
            <div className="field"><label htmlFor="phone">Phone</label><input id="phone" type="tel" autoComplete="tel" inputMode="tel" value={v.phone} onChange={set('phone')} {...f('phone')} /><E k="phone" /></div>
          </div>
          <div className="hp" aria-hidden="true"><label htmlFor="website">Leave this empty</label><input id="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" /></div>
        </fieldset>
        </div>

        <div style={{ display: 'grid', gap: 14 }}>
          {step < 3 && <button type="button" className="btn btn-primary" onClick={() => setStep((n) => n + 1)}>Next</button>}
          {step > 1 && <button type="button" className="btn btn-ghost" onClick={() => setStep((n) => n - 1)}>Back</button>}
          <button type="submit" hidden={step !== 3} className="btn btn-primary" disabled={busy} aria-disabled={busy} style={{ justifySelf: 'start', minWidth: 200 }}>
            {busy ? (<><span className="spinner" aria-hidden="true" /> Sending…</>) : state === 'failed' ? 'Send enquiry again' : 'Send enquiry'}
          </button>
          <p className="small muted">This sends an enquiry — it doesn&rsquo;t confirm a booking. We&rsquo;ll use your details only to reply about your event. See our <Link className="tlink" href="/privacy">privacy notice</Link>.</p>
        </div>
      </form>

      <aside className="summary" aria-label="Enquiry summary">
        <h2 className="h3" style={{ fontSize: '1.25rem' }}>Your enquiry</h2>
        <dl>
          <div><dt>Package</dt><dd>{pkg ? `${pkg.name} — ${dur(pkg.duration_minutes)}` : packages.length ? 'Not chosen yet' : 'We’ll discuss hire length and pricing with you'}</dd></div>
          {pkg && <div><dt>Price</dt><dd>{money(pkg.price_pence)}</dd></div>}
          <div><dt>Status once sent</dt><dd>Enquiry received — not a confirmed booking</dd></div>
        </dl>
        <p className="small muted">Prefer email? <a className="tlink" href="mailto:info@360captures-events.co.uk">info@360captures-events.co.uk</a></p>
      </aside>
    </div>
  );
}
