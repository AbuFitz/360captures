import type { MetadataRoute } from 'next';
export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.SITE_URL; if (!base || process.env.LAUNCH_APPROVED !== 'yes') return [];
  return ['', '/experience', '/events', '/about', '/book', '/contact'].map((p) => ({ url: base + p }));
}
