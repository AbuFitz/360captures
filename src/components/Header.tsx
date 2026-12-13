'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { IconFacebook, IconInstagram, IconTikTok } from './Icons';
import { SITE } from '@/lib/site';
import { useBooking } from './BookingProvider';
import { syncDialogScroll } from '@/lib/dialog-scroll';

export function Header({ brand }: { brand: React.ReactNode }) {
  const path = usePathname();
  const { open: book } = useBooking();
  const dlg = useRef<HTMLDialogElement>(null);
  const [solid, setSolid] = useState(false);
  useEffect(() => { const f = () => setSolid(window.scrollY > 24); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f); }, []);
  useEffect(() => { const d = dlg.current; if (!d) return; const f = syncDialogScroll; d.addEventListener('close', f); return () => d.removeEventListener('close', f); }, []);
  useEffect(() => { if (dlg.current?.open) dlg.current.close(); }, [path]);
  const open = () => { dlg.current?.showModal(); document.body.classList.add('menu-open'); };
  const close = () => dlg.current?.close();
  const cur = (h: string) => (h === path ? 'page' : undefined);
  return (
    <header className={`nav${solid ? ' solid' : ''}`}>
      {brand}
      <nav className="nav-links" aria-label="Main">{SITE.nav.map((n) => <Link key={n.href} href={n.href} aria-current={cur(n.href)}>{n.label}</Link>)}</nav>
      <div className="nav-r">
        <button type="button" className="btn btn-white nav-book" onClick={() => book()}>Book now <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" /></svg></button>
        <button type="button" className="nav-menu" onClick={open} aria-haspopup="dialog" aria-controls="site-menu" aria-label="Open menu"><span /><span /></button>
      </div>
      <dialog id="site-menu" ref={dlg} className="menu" aria-label="Site menu">
        <div className="menu-top">{brand}<button type="button" autoFocus className="nav-menu x" onClick={close} aria-label="Close menu"><span /><span /></button></div>
        <nav aria-label="Mobile">
          {[{ href: '/', label: 'Home' }, ...SITE.nav].map((n) => <Link key={n.href} href={n.href} aria-current={cur(n.href)} onClick={close}>{n.label}</Link>)}
        </nav>
        <div className="menu-foot">
          <button type="button" className="btn btn-gold" onClick={() => { close(); book(); }}>Enquire now</button>
          <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
          <div className="soc"><a href={SITE.instagram} rel="noopener noreferrer" target="_blank" aria-label="Instagram"><IconInstagram /></a><a href={SITE.tiktok} rel="noopener noreferrer" target="_blank" aria-label="TikTok"><IconTikTok /></a><a href={SITE.facebook} rel="noopener noreferrer" target="_blank" aria-label="Facebook"><IconFacebook /></a></div>
        </div>
      </dialog>
    </header>
  );
}
