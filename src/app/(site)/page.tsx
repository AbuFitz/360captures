import Link from 'next/link';
import { BoothViewer } from '@/components/BoothViewer';
import { RealBooth } from '@/components/RealBooth';
import { SocialReel } from '@/components/SocialReel';
import { CtaBand } from '@/components/CtaBand';
import { BookButton } from '@/components/BookButton';
import { FAQ, getPublishedPackages } from '@/lib/public';
import { duration, gbp } from '@/lib/format';

export const dynamic = 'force-dynamic';

const I = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round', viewBox: '0 0 44 44', 'aria-hidden': true } as const;
const FEATURES = [
  { big: true, h: 'LED enclosure', p: 'A lit enclosure around the platform, so every clip has atmosphere before a single filter is applied.', i: <svg {...I}><circle cx="22" cy="22" r="16" /><circle cx="22" cy="22" r="8" />{Array.from({ length: 12 }, (_, k) => <circle key={k} cx={22 + 16 * Math.sin(k * Math.PI / 6)} cy={22 - 16 * Math.cos(k * Math.PI / 6)} r="1.5" fill="currentColor" />)}</svg> },
  { big: true, h: '4K visuals', p: 'Sharp slow-motion video, with the music of your choice laid over it.', i: <svg {...I}><rect x="4" y="9" width="36" height="26" rx="4" /><path d="M13 16v8h6M17 16v12M25 16v12M25 22l7-6M25 22l7 6" /></svg> },
  { h: 'Custom filters', p: 'Overlays and looks tailored to your event. Tell us what you want.', i: <svg {...I}><path d="M6 12h32M6 22h32M6 32h32" /><circle cx="15" cy="12" r="3" fill="#09080c" /><circle cx="29" cy="22" r="3" fill="#09080c" /><circle cx="19" cy="32" r="3" fill="#09080c" /></svg> },
  { h: 'Props', p: 'Something to hold, wear and show off with while the arm spins.', i: <svg {...I}><path d="M8 18c0-8 28-8 28 0M4 18h36M12 18v18h20V18" /></svg> },
  { h: 'Wireless', p: 'No trailing cables, so we can set up where your event actually is.', i: <svg {...I}><path d="M6 18a24 24 0 0 1 32 0M11 24a16 16 0 0 1 22 0M16 30a8 8 0 0 1 12 0" /><circle cx="22" cy="36" r="1.6" fill="currentColor" /></svg> },
  { h: 'Instant sharing', p: 'AirDrop, email, SMS and more, so guests leave with their clip.', i: <svg {...I}><path d="M22 30V8M14 16l8-8 8 8M8 24v12h28V24" /></svg> },
];
const EVENTS = [
  ['Weddings', 'Give every guest a turn on the platform, from the first dance to the last song.', 'wedding'],
  ['Corporate events', 'A talking point for launches, parties and away days.', 'corporate'],
  ['Birthdays', 'The party piece for milestone birthdays and everything in between.', 'other'],
  ['Proms & graduations', 'Big nights deserve a big clip to remember them by.', 'other'],
];

