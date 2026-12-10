import { BookButton } from '@/components/BookButton';
import { Hotspots } from '@/components/Hotspots';
import { PHOTOS } from '@/lib/photos';
import { Bokeh } from '@/components/Bokeh';
import { MediaReel } from '@/components/MediaReel';
import { Closing, EventPanels, Follow, INCLUDED, Steps } from '@/components/Sections';
import { FAQ, getPublishedPackages } from '@/lib/public';
import { PRICES } from '@/lib/pricing';
import { SITE } from '@/lib/site';
import { mediaExists } from '@/lib/media';
import { Icon4K, IconFilter, IconLayers } from '@/components/Icons';

export const dynamic = 'force-dynamic';
const INCLUDES = ['Props', 'Custom filters', 'Instant video sharing', 'On-site staff to run the booth', 'Set-up and pack-down'];

export default async function Home() {
  const heroD = mediaExists('hero-desktop.webp') ? '/media/hero-desktop.webp' : '/media/booth-enclosure.webp';
  const heroM = mediaExists('hero-mobile.webp') ? '/media/hero-mobile.webp' : '/media/booth-platform.webp';
  return (<>
    <div className="hero-wrap"><section className="hero">
      <div className="in hero-in">
        <p className="pill"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="8" width="13" height="10" rx="2" /><path d="m15 12 6-3v8l-6-3" /><circle cx="6" cy="5" r="2" /><circle cx="11" cy="5" r="2" /></svg>360 video booth hire</p>
        <h1 className="d0">A slow-motion <em>360° experience</em> for your event.</h1>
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
      <ul className="hero-feats m-only"><li><Icon4K />4K visuals</li><li><IconFilter />Custom filters</li><li><IconLayers />Props included</li></ul>
      <a className="hero-hint" href="#how"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 6 6 6 6-6M6 12l6 6 6-6" /></svg><span>Explore the experience</span></a>
    </section></div>

    <section id="how" className="sec aur"><div className="in">
      <p className="kick">How it works</p><h2 className="d2">Step on. Spin. <em>Share.</em></h2>
      <Steps />
    </div></section>

    <section className="sec fx"><Bokeh opacity={0.35} /><div className="in">
      <p className="kick">What you get</p><h2 className="d2">The booth, the lights <em>and the team</em></h2>
      <div className="bento">
        <figure className="bento-img ringed"><img src={PHOTOS.platform.src} alt={PHOTOS.platform.alt} width={PHOTOS.platform.w} height={PHOTOS.platform.h} loading="lazy" decoding="async" /></figure>
        {INCLUDED.map(([h, t], i) => <article key={h} className="tile"><span className="tile-n">{String(i + 1).padStart(2, '0')}</span><h3>{h}</h3><p>{t}</p></article>)}
        <a className="tile tile-go" href="#packages"><h3>See packages</h3><p>Hire lengths and prices.</p><span className="ev-go" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14m-6-6 6 6-6 6" /></svg></span></a>
      </div>
    </div></section>

    <section className="sec"><div className="in">
      <p className="kick">The set-up</p><h2 className="d2">Take a closer look <em>at the kit</em></h2>
      <div className="hs-pair">
        <Hotspots photo={PHOTOS.enclosure} spots={[{ x: 58, y: 40, label: 'Curved enclosure with LED strips' }, { x: 80, y: 40, label: 'Branded totem with tablet' }, { x: 20, y: 57, label: 'Props table' }, { x: 39, y: 68, label: 'Rope and posts to mark the queue' }]} />
        <Hotspots photo={PHOTOS.platform} spots={[{ x: 24, y: 14, label: 'Ring light and phone on a pole' }, { x: 37, y: 44, label: 'Branded totem' }, { x: 40, y: 87, label: 'Platform with colour-changing LED edge' }, { x: 83, y: 74, label: 'Rope and steel posts' }]} />
      </div>
    </div></section>

    <section className="sec"><div className="in">
      <p className="kick">Events</p><h2 className="d2">Whatever you&rsquo;re <em>celebrating</em></h2>
      <EventPanels />
    </div></section>

    <section id="packages" className="sec aur"><div className="in">
      <p className="kick">Packages</p><h2 className="d2">Choose your time <em>on the platform</em></h2>
      <div className="pks">{PRICES.map((c) => (
        <article key={c.hours} className="pk"><h3>{c.hours} hours</h3>
          <dl className="rates"><div><dt>With LED enclosure</dt><dd>£{c.led}</dd></div><div><dt>Without enclosure</dt><dd>£{c.plain}</dd></div></dl>
          <p>Props and custom filters included.</p>
          <BookButton className="btn btn-gold">Enquire about this</BookButton></article>
      ))}</div>
      <h3 className="both">Every package includes</h3><ul className="chips">{INCLUDES.map((x) => <li key={x}>{x}</li>)}</ul>
      <p className="fine">We&rsquo;ll confirm availability for your date when you enquire.</p>
    </div></section>

    <section id="moments" className="sec aur"><div className="in">
      <p className="kick">Real events, real clips</p><h2 className="d2">Always <em>on the move</em></h2>
      <MediaReel />
      <div style={{ height: 48 }} /><Follow />
    </div></section>

    <section id="faq" className="sec"><div className="in faq-wrap">
      <div className="faq-head"><p className="kick">Questions</p><h2 className="d2">Good to <em>know</em></h2><p className="lead">Something we haven&rsquo;t covered? Email <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p></div>
      <div className="faq">{FAQ.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
    </div></section>

    <Closing />
  </>);
}
