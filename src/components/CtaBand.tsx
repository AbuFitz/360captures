import Link from 'next/link';
import { SITE } from '@/lib/site';
export function CtaBand() {
  return (
    <section className="sec" aria-labelledby="cta-h" style={{ paddingBottom: 0 }}><div className="wrap">
      <div className="closing">
        <span className="eyebrow">Check your date</span>
        <h2 id="cta-h" className="serif t-xl">Tell us the date.<br /><em>We&rsquo;ll bring the booth.</em></h2>
        <p className="lead">Send your venue, date and guest numbers. We&rsquo;ll come back to you on availability — an enquiry isn&rsquo;t a confirmed booking.</p>
        <div className="acts"><Link href="/book" className="btn btn-gold">Book now</Link><a href={`mailto:${SITE.email}`} className="btn btn-line">Email us</a></div>
      </div>
    </div></section>
  );
}
