import Link from 'next/link';
import { requireMember } from '@/lib/auth';
import { StaffTabs } from './StaffTabs';
import { PortalLogo } from '@/components/admin/PortalMark';
import { logout } from '../admin/actions';
export const dynamic = 'force-dynamic';
export const viewport = { themeColor: '#dbe6f4', colorScheme: 'light' as const, width: 'device-width', initialScale: 1, viewportFit: 'cover' as const };
export const metadata = { title: { default: 'My events', template: '%s · Staff' }, robots: { index: false, follow: false } };

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const m = await requireMember(['owner', 'manager', 'event_staff', 'viewer'], { login: '/admin/login' });
  return (
    <div className="pt"><div className="st">
      <div className="st-top"><PortalLogo height={56} /><b>{m.display_name}</b><div className="row">{(m.role === 'owner' || m.role === 'manager') && <Link className="tlink small" href="/admin">Management</Link>}<form action={logout}><button className="btn btn-sm btn-ghost" style={{ width: 'auto', minHeight: 40 }} type="submit">Sign out</button></form></div></div>
      {children}
    </div><StaffTabs /></div>
  );
}
