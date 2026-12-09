'use client';
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <div className="center-page" role="alert"><div className="label">Something went wrong</div><h1 className="h1" style={{ fontSize: 'clamp(2.5rem, 1.5rem + 5vw, 4rem)' }}>We couldn&rsquo;t load that page.</h1><p className="lede">Please try again. If it keeps happening, email info@360captures-events.co.uk.</p><button className="btn btn-primary" style={{ justifySelf: 'start' }} onClick={reset}>Try again</button></div>;
}
