import Link from 'next/link';
import Image from 'next/image';
import { Orbit } from '@/components/Orbit';
import { Media } from '@/components/Media';
import { CtaBand } from '@/components/CtaBand';
import { Arrow, Icon4K, IconFilter, IconInstagram, IconLED, IconProps, IconTikTok } from '@/components/Icons';
import { FAQ, getPublishedPackages } from '@/lib/public';
import { duration, gbp } from '@/lib/format';
import { MEDIA, mediaExists } from '@/lib/media';
import { SITE } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const pkgs = await getPublishedPackages();
  const heroPhotos = [MEDIA.enclosure, MEDIA.platform, MEDIA.detail].filter((m) => mediaExists(m.file));
  const hasGallery = mediaExists(MEDIA.enclosure.file) || mediaExists(MEDIA.platform.file);
  return (
    <>
      <section className="s-hero" aria-labelledby="hero-h">
        <Orbit />
        <div className="wrap s-hero-grid">
          <h1 id="hero-h" className="s-h1"><span className="row">Your event,</span><span className="script">in</span><span className="row gold">360°</span></h1>
          <div className="s-hero-copy">
            <p className="lede">Give your guests something to get excited about with our 360 photo booth experience. Based in Hertfordshire and available for events across the UK.</p>
            <div className="s-hero-ctas"><Link href="/#packages" className="btn btn-gold">Explore packages <Arrow /></Link><Link href="/experience" className="btn btn-line">See the experience</Link></div>
          </div>
          {heroPhotos.length > 0 && <div className="s-hero-photos">{heroPhotos.map((m, i) => <div key={m.file} className={`tile ${'abc'[i]}`}><Image src={`/media/${m.file}`} alt={m.alt} width={m.w} height={m.h} sizes="(min-width:1000px) 28vw, 45vw" priority={i === 0} /></div>)}</div>}
        </div>
      </section>
      <div className="marq" aria-hidden="true"><div className="marq-track">{[0, 1].map((k) => <div key={k} style={{ display: 'inline-flex' }}><span>4K visuals</span><span>LED enclosure</span><span>Custom filters</span><span>Props</span></div>)}{[2, 3].map((k) => <div key={k} style={{ display: 'inline-flex' }}><span>4K visuals</span><span>LED enclosure</span><span>Custom filters</span><span>Props</span></div>)}</div></div>

      <section className="s-sec" aria-labelledby="exp-h">
        <div className="wrap s-exp">
          <div style={{ display: 'grid', gap: 28 }}>
            <h2 id="exp-h" className="s-h2">The 360 <span className="gold">photo booth</span></h2>
            <p className="lede">Step onto the platform, strike a pose and capture the moment from every angle.</p>
            <Media slot="platform" ratio="4 / 5" className="photo" sizes="(min-width: 900px) 40vw, 100vw" fallback={<div className="led-slot"><div className="led-ring"><div className="gold">360°</div></div></div>} />
          </div>
          <ul className="s-feats">
            <li><Icon4K /><div><h3>4K visuals</h3><p>Capture the action in crisp detail.</p></div></li>
            <li><IconLED /><div><h3>LED enclosure</h3><p>Bring a little extra atmosphere to the setup.</p></div></li>
            <li><IconFilter /><div><h3>Custom filters</h3><p>Ask us about options to suit your event.</p></div></li>
            <li><IconProps /><div><h3>Props</h3><p>Give guests something fun to pose with.</p></div></li>
          </ul>
        </div>
      </section>

      <section className="s-sec" style={{ paddingTop: 0 }} aria-labelledby="ev-h">
        <div className="wrap">
          <h2 id="ev-h" className="s-h2" style={{ marginBottom: 36 }}>Made for the <span className="gold">big days</span></h2>
          <div className="s-events">
            <Link href="/book?type=wedding" className="ev2 ev-w"><span className="big" aria-hidden="true">01</span><span /><div><h3>Weddings</h3><p>A fun way for your guests to celebrate together.</p><span className="go">Enquire about a wedding <Arrow /></span></div></Link>
            <Link href="/book?type=corporate" className="ev2 ev-c"><span className="big" aria-hidden="true">02</span><span /><div><h3>Corporate events</h3><p>An interactive experience for your team or guests.</p><span className="go">Enquire about a corporate event <Arrow /></span></div></Link>
          </div>
        </div>
      </section>

      <section className="s-sec" style={{ paddingTop: 0 }} aria-labelledby="how-h">
        <div className="wrap">
          <div style={{ display: 'grid', gap: 16, marginBottom: 36, maxWidth: 760 }}><h2 id="how-h" className="s-h2">How booking works</h2><p className="lede">Sending an enquiry doesn&rsquo;t confirm a booking. We check availability and agree the details with you first.</p></div>
          <ol className="s-steps">
            <li><div><h3>Choose a package</h3><p>Pick your hire duration, or tell us what you&rsquo;re planning.</p></div></li>
            <li><div><h3>Tell us about your event</h3><p>Date, venue, guest numbers and anything we should know.</p></div></li>
            <li><div><h3>We confirm the details</h3><p>We&rsquo;ll be in touch to discuss availability and confirm separately.</p></div></li>
          </ol>
        </div>
      </section>

      <section id="packages" className="s-sec" style={{ paddingTop: 0, scrollMarginTop: 96 }} aria-labelledby="pk-h">
        <div className="wrap">
          <div style={{ display: 'grid', gap: 16, marginBottom: 36, maxWidth: 760 }}><h2 id="pk-h" className="s-h2">Packages</h2><p className="lede">Choose your hire duration and tell us about your event. We&rsquo;ll get back to you to discuss availability and the details.</p></div>
          {pkgs.length === 0 ? (
            <div className="pending"><div><h3 className="gold" style={{ fontSize: 'clamp(2rem, 1rem + 3vw, 3.5rem)' }}>Packages being finalised</h3><p className="muted" style={{ marginTop: 10 }}>Tell us about your event and we&rsquo;ll talk you through hire lengths and pricing.</p></div><Link href="/book" className="btn btn-gold">Enquire for pricing <Arrow /></Link></div>
          ) : (
            <div className="s-pkgs">{pkgs.map((p) => (
              <article className="s-pkg" key={p.id}><div><div className="muted" style={{ marginBottom: 12 }}>{p.name}</div><div className="dur gold">{p.duration_minutes / 60}<small>{p.duration_minutes === 60 ? 'hour' : 'hours'}</small></div></div>
                {p.summary && <p className="muted">{p.summary}</p>}<div className="price">{p.price_pence != null ? gbp(p.price_pence) : 'Enquire for pricing'}</div>
                <Link href={`/book?package=${p.id}`} className="btn btn-gold" aria-label={`Choose the ${duration(p.duration_minutes)} package`}>Choose package</Link></article>))}</div>
          )}
        </div>
      </section>

      {hasGallery ? (
        <section className="s-sec" style={{ paddingTop: 0 }} aria-labelledby="gal-h"><div className="wrap">
          <h2 id="gal-h" className="s-h2" style={{ marginBottom: 32 }}>The booth</h2>
          <div className="s-two" style={{ gap: 14 }}><Media slot="enclosure" ratio="4 / 3" className="photo" sizes="(min-width: 900px) 50vw, 100vw" /><Media slot="platform" ratio="4 / 3" className="photo" sizes="(min-width: 900px) 50vw, 100vw" /></div>
        </div></section>
      ) : (
        <section className="s-sec" style={{ paddingTop: 0 }} aria-label="Follow us"><div className="wrap" style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', justifyContent: 'space-between' }}>
          <p className="lede" style={{ margin: 0 }}>See the booth in action on our social channels.</p>
          <div className="social-row"><a className="btn btn-line" href={SITE.instagram} target="_blank" rel="noopener noreferrer"><IconInstagram /> Instagram</a><a className="btn btn-line" href={SITE.tiktok} target="_blank" rel="noopener noreferrer"><IconTikTok /> TikTok</a></div>
        </div></section>
      )}

      <section className="s-sec" style={{ paddingTop: 0 }} aria-labelledby="cov-h">
        <div className="wrap">
          <div style={{ display: 'grid', gap: 14, marginBottom: 28, maxWidth: 760 }}><h2 id="cov-h" className="s-h2">Based in Hertfordshire.<br /><span className="gold">Available across the UK.</span></h2><p className="muted">Tell us where your event is when you enquire. <Link className="tlink" href="/book">Check your event location</Link></p></div>
          <ul className="s-areas"><li>Watford</li><li>London</li><li>Luton</li><li>Harrow</li><li>Essex</li><li>Rest of the UK</li></ul>
        </div>
      </section>

      <section id="faq" className="s-sec" style={{ paddingTop: 0, scrollMarginTop: 96 }} aria-labelledby="faq-h">
        <div className="wrap s-two"><h2 id="faq-h" className="s-h2">Questions</h2><div className="s-faq">{FAQ.map((f) => <details key={f.q}><summary>{f.q}</summary><div className="a"><p>{f.a}</p></div></details>)}</div></div>
      </section>
      <CtaBand />
    </>
  );
}
