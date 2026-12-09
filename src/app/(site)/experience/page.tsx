import type { Metadata } from 'next';
import Link from 'next/link';
import { CtaBand } from '@/components/CtaBand';
export const metadata: Metadata = { title: 'The 360 video booth', description: 'A wireless 360 video booth with LED enclosure, HD visuals, music of your choice, instant sharing and custom filters, for events across the UK.' };
const ROWS = [
  ['Wireless booth', 'We can set the 360 video booth up anywhere you like.'],
  ['HD visuals, your music', 'Your guests in slow motion, to any music of your choice.'],
  ['Instant video sharing', 'AirDrop, email, SMS and more options, available on the day.'],
  ['Custom filters', 'Available to tailor to your special event.'],
  ['LED enclosure', 'Included in our packages.'],
  ['On-site staff', 'Our team operates the booth throughout your event.'],
];
export default function Experience() {
  return (<>
    <div className="p-head round-b"><div className="wrap"><h1 className="poster p-xl">The <span className="hl">360</span> booth</h1><p className="body-l">Step on, strike a pose and get filmed from every angle. We bring the booth and the staff to run it.</p><div className="p-hero-acts"><Link href="/book" className="btn btn-gold">Book now</Link></div></div></div>
    <section className="blk blk-cream" style={{ marginTop: 'calc(-1 * clamp(32px, 6vw, 96px))', paddingTop: 'calc(clamp(72px, 10vw, 160px) + clamp(32px, 6vw, 96px))' }}><div className="wrap">
      <h2 className="poster p-md">What you <span className="hl">get</span></h2>
      <div className="rows" style={{ marginTop: 40 }}>{ROWS.map(([h, p]) => <div key={h}><h3>{h}</h3><p className="body-l">{p}</p></div>)}</div>
      <p className="muted" style={{ marginTop: 28 }}>Photographs of the booth in action will appear here once the client approves them.</p>
    </div></section>
    <CtaBand />
  </>);
}
