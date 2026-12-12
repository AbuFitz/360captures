import type { Metadata } from 'next';
import { Closing, Follow, MOMENTS, PageHead } from '@/components/Sections';
import { Gallery } from '@/components/Gallery';
import { MediaReel } from '@/components/MediaReel';
import { PHOTOS, type Photo } from '@/lib/photos';
export const metadata: Metadata = { title: 'Gallery', description: 'Photos and clips from 360 Captures & Events: the booth set up at venues, and guests on the platform.' };

const SOCIAL: Photo[] = MOMENTS.map((m) => ({ src: m.src, w: 405, h: 720, alt: `${m.cap} (from our ${m.from})`, cap: m.cap }));
// Interleave equipment shots and guest moments so the wall never runs in one long block of the same kind.
const WALL: Photo[] = [SOCIAL[0], PHOTOS.enclosure, SOCIAL[1], SOCIAL[4], PHOTOS.platform, SOCIAL[2], SOCIAL[5], SOCIAL[3], SOCIAL[6], SOCIAL[7]];

export default function GalleryPage() {
  return (<>
    <PageHead kicker="Gallery" tone="violet" title={<>The booth, <em>in action</em></>} lead="Our kit at real venues, plus moments from our Instagram and TikTok." short="Real venues, real moments." />
    <section className="sec tight"><div className="in"><Gallery items={WALL} className="masonry" /></div></section>
    <section className="sec noir round t-violet"><div className="in"><h2 className="d2">Straight from <em>the dance floor</em></h2></div><MediaReel /><div className="in"><Follow /></div></section>
    <Closing />
  </>);
}
