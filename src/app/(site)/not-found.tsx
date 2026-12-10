import Link from 'next/link';
import { BookButton } from '@/components/BookButton';
export default function NotFound() {
  return <section className="ph" style={{ minHeight: '80vh', display: 'grid', alignContent: 'center' }}><div className="in"><p className="kick">404</p><h1 className="d1">That page <em>isn&rsquo;t here</em></h1><p className="lead">The link may be out of date. Head back to the start or tell us about your event.</p><div className="acts"><Link href="/" className="btn btn-gold">Back to home</Link><BookButton className="btn btn-line">Enquire now</BookButton></div></div></section>;
}
