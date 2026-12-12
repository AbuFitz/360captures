import { BookButton } from './BookButton';
import { gbpWhole, hoursLabel, type HireOption } from '@/lib/pricing-shared';

const Arrow = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>;

/** One set of prices (from the portal), shared by the homepage and packages page. */
export function PackageCards({ options }: { options: HireOption[]; compact?: boolean }) {
  if (!options.length) return <div className="hires"><article className="hire"><h3>Get a quote</h3>
    <p className="hire-note">Tell us your date and venue and we&rsquo;ll send the price for your event.</p><BookButton className="btn btn-gold">Enquire now</BookButton></article></div>;
  return <div className="hires">{options.map((o) => <article key={o.hours} className="hire">
    <h3>{o.hours} {o.hours === 1 ? 'hour' : 'hours'}</h3>
    <dl>{o.led != null && <div><dt>With LED enclosure</dt><dd>{gbpWhole(o.led)}</dd></div>}<div><dt>{o.led != null ? 'Without enclosure' : 'Hire'}</dt><dd>{gbpWhole(o.plain)}</dd></div></dl>
    <BookButton hireHours={o.hours} className="btn btn-gold">Enquire about {hoursLabel(o.hours)} <Arrow /></BookButton>
  </article>)}</div>;
}
