import Link from 'next/link';
import { BookButton } from './BookButton';
import { Brand } from './Brand';
import { IconFacebook, IconInstagram, IconTikTok } from './Icons';
import { SITE } from '@/lib/site';

export function Footer() {
  const links = [...SITE.nav.filter((n) => n.href !== '/contact'), { href: '/areas', label: 'Areas' }, { href: '/contact', label: 'Contact' }];
  return (
    <footer className="foot">
      <div className="in foot-grid">
        <div className="foot-brand">
          <Brand size={64} />
          <p>360 video booth hire for events. Based in Hertfordshire, covering London and the UK.</p>
          <div className="soc"><a href={SITE.instagram} rel="noopener noreferrer" target="_blank" aria-label="Instagram"><IconInstagram /></a><a href={SITE.tiktok} rel="noopener noreferrer" target="_blank" aria-label="TikTok"><IconTikTok /></a><a href={SITE.facebook} rel="noopener noreferrer" target="_blank" aria-label="Facebook"><IconFacebook /></a></div>
        </div>
        <nav aria-label="Footer" className="foot-links"><h2>Explore</h2>{links.map((n) => <Link key={n.href} href={n.href}>{n.label}</Link>)}</nav>
        <div className="foot-contact"><h2>Get in touch</h2>
          <BookButton className="btn btn-gold">Enquire now</BookButton>
          <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
          <a href={SITE.whatsapp} rel="noopener noreferrer" target="_blank">WhatsApp {SITE.phone}</a>
        </div>
      </div>
      <div className="in foot-base"><span>© {new Date().getFullYear()} {SITE.name}</span><span className="foot-legal"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></span></div>
    </footer>
  );
}
