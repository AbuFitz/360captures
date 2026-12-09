import { Header } from '@/components/Header';
import { Brand } from '@/components/Brand';
import { Footer } from '@/components/Footer';
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site">
      <a className="skip" href="#main">Skip to content</a>
      <Header brand={<Brand />} drawerBrand={<Brand />} />
      <main id="main" className="s-main">{children}</main>
      <Footer />
    </div>
  );
}
