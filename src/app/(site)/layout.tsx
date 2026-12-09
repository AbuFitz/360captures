import { Header } from '@/components/Header';
import { Brand } from '@/components/Brand';
import { Footer } from '@/components/Footer';
import { Dock } from '@/components/Dock';
import { BookingProvider } from '@/components/BookingProvider';
import { getPublishedPackages } from '@/lib/public';

export const dynamic = 'force-dynamic';
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const packages = await getPublishedPackages();
  return (
    <div className="site">
      <BookingProvider packages={packages}>
        <a className="skip" href="#main">Skip to content</a>
        <Header brand={<Brand />} drawerBrand={<Brand />} />
        <main id="main" className="s-main">{children}</main>
        <Footer />
        <Dock />
      </BookingProvider>
    </div>
  );
}
