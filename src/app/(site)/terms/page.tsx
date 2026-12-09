import type { Metadata } from 'next';
import { SITE } from '@/lib/site';
export const metadata: Metadata = { title: 'Terms', robots: { index: false, follow: false } };
const approved = process.env.LEGAL_APPROVED === 'yes';
export default function Page() {
  return (
    <>
      {!approved && <div className="draft-banner" role="note"><div className="wrap">DRAFT — this page has not been approved by the business and must not go live in this form.</div></div>}
      <section className="pagehead"><div className="wrap"><h1 className="serif t-xl">\1</h1></div></section>
      <section className="sec" style={{ paddingTop: 0 }}><div className="wrap">
        <div className="prose">
          <p>Hire terms (deposit, cancellation, venue requirements, insurance, travel) have not yet been supplied by the business and are intentionally not stated here.</p>
          <h2>Enquiries and bookings</h2>
          <p>Sending an enquiry does not create a booking. A booking is only confirmed when we confirm it to you separately.</p>
        </div>
      </div></section>
    </>
  );
}
