import type { Metadata } from 'next';
import { CtaBand } from '@/components/CtaBand';
export const metadata: Metadata = { title: 'About', description: '360 Captures & Events brings an interactive 360 video booth to events across the UK. Based in Hertfordshire.' };
export default function About() {
  return (<>
    <div className="s-page"><div className="glitter" /><div className="wrap"><h1>Our <span className="gold">story</span></h1><p className="lede">Capture your special moments.</p></div></div>
    <section className="s-sec" style={{ paddingTop: 0 }}><div className="wrap s-two">
      <div className="s-prose"><p className="lede" style={{ color: '#fff' }}>360 Captures &amp; Events provides a fun, interactive experience for our clients and their guests.</p><p>Our staff are on site to operate the 360 booth throughout your event, so all you have to do is enjoy it. Based in Hertfordshire, we travel anywhere in the UK.</p></div>
      <div className="s-prose"><h2>Where we cover</h2><p>Watford and surrounding areas, London, Luton, Harrow, Essex and the rest of the UK. Tell us where your event is when you enquire.</p></div>
    </div></section>
    <CtaBand />
  </>);
}
