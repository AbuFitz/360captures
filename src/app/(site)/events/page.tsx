import type { Metadata } from 'next';
import { Closing, EventRows, PageHead } from '@/components/Sections';
export const metadata: Metadata = { title: 'Events we cover', description: '360 video booth hire for weddings, birthday parties, proms, graduation parties and corporate events across Hertfordshire, London and the UK.' };
export default function Events() {
  return (<>
    <PageHead kicker="Events" title={<>Whatever you&rsquo;re <em>celebrating</em></>} lead="From weddings to corporate celebrations, we create an experience guests enjoy together. Tap an event to enquire." />
    <section className="sec tight"><div className="in"><EventRows detail /></div></section>
    <Closing />
  </>);
}
