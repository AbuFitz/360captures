import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, Mail } from '@/components/Legal';
import { SITE } from '@/lib/site';
export const metadata: Metadata = { title: 'Terms of hire', description: 'The terms that apply when you hire the 360 video booth from 360 Captures & Events.', robots: { index: false, follow: false } };

export default function Page() {
  return (
    <LegalPage title="Terms of hire" intro="The plain-English terms that apply when you hire our 360 video booth. Your booking confirmation sets out the specific details for your event, such as the price, times and payment dates.">
      <h2>1. Who we are</h2>
      <p>These terms are between you (&ldquo;you&rdquo;, the person or business hiring the booth) and {SITE.name}, a sole trader business based in Hertfordshire (&ldquo;we&rdquo;, &ldquo;us&rdquo;). You can contact us at <Mail />.</p>

      <h2>2. Enquiries and bookings</h2>
      <ul>
        <li>Sending an enquiry through the website does not create a booking, and does not reserve the date.</li>
        <li>A booking exists only when we confirm it to you in writing (for example by email) and any deposit we ask for has been paid.</li>
        <li>We may hold a date for you for a short time while you decide. If we do, we will tell you how long. If the hold runs out, the date is released.</li>
        <li>Your booking confirmation is part of these terms. If it differs from anything here, the confirmation applies to that point.</li>
      </ul>

      <h2>3. What the hire includes</h2>
      <p>Unless your confirmation says otherwise, hire includes the 360 video booth and platform, props, custom filters for your event, instant sharing of clips, and our staff to set up, run the booth for the agreed time and pack down. The LED enclosure is included only where your confirmation says so.</p>
      <p>The agreed hire time is the time the booth is available to your guests. Set-up and pack-down happen outside that time.</p>

      <h2>4. Price and payment</h2>
      <ul>
        <li>Prices are in pounds sterling and are the prices set out in your booking confirmation. Prices shown on the website are a guide until we confirm your booking.</li>
        <li>Your confirmation will say whether a deposit is needed, how much, and when the balance is due. Please pay on time. If a payment is missed we may treat the booking as cancelled after reminding you.</li>
        <li>Any extras you ask for later (such as extra time) must be agreed with us before the event and will be added to the price.</li>
      </ul>

      <h2>5. If you need to change or cancel</h2>
      <ul>
        <li>Please tell us in writing as early as you can. We will always try to move your booking to another date, subject to availability, and we will not charge for a date change we are able to make.</li>
        <li>If you cancel, the deposit and any cancellation charge are as set out in your booking confirmation. We will not charge more than the loss we suffer, taking into account whether we can rebook the date.</li>
        <li>If you are hiring as a consumer, the 14-day cancellation right that applies to many online purchases does not apply to a hire booked for a specific date, once the booking has been confirmed. This does not affect your other legal rights.</li>
      </ul>

      <h2>6. If we have to cancel</h2>
      <p>If illness, equipment failure, or something outside our control means we cannot attend, we will tell you as soon as we can, offer another date or a suitable replacement where possible, and refund everything you have paid for the hire if you would rather not rebook. We are not responsible for other costs you may have, such as venue costs.</p>

      <h2>7. The venue and access</h2>
      <p>You are responsible for making sure that:</p>
      <ul>
        <li>the venue (and anyone else who needs to) has agreed to us setting up, and our crew can get in at the arrival time we agree;</li>
        <li>there is a safe, level area with enough space and a power supply, as we will tell you before the event;</li>
        <li>the address and postcode you give us are correct. Delays caused by wrong details or access problems may shorten your hire time.</li>
      </ul>
      <p>If we think the conditions are unsafe (for example, an unsuitable surface or severe weather for an outdoor set-up), we may decline to set up, or stop, and we will agree the next step with you.</p>

      <h2>8. Using the booth safely</h2>
      <ul>
        <li>The booth is for guests to enjoy responsibly. Children must be supervised by an adult.</li>
        <li>Guests must follow our crew&rsquo;s instructions, including any limit on how many people can be on the platform at once.</li>
        <li>Please do not climb on, hang from or move the equipment. We may pause or stop the booth if it is being used unsafely.</li>
        <li>You are responsible for loss of, or damage to, our equipment caused by you or your guests, other than normal wear and tear.</li>
      </ul>

      <h2>9. Videos and content</h2>
      <p>The clips are made for your guests to keep and share. You and your guests are welcome to post them. We keep the rights in the footage and in our equipment, filters and software. We will only use footage from your event to promote our business if you agree to it first, and we will remove it if you ask.</p>

      <h2>10. Our responsibility to you</h2>
      <ul>
        <li>We will provide the service with reasonable care and skill.</li>
        <li>Nothing in these terms limits liability that cannot legally be limited, including for death or personal injury caused by negligence, or for fraud. If you are a consumer, your legal rights are not affected.</li>
        <li>Subject to that, we are not responsible for losses that were not a foreseeable result of our breach, or for lost profits or business of a business customer, and our total liability for any event is limited to the price you paid for the hire.</li>
        <li>We are not responsible for delays or failures caused by events outside our reasonable control, such as severe weather, travel disruption, venue closure or power failure.</li>
      </ul>

      <h2>11. Your information</h2>
      <p>How we use your personal information is explained in our <Link href="/privacy">privacy notice</Link>.</p>

      <h2>12. Problems and complaints</h2>
      <p>If something went wrong, email <Mail /> as soon as you can, ideally within 7 days of the event, and we will do our best to put it right.</p>

      <h2>13. Law</h2>
      <p>These terms are governed by the law of England and Wales, and the courts of England and Wales can deal with any dispute. If you live in Scotland or Northern Ireland, you can also use the courts where you live.</p>

      <h2>14. Changes</h2>
      <p>We may update these terms for future bookings. The terms that applied on the day we confirmed your booking continue to apply to it.</p>
    </LegalPage>
  );
}
