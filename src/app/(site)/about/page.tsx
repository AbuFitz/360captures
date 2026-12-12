import type { Metadata } from 'next';
import Link from 'next/link';
import { Closing, PageHead } from '@/components/Sections';
import { AreaMap } from '@/components/AreaMap';
import { AREAS } from '@/lib/areas';
import { PHOTOS } from '@/lib/photos';
export const metadata: Metadata = { title: 'About', description: '360 Captures & Events brings an interactive 360 video booth to events across the UK. Based in Hertfordshire.' };

const STEPS = [
  ['Send an enquiry', 'Tell us the date, the venue and roughly how many guests. A rough date is fine.'],
  ['We check and reply', 'We look at availability for your date and come back to you.'],
  ['We agree the details', 'An enquiry isn’t a confirmed booking. We confirm separately once the details are agreed.'],
  ['We set up and run it', 'Our team set up the booth at your venue, run it throughout your event and pack down afterwards.'],
] as const;

export default function About() {
  return (<>
    <PageHead kicker="About" title={<>Capture your <em>special moments</em></>} lead="360 Captures & Events provides a fun, interactive experience for our clients and their guests." />

    <section className="sec tight"><div className="in about-intro">
      <p className="statement">Our staff are on site to operate the 360 booth throughout your event, so all you have to do is <em>enjoy it.</em></p>
      <figure className="about-fig">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={PHOTOS.enclosure.src} alt={PHOTOS.enclosure.alt} width={PHOTOS.enclosure.w} height={PHOTOS.enclosure.h} loading="lazy" decoding="async" />
      </figure>
    </div></section>

    <section className="sec noir round"><div className="in how-grid">
      <div className="how-l"><h2 className="mega">From enquiry<br /><em>to event.</em></h2><p className="lead">No checkout and no surprises: we talk it through first.</p></div>
      <ol className="how-steps plain">{STEPS.map(([h, p], i) => <li key={h}><span className="how-n" aria-hidden="true">{i + 1}</span><div><h3>{h}</h3><p>{p}</p></div></li>)}</ol>
    </div></section>

    <section className="sec"><div className="in areasplit">
      <div>
        <h2 className="mega" style={{ fontSize: 'clamp(2.4rem, 1rem + 5vw, 4.6rem)' }}>Based in <em>Hertfordshire.</em></h2>
        <p className="lead" style={{ marginTop: 20 }}>We travel anywhere in the UK: Watford and surrounding areas, London, Luton, Harrow, Essex and beyond. Tell us where your event is when you enquire.</p>
        <ul className="chips" style={{ marginTop: 24 }}>{AREAS.map((x) => <li key={x.slug}><Link href={`/areas/${x.slug}`}>{x.name}</Link></li>)}</ul>
      </div>
      <AreaMap pins={AREAS.map((x) => ({ name: x.name, lat: x.lat, lng: x.lng, href: `/areas/${x.slug}` }))} center={[51.7, -0.1]} zoom={9} />
    </div></section>
    <Closing />
  </>);
}
