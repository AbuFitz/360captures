import type { Metadata } from 'next';
import { BookButton } from '@/components/BookButton';
import { Gallery } from '@/components/Gallery';
import { PHOTOS } from '@/lib/photos';
import { Closing, Included, PageHead, Steps } from '@/components/Sections';
export const metadata: Metadata = { title: 'The 360 video booth', description: 'A wireless 360 video booth with LED enclosure, 4K visuals, custom filters and props, run by our on-site team across the UK.' };
export default function Experience() {
  return (<>
    <PageHead kicker="The booth" tone="azure" title={<>Step on. Spin. <em>Share.</em></>} lead="Guests stand on the platform while the arm glides around them, filming a smooth 360° clip they take home on their phone." short="Step on, spin, take the clip home." />
    <section className="sec tight"><div className="in"><Gallery items={[PHOTOS.enclosure, PHOTOS.platform]} /><div className="acts" style={{ marginTop: 32 }}><BookButton>Check your date</BookButton></div></div></section>
    <section className="sec noir round"><div className="in"><p className="kick">How it works</p><h2 className="d2">Three steps, <em>seconds each</em></h2><Steps /></div></section>
    <section className="sec"><div className="in"><p className="kick">What you get</p><h2 className="d2">Everything on <em>the day</em></h2><Included /></div></section>
    <Closing />
  </>);
}
