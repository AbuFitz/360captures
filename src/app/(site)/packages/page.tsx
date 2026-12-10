import type { Metadata } from 'next';
import { BookButton } from '@/components/BookButton';
import { Closing, PageHead } from '@/components/Sections';
import { FAQ, getPublishedPackages } from '@/lib/public';
import { duration, gbp } from '@/lib/format';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Packages', description: '360 video booth hire packages: choose your hire length, with or without the LED enclosure. Props and custom filters included.' };
const INCLUDES = ['Props', 'Custom filters', 'Instant video sharing', 'On-site staff to run the booth', 'Set-up and pack-down'];
export default async function Packages() {
  const pkgs = await getPublishedPackages();
  const cards = pkgs.length
    ? pkgs.map((p) => ({ id: p.id, name: p.name, line: `${duration(p.duration_minutes)} · ${p.price_pence == null ? 'Enquire for pricing' : gbp(p.price_pence)}`, note: p.summary }))
    : [{ id: '', name: '4 hours', line: 'Enquire for pricing', note: 'Choose with or without the LED enclosure.' }, { id: '', name: '6 hours', line: 'Enquire for pricing', note: 'Choose with or without the LED enclosure.' }];
  return (<>
    <PageHead kicker="Packages" title={<>Pick your time <em>on the platform</em></>} lead="Choose how long you want the booth. We’ll confirm availability and pricing for your date when you enquire." />
    <section className="sec light"><div className="in">
      <div className="pks">{cards.map((c, i) => (
        <article key={i} className="pk"><h3>{c.name}</h3><p className="price">{c.line}</p><p>{c.note}</p>
          <BookButton packageId={c.id || undefined} className="btn btn-ink">Enquire about this</BookButton></article>))}</div>
      <h2 className="both">Every package includes</h2>
      <ul className="chips">{INCLUDES.map((x) => <li key={x}>{x}</li>)}</ul>
      <p className="fine">The LED enclosure is optional on the hire lengths above. Tell us which you prefer when you enquire.</p>
    </div></section>
    <section className="sec"><div className="in narrow"><p className="kick">Questions</p><div className="faq">{FAQ.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div></div></section>
    <Closing />
  </>);
}
