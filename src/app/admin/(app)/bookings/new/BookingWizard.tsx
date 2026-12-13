'use client';
import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { WhenPicker } from './WhenPicker';
import { VenueFinder } from '@/components/VenueFinder';
import type { DayHours } from '@/lib/hours';

type Enq = { id: string; public_ref: string; name: string; email: string; venue_name: string; venue_address?: string | null; venue_town?: string | null; venue_postcode?: string | null; preferred_start?: string | null; quote_pence?: number | null; package_snapshot?: { name?: string } | null; message?: string | null } | null;
type Price = { hours: number; plain_pence: number; led_pence: number | null };
const gbp0 = (p: number) => `£${(p / 100).toLocaleString('en-GB', { minimumFractionDigits: p % 100 ? 2 : 0 })}`;
type Props = { action: (f: FormData) => void | Promise<void>; enq: Enq; pkgs: { id: string; name: string }[]; eventTypes: Record<string, string>; settings: { setup_minutes: number; teardown_minutes: number; travel_minutes: number; hold_hours: number }; day: string; time: string; hours?: DayHours[]; prices?: Price[]; prefill?: { name: string; email: string; phone: string } | null };

/** Step-by-step booking creation. Every field stays in the form (inactive steps are only hidden), so the existing server action receives the same FormData as before. */
export function BookingWizard({ action, enq, pkgs, eventTypes, settings: s, day, time, hours, prices = [], prefill }: Props) {
  const [hrs, setHrs] = useState(0);
  const steps = [...(enq ? [] : ['Customer']), 'When', 'Venue', 'Details', 'Confirm'];
  const [i, setI] = useState(0);
  const [sum, setSum] = useState<[string, string][]>([]);
  const form = useRef<HTMLFormElement>(null);
  const cur = steps[i], last = i === steps.length - 1;
  const val = (n: string) => ((form.current?.elements.namedItem(n) as HTMLInputElement | null)?.value ?? '').trim();

  const valid = () => {
    const pane = form.current?.querySelector<HTMLElement>(`[data-step="${cur}"]`);
    for (const el of Array.from(pane?.querySelectorAll<HTMLInputElement>('input,select,textarea') ?? [])) if (!el.checkValidity()) { el.reportValidity(); return false; }
    if (cur === 'When' && !val('start')) { form.current?.querySelector<HTMLInputElement>('#wp-date')?.reportValidity(); return false; }
    return true;
  };
  const go = (n: number) => { setI(n); requestAnimationFrame(() => { form.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }); form.current?.querySelector<HTMLElement>(`[data-step="${steps[n]}"] input:not([type=hidden]),[data-step="${steps[n]}"] select`)?.focus({ preventScroll: true }); }); };
  const next = () => {
    if (!valid()) return;
    if (cur === 'Venue') { const a = val('start'), b = val('end'); if (a && b) setHrs(Math.round((+new Date(b) - +new Date(a)) / 36e5)); }
    if (i + 1 === steps.length - 1) {
      const when = val('start'), end = val('end');
      const pk = form.current?.elements.namedItem('package_id') as HTMLSelectElement | null;
      setSum([
        ['Customer', enq ? `${enq.name} · ${enq.email}` : `${val('name')} · ${val('email')}`],
        ['When', when ? `${new Date(when.slice(0, 10) + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}, ${when.slice(11)}–${end.slice(11)}` : ''],
        ['Where', [enq ? enq.venue_name : val('venue_name'), val('venue_address'), val('venue_town'), val('venue_postcode')].filter(Boolean).join(', ')],
        ['Package', pk?.value ? pk.selectedOptions[0].text : (pk?.selectedOptions[0]?.text ?? 'None')],
        ['Agreed price', val('quote') ? `£${Number(val('quote')).toFixed(2)}` : 'Not set'],
      ]);
    }
    go(i + 1);
  };
  const onKey = (e: React.KeyboardEvent) => { if (e.key === 'Enter' && !last && (e.target as HTMLElement).tagName === 'INPUT') { e.preventDefault(); next(); } };

  return (
    <form ref={form} action={action} className="pt-card bw" onKeyDown={onKey} noValidate>
      {enq && <input type="hidden" name="enquiry_id" value={enq.id} />}
      <div className="bw-top">
        <p className="bw-count" aria-live="polite">Step {i + 1} of {steps.length}</p>
        <ol className="bw-bar" aria-label="Progress">{steps.map((t, n) => <li key={t} className={n < i ? 'done' : n === i ? 'on' : ''} aria-current={n === i ? 'step' : undefined}><span>{t}</span></li>)}</ol>
      </div>
      {enq && <p className="bw-for">For <b>{enq.name}</b> · {enq.email}</p>}

      {!enq && <section data-step="Customer" hidden={cur !== 'Customer'}>
        <h2>Who is it for?</h2><p className="muted">We use this to contact them about the booking.</p>
        <div className="field"><label htmlFor="name">Name</label><input id="name" name="name" type="text" autoComplete="off" required defaultValue={prefill?.name} /></div>
        <div className="field"><label htmlFor="phone">Phone</label><input id="phone" name="phone" type="tel" required defaultValue={prefill?.phone} /></div>
        <div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" required defaultValue={prefill?.email} /></div>
      </section>}

      <section data-step="When" hidden={cur !== 'When'}>
        <h2>When is it?</h2><p className="muted">UK time.</p>
        <WhenPicker defaultDate={day} defaultTime={time} hours={hours} />
        <details className="bw-more"><summary>Setup, teardown and travel times</summary>
          <div className="bw-times">
            <div className="field"><label htmlFor="setup">Setup (min)</label><input id="setup" name="setup" type="number" min="0" defaultValue={s.setup_minutes} /></div>
            <div className="field"><label htmlFor="teardown">Teardown (min)</label><input id="teardown" name="teardown" type="number" min="0" defaultValue={s.teardown_minutes} /></div>
            <div className="field"><label htmlFor="travel">Travel each way (min)</label><input id="travel" name="travel" type="number" min="0" defaultValue={s.travel_minutes} /></div>
          </div>
          <p className="muted small">The booth is reserved from before setup and travel until after teardown and travel. Overlaps are refused.</p>
        </details>
      </section>

      <section data-step="Venue" hidden={cur !== 'Venue'}>
        <h2>Where is it?</h2>
        <VenueFinder onPick={(p) => { const set = (n: string, v: string) => { const el = form.current?.elements.namedItem(n) as HTMLInputElement | null; if (el && v) { const d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); d?.set?.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); } }; if (!enq) set('venue_name', p.venue_name); set('venue_address', p.venue_address); set('venue_town', p.venue_town); set('venue_postcode', p.venue_postcode); }} />
        {!enq && <><div className="field"><label htmlFor="venue_name">Venue name</label><input id="venue_name" name="venue_name" type="text" required /></div>
          <div className="field"><label htmlFor="event_type">Event type</label><select id="event_type" name="event_type" defaultValue="other">{Object.entries(eventTypes).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div></>}
        {enq && <div className="field"><label>Venue name</label><p className="bw-ro">{enq.venue_name}</p></div>}
        <div className="field"><label htmlFor="venue_address">Street address</label><input id="venue_address" name="venue_address" type="text" defaultValue={enq?.venue_address ?? ''} /></div>
        <div className="bw-two"><div className="field"><label htmlFor="venue_town">Town or city</label><input id="venue_town" name="venue_town" type="text" defaultValue={enq?.venue_town ?? ''} /></div><div className="field"><label htmlFor="venue_postcode">Postcode</label><input id="venue_postcode" name="venue_postcode" type="text" defaultValue={enq?.venue_postcode ?? ''} /></div></div>
      </section>

      <section data-step="Details" hidden={cur !== 'Details'}>
        <h2>Price and notes</h2>
        {enq?.message?.match(/Hire preference: ([^;.]+)/) && <p className="bw-ask">Customer asked about <b>{enq.message.match(/Hire preference: ([^;.]+)/)?.[1]}</b>{enq.message.match(/LED enclosure: ([^;.]+)/) ? <>, LED enclosure: <b>{enq.message.match(/LED enclosure: ([^;.]+)/)?.[1]}</b></> : null}</p>}
        {pkgs.length > 0 && <div className="field"><label htmlFor="package_id">Package</label>{enq?.package_snapshot?.name && <p className="bw-ask">Customer asked about <b>{enq.package_snapshot.name}</b></p>}<select id="package_id" name="package_id" defaultValue={(enq?.package_snapshot?.name && pkgs.find((p) => p.name === enq.package_snapshot?.name)?.id) || ''}><option value="">{enq?.package_snapshot?.name && !pkgs.some((p) => p.name === enq.package_snapshot?.name) ? `Keep: ${enq.package_snapshot.name}` : 'No package'}</option>{pkgs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>}
        {(() => { const o = prices.find((x) => x.hours === hrs); if (!o) return null; const set = (n: number) => { const el = form.current?.elements.namedItem('quote') as HTMLInputElement | null; if (el) { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(el, String(n / 100)); el.dispatchEvent(new Event('input', { bubbles: true })); } }; return <div className="bw-price"><span>Your price for {hrs} {hrs === 1 ? 'hour' : 'hours'}</span><div><button type="button" onClick={() => set(o.plain_pence)}>Use {gbp0(o.plain_pence)}</button>{o.led_pence != null && <button type="button" onClick={() => set(o.led_pence as number)}>With LED {gbp0(o.led_pence)}</button>}</div></div>; })()}
        <div className="field"><label htmlFor="quote">Agreed price (£)</label><input id="quote" name="quote" type="number" step="0.01" min="0" inputMode="decimal" defaultValue={enq?.quote_pence != null ? enq.quote_pence / 100 : ''} /></div>
        <div className="field"><label htmlFor="staff_instructions">Instructions for crew <span className="muted">(visible to assigned staff)</span></label><textarea id="staff_instructions" name="staff_instructions" style={{ minHeight: 90 }} /></div>
      </section>

      <section data-step="Confirm" hidden={cur !== 'Confirm'}>
        <h2>Check and create</h2>
        <dl className="bw-sum">{sum.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v || '—'}</dd></div>)}</dl>
        <div className="opts">
          <label className="opt"><input type="radio" name="status" value="tentative" defaultChecked /><b>Hold the date</b><span>Keeps the date free for {s.hold_hours} hours while the customer decides. Released automatically if not confirmed.</span></label>
          <label className="opt"><input type="radio" name="status" value="confirmed" /><b>Confirm now</b><span>The customer has agreed. The date is booked straight away.</span></label>
        </div>
      </section>

      <div className="bw-nav">
        {i > 0 ? <button type="button" className="btn btn-ghost" onClick={() => go(i - 1)}><ArrowLeft size={17} aria-hidden="true" />Back</button> : <span />}
        {last ? <button key="create" type="submit" className="btn btn-primary"><Check size={17} aria-hidden="true" />Create booking</button> : <button key="next" type="button" className="btn btn-primary" onClick={next}>Next<ArrowRight size={17} aria-hidden="true" /></button>}
      </div>
    </form>
  );
}
