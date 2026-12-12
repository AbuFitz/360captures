'use client';
import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Clock, Sparkles } from 'lucide-react';
import { HoursEditor } from '@/components/admin/HoursEditor';
import type { DayHours } from '@/lib/hours';

type Props = { action: (f: FormData) => void | Promise<void>; name: string; hours: DayHours[] };
const STEPS = ['Welcome', 'Opening hours'] as const;

/** First-run welcome for the owner: confirm opening hours and default booking buffers, then land in the portal. */
export function WelcomeWizard({ action, name, hours }: Props) {
  const [i, setI] = useState(0); const form = useRef<HTMLFormElement>(null); const last = i === STEPS.length - 1;
  const go = (n: number) => { setI(n); requestAnimationFrame(() => form.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })); };
  return (
    <form ref={form} action={action} className="welcome-card" noValidate onKeyDown={(e) => { if (e.key === 'Enter' && !last && (e.target as HTMLElement).tagName !== 'BUTTON') e.preventDefault(); }}>
      <div className="bw-top"><p className="bw-count">Step {i + 1} of {STEPS.length}</p>
        <ol className="bw-bar" aria-label="Progress">{STEPS.map((t, n) => <li key={t} className={n < i ? 'done' : n === i ? 'on' : ''} aria-current={n === i ? 'step' : undefined}><span>{t}</span></li>)}</ol></div>

      <section hidden={i !== 0} className="wz">
        <span className="wz-ic"><Sparkles size={22} aria-hidden="true" /></span>
        <h1>Welcome, {name.split(' ')[0]}</h1>
        <p className="lead">One quick thing before you start, so the booking calendar matches how you actually work.</p>
        <ul className="wz-list"><li><Clock size={18} aria-hidden="true" /><div><b>Your opening hours</b><span>Which days you take bookings and between what times. It takes about a minute, and you can change it any time in Settings.</span></div></li></ul>
      </section>

      <section hidden={i !== 1} className="wz">
        <h2>When are you open?</h2>
        <p className="muted">Pick the hours you take bookings for each day. Start from a preset, or set one day and copy it across.</p>
        <HoursEditor initial={hours} />
      </section>

      <div className="bw-nav">
        {i > 0 ? <button type="button" className="btn btn-ghost" onClick={() => go(i - 1)}><ArrowLeft size={17} aria-hidden="true" />Back</button> : <span />}
        {last ? <button key="done" type="submit" className="btn btn-primary"><Check size={17} aria-hidden="true" />Finish setup</button> : <button key="next" type="button" className="btn btn-primary" onClick={() => go(i + 1)}>{i === 0 ? 'Get started' : 'Next'}<ArrowRight size={17} aria-hidden="true" /></button>}
      </div>
    </form>
  );
}
