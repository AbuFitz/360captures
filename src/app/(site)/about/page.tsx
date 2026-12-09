import type { Metadata } from 'next';
import { CtaBand } from '@/components/CtaBand';
export const metadata: Metadata = { title: 'About', description: '360 Captures & Events brings an interactive 360 video booth to events across the UK. Based in Hertfordshire.' };
export default function About() {
  return (<>
    <div className="p-head round-b"><div className="wrap"><h1 className="poster p-xl">Our <span className="hl">story</span></h1><p className="body-l">Capture your special moments.</p></div></div>
    <section className="blk blk-cream" style={{ marginTop: 'calc(-1 * clamp(32px, 6vw, 96px))', paddingTop: 'calc(clamp(72px, 10vw, 160px) + clamp(32px, 6vw, 96px))' }}><div className="wrap two">
      <div className="prose"><p className="body-l">360 Captures &amp; Events provides a fun, interactive experience for our clients and their guests.</p><p>Our staff are on site to operate the 360 booth throughout your event, so all you have to do is enjoy it. Based in Hertfordshire, we travel anywhere in the UK.</p></div>
      <div className="prose"><h2>Where we cover</h2><p>Watford and surrounding areas, London, Luton, Harrow, Essex and the rest of the UK. Tell us where your event is when you enquire.</p></div>
    </div></section>
    <CtaBand />
  </>);
}
