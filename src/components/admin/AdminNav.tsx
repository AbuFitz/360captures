'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
const ITEMS = [['/admin', 'Overview'], ['/admin/enquiries', 'Enquiries'], ['/admin/calendar', 'Calendar'], ['/admin/bookings', 'Bookings'], ['/admin/customers', 'Customers'], ['/admin/packages', 'Packages'], ['/admin/team', 'Team'], ['/admin/settings', 'Settings']] as const;
export function AdminNav({ newCount, isOwner }: { newCount: number; isOwner: boolean }) {
  const p = usePathname();
  const active = (h: string) => (h === '/admin' ? p === h : p.startsWith(h));
  return (
    <nav aria-label="Management">
      {ITEMS.map(([h, l]) => (
        <Link key={h} href={h} aria-current={active(h) ? 'page' : undefined}>{l}{h === '/admin/enquiries' && newCount > 0 && <span className="badge" aria-label={`${newCount} new`}>{newCount}</span>}</Link>
      ))}
      {isOwner ? null : null}
    </nav>
  );
}
