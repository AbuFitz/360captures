import Link from 'next/link';
import { Brand } from './Brand';
import { IconInstagram, IconTikTok } from './Icons';
import { SITE } from '@/lib/site';

export function Footer() {
  return (
    <footer className="s-foot">
      <div className="wrap">
        <p className="s-foot-big gold" aria-hidden="true">360 Captures</p>
        <div className="s-foot-grid">
          <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}><Brand dark /><p style={{ maxWidth: 300, color: '#a7a7b3' }}>360 photo booth hire. Based in Hertfordshire, available across the UK.</p>
            <div className="social"><a href={SITE.instagram} rel="noopener noreferrer" target="_blank" aria-label="360 Captures on Instagram"><IconInstagram /></a><a href={SITE.tiktok} rel="noopener noreferrer" target="_blank" aria-label="360 Captures on TikTok"><IconTikTok /></a></div></div>
          <div><h2>Experience</h2><ul><li><Link href="/experience">The 360 booth</Link></li><li><Link href="/events">Events</Link></li><li><Link href="/#packages">Packages</Link></li><li><Link href="/#faq">FAQ</Link></li></ul></div>
          <div><h2>Company</h2><ul><li><Link href="/about">About</Link></li><li><Link href="/contact">Contact</Link></li><li><Link href="/book">Book now</Link></li></ul></div>
          <div><h2>Get in touch</h2><ul><li><a href={`mailto:${SITE.email}`}>{SITE.email}</a></li></ul></div>
        </div>
        <div className="s-foot-base"><span>© {new Date().getFullYear()} {SITE.name}</span><span><Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link></span></div>
      </div>
    </footer>
  );
}
