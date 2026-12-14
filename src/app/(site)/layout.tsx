import { Header } from '@/components/Header';
import { Brand } from '@/components/Brand';
import { Footer } from '@/components/Footer';
import { WhatsAppButton } from '@/components/WhatsAppButton';
import { RevealInit } from '@/components/RevealInit';
import { BookingProvider } from '@/components/BookingProvider';
import { getPublishedPackages } from '@/lib/public';
import { getHireOptions } from '@/lib/pricing';

export const dynamic = 'force-dynamic';
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [packages, prices] = await Promise.all([getPublishedPackages(), getHireOptions()]);
  return (
    <div className="site">
      <BookingProvider packages={packages} hireOptions={prices.options}>
        <a className="skip" href="#main">Skip to content</a>
        <Header brand={<Brand size={44} />} />
        <main id="main">{children}</main>
        <Footer />
        <WhatsAppButton />
        <RevealInit />
      </BookingProvider>
    </div>
  );
}
