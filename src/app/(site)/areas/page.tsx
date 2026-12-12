import type { Metadata } from 'next';
import Link from 'next/link';
import { AreaMap } from '@/components/AreaMap';
import { Closing, PageHead } from '@/components/Sections';
import { AREAS } from '@/lib/areas';
export const metadata: Metadata = { title: 'Areas we cover', description: '360 video booth hire from Hertfordshire, covering Watford, London, Luton, Harrow, Essex and the rest of the UK.', alternates: { canonical: '/areas' } };
const pins = AREAS.map((a) => ({ name: a.name, lat: a.lat, lng: a.lng, href: `/areas/${a.slug}` }));
export default function Areas() {
  return (<>
    <PageHead kicker="Areas" tone="rose" title={<>We come <em>to you</em></>} lead="Based in Hertfordshire and travelling to Watford, London, Luton, Harrow, Essex and the rest of the UK." short="Hertfordshire-based, UK-wide." />
    <section className="sec tight"><div className="in">
      <AreaMap pins={pins} center={[51.7, -0.1]} zoom={9} />
      <ul className="areagrid">{AREAS.map((a) => <li key={a.slug}><Link href={`/areas/${a.slug}`}><b>{a.name}</b><span>{a.lead}</span></Link></li>)}</ul>
      <p className="fine">Pins mark the towns and counties we cover, not an address.</p>
    </div></section>
    <Closing />
  </>);
}
