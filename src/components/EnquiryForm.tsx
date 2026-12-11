'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { PublicPackage } from '@/lib/public';
import { enquirySchema } from '@/lib/validation';
import { displayEventDate, londonToday } from '@/lib/enquiry-date';

type Fields = Record<string, string>;
const EMPTY: Fields = { name: '', email: '', phone: '', event_type: '', venue_name: '', guest_count: '', preferred_date: '', preferred_start: '', message: '', package_id: '' };
const TYPES = [['wedding', 'Wedding'], ['corporate', 'Corporate event'], ['private', 'Birthday or party'], ['other', 'Something else']] as const;
const EVENT_FIELDS = new Set(['event_type', 'preferred_date', 'preferred_start', 'venue_name', 'guest_count', 'package_id']);
const validType = (type: string) => TYPES.some(([value]) => value === type) ? type : '';
const hoursValue = (hours?: number) => hours === 4 || hours === 6 ? String(hours) : '';
const stageTitles = ['Tell us about your event.', 'And a way to reach you.'];

type Props = { packages: PublicPackage[]; initialPackage: string; initialType: string; initialHours?: number; onClose?: () => void; onDone?: () => void; onBusy?: (value: boolean) => void };

export function EnquiryForm({ packages, initialPackage, initialType, initialHours, onClose, onDone, onBusy }: Props) {
  const [v, setV] = useState<Fields>(() => ({ ...EMPTY, package_id: packages.some(p => p.id === initialPackage) ? initialPackage : '', event_type: validType(initialType) }));
  const [hire, setHire] = useState(hoursValue(initialHours));
  const [enclosure, setEnclosure] = useState('');
  const [guestUnknown, setGuestUnknown] = useState(false);
  const [dateNotSet, setDateNotSet] = useState(false);
  const [errors, setErrors] = useState<Fields>({});
  const [stage, setStage] = useState(0);
  const [state, setState] = useState<'idle' | 'submitting' | 'failed' | 'done'>('idle');
  const [formError, setFormError] = useState('');
  const [reference, setReference] = useState('');
  const form = useRef<HTMLFormElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const key = useRef('');
  const lock = useRef(false);
  const abort = useRef<AbortController | null>(null);
  const busy = state === 'submitting';

  useEffect(() => {
    setV(previous => ({ ...previous, ...(validType(initialType) ? { event_type: initialType } : {}), ...(packages.some(p => p.id === initialPackage) ? { package_id: initialPackage } : {}) }));
    if (hoursValue(initialHours)) setHire(hoursValue(initialHours));
  }, [initialType, initialPackage, initialHours, packages]);
  useEffect(() => { body.current?.scrollTo({ top: 0 }); heading.current?.focus({ preventScroll: true }); }, [stage, state === 'done']);
  useEffect(() => () => abort.current?.abort(), []);

  const put = (field: string, value: string) => {
    setV(previous => ({ ...previous, [field]: value }));
    setErrors(previous => { const next = { ...previous }; delete next[field]; return next; });
  };
  const err = (field: string) => errors[field] ? <p className="err" id={`${field}-err`} role="alert">{errors[field]}</p> : null;
  const invalid = (field: string) => ({ 'aria-invalid': errors[field] ? true : undefined, 'aria-describedby': errors[field] ? `${field}-err` : undefined });
  const selectedPackage = packages.find(p => p.id === v.package_id);
  const eventName = TYPES.find(([type]) => type === v.event_type)?.[1] ?? 'Your event';
  const hireName = selectedPackage?.name ?? (hire ? `${hire} hours` : 'Hire length to discuss');
  function payload() {
    key.current ||= crypto.randomUUID();
    const preferences = !selectedPackage && (hire || enclosure) ? `Hire preference: ${hire ? `${hire} hours` : 'to discuss'}; LED enclosure: ${enclosure || 'to discuss'}.` : '';
    return { ...v, message: [preferences, v.message.trim()].filter(Boolean).join('\n\n'), idempotency_key: key.current, guest_count: guestUnknown ? '' : v.guest_count, guest_count_unknown: guestUnknown, preferred_date: dateNotSet ? '' : v.preferred_date, preferred_start: dateNotSet ? '' : v.preferred_start, date_not_set: dateNotSet, website: (form.current?.elements.namedItem('website') as HTMLInputElement | null)?.value ?? '' };
  }
  function showErrors(fields: Fields) {
    setErrors(fields);
    const first = Object.keys(fields).find(field => EVENT_FIELDS.has(field));
    const targetStage = first ? 0 : 1;
    setStage(targetStage);
    requestAnimationFrame(() => {
      const target = form.current?.querySelector<HTMLElement>(`[data-field="${first ?? Object.keys(fields)[0]}"]`);
      target?.scrollIntoView({ block: 'center', behavior: 'instant' });
      target?.focus({ preventScroll: true });
    });
  }
  function validate(eventOnly: boolean) {
    const result = enquirySchema.safeParse(payload());
    if (result.success) return true;
    const fields: Fields = {};
    for (const issue of result.error.issues) {
      const field = String(issue.path[0] ?? 'form');
      if (!eventOnly || EVENT_FIELDS.has(field)) fields[field] ??= issue.message;
    }
    if (!Object.keys(fields).length) return true;
    showErrors(fields); return false;
  }
  async function send() {
    if (lock.current || !validate(false)) return;
    lock.current = true; setState('submitting'); setFormError(''); onBusy?.(true);
    const controller = new AbortController(); abort.current = controller;
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch('/api/enquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload()), signal: controller.signal });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.ok && typeof data.ref === 'string' && data.ref) { setReference(data.ref); setState('done'); onDone?.(); return; }
      if (response.status === 422 && data.fields && Object.keys(data.fields).length) {
        const fields = data.fields as Fields;
        if (fields.package_id) setV(previous => ({ ...previous, package_id: '' }));
        showErrors(fields); setState('idle');
        if (fields.form || Object.keys(fields).some(field => !(field in EMPTY))) { setFormError('Please check your details and try again.'); setState('failed'); }
        return;
      }
      setFormError(data.error || 'We couldn’t confirm receipt. Your answers are still here; please try again.'); setState('failed');
    } catch { setFormError('We couldn’t confirm your enquiry was received. Your answers are still here; check your connection and retry.'); setState('failed'); }
    finally { clearTimeout(timeout); lock.current = false; onBusy?.(false); }
  }
  function next(event: React.FormEvent) {
    event.preventDefault(); if (busy) return;
    if (stage === 0) { if (validate(true)) { setErrors({}); setStage(1); } }
    else void send();
  }

  const summary = <dl className="brief-summary"><div><dt>Event</dt><dd>{eventName}</dd></div><div><dt>When</dt><dd>{dateNotSet ? 'Date to be decided' : displayEventDate(v.preferred_date)}{!dateNotSet && v.preferred_start && <span> · {v.preferred_start}</span>}</dd></div><div><dt>Where</dt><dd>{v.venue_name || 'Venue to be decided'}</dd></div><div><dt>Guests</dt><dd>{guestUnknown ? 'To be confirmed' : v.guest_count || 'To be confirmed'}</dd></div><div><dt>Hire</dt><dd>{hireName}{enclosure && !selectedPackage && <span> · {enclosure === 'with' ? 'with' : 'without'} enclosure</span>}</dd></div></dl>;
  return <div className="booking-layout">
    <aside className="booking-aside" aria-label="Your event summary"><p className="brief-label">360 Captures &amp; Events</p><h3>Your event,<br /><em>taking shape.</em></h3>{summary}<p className="brief-note">We’ll check your date and confirm the details with you.</p><figure className="brief-photo"><img src="/media/social/friends-platform.webp" alt="" width="405" height="720" /><span className="frame-corners" aria-hidden="true" /><figcaption>Friends on the platform</figcaption></figure></aside>
    <div className="sheet-body" ref={body}>
      {state === 'done' ? <div className="success" role="status"><span className="success-mark" aria-hidden="true">✓</span><h2 ref={heading} tabIndex={-1}>Thanks, we&rsquo;ve got it.</h2><p>Our team will be in touch to talk through availability for your date.</p><div className="notice"><strong>This isn&rsquo;t a confirmed booking yet.</strong> We’ll confirm separately once we’ve agreed the details.</div><div><span className="label">Your reference</span><div className="ref">{reference}</div></div>{onClose ? <button type="button" className="btn btn-primary" onClick={onClose}>Close</button> : <Link href="/">Back to home</Link>}</div> :
      <form ref={form} className="event-brief" onSubmit={next} noValidate aria-busy={busy} aria-labelledby="brief-heading">
        <nav className="brief-progress" aria-label="Enquiry progress"><span aria-current={stage === 0 ? 'step' : undefined}>01 <b>Your event</b></span><span aria-current={stage === 1 ? 'step' : undefined}>02 <b>Your details</b></span></nav>
        <h3 id="brief-heading" ref={heading} tabIndex={-1}>{stageTitles[stage]}</h3>
        <p className="brief-intro">{stage === 0 ? 'The essentials first. It’s fine if a few things are still undecided.' : 'We’ll use these details to reply about your event.'}</p>
        {state === 'failed' && <div className="notice bad" role="alert"><strong>Your enquiry needs another try.</strong> {formError}</div>}
        <fieldset disabled={busy} className="brief-fields">
        {stage === 0 ? <>
          <div className="field"><span id="event-type-label">What are you celebrating?</span><div className="event-options" role="group" aria-labelledby="event-type-label" data-field="event_type" tabIndex={-1} {...invalid('event_type')}>{TYPES.map(([type, name]) => <button key={type} type="button" aria-pressed={v.event_type === type} onClick={() => put('event_type', type)}>{name}<span aria-hidden="true">{v.event_type === type ? '✓' : '+'}</span></button>)}</div>{err('event_type')}</div>
          <div className="brief-row"><div className="field"><label htmlFor="preferred_date">Event date</label><input id="preferred_date" data-field="preferred_date" type="date" min={londonToday()} value={dateNotSet ? '' : v.preferred_date} disabled={dateNotSet} onChange={e => put('preferred_date', e.target.value)} {...invalid('preferred_date')} /><label className="check"><input type="checkbox" checked={dateNotSet} onChange={e => { setDateNotSet(e.target.checked); setErrors(previous => { const next = { ...previous }; delete next.preferred_date; delete next.preferred_start; return next; }); }} />Date not set yet</label>{err('preferred_date')}</div><div className="field"><label htmlFor="preferred_start">Start time <span>(optional)</span></label><input id="preferred_start" data-field="preferred_start" type="time" disabled={dateNotSet} value={dateNotSet ? '' : v.preferred_start} onChange={e => put('preferred_start', e.target.value)} {...invalid('preferred_start')} />{err('preferred_start')}</div></div>
          <div className="brief-row brief-location-row"><div className="field"><label htmlFor="venue_name">Venue or town</label><input id="venue_name" data-field="venue_name" type="text" autoComplete="off" maxLength={160} value={v.venue_name} onChange={e => put('venue_name', e.target.value)} {...invalid('venue_name')} />{err('venue_name')}</div>
          <div className="field"><label htmlFor="guest_count">Rough guest numbers</label><input id="guest_count" data-field="guest_count" type="number" inputMode="numeric" min={1} max={5000} step={1} disabled={guestUnknown} value={guestUnknown ? '' : v.guest_count} onChange={e => put('guest_count', e.target.value)} {...invalid('guest_count')} /><label className="check"><input type="checkbox" checked={guestUnknown} onChange={e => { setGuestUnknown(e.target.checked); setErrors(previous => { const next = { ...previous }; delete next.guest_count; return next; }); }} />Guest count not sure yet</label>{err('guest_count')}</div></div>
          {packages.length ? <div className="field"><label htmlFor="package_id">Package</label><select id="package_id" data-field="package_id" value={v.package_id} onChange={e => put('package_id', e.target.value)} {...invalid('package_id')}><option value="">Help me choose</option>{packages.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>{err('package_id')}</div> : null}{!selectedPackage && <div className="brief-row"><div className="field"><label htmlFor="hire-hours">Hire length</label><select id="hire-hours" value={hire} onChange={e => setHire(e.target.value)}><option value="">Help me choose</option><option value="4">4 hours</option><option value="6">6 hours</option></select></div><div className="field"><label htmlFor="enclosure">LED enclosure</label><select id="enclosure" value={enclosure} onChange={e => setEnclosure(e.target.value)}><option value="">Not sure yet</option><option value="with">With enclosure</option><option value="without">Without enclosure</option></select></div></div>}
        </> : <>
          <div className="field"><label htmlFor="name">Your name</label><input id="name" data-field="name" type="text" autoComplete="name" maxLength={120} value={v.name} onChange={e => put('name', e.target.value)} {...invalid('name')} />{err('name')}</div>
          <div className="field"><label htmlFor="email">Email address</label><input id="email" data-field="email" type="email" inputMode="email" autoComplete="email" maxLength={254} value={v.email} onChange={e => put('email', e.target.value)} {...invalid('email')} />{err('email')}</div>
          <div className="field"><label htmlFor="phone">Phone number</label><input id="phone" data-field="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={30} value={v.phone} onChange={e => put('phone', e.target.value)} {...invalid('phone')} />{err('phone')}</div>
          <div className="field"><label htmlFor="message">Anything else? <span>(optional)</span></label><textarea id="message" data-field="message" maxLength={1700} value={v.message} onChange={e => put('message', e.target.value)} {...invalid('message')} />{err('message')}</div>
          <details className="brief-review"><summary>Review your event details</summary>{summary}</details>
        </>}
        <div className="hp" aria-hidden="true"><label htmlFor="website">Leave this empty</label><input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" /></div>
        </fieldset>
        <footer className="brief-actions">{stage > 0 && <button type="button" className="brief-back" disabled={busy} onClick={() => { setStage(0); setFormError(''); if (state === 'failed') setState('idle'); }}>← Back</button>}<button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Sending…' : stage === 0 ? 'Continue →' : state === 'failed' ? 'Send enquiry again' : 'Send enquiry'}</button><p>An enquiry isn’t a confirmed booking. <Link href="/privacy">Privacy notice</Link>.</p></footer>
      </form>}
    </div>
  </div>;
}
