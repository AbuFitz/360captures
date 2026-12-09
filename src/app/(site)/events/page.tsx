import type { Metadata } from 'next';
import Link from 'next/link';
import { CtaBand } from '@/components/CtaBand';
export const metadata: Metadata = { title: 'Events we cover', description: '360 video booth hire for weddings, birthday parties, proms, graduation parties and corporate events across Hertfordshire, London and the UK.' };
const BLOCKS = [
  { id: 'weddings', h: 'Weddings', p: 'A fun way for your guests to celebrate together. Tell us your venue and date and we will check availability and talk through how the booth would work for your day.', type: 'wedding' },
  { id: 'corporate', h: 'Corporate events', p: 'An interactive experience for your team or guests. Share your venue, date and guest numbers and we will be in touch to discuss the details.', type: 'corporate' },
  { id: 'private', h: 'Birthdays, proms & graduations', p: 'Birthday parties, proms, graduation parties and many more. Tell us what you are planning and we will confirm how we can help.', type: 'other' },
];
export default function Events() {
  return (<>
    <div className="s-page"><div className="glitter" /><div className="wrap"><h1>Events we <span className="gold">cover</span></h1><p className="lede">From weddings to corporate celebrations, we create an experience guests enjoy together.</p></div></div>
    <section className="s-sec" style={{ paddingTop: 0 }}><div className="wrap"><div className="s-events" style={{ marginTop: 0 }}>
      {BLOCKS.map((b) => <div key={b.id} id={b.id} style={{ scrollMarginTop: 96, display: 'grid', gap: 18, padding: '40px 0', borderBottom: '1px solid var(--line)' }}>
        <h2 className="s-h2" style={{ fontSize: 'clamp(2.4rem,1.2rem + 5vw,5rem)' }}>{b.h}</h2><p className="lede" style={{ maxWidth: '36em' }}>{b.p}</p>
        <div><Link href={`/book?type=${b.type}`} className="btn btn-primary">Enquire</Link></div></div>)}
    </div></div></section>
    <CtaBand />
  </>);
}
