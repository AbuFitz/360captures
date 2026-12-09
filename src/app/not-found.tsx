import Link from 'next/link';
export default function NotFound() {
  return <div className="center-page"><div className="label">404</div><h1 className="h1" style={{ fontSize: 'clamp(2.5rem, 1.5rem + 5vw, 4rem)' }}>That page isn&rsquo;t here.</h1><p className="lede">The link may be out of date.</p><Link href="/" className="btn btn-primary" style={{ justifySelf: 'start' }}>Back to home</Link></div>;
}
