import Link from 'next/link';
import { SITE } from '@/lib/site';
export function CtaBand() {
  return (
    <section className="s-sec" style={{ paddingBottom: 0 }} aria-labelledby="cta-h"><div className="wrap">
      <div className="wash"><div className="glitter" /><div className="s-cta">
        <h2 id="cta-h">Get in touch</h2>
        <p>Based in Hertfordshire — we cover anywhere in the UK. Tell us about your event and we&rsquo;ll come back to you on availability.</p>
        <div className="acts"><Link href="/book" className="btn btn-dark">Book now</Link><a href={`mailto:${SITE.email}`} className="btn btn-ghost-light">Email us</a></div>
      </div></div>
    </div></section>
  );
}
