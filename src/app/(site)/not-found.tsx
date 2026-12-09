import Link from 'next/link';
import { BookButton } from '@/components/BookButton';
export default function NotFound() {
  return <section className="pagehead" style={{ minHeight: '100vh', display: 'grid', alignContent: 'center' }}><div className="wrap" style={{ display: 'grid', gap: 24, justifyItems: 'start' }}><span className="eyebrow">404</span><h1 className="serif t-xxl">That page <em>isn&rsquo;t here</em></h1><p className="lead">The link may be out of date. Head back to the start or tell us about your event.</p><div className="hero-acts"><Link href="/" className="btn btn-gold">Back to home</Link><BookButton className="btn btn-line">Enquire now</BookButton></div></div></section>;
}
