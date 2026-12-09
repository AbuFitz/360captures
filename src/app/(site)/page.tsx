import Link from 'next/link';
import { CtaBand } from '@/components/CtaBand';
import { FAQ, getPublishedPackages } from '@/lib/public';
import { duration, gbp } from '@/lib/format';

export const dynamic = 'force-dynamic';
const EVENTS = ['Weddings', 'Birthday parties', 'Proms', 'Graduation parties', 'Corporate events'];
const TILES = [
  ['t-night', 'Wireless booth', 'No cables, no fuss. We can set the 360 video booth up anywhere you like.'],
  ['t-pink', 'HD visuals, your music', 'Slow-motion 360 video set to any track of your choice.'],
  ['t-cream', 'Instant sharing', 'AirDrop, email, SMS and more — guests get their video straight away.'],
  ['t-violet', 'Custom filters', 'Available to tailor to your special event.'],
];

export default async function Home() {
  const pkgs = await getPublishedPackages();
  return (<>
    <section className="p-hero round-b" aria-labelledby="hero-h" style={{ paddingBottom: 0 }}>
      <svg className="p-badge" viewBox="0 0 200 200" aria-hidden="true" focusable="false"><defs><path id="bp" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" /></defs><circle cx="100" cy="100" r="98" fill="#0c0714" /><text><textPath href="#bp">360 CAPTURES &amp; EVENTS • HERTFORDSHIRE • UK •</textPath></text><text x="100" y="116" textAnchor="middle" style={{ font: '800 46px var(--display)', letterSpacing: 0, fill: '#fff4dc' }}>360°</text></svg>
      <div className="wrap">
        <h1 id="hero-h" className="poster p-xl"><span>Book your</span><span className="hl">360</span><span>experience!</span></h1>
        <div className="p-hero-row">
          <div><p className="body-l">Based in Hertfordshire — we cover anywhere in the UK. The 360 video booth for weddings, birthdays, proms and corporate events.</p>
            <div className="p-hero-acts"><Link href="/book" className="btn btn-gold">Book now</Link><Link href="/experience" className="btn btn-line">See the booth</Link></div></div>
        </div>
      </div>
      <div className="chips" aria-hidden="true"><div className="chips-in">{[0, 1].map((k) => <div key={k} style={{ display: 'flex', gap: 12 }}>{[...EVENTS, 'and many more'].map((e) => <span key={e}>{e}</span>)}</div>)}</div></div>
    </section>

    <section className="blk blk-gold round-b" style={{ marginTop: 'calc(-1 * clamp(32px, 6vw, 96px))', paddingTop: 'calc(clamp(72px, 10vw, 160px) + clamp(32px, 6vw, 96px))' }} aria-labelledby="why-h"><div className="wrap">
      <h2 id="why-h" className="poster p-lg">Capture your <span className="hl">special</span> moments</h2>
      <p className="body-l" style={{ marginTop: 28 }}>360 Captures &amp; Events brings an interactive 360 video booth to your event, with our staff on site to run it for your guests.</p>
      <div className="bento">{TILES.map(([c, h, p], i) => <div key={h} className={`tile ${c}`}><span className="n">0{i + 1}</span><div><h3>{h}</h3><p>{p}</p></div></div>)}</div>
    </div></section>

    <section className="blk blk-night round-t" aria-labelledby="ev-h"><div className="wrap">
      <h2 id="ev-h" className="poster p-lg">Events we <span className="hl">cover</span></h2>
      <div className="stickers">
        <Link className="sticker" href="/events#weddings">Weddings</Link><Link className="sticker" href="/events#corporate">Corporate events</Link>
        {['Birthday parties', 'Proms', 'Graduation parties'].map((e) => <Link key={e} className="sticker" href="/book?type=other">{e}</Link>)}
        <span className="sticker plain">…and many more</span>
      </div>
    </div></section>

    <section id="packages" className="blk blk-cream" style={{ scrollMarginTop: 0 }} aria-labelledby="pk-h"><div className="wrap two">
      <div><h2 id="pk-h" className="poster p-lg">Packages we <span className="hl">offer</span></h2>
        <ul className="incl" aria-label="Included in every booking">{['LED enclosure', 'Props', 'Custom filters', 'Instant video sharing', 'On-site staff'].map((i) => <li key={i}>{i}</li>)}</ul></div>
      <div className="pk">
        {pkgs.length ? pkgs.slice(0, 2).map((p) => <Link key={p.id} href={`/book?package=${p.id}`}><h3>{p.name}</h3><small>{duration(p.duration_minutes)} · {p.price_pence == null ? 'Enquire for pricing' : gbp(p.price_pence)}</small><p>{p.summary}</p></Link>)
          : <><div><h3>Two packages</h3><small>Enquire for pricing</small><p>We&rsquo;ll confirm the hours and what&rsquo;s included for your date when you get in touch.</p></div><Link href="/book"><h3>Check your date</h3><small>No obligation</small><p>An enquiry isn&rsquo;t a confirmed booking.</p></Link></>}
      </div>
    </div></section>

    <section className="blk blk-violet round-t" style={{ marginTop: 'calc(-1 * clamp(32px, 6vw, 96px))' }} aria-labelledby="where-h"><div className="wrap">
      <h2 id="where-h" className="poster p-lg">Based in <span className="hl">Hertfordshire.</span> We cover anywhere in the UK.</h2>
      <p className="body-l" style={{ marginTop: 28 }}>Watford and surrounding areas, London, Luton, Harrow, Essex and beyond.</p>
    </div></section>

    <section id="faq" className="blk blk-violet" style={{ paddingTop: 0 }} aria-labelledby="faq-h"><div className="wrap">
      <h2 id="faq-h" className="poster p-md">FAQ</h2>
      <div className="faq">{FAQ.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
    </div></section>

    <CtaBand />
  </>);
}
