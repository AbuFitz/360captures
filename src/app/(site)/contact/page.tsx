import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE } from '@/lib/site';
import { IconInstagram, IconTikTok } from '@/components/Icons';
export const metadata: Metadata = { title: 'Contact', description: 'Planning an event? Email 360 Captures & Events or send an enquiry about your date, venue and guest numbers.' };
export default function Contact() {
  return (<>
    <div className="p-head round-b"><div className="wrap"><h1 className="poster p-xl">Get in <span className="hl">touch</span></h1><p className="body-l">Planning an event? Tell us what you have in mind.</p></div></div>
    <section className="blk blk-cream" style={{ marginTop: 'calc(-1 * clamp(32px, 6vw, 96px))', paddingTop: 'calc(clamp(56px, 8vw, 120px) + clamp(32px, 6vw, 96px))' }}><div className="wrap"><div className="rows">
      <div><h3>Email</h3><a className="big-link hl" href={`mailto:${SITE.email}`}>{SITE.email}</a></div>
      <div><h3>Enquiry form</h3><div style={{ display: 'grid', gap: 8 }}><Link className="big-link" href="/book">Tell us about your event →</Link><span className="muted">Date, venue and guest numbers help us check availability. An enquiry isn&rsquo;t a confirmed booking.</span></div></div>
      <div><h3>Follow</h3><div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}><a className="btn btn-ghost" href={SITE.instagram} target="_blank" rel="noopener noreferrer"><IconInstagram /> Instagram</a><a className="btn btn-ghost" href={SITE.tiktok} target="_blank" rel="noopener noreferrer"><IconTikTok /> TikTok</a></div></div>
    </div></div></section>
  </>);
}
