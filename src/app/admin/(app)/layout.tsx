import Link from 'next/link';
import { LogOut } from 'lucide-react';
import { requireManager } from '@/lib/auth';
import { query } from '@/lib/db';
import { logout } from '../actions';
import { AdminNav } from '@/components/admin/AdminNav';
import { ResponsiveTables } from '@/components/admin/ResponsiveTables';
import { bypassActive } from '@/lib/test-bypass';
import { PoweredBy, PortalLogo } from '@/components/admin/PortalMark';
import { Avatar } from '@/components/admin/Avatar';
import { photoIds } from '@/lib/team-photos';
export const dynamic = 'force-dynamic';
export const viewport = { themeColor: '#dbe6f4', colorScheme: 'light' as const, width: 'device-width', initialScale: 1, viewportFit: 'cover' as const };
export const metadata = { title: { default: 'Management', template: '%s · Management' }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const m = await requireManager();
  // two independent lookups: run them side by side so the page waits for one round trip, not two
  const [[{ n }], photos] = await Promise.all([query<{ n: number }>(`select count(*)::int n from app.enquiries where status='new'`), photoIds()]);
  const mine = photos.has(m.id);
  const out = <form action={logout}><button type="submit" className="pt-out"><LogOut size={17} aria-hidden="true" />Sign out</button></form>;
  return (
    <div className="pt"><div className="pt-shell">
      <aside className="pt-side">
        <Link href="/admin" className="pt-brand" aria-label="Management home"><PortalLogo height={84} /></Link>
        <AdminNav newCount={n} profile={<Link href="/admin/team" className="more-me"><Avatar id={m.id} name={m.display_name} has={mine} size={44} /><div><b>{m.display_name}</b><i>{m.role === 'owner' ? 'Owner' : 'Manager'} · Your profile</i></div></Link>}>{out}</AdminNav>
        <div className="sp" />
        <div className="acct">
          <Link href="/admin/team" className="me" aria-label="Your profile and photo"><Avatar id={m.id} name={m.display_name} has={mine} size={40} /><div><b>{m.display_name}</b><i>{m.role === 'owner' ? 'Owner' : 'Manager'}</i></div></Link>
          <div className="pt-side-out">{out}</div>
        </div>
        <PoweredBy light dark />
      </aside>
      <div className="pt-stage">
        <header className="pt-bar"><Link href="/admin" className="pt-brand" aria-label="Management home"><PortalLogo height={52} /></Link><Link href="/admin/team" className="pt-bar-user" aria-label="Your profile and photo"><span>{m.display_name}</span><Avatar id={m.id} name={m.display_name} has={mine} size={32} /></Link></header>
        <div className="pt-main"><ResponsiveTables />{bypassActive() && <div className="notice warn test" role="status"><div><b>Testing mode</b><span>Portal sign-in is bypassed. Remove PORTAL_TEST_BYPASS before launch.</span></div></div>}{children}</div>
      </div>
    </div></div>
  );
}
