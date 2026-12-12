import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BookButton } from '@/components/BookButton';
import { Closing, INCLUDED, MOMENTS, PageHead, Title } from '@/components/Sections';
import { PackageCards } from '@/components/PackageCards';
import { EVENT_PAGES, eventBySlug } from '@/lib/events';
import { getHireOptions } from '@/lib/pricing';
import { PHOTOS } from '@/lib/photos';

export const dynamic = 'force-dynamic';
export function generateStaticParams() { return EVENT_PAGES.map((e) => ({ slug: e.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const e = eventBySlug((await params).slug); return e ? { title: e.title, description: e.lead } : {};
}
export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const e = eventBySlug((await params).slug); if (!e) notFound();
  const prices = await getHireOptions();
  const others = EVENT_PAGES.filter((x) => x.slug !== e.slug);
  const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: e.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
  return (<>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
    <PageHead back={{ href: '/events', label: 'All events' }} kicker={e.name} title={e.title} lead={e.lead} short={e.short} />

    <section className="sec tight"><div className="in">
      <div className="acts"><BookButton type={e.type}>Enquire now</BookButton><a className="btn btn-line" href="#packages">See prices</a></div>
      <div className="evp">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <figure className="evp-main"><img src={PHOTOS.enclosure.src} alt={PHOTOS.enclosure.alt} width={PHOTOS.enclosure.w} height={PHOTOS.enclosure.h} decoding="async" /></figure>
        {e.photos.slice(0, 2).map((i) => (
          <figure key={MOMENTS[i].src} className="evp-side">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={MOMENTS[i].src} alt={MOMENTS[i].cap} width={405} height={720} loading="lazy" decoding="async" />
          </figure>))}
      </div>
    </div></section>

    <section className="sec noir round"><div className="in">
      <Title a={`Why it works for`} b={e.name.toLowerCase()} />
      <ol className="why">{e.points.map(([h, p], i) => <li key={h}><span aria-hidden="true">{String(i + 1).padStart(2, '0')}</span><div><h3>{h}</h3><p>{p}</p></div></li>)}</ol>
    </div></section>

    <section className="sec cream"><div className="in">
      <Title a="Make it" b="yours" />
      <ul className="ideas">{e.ideas.map(([h, p]) => <li key={h}><h3>{h}</h3><p>{p}</p></li>)}</ul>
      <p className="fine">Custom filters are included. Tell us your idea when you enquire.</p>
    </div></section>

    <section className="sec"><div className="in tl-wrap">
      <div className="tl-head"><Title a="How the booth" b="fits your day" /><p className="lead">A common way to use it. We will fit around your timings.</p></div>
      <ol className="tl">{e.timeline.map(([h, p]) => <li key={h}><h3>{h}</h3><p>{p}</p></li>)}</ol>
    </div></section>

    <section className="sec noir round" id="packages"><div className="in">
      <Title a="Pick your time" b="on the platform" />
      <PackageCards options={prices.options} />
      <h3 className="both">Every hire includes</h3>
      <ul className="chips">{INCLUDED.map(([h]) => <li key={h}>{h}</li>)}</ul>
      <p className="fine">Enquire and we&rsquo;ll check your date. Nothing is booked until we confirm.</p>
    </div></section>

    <section className="sec"><div className="in faq-wrap">
      <div className="faq-head"><Title a={`${e.name}:`} b="your questions" /><p className="lead">More on the <Link href="/packages">packages page</Link>, or <Link href="/contact">get in touch</Link>.</p></div>
      <div className="faq">{e.faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
    </div></section>

    <section className="sec tight"><div className="in">
      <p className="kick">More events</p>
      <ul className="evc">{others.map((o) => <li key={o.slug}><Link href={`/events/${o.slug}`} className="evc-card"><span className="evc-t">{o.name}</span><span className="evc-d">{o.short}</span></Link></li>)}</ul>
    </div></section>
    <Closing />
  </>);
}
