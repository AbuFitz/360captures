import type { MetadataRoute } from 'next';
export default function robots(): MetadataRoute.Robots {
  const live = process.env.LAUNCH_APPROVED === 'yes';
  return { rules: live ? { userAgent: '*', allow: '/', disallow: ['/admin', '/staff', '/api', '/calendar'] } : { userAgent: '*', disallow: '/' }, ...(live && process.env.SITE_URL ? { sitemap: `${process.env.SITE_URL}/sitemap.xml` } : {}) };
}
