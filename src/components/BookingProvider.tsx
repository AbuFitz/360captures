'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { EnquiryForm } from './EnquiryForm';
import type { PublicPackage } from '@/lib/public';

type Preset = { type?: string; packageId?: string };
const Ctx = createContext<{ open: (p?: Preset) => void }>({ open: () => {} });
export const useBooking = () => useContext(Ctx);

/** Booking is always a popup: a bottom sheet on phones, a centred panel on larger screens. */
export function BookingProvider({ packages, children }: { packages: PublicPackage[]; children: React.ReactNode }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [seed, setSeed] = useState({ n: 0, type: '', pkg: '' });
  const stale = useRef(false);
  const open = useCallback((p: Preset = {}) => {
    setSeed((s) => (p.type || p.packageId || stale.current || s.n === 0 ? { n: s.n + 1, type: p.type ?? '', pkg: p.packageId ?? '' } : s));
    stale.current = false;
    const d = dlg.current; if (d && !d.open) { d.showModal(); document.body.classList.add('menu-open'); }
  }, []);
  const close = useCallback(() => dlg.current?.close(), []);
  useEffect(() => {
    const d = dlg.current; if (!d) return;
    const onClose = () => document.body.classList.remove('menu-open');
    d.addEventListener('close', onClose); return () => d.removeEventListener('close', onClose);
  }, []);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.has('book')) { open({ type: q.get('type') ?? undefined, packageId: q.get('package') ?? undefined }); window.history.replaceState(null, '', window.location.pathname + window.location.hash); }
  }, [open]);
  return (
    <Ctx.Provider value={{ open }}>
      {children}
      <dialog ref={dlg} className="sheet" aria-labelledby="sheet-h" onClick={(e) => { if (e.target === dlg.current) close(); }}>
        <div className="sheet-in">
          <div className="sheet-bar"><span className="sheet-grab" aria-hidden="true" /><h2 id="sheet-h">Check your date</h2><button type="button" className="sheet-x" onClick={close} aria-label="Close booking form">✕</button></div>
          <div className="sheet-body">
            <p className="sheet-lede">Tell us about your event and we&rsquo;ll come back on availability. <strong>An enquiry isn&rsquo;t a confirmed booking.</strong></p>
            {seed.n > 0 && <EnquiryForm key={seed.n} packages={packages} initialPackage={seed.pkg} initialType={seed.type} onClose={close} onDone={() => { stale.current = true; }} />}
          </div>
        </div>
      </dialog>
    </Ctx.Provider>
  );
}
