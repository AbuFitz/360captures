import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE } from '@/lib/site';
import { IconInstagram, IconTikTok } from '@/components/Icons';
export const metadata: Metadata = { title: 'Contact', description: 'Planning an event? Email 360 Captures & Events or send an enquiry about your date, venue and guest numbers.' };
export default function Contact() {
  return (<>
    <div className="s-page"><div className="wrap"><h1>Contact</h1><p className="lede">Planning an event? Tell us what you have in mind.</p></div></div>
    <section className="s-sec"><div className="wrap" style={{ maxWidth: 820 }}><div className="s-contact">
      <div><span className="muted small">Email</span><a className="big gold" href={`mailto:${SITE.email}`}>{SITE.email}</a></div>
      <div><span className="muted small">Enquiry form</span><Link className="big" href="/book">Tell us about your event →</Link><span className="muted small">Date, venue and guest numbers help us check availability. An enquiry isn&rsquo;t a confirmed booking.</span></div>
      <div><span className="muted small">Follow us</span><div className="social-row" style={{ marginTop: 6 }}><a className="btn btn-line" href={SITE.instagram} target="_blank" rel="noopener noreferrer"><IconInstagram /> Instagram</a><a className="btn btn-line" href={SITE.tiktok} target="_blank" rel="noopener noreferrer"><IconTikTok /> TikTok</a></div></div>
    </div></div></section>
  </>);
}
