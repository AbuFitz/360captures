'use client';
import { useEffect, useRef, useState } from 'react';
import { IconWhatsApp } from './Icons';
import { SITE } from '@/lib/site';

const href = (text: string) => `https://wa.me/${SITE.whatsappNumber}?text=${encodeURIComponent(text)}`;

/** Round button on every public page. Opens a small panel of ready-made questions; each one opens WhatsApp with the message typed in. */
export function WhatsAppButton() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', key); };
  }, [open]);
  return (
    <div className="wa" ref={root}>
      {open && (
        <div className="wa-panel" role="dialog" aria-label="Message us on WhatsApp">
          <div className="wa-head"><span className="wa-ico"><IconWhatsApp /></span><div><strong>Message us on WhatsApp</strong><span>Pick a question and we&rsquo;ll open WhatsApp with it ready to send.</span></div></div>
          <ul>
            {SITE.whatsappQuestions.map((q) => (
              <li key={q.label}><a href={href(q.text)} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>{q.label}<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 10h12M11 5l5 5-5 5" /></svg></a></li>
            ))}
          </ul>
          <p className="wa-num">WhatsApp number {SITE.phone}</p>
        </div>
      )}
      <button ref={btn} type="button" className="wa-btn" aria-label="Message us on WhatsApp" aria-expanded={open} onClick={() => setOpen((o) => !o)}><IconWhatsApp /></button>
    </div>
  );
}
