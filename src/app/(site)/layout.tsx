import { Header } from '@/components/Header';
import { Brand } from '@/components/Brand';
import { Footer } from '@/components/Footer';
import { Dock } from '@/components/Dock';
import { RevealInit } from '@/components/RevealInit';
import { BookingProvider } from '@/components/BookingProvider';
import { getPublishedPackages } from '@/lib/public';

export const dynamic = 'force-dynamic';
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const packages = await getPublishedPackages();
  return (
    <div className="site">
      <BookingProvider packages={packages}>
        <a className="skip" href="#main">Skip to content</a>
        <Header brand={<Brand size={44} />} />
        <main id="main">{children}</main>
        <Footer />
        <RevealInit /><Dock />
      </BookingProvider>
    </div>
  );
}
