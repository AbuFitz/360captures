import { BookButton } from '@/components/BookButton';
import { Gallery } from '@/components/Gallery';
import { PHOTOS } from '@/lib/photos';
import { Bokeh } from '@/components/Bokeh';
import { TikTokStrip } from '@/components/TikTokStrip';
import { Closing, EventRows, Follow, Included, Moments, Steps } from '@/components/Sections';
import { FAQ, getPublishedPackages } from '@/lib/public';
import { duration, gbp } from '@/lib/format';

export const dynamic = 'force-dynamic';
const INCLUDES = ['Props', 'Custom filters', 'Instant video sharing', 'On-site staff to run the booth', 'Set-up and pack-down'];

export default async function Home() {
  const pkgs = (await getPublishedPackages()).slice(0, 2);
  const cards = pkgs.length
    ? pkgs.map((p) => ({ id: p.id, name: p.name, price: `${duration(p.duration_minutes)} · ${p.price_pence == null ? 'Enquire for pricing' : gbp(p.price_pence)}`, note: p.summary }))
    : [{ id: '', name: '4 hours', price: 'Enquire for pricing', note: 'Choose with or without the LED enclosure.' }, { id: '', name: '6 hours', price: 'Enquire for pricing', note: 'Choose with or without the LED enclosure.' }];
  return (<>
    <section className="hero">
      <Bokeh />
      <picture>
        <source media="(min-width: 760px)" srcSet="/media/booth-enclosure.webp" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/media/booth-platform.webp" alt="The 360 Captures & Events booth: a platform with colour-changing LED edge, ring light and branded totem" fetchPriority="high" />
      </picture>
      <div className="in hero-in">
        <p className="kick">360 video booth hire · Hertfordshire &amp; UK-wide</p>
        <h1 className="d0">A slow-motion 360° clip of <em>every guest.</em></h1>
        <p className="lead">Guests step onto the platform, our camera arm circles them, and seconds later they&rsquo;re holding a clip to share. We bring the booth and the team to run it.</p>
        <div className="acts"><BookButton>Check your date</BookButton><a className="btn btn-line" href="#how">See how it works</a></div>
      </div>
    </section>

    <div className="band" aria-hidden="true"><div className="band-in">{[0, 1].map((k) => <div key={k} style={{ display: 'flex' }}>{['360° video booth', 'Slow-motion', 'LED lit', '4K', 'Instant sharing', 'Props'].map((w) => <span key={w}>{w}</span>)}</div>)}</div></div>

    <section id="how" className="sec light"><div className="in split">
      <div><p className="kick">How it works</p><h2 className="d2">Step on. Spin. <em>Share.</em></h2><Steps /></div>
      <figure className="side"><img src={PHOTOS.platform.src} alt={PHOTOS.platform.alt} width={PHOTOS.platform.w} height={PHOTOS.platform.h} loading="lazy" decoding="async" /></figure>
    </div></section>

    <section className="sec fx"><Bokeh opacity={0.4} /><div className="glow" style={{ right: '-10%', top: '10%' }} /><div className="in">
      <p className="kick">What you get</p><h2 className="d2">The booth, the lights <em>and the team</em></h2>
      <Included />
    </div></section>

    <section className="sec tight"><div className="in"><Gallery items={[PHOTOS.enclosure, PHOTOS.platform]} /></div></section>

    <section className="sec"><div className="in">
      <p className="kick">Events</p><h2 className="d2">Whatever you&rsquo;re <em>celebrating</em></h2>
      <EventRows />
    </div></section>

    <section id="packages" className="sec light"><div className="in">
      <p className="kick">Packages</p><h2 className="d2">Choose your time <em>on the platform</em></h2>
      <div className="pks">{cards.map((c, i) => (
        <article key={i} className="pk"><h3>{c.name}</h3><p className="price">{c.price}</p><p>{c.note}</p>
          <BookButton packageId={c.id || undefined} className="btn btn-ink">Enquire about this</BookButton></article>
      ))}</div>
      <h3 className="both">Every package includes</h3><ul className="chips">{INCLUDES.map((x) => <li key={x}>{x}</li>)}</ul>
      <p className="fine">We&rsquo;ll confirm hours and pricing for your date when you enquire.</p>
    </div></section>

    <section className="sec fx"><div className="glow" style={{ left: '-15%', top: '0' }} /><div className="in">
      <p className="kick">Live from our TikTok</p><h2 className="d2">See it <em>in action</em></h2>
      <TikTokStrip />
      <div style={{ height: 40 }} /><Moments />
      <div style={{ height: 48 }} /><Follow />
    </div></section>

    <section id="faq" className="sec"><div className="in narrow">
      <p className="kick">Questions</p><h2 className="d2">Good to <em>know</em></h2>
      <div className="faq">{FAQ.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
    </div></section>

    <Closing />
  </>);
}
