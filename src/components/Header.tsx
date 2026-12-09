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
    <header className="p-nav">
      <div className="p-pill">
        {brand}
        <nav className="p-links" aria-label="Main">{SITE.nav.map((n) => <Link key={n.href} href={n.href} aria-current={cur(n.href)}>{n.label}</Link>)}</nav>
        <div className="p-right">
          <Link href="/book" className="p-book" aria-current={cur('/book')}><span>Book now</span></Link>
          <button type="button" className="p-menu" onClick={open} aria-haspopup="dialog">Menu</button>
        </div>
      </div>
      <dialog ref={dlg} className="p-sheet" aria-label="Site menu">
        <div className="p-sheet-in">
          <div className="p-sheet-top">{drawerBrand}<button type="button" className="p-sheet-x" onClick={close}>Close</button></div>
          <nav aria-label="Mobile">
            {SITE.nav.map((n) => <Link key={n.href} href={n.href} aria-current={cur(n.href)} onClick={close}>{n.label}</Link>)}
            <Link href="/book" aria-current={cur('/book')} onClick={close}>Book now</Link>
          </nav>
          <div className="p-sheet-foot"><a href={`mailto:${SITE.email}`}>{SITE.email}</a>
            <div className="social"><a href={SITE.instagram} rel="noopener noreferrer" target="_blank" aria-label="360 Captures on Instagram"><IconInstagram /></a><a href={SITE.tiktok} rel="noopener noreferrer" target="_blank" aria-label="360 Captures on TikTok"><IconTikTok /></a></div></div>
        </div>
      </dialog>
    </header>
  );
}
