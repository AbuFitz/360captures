import Link from 'next/link';
import { SITE } from '@/lib/site';
export function CtaBand() {
  return (
    <section className="blk blk-gold" aria-labelledby="cta-h" style={{ paddingBottom: 'calc(clamp(72px, 10vw, 160px) + clamp(32px, 6vw, 96px))' }}><div className="wrap cta-blk">
      <h2 id="cta-h" className="poster p-lg">Get in <span className="hl">touch</span></h2>
      <p className="body-l">Based in Hertfordshire — we cover anywhere in the UK. Tell us about your event and we&rsquo;ll come back to you on availability.</p>
      <div className="cta-acts"><Link href="/book" className="btn btn-ink">Book now</Link><a href={`mailto:${SITE.email}`} className="btn btn-ghost">Email us</a></div>
    </div></section>
  );
}
