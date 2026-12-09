import Link from 'next/link';
import { Orbit } from '@/components/Orbit';
import { CtaBand } from '@/components/CtaBand';
import { FAQ, getPublishedPackages } from '@/lib/public';
import { duration, gbp } from '@/lib/format';

export const dynamic = 'force-dynamic';
const EVENTS = ['Weddings', 'Birthday parties', 'Proms', 'Graduation parties', 'Corporate events'];
const FEATURES = [
  ['Wireless booth', 'No cables, no fuss. We can set the 360 video booth up anywhere you like.'],
  ['HD visuals with music of your choice', 'Slow-motion 360 video, set to the track you pick.'],
  ['Instant video sharing', 'Guests can get their clip straight away — AirDrop, email, SMS and more.'],
  ['Custom filters', 'Tailored to your special event. Ask us what we can do.'],
];

export default async function Home() {
  const pkgs = await getPublishedPackages();
  return (
    <>
      <section className="s-hero" aria-labelledby="hero-h">
        <div className="glitter" /><div className="glitter b" />
        <div className="wrap hero-grid">
          <div>
            <p className="hero-kicker">Based in Hertfordshire — we cover anywhere in the UK</p>
            <h1 id="hero-h">Book your <span className="gold">360</span> experience!</h1>
            <p className="hero-sub">The 360 video booth for weddings, birthdays, proms and corporate events.</p>
            <div className="hero-acts"><Link href="/book" className="btn btn-primary">Book now</Link><Link href="/experience" className="btn btn-line">See the booth</Link></div>
          </div>
          <Orbit />
        </div>
      </section>

      <div className="strip" aria-hidden="true"><div className="strip-in">{[0, 1].map((k) => <div key={k} style={{ display: 'flex' }}>{[...EVENTS, 'Birthday parties'].map((e, i) => <span key={i}>{e}</span>)}</div>)}</div></div>

      <section className="s-sec" aria-labelledby="why-h"><div className="wrap">
        <div className="s-split">
          <h2 id="why-h" className="s-h2">Capture your <span className="gold">special moments</span></h2>
          <div><p className="lede">360 Captures &amp; Events brings an interactive 360 video booth to your event, with our staff on site to run it for your guests.</p><p className="muted" style={{ marginTop: 16 }}>Guests step onto the platform, the camera circles them, and they leave with a video they can share straight away.</p></div>
        </div>
        <ol className="s-feats" aria-label="Key features">{FEATURES.map(([h, p]) => <li key={h}><h3>{h}</h3><p>{p}</p></li>)}</ol>
      </div></section>

      <section className="s-sec" style={{ paddingTop: 0 }} aria-labelledby="ev-h"><div className="wrap">
        <h2 id="ev-h" className="s-h2">Events we <span className="gold">cover</span></h2>
        <div className="s-events">
          <Link href="/events#weddings">Weddings <span className="go">Enquire →</span></Link>
          <Link href="/events#corporate">Corporate events <span className="go">Enquire →</span></Link>
          {['Birthday parties', 'Proms', 'Graduation parties'].map((e) => <Link key={e} href="/book?type=other">{e} <span className="go">Ask us →</span></Link>)}
          <div className="row"><em>…and many more</em></div>
        </div>
      </div></section>

      <section id="packages" className="s-sec" style={{ paddingTop: 0, scrollMarginTop: 90 }} aria-labelledby="pk-h"><div className="wrap">
        <div className="wash"><div className="glitter" /><div className="wash-grid">
          <div style={{ display: 'grid', gap: 18 }}><h2 id="pk-h" className="s-h2">Packages we offer…</h2><p style={{ fontSize: '1.15rem', color: '#f3eefc', maxWidth: '28em' }}>Every booking comes with an LED enclosure, props, custom filters, instant video sharing and on-site staff to operate the booth throughout your event. Tell us the date and we&rsquo;ll talk you through the options.</p></div>
          <div className="pk">
            {pkgs.length ? pkgs.slice(0, 2).map((p) => (
              <Link key={p.id} href={`/book?package=${p.id}`}><h3>{p.name}</h3><small>{duration(p.duration_minutes)} · {p.price_pence == null ? 'Enquire for pricing' : gbp(p.price_pence)}</small><p>{p.summary}</p></Link>
            )) : <><div className="pk-i"><h3>Two packages</h3><small>Enquire for pricing</small><p>We&rsquo;ll confirm hours and what&rsquo;s included for your date when you get in touch.</p></div><Link href="/book"><h3>Check your date</h3><small>No obligation</small><p>An enquiry isn&rsquo;t a confirmed booking.</p></Link></>}
          </div>
        </div></div>
      </div></section>

      <section className="s-sec" style={{ paddingTop: 0 }} aria-labelledby="where-h"><div className="wrap">
        <h2 id="where-h" className="sr">Where we cover</h2>
        <p className="s-areas">Based in <span className="gold">Hertfordshire.</span> We cover anywhere in the UK.</p>
        <p className="muted" style={{ marginTop: 20, maxWidth: '36em' }}>Watford and surrounding areas, London, Luton, Harrow, Essex and beyond.</p>
      </div></section>

      <section id="faq" className="s-sec" style={{ paddingTop: 0, scrollMarginTop: 90 }} aria-labelledby="faq-h"><div className="wrap">
        <h2 id="faq-h" className="s-h2">FAQ</h2>
        <div className="s-faq">{FAQ.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
      </div></section>

      <CtaBand />
    </>
  );
}
