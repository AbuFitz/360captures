import type { Metadata } from 'next';
import { BookButton } from '@/components/BookButton';
import { Closing, PageHead } from '@/components/Sections';
import { FAQ, getPublishedPackages } from '@/lib/public';
import { PRICES } from '@/lib/pricing';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Packages', description: '360 video booth hire packages: choose your hire length, with or without the LED enclosure. Props and custom filters included.' };
const INCLUDES = ['Props', 'Custom filters', 'Instant video sharing', 'On-site staff to run the booth', 'Set-up and pack-down'];
export default async function Packages() {
  return (<>
    <PageHead kicker="Packages" title={<>Pick your time <em>on the platform</em></>} lead="Choose how long you want the booth. We’ll confirm availability for your date when you enquire." />
    <section className="sec noir round"><div className="in">
      <div className="pks">{PRICES.map((c) => (
        <article key={c.hours} className="pk"><h3>{c.hours} hours</h3>
          <dl className="rates"><div><dt>With LED enclosure</dt><dd>£{c.led}</dd></div><div><dt>Without enclosure</dt><dd>£{c.plain}</dd></div></dl>
          <p>Props and custom filters included.</p>
          <BookButton className="btn btn-gold">Enquire about this</BookButton></article>
      ))}</div>
      <h2 className="both">Every package includes</h2>
      <ul className="chips">{INCLUDES.map((x) => <li key={x}>{x}</li>)}</ul>
      <p className="fine">Prices include props and custom filters. Tell us whether you want the LED enclosure when you enquire.</p>
    </div></section>
    <section className="sec"><div className="in narrow"><p className="kick">Questions</p><div className="faq">{FAQ.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div></div></section>
    <Closing />
  </>);
}
