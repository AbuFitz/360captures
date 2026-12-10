import { Header } from '@/components/Header';
import { Brand } from '@/components/Brand';
import { Footer } from '@/components/Footer';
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
        <RevealInit />
        <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false"><defs>
          <filter id="balloon" x="-25%" y="-25%" width="150%" height="150%" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceAlpha" stdDeviation="5" result="b" />
            <feSpecularLighting in="b" surfaceScale="9" specularConstant="1.2" specularExponent="24" lightingColor="#fff6d6" result="s"><fePointLight x="-40" y="-90" z="140" /></feSpecularLighting>
            <feComposite in="s" in2="SourceAlpha" operator="in" result="s2" />
            <feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" />
          </filter></defs></svg>
      </BookingProvider>
    </div>
  );
}
