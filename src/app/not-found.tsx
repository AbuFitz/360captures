import Link from 'next/link';
import Image from 'next/image';

export default function NotFound() {
  return (
    <main className="nf">
      <Link href="/" className="nf-logo" aria-label="360 Captures & Events home"><Image src="/media/logo.webp" alt="360 Captures & Events" width={160} height={80} priority style={{ height: 'auto' }} /></Link>
      <div className="nf-body">
        <p className="nf-code" aria-hidden="true">404</p>
        <h1>That page isn&rsquo;t here.</h1>
        <p>The link may be out of date, or the page has moved. Head back to the start.</p>
        <div className="nf-acts"><Link href="/" className="nf-btn">Back to home</Link><Link href="/contact" className="nf-link">Contact us</Link></div>
      </div>
    </main>
  );
}
