import type { Metadata } from 'next';
import { PackageCards } from '@/components/PackageCards';
import { getHireOptions } from '@/lib/pricing';
import { Closing, PageHead } from '@/components/Sections';
import { FAQ } from '@/lib/public';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Packages', description: '360 video booth hire packages: choose your hire length, with or without the LED enclosure. Props and custom filters included.' };
const INCLUDES = ['Props', 'Custom filters', 'Instant video sharing', 'On-site staff to run the booth', 'Set-up and pack-down'];
export default async function Packages() {
  const prices = await getHireOptions();
  return (<>
    <PageHead kicker="Packages" tone="gold" title={<>Pick your time <em>on the platform</em></>} lead="Choose how long the booth stays. Enquire and we’ll check your date; nothing is booked until we confirm." short="Choose your time. We’ll check your date." />
    <section className="sec noir round"><div className="in">
      <PackageCards options={prices.options} />
      <h2 className="both">Every package includes</h2>
      <ul className="chips">{INCLUDES.map((x) => <li key={x}>{x}</li>)}</ul>
      <p className="fine">Prices include props and custom filters. Tell us whether you want the LED enclosure when you enquire.</p>
    </div></section>
    <section className="sec"><div className="in narrow"><p className="kick">Questions</p><div className="faq">{FAQ.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div></div></section>
    <Closing />
  </>);
}
