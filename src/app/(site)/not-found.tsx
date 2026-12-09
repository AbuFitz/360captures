import Link from 'next/link';
export default function NotFound() {
  return <div className="center-page site"><div className="label">404</div><h1 className="h1" style={{ fontSize: 'clamp(2.5rem, 1.5rem + 5vw, 4rem)' }}>That page isn&rsquo;t here.</h1><p className="lede">The link may be out of date. Head back to the start or tell us about your event.</p><div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}><Link href="/" className="btn btn-primary">Back to home</Link><Link href="/book" className="btn btn-ghost">Enquire now</Link></div></div>;
}
