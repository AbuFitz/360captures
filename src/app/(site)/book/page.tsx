import type { Metadata } from 'next';
import { getPublishedPackages } from '@/lib/public';
import { EnquiryForm } from './EnquiryForm';
export const metadata: Metadata = { title: 'Book your 360 experience — send an enquiry', description: 'Tell us about your event. Sending an enquiry does not confirm a booking — we will contact you to confirm availability.' };
export const dynamic = 'force-dynamic';

export default async function Book({ searchParams }: { searchParams: Promise<{ package?: string; type?: string }> }) {
  const sp = await searchParams;
  const packages = await getPublishedPackages();
  const initialPackage = packages.find((p) => p.id === sp.package)?.id ?? '';
  const initialType = ['wedding', 'corporate', 'other'].includes(sp.type ?? '') ? (sp.type as string) : '';
  return (
    <>
      <div className="s-page"><div className="wrap"><h1>Tell us about <span className="gold">your event</span></h1><p className="lede" style={{ maxWidth: 640 }}>Send your details and we&rsquo;ll get back to you to discuss availability. <strong style={{ color: '#fff' }}>An enquiry isn&rsquo;t a confirmed booking.</strong></p></div></div>
      <div className="wrap"><div className="paper"><EnquiryForm packages={packages} initialPackage={initialPackage} initialType={initialType} /></div></div>
    </>
  );
}