export default async function Home() {
  const pkgs = await getPublishedPackages();
  return (<>
    <section className="hero" aria-labelledby="hero-h"><div className="wrap hero-grid">
      <div>
        <span className="eyebrow">360 video booth hire &middot; Hertfordshire &amp; UK-wide</span>
        <h1 id="hero-h" className="serif t-xxl">The 360 video booth for <em>your event</em></h1>
        <p className="lead">Guests step onto the platform, our arm circles them, and seconds later they&rsquo;re holding a slow-motion clip to share. We bring the booth and the team to run it.</p>
        <div className="hero-acts"><BookButton>Check your date</BookButton><Link href="/experience" className="btn btn-line">How it works</Link></div>
        <div className="hero-tags" aria-label="Highlights"><span className="tag">LED enclosure</span><span className="tag">4K visuals</span><span className="tag">Custom filters</span><span className="tag">Props</span></div>
      </div>
      <div className="hero-booth-wrap"><svg className="spin-badge" viewBox="0 0 200 200" aria-hidden="true" focusable="false"><defs><path id="sb" d="M100,100 m-80,0 a80,80 0 1,1 160,0 a80,80 0 1,1 -160,0" /></defs><circle cx="100" cy="100" r="98" fill="#09080c" stroke="#e8c474" strokeOpacity=".5" /><text><textPath href="#sb">360 VIDEO BOOTH HIRE • SLOW-MOTION •&nbsp;</textPath></text><text x="100" y="118" textAnchor="middle" style={{ font: '800 44px var(--serif)', letterSpacing: '-0.05em', fill: '#f4efe6' }}>360°</text></svg><BoothViewer className="hero-booth" /></div>
    </div></section>

    <div className="loud" aria-hidden="true"><div className="loud-in">{[0, 1].map((k) => <div key={k} style={{ display: 'flex' }}>{['360°', 'Slow-motion', 'LED lit', '4K', 'Instant share', 'Props'].map((w) => <span key={w}>{w}</span>)}</div>)}</div></div>

    <section className="sec" aria-labelledby="what-h"><div className="wrap">
      <div className="sec-head"><span className="eyebrow">What is a 360 video booth?</span><h2 id="what-h" className="serif t-xl">A camera that <em>circles your guests</em></h2><p className="lead">Unlike a photo booth that takes stills, a 360 booth films a short slow-motion video from every angle — the kind of clip people actually post.</p></div>
      <ol className="swipe steps">
        <li className="step"><h3>Step on</h3><p>Guests stand on the platform — on their own or with friends — and strike a pose, dance or grab a prop.</p></li>
        <li className="step"><h3>Spin</h3><p>The arm carrying the camera sweeps around them, filming a smooth 360-degree clip in a few seconds.</p></li>
        <li className="step"><h3>Share</h3><p>The clip is turned into slow-motion video with music and effects, ready to share straight away.</p></li>
      </ol>
    </div></section>

    <section className="sec" style={{ paddingTop: 0 }} aria-labelledby="real-h"><div className="wrap">
      <div className="sec-head"><span className="eyebrow">The real thing</span><h2 id="real-h" className="serif t-xl">Our booth, <em>at an event</em></h2></div>
      <RealBooth />
    </div></section>

    <section className="sec" style={{ paddingTop: 0 }} aria-labelledby="feat-h"><div className="wrap">
      <div className="sec-head"><span className="eyebrow">What we bring</span><h2 id="feat-h" className="serif t-xl">The booth, the lights <em>and the team</em></h2></div>
      <div className="feat-grid">{FEATURES.map((f) => <article key={f.h} className={`feat${f.big ? ' big' : ''}`}>{f.i}<div><h3>{f.h}</h3><p>{f.p}</p></div></article>)}</div>
      <p className="note">Every booking includes on-site staff who set up, run the booth throughout your event and pack down.</p>
    </div></section>

    <section className="sec" style={{ paddingTop: 0 }} aria-labelledby="ev-h"><div className="wrap">
      <div className="sec-head"><span className="eyebrow">Events</span><h2 id="ev-h" className="serif t-xl">Whatever you&rsquo;re <em>celebrating</em></h2></div>
      <div className="ev-list">{EVENTS.map(([h, p, t]) => <div key={h} className="ev"><h3>{h}</h3><p>{p}</p><BookButton type={t} className="go">Enquire →</BookButton></div>)}</div>
    </div></section>

    <section className="sec" style={{ paddingTop: 0 }} aria-labelledby="soc-h"><SocialReel /></section>

    <section id="packages" className="sec" style={{ paddingTop: 0, scrollMarginTop: 80 }} aria-labelledby="pk-h"><div className="wrap">
      <div className="sec-head"><span className="eyebrow">Packages</span><h2 id="pk-h" className="serif t-xl">Choose your <em>time on the platform</em></h2></div>
      <div className="pk-grid">
        {pkgs.length ? pkgs.slice(0, 2).map((p, i) => (
          <div key={p.id} className={`pk${i === 0 ? ' feat-pk' : ''}`}><h3>{p.name}</h3><span className="price">{duration(p.duration_minutes)} · {p.price_pence == null ? 'Enquire for pricing' : gbp(p.price_pence)}</span><p className="muted">{p.summary}</p><BookButton packageId={p.id} className="arrow-link">Enquire about this package →</BookButton></div>
        )) : [0, 1].map((i) => (
          <div key={i} className={`pk${i === 0 ? ' feat-pk' : ''}`}><h3>{i === 0 ? 'Package one' : 'Package two'}</h3><span className="price">Enquire for pricing</span>
            <ul><li>LED enclosure</li><li>Props</li><li>Custom filters</li><li>Instant video sharing</li><li>On-site staff to run the booth</li></ul>
            <BookButton className="arrow-link">Enquire about this package →</BookButton></div>
        ))}
      </div>
      <p className="note">Both packages include the LED enclosure, props, custom filters, instant sharing and on-site staff. We&rsquo;ll confirm hours and pricing for your date when you enquire.</p>
    </div></section>

    <section className="sec" style={{ paddingTop: 0 }} aria-labelledby="book-h"><div className="wrap">
      <div className="sec-head"><span className="eyebrow">Booking</span><h2 id="book-h" className="serif t-xl">From enquiry <em>to your event</em></h2></div>
      <ol className="swipe steps">
        <li className="step"><h3>Tell us about it</h3><p>Send the date, venue and roughly how many guests. Not sure of the date yet? Say so — that&rsquo;s fine.</p></li>
        <li className="step"><h3>We confirm</h3><p>We check availability and talk through your package, filters and music. Nothing is booked until we confirm it.</p></li>
        <li className="step"><h3>We run it</h3><p>Our team arrive, set up and operate the booth throughout your event, then pack down.</p></li>
      </ol>
    </div></section>

    <section className="sec" style={{ paddingTop: 0 }} aria-labelledby="where-h"><div className="wrap cover">
      <h2 id="where-h" className="serif t-xl">Based in Hertfordshire. <em>Covering the UK.</em></h2>
      <div style={{ display: 'grid', gap: 18 }}><p className="lead">We&rsquo;re local to Watford and the surrounding area, and we travel for the right event. Tell us where you are.</p>
        <div className="chips"><span className="chip on">Hertfordshire</span><span className="chip">Watford</span><span className="chip">London</span><span className="chip">Luton</span><span className="chip">Harrow</span><span className="chip">Essex</span><span className="chip">Anywhere in the UK</span></div></div>
    </div></section>

    <section id="faq" className="sec" style={{ paddingTop: 0, scrollMarginTop: 80 }} aria-labelledby="faq-h"><div className="wrap">
      <div className="sec-head"><span className="eyebrow">Questions</span><h2 id="faq-h" className="serif t-xl">Good to <em>know</em></h2></div>
      <div className="faq">{FAQ.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
    </div></section>

    <CtaBand />
  </>);
}
