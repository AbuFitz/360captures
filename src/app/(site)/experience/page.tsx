import type { Metadata } from 'next';
import { BookButton } from '@/components/BookButton';
import { BoothViewer } from '@/components/BoothViewer';
import { RealBooth } from '@/components/RealBooth';
import { CtaBand } from '@/components/CtaBand';
export const metadata: Metadata = { title: 'The 360 video booth', description: 'A wireless 360 video booth with LED enclosure, 4K visuals, custom filters and props, run by our on-site team across the UK.' };
const ROWS = [
  ['LED enclosure', 'The platform is lit all the way round, so the clip looks like an event, not a snapshot.'],
  ['4K visuals', 'Crisp 360 video with the music of your choice.'],
  ['Custom filters', 'Tailored to your event. Tell us the look and we will talk through the options.'],
  ['Props', 'Something fun to hold and wear.'],
  ['Wireless', 'No trailing cables, so we can set up where you want it.'],
  ['Instant sharing', 'AirDrop, email, SMS and more, on the day.'],
  ['On-site staff', 'Our team operates the booth throughout your event.'],
];
export default function Experience() {
  return (<>
    <section className="pagehead"><div className="wrap two">
      <div><span className="eyebrow">The booth</span><h1 className="serif t-xxl">Step on. <em>Spin.</em> Share.</h1><p className="lead">Guests stand on the platform while the arm circles them, filming a smooth 360 clip they can take away.</p><div className="hero-acts"><BookButton>Check your date</BookButton></div></div>
      <BoothViewer />
    </div></section>
    <section className="sec" style={{ paddingTop: 0 }}><div className="wrap">
      <div className="sec-head"><span className="eyebrow">What you get</span><h2 className="serif t-xl">Everything on the <em>day</em></h2></div>
      <div className="rows">{ROWS.map(([h, p]) => <div key={h}><h3>{h}</h3><p className="lead">{p}</p></div>)}</div>
      <RealBooth /><p className="note">The 3D booth above is an illustration; the photographs show our actual equipment.</p>
    </div></section>
    <CtaBand />
  </>);
}
