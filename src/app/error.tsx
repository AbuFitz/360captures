'use client';
import Image from 'next/image';
import Link from 'next/link';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="nf" role="alert">
      <Link href="/" className="nf-logo" aria-label="360 Captures & Events home"><Image src="/media/logo.webp" alt="360 Captures & Events" width={160} height={80} style={{ height: 'auto' }} /></Link>
      <div className="nf-body">
        <p className="nf-code" aria-hidden="true">Oops</p>
        <h1>We couldn&rsquo;t load that page.</h1>
        <p>Please try again. If it keeps happening, email info@360captures-events.co.uk.</p>
        <div className="nf-acts"><button type="button" className="nf-btn" onClick={reset}>Try again</button><Link href="/" className="nf-link">Back to home</Link></div>
      </div>
    </main>
  );
}
