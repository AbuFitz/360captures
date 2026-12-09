'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
export function StaffTabs() {
  const p = usePathname();
  const t = [['/staff', 'Today'], ['/staff/upcoming', 'Upcoming'], ['/staff/profile', 'Me']] as const;
  return <nav className="st-tabs" aria-label="Staff">{t.map(([h, l]) => <Link key={h} href={h} aria-current={p === h ? 'page' : undefined}>{l}</Link>)}</nav>;
}
