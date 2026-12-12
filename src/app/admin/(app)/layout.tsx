import Link from 'next/link';
import { requireManager } from '@/lib/auth';
import { query } from '@/lib/db';
import { logout } from '../actions';
import { AdminNav } from '@/components/admin/AdminNav';
import { ResponsiveTables } from '@/components/admin/ResponsiveTables';
import { bypassActive } from '@/lib/test-bypass';
import { PoweredBy, PortalLogo } from '@/components/admin/PortalMark';
export const dynamic = 'force-dynamic';
export const metadata = { title: { default: 'Management', template: '%s · Management' }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const m = await requireManager();
  const [{ n }] = await query<{ n: number }>(`select count(*)::int n from app.enquiries where status='new'`);
  const out = <form action={logout}><button type="submit" className="pt-out">Sign out</button></form>;
  return (
    <div className="pt"><div className="pt-shell">
      <aside className="pt-side">
        <Link href="/admin" className="pt-brand" aria-label="Management home"><PortalLogo height={84} /></Link>
        <AdminNav newCount={n}>{out}</AdminNav>
        <div className="sp" />
        <div className="who"><b>{m.display_name}</b><span>{m.role === 'owner' ? 'Owner' : 'Manager'}</span></div>
        <div className="pt-side-out">{out}</div>
        <PoweredBy light />
      </aside>
      <div className="pt-stage">
        <header className="pt-bar"><Link href="/admin" className="pt-brand" aria-label="Management home"><PortalLogo height={52} /></Link><span className="pt-bar-user">{m.display_name}</span></header>
        <div className="pt-main"><ResponsiveTables />{bypassActive() && <div className="notice warn flash" role="status"><b>Testing mode:</b> portal sign-in is bypassed. Remove PORTAL_TEST_BYPASS before launch.</div>}{children}</div>
      </div>
    </div></div>
  );
}
