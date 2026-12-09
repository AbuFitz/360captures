import type { Metadata } from 'next';
import Link from 'next/link';
import { Orbit } from '@/components/Orbit';
import { CtaBand } from '@/components/CtaBand';
export const metadata: Metadata = { title: 'The 360 video booth', description: 'A wireless 360 video booth with LED enclosure, HD visuals, music of your choice, instant sharing and custom filters, for events across the UK.' };
const ROWS = [
  ['Wireless booth', 'We can set the 360 video booth up anywhere you like.'],
  ['HD visuals with any music of your choice', 'Your guests, in slow motion, to a track you pick.'],
  ['Instant video sharing', 'AirDrop, email, SMS and more options, available on the day.'],
  ['Custom filters', 'Available to tailor to your special event.'],
  ['LED enclosure', 'Included in our packages.'],
  ['On-site staff', 'Our team operates the booth throughout your event.'],
];
export default function Experience() {
  return (<>
    <div className="s-page"><div className="glitter" /><div className="wrap s-two" style={{ alignItems: 'center' }}>
      <div><h1>Our 360 <span className="gold">video booth</span></h1><p className="lede">Step on, strike a pose, and get filmed from every angle. We bring the booth and the staff to run it.</p><div className="hero-acts"><Link href="/book" className="btn btn-primary">Book now</Link></div></div>
      <Orbit />
    </div></div>
    <section className="s-sec"><div className="wrap">
      <h2 className="s-h2">What you <span className="gold">get</span></h2>
      <ol className="s-feats">{ROWS.map(([h, p]) => <li key={h}><h3>{h}</h3><p>{p}</p></li>)}</ol>
      <p className="muted small" style={{ marginTop: 24 }}>Photographs of the booth in action will appear here once the client approves them.</p>
    </div></section>
    <CtaBand />
  </>);
}
