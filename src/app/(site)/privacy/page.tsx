import type { Metadata } from 'next';
import { SITE } from '@/lib/site';
export const metadata: Metadata = { title: 'Privacy notice', robots: { index: false, follow: false } };
const approved = process.env.LEGAL_APPROVED === 'yes';
export default function Page() {
  return (
    <>
      {!approved && <div className="draft-banner" role="note"><div className="wrap">DRAFT — this page has not been approved by the business and must not go live in this form.</div></div>}
      <div className="p-head round-b"><div className="wrap"><h1 className="poster p-lg">Privacy notice</h1></div></div>
      <section className="blk blk-cream" style={{ marginTop: 'calc(-1 * clamp(32px, 6vw, 96px))', paddingTop: 'calc(clamp(56px, 8vw, 120px) + clamp(32px, 6vw, 96px))' }}><div className="wrap">
        <div className="prose">
          <p>This page describes what the enquiry form does today. Legal wording, the data controller&rsquo;s identity and retention periods are pending approval from the business.</p>
          <h2>What we collect</h2>
          <p>When you send an enquiry we store your name, email, phone number, event type, venue, guest count, preferred date and time, any message you write, and the package you chose.</p>
          <h2>Why</h2>
          <p>To reply to your enquiry and discuss availability for your event. We do not send marketing unless you separately ask us to.</p>
          <h2>Contact</h2>
          <p>Questions about your data: <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p>
        </div>
      </div></section>
    </>
  );
}
