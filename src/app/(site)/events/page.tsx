import type { Metadata } from 'next';
import Link from 'next/link';
import { CtaBand } from '@/components/CtaBand';
import { Arrow } from '@/components/Icons';
export const metadata: Metadata = { title: 'Weddings & corporate events', description: '360 photo booth hire for weddings and corporate events across Hertfordshire, London and the UK.' };
export default function Events() {
  return (<>
    <div className="s-page"><div className="wrap"><h1>Events</h1><p className="lede" style={{ maxWidth: 640 }}>From weddings to corporate celebrations, our focus is on creating an experience guests can enjoy together.</p></div></div>
    <section className="s-sec" style={{ paddingBottom: 0 }}><div className="wrap s-events">
      <div id="weddings" className="ev2 ev-w" style={{ scrollMarginTop: 96 }}><span className="big" aria-hidden="true">01</span><span /><div><h2 style={{ fontSize: 'clamp(2.75rem, 1.5rem + 4vw, 5rem)', color: '#0a0a0b' }}>Weddings</h2><p>A fun way for your guests to celebrate together. Tell us your venue and date and we&rsquo;ll check availability and talk through how the booth would work for your day.</p><Link href="/book?type=wedding" className="go">Enquire about a wedding <Arrow /></Link></div></div>
      <div id="corporate" className="ev2 ev-c" style={{ scrollMarginTop: 96 }}><span className="big" aria-hidden="true">02</span><span /><div><h2 style={{ fontSize: 'clamp(2.75rem, 1.5rem + 4vw, 5rem)', color: '#17110a' }}>Corporate events</h2><p>An interactive experience for your team or guests. Share your venue, date and guest numbers and we&rsquo;ll be in touch to discuss the details.</p><Link href="/book?type=corporate" className="go">Enquire about a corporate event <Arrow /></Link></div></div>
    </div></section>
    <section className="s-sec" style={{ paddingBottom: 0 }}><div className="wrap"><p className="muted" style={{ maxWidth: '40em' }}>Planning something else? Birthdays and private celebrations are welcome to ask — <Link className="tlink" href="/book?type=other">tell us about it</Link> and we&rsquo;ll confirm whether we can help.</p></div></section>
    <CtaBand />
  </>);
}
