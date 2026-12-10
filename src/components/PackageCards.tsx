import { PRICES } from '@/lib/pricing';
import { BookButton } from './BookButton';

/** One set of approved prices, shared by the homepage and packages page. */
export function PackageCards() {
  return <div className="pks">{PRICES.map(price => <article key={price.hours} className="pk hire-ticket">
    <header><h3><span>{price.hours}</span> hours</h3><span className="ticket-label">360° video booth hire</span></header>
    <dl className="rates"><div><dt>With LED enclosure</dt><dd>£{price.led}</dd></div><div><dt>Without enclosure</dt><dd>£{price.plain}</dd></div></dl>
    <div className="ticket-bottom"><p>Props and custom filters included.</p><BookButton hireHours={price.hours} className="btn btn-gold">Enquire about {price.hours} hours <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" /></svg></BookButton></div>
  </article>)}</div>;
}
