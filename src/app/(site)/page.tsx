import { BookButton } from '@/components/BookButton';
import { AreaMap } from '@/components/AreaMap';
import Link from 'next/link';
import { AREAS } from '@/lib/areas';
import { ExperienceStage } from '@/components/ExperienceStage';
import { PackageCards } from '@/components/PackageCards';
import { MediaReel } from '@/components/MediaReel';
import { Closing, EventPanels, Follow, INCLUDED, STEPS, Title } from '@/components/Sections';
import { FAQ } from '@/lib/public';
import { SITE } from '@/lib/site';
import { mediaExists } from '@/lib/media';
import { Icon4K, IconFilter, IconLayers } from '@/components/Icons';

export const dynamic = 'force-dynamic';
const INCLUDES = ['Props', 'Custom filters', 'Instant video sharing', 'On-site staff to run the booth', 'Set-up and pack-down'];

export default async function Home() {
  const heroD = mediaExists('hero-desktop.webp') ? '/media/hero-desktop.webp' : '/media/booth-enclosure.webp';
  const orb = mediaExists('hero-mobile.webp') ? '/media/hero-mobile.webp' : '/media/booth-platform.webp';
  const heroM = mediaExists('hero-mobile.webp') ? '/media/hero-mobile.webp' : '/media/booth-platform.webp';
  const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };
  return (<>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
    <div className="hero-wrap home-hero"><section className="hero">
      <div className="in hero-in">
        <p className="pill"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="8" width="13" height="10" rx="2" /><path d="m15 12 6-3v8l-6-3" /><circle cx="6" cy="5" r="2" /><circle cx="11" cy="5" r="2" /></svg>360 video booth hire</p>
        <h1 className="d0">Your event,<br /><em>in 360°.</em></h1>
        <p className="lead">Guests step onto the platform, our camera arm circles them, and seconds later they&rsquo;re holding a share-worthy clip.</p>
        <div className="acts"><BookButton className="btn btn-white">Book your event <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" /></svg></BookButton><a className="btn btn-outline" href="#moments"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M7 5v14l12-7z" /></svg>See it in action</a></div>
        <ul className="hero-feats d-only"><li><Icon4K />4K visuals</li><li><IconFilter />Custom filters</li><li><IconLayers />Props included</li></ul>
      </div>
      <div className="hero-art">
        <picture>
          <source media="(max-width: 899px)" srcSet={heroM} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={heroD} alt="The 360 Captures & Events booth: platform with colour-changing LED edge, ring light on a pole, branded totem and rope barriers" fetchPriority="high" />
        </picture>
      </div>
      <a className="hero-scroll" href="#how">Step inside <span aria-hidden="true">↓</span></a><ul className="hero-feats m-only"><li><Icon4K />4K visuals</li><li><IconFilter />Custom filters</li><li><IconLayers />Props included</li></ul>
    </section></div>

    <section id="how" className="sec noir round how-section"><div className="in">
      <Title n="01" a="Step on." b="Spin. Share." />
      <ExperienceStage steps={STEPS} />
    </div></section>

    <section className="sec noir round wyg"><div className="in">
      <Title n="02" a="The booth," b="and everything around it." />
      <div className="wyg-grid">
        <figure className="wyg-fig"><span className="frame-corners" aria-hidden="true" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={orb} alt="The 360 video booth with its LED enclosure lit" loading="lazy" decoding="async" />
          <figcaption>LED enclosure, platform and arm, set up at your venue.</figcaption>
        </figure>
        <div>
          <div className="feature-details">{INCLUDED.map(([h, t], i) => <details key={h} open={i === 0}><summary><span className="feature-index" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>{h}<span className="feature-plus" aria-hidden="true">+</span></summary><p>{t}</p></details>)}</div>
          <a className="btn btn-gold wyg-cta" href="#packages">See packages</a>
        </div>
      </div>
    </div></section>

    <section className="sec events-section"><div className="in">
      <Title n="03" a="Whatever you&rsquo;re" b="celebrating" />
      <EventPanels />
    </div></section>

    <section id="packages" className="sec noir round"><div className="in">
      <Title n="04" a="Choose your time" b="on the platform" />
      <PackageCards />
      <h3 className="both">Every package includes</h3><ul className="chips">{INCLUDES.map((x) => <li key={x}>{x}</li>)}</ul>
      <p className="fine">We&rsquo;ll confirm availability for your date when you enquire.</p>
    </div></section>

    <section id="moments" className="sec"><div className="in">
      <Title n="05" a="Always" b="on the move" />
      <MediaReel />
      <div className="social-follow"><Follow /></div>
    </div></section>

    <section className="sec noir round"><div className="in areasplit">
      <div>
        <Title n="06" a="Where" b="we work" />
        <p className="lead">Based in Hertfordshire and covering Watford, London, Luton, Harrow, Essex and the rest of the UK.</p>
        <ul className="chips" style={{ marginTop: 24 }}>{AREAS.map((x) => <li key={x.slug}><Link href={`/areas/${x.slug}`}>{x.name}</Link></li>)}</ul>
        <p className="fine"><Link className="tlink" href="/areas">All areas we cover</Link></p>
      </div>
      <AreaMap pins={AREAS.map((x) => ({ name: x.name, lat: x.lat, lng: x.lng, href: `/areas/${x.slug}` }))} center={[51.7, -0.1]} zoom={9} />
    </div></section>

    <section id="faq" className="sec"><div className="in faq-wrap">
      <div className="faq-head"><Title n="07" a="Good to" b="know" /><p className="lead">Something we haven&rsquo;t covered? Email <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p></div>
      <div className="faq">{FAQ.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
    </div></section>

    <Closing />
  </>);
}
