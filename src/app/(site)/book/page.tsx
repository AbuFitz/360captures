import { redirect } from 'next/navigation';
/** Booking is a popup on every page. /book (and old links) land on the home page with the popup open. */
export default async function Book({ searchParams }: { searchParams: Promise<{ package?: string; type?: string }> }) {
  const sp = await searchParams;
  const q = new URLSearchParams({ book: '1' }); if (sp.type) q.set('type', sp.type); if (sp.package) q.set('package', sp.package);
  redirect(`/?${q}`);
}
