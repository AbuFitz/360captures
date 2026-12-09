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
    <section className="pagehead"><div className="wrap"><span className="eyebrow">Events</span><h1 className="serif t-xxl">Whatever you&rsquo;re <em>celebrating</em></h1><p className="lead">From weddings to corporate celebrations, we create an experience guests enjoy together.</p></div></section>
    <section className="sec" style={{ paddingTop: 0 }}><div className="wrap"><div className="ev-list">
      {BLOCKS.map((b) => <div key={b.id} id={b.id} className="ev" style={{ scrollMarginTop: 96, gridTemplateColumns: undefined }}><h3>{b.h}</h3><p className="lead" style={{ fontSize: '1.1rem' }}>{b.p}</p><Link href={`/book?type=${b.type}`} className="btn btn-gold">Enquire</Link></div>)}
    </div></div></section>
    <CtaBand />
  </>);
}
