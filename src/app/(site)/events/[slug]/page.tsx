import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BookButton } from '@/components/BookButton';
import { Closing, PageHead } from '@/components/Sections';
import { EVENT_PAGES, eventBySlug } from '@/lib/events';

export function generateStaticParams() { return EVENT_PAGES.map((e) => ({ slug: e.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const e = eventBySlug((await params).slug); return e ? { title: e.title, description: e.lead } : {};
}
export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const e = eventBySlug((await params).slug); if (!e) notFound();
  return (<>
    <PageHead back={{ href: '/events', label: 'All events' }} kicker="Events" tone="rose" title={e.title} lead={e.lead} />
    <section className="sec tight"><div className="in">
      <div className="acts" style={{ marginBottom: 48 }}><BookButton type={e.type}>Check your date</BookButton><Link className="btn btn-line" href="/events">All events</Link></div>
      <p style={{ marginBottom: 16, opacity: .75 }}>The booth as we set it up. See <Link href="/gallery">real clips and photos</Link> from past events.</p>
      <div className="fgrid">{e.media.map((m) => <figure key={m}><img src={m} alt="The 360 Captures booth set up" loading="lazy" decoding="async" /></figure>)}</div>
    </div></section>
    <section className="sec tight"><div className="in"><dl className="pts">{e.points.map(([h, p]) => <div key={h}><dt>{h}</dt><dd>{p}</dd></div>)}</dl></div></section>
    <Closing />
  </>);
}
