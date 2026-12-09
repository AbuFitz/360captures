import Link from 'next/link';
import { SITE } from '@/lib/site';
export function CtaBand() {
  return (
    <section className="s-sec" style={{ paddingBottom: 0 }} aria-labelledby="cta-h"><div className="wrap">
      <div className="s-cta">
        <div style={{ display: 'grid', gap: 18 }}><h2 id="cta-h">Planning an event?</h2><p>Tell us what you have in mind. We&rsquo;ll get back to you to discuss availability and the details.</p></div>
        <div className="acts"><Link href="/book" className="btn btn-dark">Enquire now</Link><a href={`mailto:${SITE.email}`} className="btn btn-line">Email us</a></div>
      </div>
    </div></section>
  );
}
