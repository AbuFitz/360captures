import Link from 'next/link';
import { BookButton } from './BookButton';
import { IconFacebook, IconInstagram, IconTikTok } from './Icons';
import { SITE } from '@/lib/site';

export function Footer() {
  return (
    <footer className="foot">
      <div className="in foot-grid">
        <div className="foot-brand"><p>360 video booth hire for events. Based in Hertfordshire, covering London and the UK.</p></div>
        <nav aria-label="Footer"><h2>Site</h2>{[...SITE.nav, ...SITE.footerNav].map((n) => <Link key={n.href} href={n.href}>{n.label}</Link>)}<Link href="/areas">Areas</Link><BookButton className="flink">Enquire now</BookButton></nav>
        <div><h2>Say hello</h2><a href={`mailto:${SITE.email}`}>{SITE.email}</a>
          <a href={SITE.whatsapp} rel="noopener noreferrer" target="_blank">WhatsApp {SITE.phone}</a>
          <div className="soc"><a href={SITE.instagram} rel="noopener noreferrer" target="_blank" aria-label="Instagram"><IconInstagram /></a><a href={SITE.tiktok} rel="noopener noreferrer" target="_blank" aria-label="TikTok"><IconTikTok /></a><a href={SITE.facebook} rel="noopener noreferrer" target="_blank" aria-label="Facebook"><IconFacebook /></a></div></div>
      </div>
      <div className="in foot-base"><span>© {new Date().getFullYear()} {SITE.name}</span><span><Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link></span></div>
    </footer>
  );
}
