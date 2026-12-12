import type { Metadata } from 'next';
import Link from 'next/link';
import { Closing, MOMENTS, PageHead, Sub } from '@/components/Sections';
import { PolaroidStack, type Snap } from '@/components/PolaroidStack';
import { AreaMap } from '@/components/AreaMap';
import { AREAS } from '@/lib/areas';
import { PHOTOS } from '@/lib/photos';
export const metadata: Metadata = { title: 'About', description: '360 Captures & Events brings an interactive 360 video booth to events across the UK. Based in Hertfordshire.' };

const STEPS = [
  ['Send an enquiry', 'Date, venue and roughly how many guests. A rough date is fine.'],
  ['We check and reply', 'We look at availability for your date and come back to you.'],
  ['We agree the details', 'An enquiry isn’t a confirmed booking. We confirm separately once the details are agreed.'],
  ['We set up and run it', 'Our team set up the booth at your venue, run it throughout your event and pack down afterwards.'],
] as const;

const social = (i: number): Snap => ({ src: MOMENTS[i].src, alt: `${MOMENTS[i].cap} (from our ${MOMENTS[i].from})`, cap: MOMENTS[i].cap });
const STACK_A: Snap[] = [{ src: PHOTOS.enclosure.src, alt: PHOTOS.enclosure.alt, cap: 'Our enclosure, lit and ready' }, social(0), social(2), social(6)];
const STACK_B: Snap[] = [{ src: PHOTOS.platform.src, alt: PHOTOS.platform.alt, cap: 'The platform and its LED edge' }, social(4), social(5), social(1)];

export default function About() {
  return (<>
    <PageHead kicker="About" tone="violet" title={<>Capture your <em>special moments</em></>} lead="360 Captures & Events brings a fun, hands-on 360 video booth to weddings, parties and corporate events, run by our team from set-up to pack-down." short="A 360 booth, run by our team, from set-up to pack-down." />

    <section className="sec tight"><div className="in about-collage">
      <div className="pst pst-a"><PolaroidStack items={STACK_A} label="Photos of the booth and guests. Tap to flick through." /></div>
      <div className="about-mid">
        <p className="statement"><Sub long={<>We turn up, run the booth all event and pack down, so all you have to do is <em>enjoy it.</em></>} short={<>We run it. You <em>enjoy it.</em></>} /></p>
        <p className="lead"><Sub long="Hertfordshire-based and travelling across the UK, we bring the platform, the lights and the camera arm to your venue." short="Hertfordshire-based, UK-wide." /></p>
        <p className="tap-hint">Tap a photo to flick through</p>
      </div>
      <div className="pst pst-b"><PolaroidStack items={STACK_B} tilt={-1} label="More photos of the booth and guests. Tap to flick through." /></div>
    </div></section>

    <section className="sec noir round t-azure"><div className="in how-grid">
      <div className="how-l"><h2 className="mega">From enquiry<br /><em>to event.</em></h2><p className="lead"><Sub long="No checkout and no surprises: we talk it through first." short="We talk it through first." /></p></div>
      <ol className="how-steps plain">{STEPS.map(([h, p], i) => <li key={h}><span className="how-n" aria-hidden="true">{i + 1}</span><div><h3>{h}</h3><p>{p}</p></div></li>)}</ol>
    </div></section>

    <section className="sec"><div className="in areasplit">
      <div>
        <h2 className="mega" style={{ fontSize: 'clamp(2.4rem, 1rem + 5vw, 4.6rem)' }}>Based in <em>Hertfordshire.</em></h2>
        <p className="lead" style={{ marginTop: 20 }}><Sub long="We travel anywhere in the UK: Watford and surrounding areas, London, Luton, Harrow, Essex and beyond. Tell us where your event is when you enquire." short="Watford, London, Luton, Harrow, Essex and beyond." /></p>
        <ul className="chips" style={{ marginTop: 24 }}>{AREAS.map((x) => <li key={x.slug}><Link href={`/areas/${x.slug}`}>{x.name}</Link></li>)}</ul>
      </div>
      <AreaMap pins={AREAS.map((x) => ({ name: x.name, lat: x.lat, lng: x.lng, href: `/areas/${x.slug}` }))} center={[51.7, -0.1]} zoom={9} />
    </div></section>
    <Closing />
  </>);
}
