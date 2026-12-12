import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AreaMap } from '@/components/AreaMap';
import { Closing, PageHead } from '@/components/Sections';
import { BookButton } from '@/components/BookButton';
import { AREAS, areaBySlug } from '@/lib/areas';
import { EVENT_PAGES } from '@/lib/events';
import { SITE } from '@/lib/site';

export function generateStaticParams() { return AREAS.map((a) => ({ slug: a.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = areaBySlug((await params).slug); if (!a) return {};
  return { title: a.metaTitle, description: a.metaDesc, alternates: { canonical: `/areas/${a.slug}` } };
}
export default async function AreaPage({ params }: { params: Promise<{ slug: string }> }) {
  const a = areaBySlug((await params).slug); if (!a) notFound();
  const pins = AREAS.map((x) => ({ name: x.name, lat: x.lat, lng: x.lng, href: x.slug === a.slug ? undefined : `/areas/${x.slug}`, active: x.slug === a.slug }));
  const ld = [
    { '@context': 'https://schema.org', '@type': 'Service', name: a.h1, serviceType: '360 video booth hire', provider: { '@type': 'Organization', name: SITE.name, email: SITE.email }, areaServed: { '@type': 'Place', name: a.name } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: a.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: '/' }, { '@type': 'ListItem', position: 2, name: 'Areas', item: '/areas' }, { '@type': 'ListItem', position: 3, name: a.name, item: `/areas/${a.slug}` }] },
  ];
  return (<>
    {ld.map((j, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(j) }} />)}
    <PageHead back={{ href: '/areas', label: 'All areas' }} kicker={a.name} tone="azure" title={a.h1} lead={a.lead} />
    <section className="sec tight"><div className="in areasplit">
      <div className="prose">{a.paras.map((t) => <p key={t}>{t}</p>)}
        <h2 className="h3">Venues we can work with</h2><ul className="chips">{a.venues.map((v) => <li key={v}>{v}</li>)}</ul>
        <div className="acts" style={{ marginTop: 28 }}><BookButton>Check your date</BookButton><Link className="btn btn-line" href="/packages">See packages</Link></div>
      </div>
      <div><AreaMap pins={pins} center={[a.lat, a.lng]} zoom={a.zoom} label={`Map showing ${a.name}`} /><p className="fine">Pins mark the towns and counties we cover, not an address.</p></div>
    </div></section>
    <section className="sec tight"><div className="in">
      <h2 className="h3">Events in {a.name}</h2>
      <ul className="chips">{EVENT_PAGES.map((e) => <li key={e.slug}><Link href={`/events/${e.slug}`}>{e.name}</Link></li>)}</ul>
      <h2 className="h3" style={{ marginTop: 48 }}>Nearby areas</h2>
      <ul className="chips">{a.nearby.map((s) => { const n = areaBySlug(s)!; return <li key={s}><Link href={`/areas/${s}`}>{n.name}</Link></li>; })}</ul>
      <h2 className="h3" style={{ marginTop: 48 }}>Questions</h2>
      <div className="faq">{a.faq.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
    </div></section>
    <Closing />
  </>);
}
