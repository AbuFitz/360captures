import { BookButton } from '@/components/BookButton';
import { Gallery } from '@/components/Gallery';
import { PHOTOS } from '@/lib/photos';
import { Bokeh } from '@/components/Bokeh';
import { MediaReel } from '@/components/MediaReel';
import { Closing, EventRows, Follow, Included, Steps } from '@/components/Sections';
import { FAQ, getPublishedPackages } from '@/lib/public';
import { PRICES } from '@/lib/pricing';
import { mediaExists } from '@/lib/media';

export const dynamic = 'force-dynamic';
const INCLUDES = ['Props', 'Custom filters', 'Instant video sharing', 'On-site staff to run the booth', 'Set-up and pack-down'];

export default async function Home() {
  const heroD = mediaExists('hero-desktop.webp') ? '/media/hero-desktop.webp' : '/media/booth-enclosure.webp';
  const heroM = mediaExists('hero-mobile.webp') ? '/media/hero-mobile.webp' : '/media/booth-platform.webp';
  return (<>
    <div className="hero-wrap"><section className="hero">
      <Bokeh />
      <div className="in hero-in">
        <p className="kick">360 video booth hire · Hertfordshire &amp; UK-wide</p>
        <h1 className="d0">A slow-motion 360° clip of <em>every guest.</em></h1>
        <p className="lead">Guests step onto the platform, our camera arm circles them, and seconds later they&rsquo;re holding a clip to share. We bring the booth and the team to run it.</p>
        <div className="acts"><BookButton>Book now</BookButton><a className="btn btn-line" href="#moments">See it in action</a></div>
      </div>
      <div className="hero-art">
        <picture>
          <source media="(max-width: 899px)" srcSet={heroM} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={heroD} alt="The 360 Captures & Events booth: platform with colour-changing LED edge, ring light on a pole, branded totem and rope barriers" fetchPriority="high" />
        </picture>
      </div>
      <a className="hero-hint" href="#how"><span>Discover the experience</span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></a>
    </section></div>

    <section id="how" className="sec aur"><div className="in split">
      <div><p className="kick">How it works</p><h2 className="d2">Step on. Spin. <em>Share.</em></h2><Steps /></div>
      <figure className="side ringed"><img src={PHOTOS.platform.src} alt={PHOTOS.platform.alt} width={PHOTOS.platform.w} height={PHOTOS.platform.h} loading="lazy" decoding="async" /></figure>
    </div></section>

    <section className="sec fx"><Bokeh opacity={0.4} /><div className="in">
      <p className="kick">What you get</p><h2 className="d2">The booth, the lights <em>and the team</em></h2>
      <Included />
    </div></section>

    <section className="sec tight"><div className="in"><Gallery items={[PHOTOS.enclosure, PHOTOS.platform]} /></div></section>

    <section className="sec"><div className="in">
      <p className="kick">Events</p><h2 className="d2">Whatever you&rsquo;re <em>celebrating</em></h2>
      <EventRows />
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

    <section id="faq" className="sec"><div className="in narrow">
      <p className="kick">Questions</p><h2 className="d2">Good to <em>know</em></h2>
      <div className="faq">{FAQ.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
    </div></section>

    <Closing />
  </>);
}
