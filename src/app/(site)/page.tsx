import { BookButton } from '@/components/BookButton';
import Link from 'next/link';
import { AREAS } from '@/lib/areas';
import { PHOTOS } from '@/lib/photos';
import { Bokeh } from '@/components/Bokeh';
import { MediaReel } from '@/components/MediaReel';
import { Closing, EventPanels, Follow, HowList, INCLUDED, Sub, Title } from '@/components/Sections';
import { VideoPopup } from '@/components/VideoPopup';
import { FAQ, getPublishedPackages } from '@/lib/public';
import { getHireOptions } from '@/lib/pricing';
import { PackageCards } from '@/components/PackageCards';
import { SITE } from '@/lib/site';
import { mediaExists } from '@/lib/media';
import { Icon4K, IconFilter, IconLayers } from '@/components/Icons';

export const dynamic = 'force-dynamic';
const INCLUDES = ['Props', 'Custom filters', 'Instant video sharing', 'On-site staff to run the booth', 'Set-up and pack-down'];

export default async function Home() {
  const prices = await getHireOptions();
  const heroD = mediaExists('hero-desktop.webp') ? '/media/hero-desktop.webp' : '/media/booth-enclosure.webp';
  const orb = mediaExists('hero-mobile.webp') ? '/media/hero-mobile.webp' : '/media/booth-platform.webp';
  const heroM = mediaExists('hero-mobile.webp') ? '/media/hero-mobile.webp' : '/media/booth-platform.webp';
  const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };
  return (<>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
    <div className="hero-wrap"><section className="hero">
      <div className="in hero-in">
        <p className="pill"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="8" width="13" height="10" rx="2" /><path d="m15 12 6-3v8l-6-3" /><circle cx="6" cy="5" r="2" /><circle cx="11" cy="5" r="2" /></svg>360 video booth hire</p>
        <h1 className="d0">The party piece your guests <em>will film twice.</em></h1>
        <p className="lead"><Sub long={<>Guests step on, our camera arm glides around them, and seconds later they&rsquo;re holding a slow-motion clip they&rsquo;ll actually post. Hire in Hertfordshire and across the UK.</>} short={<>Step on, spin, and get a slow-motion clip to post in seconds.</>} /></p>
        <div className="acts"><BookButton className="btn btn-white">Book your event <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" /></svg></BookButton><VideoPopup>See it in action</VideoPopup></div>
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
    </section></div>

    <section id="how" className="sec noir round how t-violet"><div className="in how-grid">
      <div className="how-l">
        <h2 className="mega">Step on.<br /><em>Spin.</em><br />Share.</h2>
        <p className="lead"><Sub long="Three steps, a few seconds each, and a slow-motion clip that makes your whole guest list jealous of the one they missed." short="Three steps. A few seconds. One clip worth posting." /></p>
      </div>
      <HowList />
    </div></section>

    <section className="sec noir round wyg t-azure"><div className="in">
      <h2 className="mega center">All of this,<br /><em>included.</em></h2>
      <div className="anno">
        <ul className="anno-l">{INCLUDED.slice(0, 3).map(([h, t]) => <li key={h}><h3>{h}</h3><p>{t}</p></li>)}</ul>
        <figure className="anno-c">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={orb} alt="The 360 video booth with its LED enclosure lit" loading="lazy" decoding="async" />
        </figure>
        <ul className="anno-r">{INCLUDED.slice(3).map(([h, t]) => <li key={h}><h3>{h}</h3><p>{t}</p></li>)}</ul>
      </div>
      <p className="center"><a className="btn btn-gold" href="#packages">See packages</a></p>
    </div></section>

    <section className="sec cream"><div className="in">
      <Title center a="Made for" b="every celebration" />
      <p className="lead center sec-lead"><Sub long="Weddings, corporate nights, birthdays and prom: pick your occasion and see how the booth fits it." short="Pick your occasion." /></p>
      <EventPanels />
    </div></section>

    <section id="packages" className="sec noir round"><div className="in">
      <Title a="Pick your time" b="on the platform" />
      <PackageCards options={prices.options} compact />
      <h3 className="both">Every package includes</h3><ul className="chips">{INCLUDES.map((x) => <li key={x}>{x}</li>)}</ul>
      <p className="fine">Enquire and we&rsquo;ll check your date. Nothing is booked until we confirm.</p>
    </div></section>

    <section id="moments" className="sec t-rose"><div className="in">
      <Title a="Straight from" b="the dance floor" />
      <MediaReel />
      <div style={{ height: 48 }} /><Follow />
    </div></section>

    <section className="sec noir round t-azure"><div className="in">
      <Title a="From hello" b="to the dance floor" />
      <ol className="next">
        <li><b>1</b><h3>Send your date</h3><p><Sub long="Tell us the date, venue and roughly how many guests. A rough date is fine." short="Date, venue, rough numbers." /></p></li>
        <li><b>2</b><h3>We get back to you</h3><p><Sub long="We check availability, answer your questions and agree the details with you." short="We check and reply." /></p></li>
        <li><b>3</b><h3>We arrive and run it</h3><p><Sub long="Our team set up, run the booth all event and pack down, so you can enjoy your day." short="We set up and run it all event." /></p></li>
      </ol>
      <p className="next-areas"><span>Hertfordshire-based, travelling UK-wide:</span></p>
      <ul className="chips">{AREAS.map((x) => <li key={x.slug}><Link href={`/areas/${x.slug}`}>{x.name}</Link></li>)}</ul>
    </div></section>

    <section id="faq" className="sec"><div className="in faq-wrap">
      <div className="faq-head"><Title a="Quick" b="answers" /><p className="lead">Still wondering? Email <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p></div>
      <div className="faq">{FAQ.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
    </div></section>

    <Closing />
  </>);
}
