import Link from 'next/link';
import { BoothViewer } from '@/components/BoothViewer';
import { SocialReel } from '@/components/SocialReel';
import { CtaBand } from '@/components/CtaBand';
import { FAQ, getPublishedPackages } from '@/lib/public';
import { duration, gbp } from '@/lib/format';

export const dynamic = 'force-dynamic';

const I = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round', viewBox: '0 0 44 44', 'aria-hidden': true } as const;
const FEATURES = [
  { big: true, h: 'LED enclosure', p: 'A lit enclosure around the platform, so every clip has atmosphere before a single filter is applied.', i: <svg {...I}><circle cx="22" cy="22" r="16" /><circle cx="22" cy="22" r="8" />{Array.from({ length: 12 }, (_, k) => <circle key={k} cx={22 + 16 * Math.sin(k * Math.PI / 6)} cy={22 - 16 * Math.cos(k * Math.PI / 6)} r="1.5" fill="currentColor" />)}</svg> },
  { big: true, h: '4K visuals', p: 'Crisp 360 video, shot slowly so guests can see themselves properly.', i: <svg {...I}><rect x="4" y="9" width="36" height="26" rx="4" /><path d="M13 16v8h6M17 16v12M25 16v12M25 22l7-6M25 22l7 6" /></svg> },
  { h: 'Custom filters', p: 'Tailored to your special event. Tell us the look you want.', i: <svg {...I}><path d="M6 12h32M6 22h32M6 32h32" /><circle cx="15" cy="12" r="3" fill="#09080c" /><circle cx="29" cy="22" r="3" fill="#09080c" /><circle cx="19" cy="32" r="3" fill="#09080c" /></svg> },
  { h: 'Props', p: 'Something to hold, wear and show off with.', i: <svg {...I}><path d="M8 18c0-8 28-8 28 0M4 18h36M12 18v18h20V18" /></svg> },
  { h: 'Wireless', p: 'No cables across the floor. We can set up almost anywhere you like.', i: <svg {...I}><path d="M6 18a24 24 0 0 1 32 0M11 24a16 16 0 0 1 22 0M16 30a8 8 0 0 1 12 0" /><circle cx="22" cy="36" r="1.6" fill="currentColor" /></svg> },
  { h: 'Instant sharing', p: 'AirDrop, email, SMS and more, available on the day.', i: <svg {...I}><path d="M22 30V8M14 16l8-8 8 8M8 24v12h28V24" /></svg> },
];
const EVENTS = [
  ['Weddings', 'Give every guest a moment on the platform, from the first dance to the last song.', '/events#weddings'],
  ['Corporate events', 'A talking point for launches, parties and away days.', '/events#corporate'],
  ['Birthday parties', 'The party piece for milestone birthdays and everything in between.', '/events#private'],
  ['Proms & graduations', 'Big nights deserve a big clip to remember them by.', '/events#private'],
];

export default async function Home() {
  const pkgs = await getPublishedPackages();
  return (<>
    <section className="hero" aria-labelledby="hero-h"><div className="wrap hero-grid">
      <div>
        <span className="eyebrow">Hertfordshire &middot; UK-wide</span>
        <h1 id="hero-h" className="serif t-xxl">Book your <em>360</em> experience</h1>
        <p className="lead">A 360 video booth for weddings, birthdays, proms and corporate events — set up and run by our team, anywhere in the UK.</p>
        <div className="hero-acts"><Link href="/book" className="btn btn-gold">Book now</Link><Link href="/experience" className="btn btn-line">Explore the booth</Link></div>
        <div className="hero-tags" aria-label="Highlights"><span className="tag">LED enclosure</span><span className="tag">4K visuals</span><span className="tag">Custom filters</span><span className="tag">Props</span></div>
      </div>
      <BoothViewer className="hero-booth" />
    </div></section>

    <section className="sec" aria-labelledby="how-h"><div className="wrap">
      <div className="sec-head"><span className="eyebrow">How it works</span><h2 id="how-h" className="serif t-xl">Three steps to <em>your date</em></h2></div>
      <div className="steps">
        <div className="step"><h3>Tell us about your event</h3><p>Send the date, venue and roughly how many guests. If the date isn&rsquo;t fixed yet, say so — that&rsquo;s fine.</p></div>
        <div className="step"><h3>We confirm the details</h3><p>We check availability and talk through your package, your filters and your music. Nothing is booked until we confirm it.</p></div>
        <div className="step"><h3>We set up and run it</h3><p>Our staff arrive, set up the booth and operate it throughout your event. All you do is enjoy it.</p></div>
      </div>
    </div></section>

    <section className="sec" style={{ paddingTop: 0 }} aria-labelledby="feat-h"><div className="wrap">
      <div className="sec-head"><span className="eyebrow">The booth</span><h2 id="feat-h" className="serif t-xl">Built for the <em>moment</em></h2></div>
      <div className="feat-grid">{FEATURES.map((f) => <article key={f.h} className={`feat${f.big ? ' big' : ''}`}>{f.i}<div><h3>{f.h}</h3><p>{f.p}</p></div></article>)}</div>
    </div></section>

    <section className="sec" style={{ paddingTop: 0 }} aria-labelledby="ev-h"><div className="wrap">
      <div className="sec-head"><span className="eyebrow">Events</span><h2 id="ev-h" className="serif t-xl">Whatever you&rsquo;re <em>celebrating</em></h2></div>
      <div className="ev-list">{EVENTS.map(([h, p, href]) => <Link key={h} href={href} className="ev"><h3>{h}</h3><p>{p}</p><span className="go">Find out more →</span></Link>)}</div>
    </div></section>

    <section className="sec" style={{ paddingTop: 0 }} aria-labelledby="soc-h"><SocialReel /></section>

    <section id="packages" className="sec" style={{ paddingTop: 0, scrollMarginTop: 80 }} aria-labelledby="pk-h"><div className="wrap">
      <div className="sec-head"><span className="eyebrow">Packages</span><h2 id="pk-h" className="serif t-xl">Choose your <em>time on the platform</em></h2></div>
      <div className="pk-grid">
        {pkgs.length ? pkgs.slice(0, 2).map((p, i) => (
          <Link key={p.id} href={`/book?package=${p.id}`} className={`pk${i === 0 ? ' feat-pk' : ''}`}><h3>{p.name}</h3><span className="price">{duration(p.duration_minutes)} · {p.price_pence == null ? 'Enquire for pricing' : gbp(p.price_pence)}</span><p className="muted">{p.summary}</p><span className="arrow-link">Enquire about this package →</span></Link>
        )) : [0, 1].map((i) => (
          <div key={i} className={`pk${i === 0 ? ' feat-pk' : ''}`}><h3>{i === 0 ? 'Package one' : 'Package two'}</h3><span className="price">Enquire for pricing</span>
            <ul><li>LED enclosure</li><li>Props</li><li>Custom filters</li><li>Instant video sharing</li><li>On-site staff to operate the booth</li></ul>
            <Link href="/book" className="arrow-link">Enquire about this package →</Link></div>
        ))}
      </div>
      <p className="note">Both packages include the LED enclosure, props, custom filters, instant sharing and on-site staff. We&rsquo;ll confirm hours and pricing for your date when you enquire.</p>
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
