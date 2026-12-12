import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, Mail } from '@/components/Legal';
import { SITE } from '@/lib/site';
export const metadata: Metadata = { title: 'Privacy notice', description: 'How 360 Captures & Events collects, uses and protects your personal information.', robots: { index: false, follow: false } };

export default function Page() {
  return (
    <LegalPage title="Privacy notice" intro="What we collect when you enquire or hire us, why we need it, who sees it and how long we keep it. We keep it short and we only use your details to run your event.">
      <h2>Who we are</h2>
      <p>{SITE.name} is a sole trader business based in Hertfordshire, providing 360 video booth hire for events. We are the &ldquo;controller&rdquo; of the personal information described here, which means we decide how and why it is used. You can contact us at <Mail />.</p>

      <h2>What we collect</h2>
      <p>When you send an enquiry, or book with us, we collect:</p>
      <ul>
        <li><strong>Your contact details:</strong> name, email address and phone number.</li>
        <li><strong>Your event details:</strong> event type, date and start time, guest numbers, the package or hire length you are interested in, and anything you write in the message box.</li>
        <li><strong>The venue:</strong> venue name, street address, town and postcode, so we can plan travel and set-up.</li>
        <li><strong>Booking records:</strong> if you go ahead, the agreed times, price, payment status and any instructions for our crew.</li>
        <li><strong>Our correspondence:</strong> emails and messages between us.</li>
      </ul>
      <p>We do not ask for payment card details on this website. We do not knowingly collect information about children.</p>

      <h2>Why we use it, and our legal basis</h2>
      <ul>
        <li><strong>To reply to your enquiry and, if you hire us, to provide the service:</strong> this is needed to take steps at your request before a contract and to perform it (UK GDPR Article 6(1)(b)).</li>
        <li><strong>To run the business safely and keep records:</strong> for example preventing duplicate or abusive enquiries and keeping a schedule of events. This is our legitimate interest (Article 6(1)(f)).</li>
        <li><strong>To meet legal duties:</strong> such as keeping accounting records for tax (Article 6(1)(c)).</li>
        <li><strong>Marketing:</strong> we do not send marketing emails unless you clearly ask us to. If you do, we rely on your consent and you can withdraw it at any time.</li>
      </ul>

      <h2>Who sees your information</h2>
      <p>Only the people who need it. Our crew see the details of events they are assigned to, such as the date, times and venue address. They do not see your phone number, email address or the price.</p>
      <p>We also use a small number of service providers who handle information on our behalf and only to provide their service:</p>
      <ul>
        <li><strong>Website hosting</strong> (Vercel) and our <strong>database</strong> (Supabase), where enquiries and bookings are stored.</li>
        <li><strong>Email delivery:</strong> the service we use to send you replies and confirmations.</li>
        <li><strong>Postcode check:</strong> when you type a postcode into the enquiry form, we send only that postcode to the free postcodes.io service to check it exists and suggest the town. No other details are sent.</li>
      </ul>
      <p>Some of these providers may process information outside the UK. Where they do, we rely on the safeguards required by UK data protection law, such as the UK International Data Transfer Addendum. We never sell your information.</p>

      <h2>Cookies and other websites</h2>
      <p>This website does not use advertising or analytics cookies. We use only what is needed to make the site work, such as keeping our team signed in to the private management area.</p>
      <p>Some pages load content from other services: videos from TikTok, and map tiles from OpenStreetMap. When they load, those services can see your IP address and may set their own cookies. We only load them when you open that content or scroll to it. Their own privacy notices apply.</p>

      <h2>How long we keep it</h2>
      <ul>
        <li><strong>Enquiries that do not go ahead:</strong> up to 12 months after our last contact, then deleted or anonymised.</li>
        <li><strong>Bookings and payment records:</strong> 6 years after the event, because we are required to keep accounting records.</li>
        <li><strong>Marketing consent:</strong> until you withdraw it.</li>
      </ul>

      <h2>Event footage</h2>
      <p>Guests at your event may be filmed on the booth. The clips are for the guests who took part. If we would like to share a clip on our own social media, we will ask the person who booked first, and we will take it down if you ask us to.</p>

      <h2>Your rights</h2>
      <p>Under UK data protection law you can ask us to: give you a copy of your information; correct anything that is wrong; delete it; restrict or object to how we use it; and, where it applies, give it to you in a portable format. Email <Mail /> and we will respond within one month. There is no charge for ordinary requests.</p>
      <p>If you are unhappy with how we have handled your information, please tell us first so we can put it right. You also have the right to complain to the Information Commissioner&rsquo;s Office at <a href="https://ico.org.uk/make-a-complaint/" rel="noopener noreferrer">ico.org.uk</a> or on 0303 123 1113.</p>

      <h2>Changes to this notice</h2>
      <p>If we change how we use your information we will update this page and the date at the top. Our <Link href="/terms">terms of hire</Link> explain how bookings work.</p>
    </LegalPage>
  );
}
