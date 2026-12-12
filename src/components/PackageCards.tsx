import { BookButton } from './BookButton';
import { gbpWhole, hoursLabel, type HireOption } from '@/lib/pricing-shared';

const Arrow = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>;

/** One set of prices (from the portal), shared by the homepage and packages page. */
export function PackageCards({ options, compact = false }: { options: HireOption[]; compact?: boolean }) {
  if (!options.length) return <div className="pks"><article className="pk hire-ticket"><header><h3>Get a quote</h3></header>
    <div className="ticket-bottom"><p>Tell us your date and venue and we&rsquo;ll send the price for your event.</p><BookButton className="btn btn-gold">Enquire now</BookButton></div></article></div>;
  return <div className="pks">{options.map((o) => <article key={o.hours} className={compact ? 'pk' : 'pk hire-ticket'}>
    <header><h3><span>{o.hours}</span> {o.hours === 1 ? 'hour' : 'hours'}</h3>{!compact && <span className="ticket-label">360° video booth hire</span>}</header>
    <dl className="rates">{o.led != null && <div><dt>With LED enclosure</dt><dd>{gbpWhole(o.led)}</dd></div>}<div><dt>{o.led != null ? 'Without enclosure' : 'Hire'}</dt><dd>{gbpWhole(o.plain)}</dd></div></dl>
    <div className="ticket-bottom"><p>Props and custom filters included.</p><BookButton hireHours={o.hours} className="btn btn-gold">Enquire about {hoursLabel(o.hours)} <Arrow /></BookButton></div>
  </article>)}</div>;
}
