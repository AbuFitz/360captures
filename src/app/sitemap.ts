import type { MetadataRoute } from 'next';
export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.SITE_URL; if (!base || process.env.LAUNCH_APPROVED !== 'yes') return [];
  return ['', '/experience', '/events', '/events/weddings', '/events/corporate', '/events/birthdays', '/events/proms-graduations', '/gallery', '/packages', '/about', '/contact', '/areas', ...['hertfordshire', 'watford', 'london', 'luton', 'harrow', 'essex'].map((s) => `/areas/${s}`)].map((p) => ({ url: base + p }));
}
