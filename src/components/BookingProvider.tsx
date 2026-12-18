'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { EnquiryForm } from './EnquiryForm';
import type { PublicPackage } from '@/lib/public';
import type { HireOption } from '@/lib/pricing-shared';
import { syncDialogScroll } from '@/lib/dialog-scroll';

export type BookingPreset = { type?: string; packageId?: string; hireHours?: number };
const Ctx = createContext<{ open: (preset?: BookingPreset) => void }>({ open: () => {} });
export const useBooking = () => useContext(Ctx);

export function BookingProvider({ packages, hireOptions, children }: { packages: PublicPackage[]; hireOptions: HireOption[]; children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [session, setSession] = useState<{ id: number; preset: BookingPreset }>({ id: 0, preset: {} });
  const complete = useRef(false);
  const busy = useRef(false);
  const open = useCallback((preset: BookingPreset = {}) => {
    // Closing/reopening keeps the draft and any in-flight request. A completed enquiry starts fresh.
    if (!busy.current) {
      const fresh = complete.current;
      setSession(previous => fresh || previous.id === 0
        ? { id: previous.id + 1, preset }
        : { ...previous, preset: { ...previous.preset, ...preset } });
      complete.current = false;
    }
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
    syncDialogScroll();
  }, []);
  const close = useCallback(() => dialog.current?.close(), []);
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    el.addEventListener('close', syncDialogScroll);
    return () => { el.removeEventListener('close', syncDialogScroll); el.close(); syncDialogScroll(); };
  }, []);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (!params.has('book')) return;
    const hours = Number(params.get('hours'));
    open({ type: params.get('type') ?? undefined, packageId: params.get('package') ?? undefined, hireHours: hireOptions.some((o) => o.hours === hours) ? hours : undefined });
    history.replaceState(null, '', location.pathname + location.hash);
  }, [open, hireOptions]);
  return <Ctx.Provider value={{ open }}>
    {children}
    <dialog ref={dialog} className="sheet" aria-labelledby="sheet-h" onClick={e => { if (e.target === dialog.current) close(); }}>
      <div className="sheet-in">
        <header className="sheet-bar"><h2 id="sheet-h">Enquire about your event</h2><button type="button" className="sheet-x" onClick={close} aria-label="Close booking form"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button></header>
        {session.id > 0 && <div className="sheet-body"><EnquiryForm key={session.id} packages={packages} hireOptions={hireOptions} initialPackage={session.preset.packageId ?? ''} initialType={session.preset.type ?? ''} initialHours={session.preset.hireHours} onClose={close} onBusy={value => { busy.current = value; }} onDone={() => { complete.current = true; }} /></div>}
      </div>
    </dialog>
  </Ctx.Provider>;
}
