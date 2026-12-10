import type { Metadata } from 'next';
import { Closing, PageHead } from '@/components/Sections';
import { PHOTOS } from '@/lib/photos';
export const metadata: Metadata = { title: 'About', description: '360 Captures & Events brings an interactive 360 video booth to events across the UK. Based in Hertfordshire.' };
export default function About() {
  return (<>
    <PageHead kicker="About" title={<>Capture your <em>special moments</em></>} lead="360 Captures & Events provides a fun, interactive experience for our clients and their guests." />
    <section className="sec tight"><div className="in split">
      <div className="prose"><p>Our staff are on site to operate the 360 booth throughout your event, so all you have to do is enjoy it.</p><h2>Where we cover</h2><p>We&rsquo;re based in Hertfordshire and travel anywhere in the UK: Watford and surrounding areas, London, Luton, Harrow, Essex and beyond. Tell us where your event is when you enquire.</p></div>
      <figure className="side rv"><img src={PHOTOS.enclosure.src} alt={PHOTOS.enclosure.alt} width={PHOTOS.enclosure.w} height={PHOTOS.enclosure.h} loading="lazy" decoding="async" /></figure>
    </div></section>
    <Closing />
  </>);
}
