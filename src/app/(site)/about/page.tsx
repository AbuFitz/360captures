import type { Metadata } from 'next';
import { CtaBand } from '@/components/CtaBand';
export const metadata: Metadata = { title: 'About', description: '360 Captures & Events brings an interactive 360 video booth to events across the UK. Based in Hertfordshire.' };
export default function About() {
  return (<>
    <section className="pagehead"><div className="wrap"><span className="eyebrow">About</span><h1 className="serif t-xxl">Capture your <em>special moments</em></h1></div></section>
    <section className="sec" style={{ paddingTop: 0 }}><div className="wrap two">
      <div className="prose"><p className="lead">360 Captures &amp; Events provides a fun, interactive experience for our clients and their guests.</p><p>Our staff are on site to operate the 360 booth throughout your event, so all you have to do is enjoy it. We&rsquo;re based in Hertfordshire and travel anywhere in the UK.</p></div>
      <div className="prose"><h2>Where we cover</h2><p>Watford and surrounding areas, London, Luton, Harrow, Essex and the rest of the UK. Tell us where your event is when you enquire.</p></div>
    </div></section>
    <CtaBand />
  </>);
}
