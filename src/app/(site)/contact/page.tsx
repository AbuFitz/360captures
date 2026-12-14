import type { Metadata } from 'next';
import { BookButton } from '@/components/BookButton';
import { Follow, PageHead } from '@/components/Sections';
import { SITE } from '@/lib/site';
import { AreaMap } from '@/components/AreaMap';
import { AREAS } from '@/lib/areas';
export const metadata: Metadata = { title: 'Contact', description: 'Planning an event? Email 360 Captures & Events or send an enquiry about your date, venue and guest numbers.' };
export default function Contact() {
  return (<>
    <PageHead kicker="Contact" tone="azure" title={<>Let&rsquo;s plan <em>your day</em></>} lead="Planning an event? Tell us what you have in mind and we’ll take it from there." short="Tell us what you have in mind." />
    <section className="sec tight"><div className="in">
      <a className="mail" href={`mailto:${SITE.email}`}>{SITE.email}</a>
      <p className="fine" style={{ margin: '14px 0 0' }}>Or message us on <a href={SITE.whatsapp} rel="noopener noreferrer" target="_blank" style={{ textDecoration: 'underline' }}>WhatsApp {SITE.phone}</a></p>
      <div className="acts" style={{ margin: '28px 0 64px' }}><BookButton>Send an enquiry</BookButton></div>
      <p className="fine">Date, venue and guest numbers help us check availability. An enquiry isn&rsquo;t a confirmed booking.</p>
      <h2 className="h3" style={{ marginTop: 64, marginBottom: 20 }}>Where we work</h2><AreaMap pins={AREAS.map((a) => ({ name: a.name, lat: a.lat, lng: a.lng, href: `/areas/${a.slug}` }))} center={[51.7, -0.1]} zoom={9} />
      <h2 className="h3" style={{ marginTop: 64, marginBottom: 12 }}>Follow</h2><Follow />
    </div></section>
  </>);
}
