'use client';
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Play, X } from 'lucide-react';
import { TIKTOK_IDS } from '@/lib/tiktok';
import { SITE } from '@/lib/site';

/** "See it in action": the client's own TikToks in a popup you can flick through. Muted until the viewer turns sound on. */
export function VideoPopup({ className = 'btn btn-outline', children }: { className?: string; children?: React.ReactNode }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(0); const [open, setOpen] = useState(false);
  const n = TIKTOK_IDS.length;
  useEffect(() => { const d = dlg.current; if (!d) return; const c = () => setOpen(false); d.addEventListener('close', c); return () => d.removeEventListener('close', c); }, []);
  const show = () => { setI(0); setOpen(true); dlg.current?.showModal(); };
  const hide = () => dlg.current?.close();
  const go = (d: number) => setI((v) => (v + d + n) % n);
  return (<>
    <button type="button" className={className} onClick={show}><Play size={18} strokeWidth={2} aria-hidden="true" />{children ?? 'Watch it in action'}</button>
    <dialog ref={dlg} className="vp" aria-label="Videos from 360 Captures & Events" onClick={(e) => { if (e.target === dlg.current) hide(); }}>
      {open && <div className="vp-in">
        <button type="button" className="vp-x" onClick={hide} aria-label="Close videos"><X size={20} aria-hidden="true" /></button>
        <div className="vp-stage">
          <button type="button" className="vp-nav" onClick={() => go(-1)} aria-label="Previous video"><ChevronLeft size={22} aria-hidden="true" /></button>
          <div className="vp-frame"><iframe key={TIKTOK_IDS[i]} title={`Video ${i + 1} of ${n}`} src={`https://www.tiktok.com/player/v1/${TIKTOK_IDS[i]}?autoplay=1&muted=1&loop=1&controls=1&description=0&music_info=0&rel=0&native_context_menu=0`} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div>
          <button type="button" className="vp-nav" onClick={() => go(1)} aria-label="Next video"><ChevronRight size={22} aria-hidden="true" /></button>
        </div>
        <div className="vp-foot"><span>{i + 1} of {n}</span><a className="tlink" href={`${SITE.tiktok}/video/${TIKTOK_IDS[i]}`} target="_blank" rel="noopener noreferrer">Open on TikTok</a></div>
      </div>}
    </dialog>
  </>);
}
