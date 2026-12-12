import type { Metadata } from 'next';
import { Closing, EventPanels, PageHead } from '@/components/Sections';
export const metadata: Metadata = { title: 'Events we cover', description: '360 video booth hire for weddings, birthday parties, proms, graduation parties and corporate events across Hertfordshire, London and the UK.' };
export default function Events() {
  return (<>
    <PageHead kicker="Events" tone="rose" title={<>Made for <em>every celebration</em></>} lead="Weddings, corporate nights, birthdays, proms: every occasion gets a booth experience that gets guests laughing, posing and sharing." short="Pick your occasion." />
    <section className="sec tight"><div className="in"><EventPanels /></div></section>
    <Closing />
  </>);
}
