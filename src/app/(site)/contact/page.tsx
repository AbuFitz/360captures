import type { Metadata } from 'next';
import { BookButton } from '@/components/BookButton';
import { SITE } from '@/lib/site';
import { IconFacebook, IconInstagram, IconTikTok } from '@/components/Icons';
export const metadata: Metadata = { title: 'Contact', description: 'Planning an event? Email 360 Captures & Events or send an enquiry about your date, venue and guest numbers.' };
export default function Contact() {
  return (<>
    <section className="pagehead"><div className="wrap"><span className="eyebrow">Contact</span><h1 className="serif t-xxl">Get in <em>touch</em></h1><p className="lead">Planning an event? Tell us what you have in mind.</p></div></section>
    <section className="sec" style={{ paddingTop: 0 }}><div className="wrap"><div className="rows">
      <div><h3>Email</h3><a className="big-link" href={`mailto:${SITE.email}`}>{SITE.email}</a></div>
      <div><h3>Enquiry form</h3><div style={{ display: 'grid', gap: 8 }}><BookButton className="big-link">Tell us about your event →</BookButton><span className="muted">Date, venue and guest numbers help us check availability. An enquiry isn&rsquo;t a confirmed booking.</span></div></div>
      <div><h3>Follow</h3><div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}><a className="btn btn-line" href={SITE.instagram} target="_blank" rel="noopener noreferrer"><IconInstagram /> Instagram</a><a className="btn btn-line" href={SITE.tiktok} target="_blank" rel="noopener noreferrer"><IconTikTok /> TikTok</a><a className="btn btn-line" href={SITE.facebook} target="_blank" rel="noopener noreferrer"><IconFacebook /> Facebook</a></div></div>
    </div></div></section>
  </>);
}
