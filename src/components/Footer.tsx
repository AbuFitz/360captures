import Link from 'next/link';
import { Brand } from './Brand';
import { IconFacebook, IconInstagram, IconTikTok } from './Icons';
import { SITE } from '@/lib/site';
import { BookButton } from './BookButton';

export function Footer() {
  return (
    <footer className="s-foot">
      <div className="wrap">
        <p className="foot-word" aria-hidden="true">360 Captures</p>
        <div className="foot-grid">
          <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}><Brand /><p className="muted" style={{ maxWidth: 300 }}>360 video booth hire. Based in Hertfordshire, covering anywhere in the UK.</p>
            <div className="social"><a href={SITE.instagram} rel="noopener noreferrer" target="_blank" aria-label="360 Captures on Instagram"><IconInstagram /></a><a href={SITE.tiktok} rel="noopener noreferrer" target="_blank" aria-label="360 Captures on TikTok"><IconTikTok /></a><a href={SITE.facebook} rel="noopener noreferrer" target="_blank" aria-label="360 Captures on Facebook"><IconFacebook /></a></div></div>
          <div><h2>Explore</h2><ul><li><Link href="/experience">The booth</Link></li><li><Link href="/events">Events</Link></li><li><Link href="/#packages">Packages</Link></li><li><Link href="/#faq">FAQ</Link></li></ul></div>
          <div><h2>Company</h2><ul><li><Link href="/about">About</Link></li><li><Link href="/contact">Contact</Link></li><li><BookButton className="foot-link">Book now</BookButton></li></ul></div>
          <div><h2>Get in touch</h2><ul><li><a href={`mailto:${SITE.email}`}>{SITE.email}</a></li></ul></div>
        </div>
        <div className="foot-base"><span>© {new Date().getFullYear()} {SITE.name}</span><span><Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link></span></div>
      </div>
    </footer>
  );
}
