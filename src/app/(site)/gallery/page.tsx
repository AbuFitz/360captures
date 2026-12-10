import type { Metadata } from 'next';
import { Closing, Follow, Moments, PageHead } from '@/components/Sections';
import { Gallery } from '@/components/Gallery';
import { PHOTOS } from '@/lib/photos';
export const metadata: Metadata = { title: 'Gallery', description: 'Photos and clips from 360 Captures & Events: the booth set up at venues, and guests on the platform.' };
export default function GalleryPage() {
  return (<>
    <PageHead kicker="Gallery" title={<>The booth, <em>in action</em></>} lead="Our equipment at real venues, and moments from our Instagram and TikTok." />
    <section className="sec tight"><div className="in"><Gallery items={[PHOTOS.enclosure, PHOTOS.platform]} /></div></section>
    <section className="sec tight"><div className="in"><p className="kick">From our feeds</p><Moments /></div></section>
    <section className="sec"><div className="in"><p className="kick">Follow along</p><h2 className="d2">More on <em>social</em></h2><Follow /></div></section>
    <Closing />
  </>);
}
