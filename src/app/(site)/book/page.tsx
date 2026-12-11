import { redirect } from 'next/navigation';
/** Booking is a popup on every page. /book (and old links) land on the home page with the popup open. */
export default async function Book({ searchParams }: { searchParams: Promise<{ package?: string; type?: string; hours?: string }> }) {
  const sp = await searchParams;
  const q = new URLSearchParams({ book: '1' }); if (sp.type) q.set('type', sp.type); if (sp.package) q.set('package', sp.package); if (sp.hours === '4' || sp.hours === '6') q.set('hours', sp.hours);
  redirect(`/?${q}`);
}
