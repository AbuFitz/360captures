import type { Metadata } from 'next';
import Link from 'next/link';
import { CtaBand } from '@/components/CtaBand';
export const metadata: Metadata = { title: 'Events we cover', description: '360 video booth hire for weddings, birthday parties, proms, graduation parties and corporate events across Hertfordshire, London and the UK.' };
const BLOCKS = [
  { id: 'weddings', h: 'Weddings', p: 'A fun way for your guests to celebrate together. Tell us your venue and date and we will check availability and talk through how the booth would work for your day.', type: 'wedding', c: 'blk-cream' },
  { id: 'corporate', h: 'Corporate events', p: 'An interactive experience for your team or guests. Share your venue, date and guest numbers and we will be in touch to discuss the details.', type: 'corporate', c: 'blk-night' },
  { id: 'private', h: 'Birthdays, proms & graduations', p: 'Birthday parties, proms, graduation parties and many more. Tell us what you are planning and we will confirm how we can help.', type: 'other', c: 'blk-violet' },
];
export default function Events() {
  return (<>
    <div className="p-head"><div className="wrap"><h1 className="poster p-xl">Events we <span className="hl">cover</span></h1><p className="body-l">From weddings to corporate celebrations, we create an experience guests enjoy together.</p></div></div>
    {BLOCKS.map((b, i) => <section key={b.id} id={b.id} className={`blk ${b.c} round-t`} style={{ marginTop: 'calc(-1 * clamp(32px, 6vw, 96px))', scrollMarginTop: 0 }}><div className="wrap" style={{ display: 'grid', gap: 24 }}>
      <h2 className="poster p-lg">{b.h}</h2><p className="body-l">{b.p}</p><div><Link href={`/book?type=${b.type}`} className={`btn ${i === 0 ? 'btn-ink' : 'btn-gold'}`}>Enquire</Link></div></div></section>)}
    <CtaBand />
  </>);
}
