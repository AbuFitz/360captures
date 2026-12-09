import type { Metadata } from 'next';
import { SITE } from '@/lib/site';
export const metadata: Metadata = { title: 'Terms', robots: { index: false, follow: false } };
const approved = process.env.LEGAL_APPROVED === 'yes';
export default function Page() {
  return (
    <>
      {!approved && <div className="draft-banner" role="note"><div className="wrap">DRAFT — this page has not been approved by the business and must not go live in this form.</div></div>}
      <div className="s-page" style={{ paddingTop: 40 }}><div className="wrap"><h1 style={{ fontSize: 'clamp(3rem, 2rem + 6vw, 7rem)' }}>Terms</h1></div></div>
      <section className="s-sec"><div className="wrap">
        <div className="s-prose">
          <p>Hire terms (deposit, cancellation, venue requirements, insurance, travel) have not yet been supplied by the business and are intentionally not stated here.</p>
          <h2>Enquiries and bookings</h2>
          <p>Sending an enquiry does not create a booking. A booking is only confirmed when we confirm it to you separately.</p>
        </div>
      </div></section>
    </>
  );
}
