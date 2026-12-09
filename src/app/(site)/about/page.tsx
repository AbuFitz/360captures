import type { Metadata } from 'next';
import { CtaBand } from '@/components/CtaBand';
export const metadata: Metadata = { title: 'About', description: '360 Captures & Events brings interactive photo booth entertainment to events across the UK. Based in Hertfordshire.' };
export default function About() {
  return (<>
    <div className="s-page"><div className="wrap"><h1>About</h1></div></div>
    <section className="s-sec"><div className="wrap s-two">
      <div className="s-prose"><p className="lede" style={{ color: '#fff' }}>360 Captures &amp; Events brings interactive photo booth entertainment to events across the UK.</p><p>From weddings to corporate celebrations, our focus is on creating an experience guests can enjoy together. Based in Hertfordshire, we travel nationwide.</p></div>
      <div className="s-prose"><h2>Coverage</h2><p>Based in Hertfordshire. Available across Watford and surrounding areas, London, Luton, Harrow, Essex and the rest of the UK. Tell us where your event is when you enquire.</p></div>
    </div></section>
    <CtaBand />
  </>);
}
