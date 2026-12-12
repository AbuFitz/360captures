import type { Metadata, Viewport } from 'next';
import './globals.css';
import './admin.css';
import './site.css';
import './booking.css';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: { default: '360 Photo Booth Hire | Watford, London & UK | 360 Captures & Events', template: '%s | 360 Captures & Events' },
  description: '360 photo booth hire for weddings and corporate events. Based in Hertfordshire, covering London and the UK. Explore packages and enquire about your event.',
  metadataBase: process.env.SITE_URL ? new URL(process.env.SITE_URL) : undefined,
  // Search indexing stays OFF until the client verifies the canonical domain and approves launch.
  robots: process.env.LAUNCH_APPROVED === 'yes' ? undefined : { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: '#080808', colorScheme: 'dark light', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

const jsonLd = {
  '@context': 'https://schema.org', '@type': 'Organization', name: SITE.name, email: SITE.email,
  sameAs: [SITE.instagram, SITE.tiktok, SITE.facebook], areaServed: ['Watford', 'London', 'Luton', 'Harrow', 'Essex', 'United Kingdom'],
};
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <head><link rel="preconnect" href="https://www.tiktok.com" /><link rel="dns-prefetch" href="https://www.tiktok.com" /><link rel="preconnect" href="https://tile.openstreetmap.org" /></head>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        {children}
      </body>
    </html>
  );
}
