import Link from 'next/link';
export default function NotFound() {
  return <div className="p-head" style={{ minHeight: '100vh', display: 'grid', alignContent: 'center' }}><div className="wrap" style={{ display: 'grid', gap: 24 }}><h1 className="poster p-xl">That page <span className="hl">isn&rsquo;t here.</span></h1><p className="body-l">The link may be out of date. Head back to the start or tell us about your event.</p><div className="p-hero-acts"><Link href="/" className="btn btn-gold">Back to home</Link><Link href="/book" className="btn btn-line">Enquire now</Link></div></div></div>;
}
