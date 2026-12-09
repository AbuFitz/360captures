'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { IconInstagram, IconTikTok } from './Icons';
import { SITE } from '@/lib/site';

export function Header({ brand, drawerBrand }: { brand: React.ReactNode; drawerBrand: React.ReactNode }) {
  const path = usePathname();
  const dlg = useRef<HTMLDialogElement>(null);
  const open = () => { dlg.current?.showModal(); document.body.classList.add('menu-open'); };
  const close = () => dlg.current?.close();
  useEffect(() => { const d = dlg.current; if (!d) return; const f = () => document.body.classList.remove('menu-open'); d.addEventListener('close', f); return () => d.removeEventListener('close', f); }, []);
  useEffect(() => { if (dlg.current?.open) dlg.current.close(); }, [path]);
  const cur = (h: string) => (h === path ? 'page' : undefined);
  return (
    <header className="fnav">
      <div className="fnav-bar">
        {brand}
        <nav className="fnav-links" aria-label="Main">{SITE.nav.map((n) => <Link key={n.href} href={n.href} aria-current={cur(n.href)}>{n.label}</Link>)}</nav>
        <div className="fnav-right">
          <Link href="/book" className="book-pill" aria-current={cur('/book')}><span>Book now</span></Link>
          <button type="button" className="menu-btn" onClick={open} aria-haspopup="dialog">Menu</button>
        </div>
      </div>
      <dialog ref={dlg} className="fmenu" aria-label="Site menu">
        <div className="fmenu-in">
          <div className="fmenu-top">{drawerBrand}<button type="button" className="fmenu-x" onClick={close}>Close</button></div>
          <nav aria-label="Mobile">
            {SITE.nav.map((n) => <Link key={n.href} href={n.href} aria-current={cur(n.href)} onClick={close}>{n.label}<span aria-hidden="true">↗</span></Link>)}
            <Link href="/book" aria-current={cur('/book')} onClick={close}>Book now<span aria-hidden="true">↗</span></Link>
          </nav>
          <div className="fmenu-foot"><a href={`mailto:${SITE.email}`}>{SITE.email}</a>
            <div className="social"><a href={SITE.instagram} rel="noopener noreferrer" target="_blank" aria-label="360 Captures on Instagram"><IconInstagram /></a><a href={SITE.tiktok} rel="noopener noreferrer" target="_blank" aria-label="360 Captures on TikTok"><IconTikTok /></a></div></div>
        </div>
      </dialog>
    </header>
  );
}
