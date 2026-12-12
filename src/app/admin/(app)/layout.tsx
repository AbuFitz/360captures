import Link from 'next/link';
import { requireManager } from '@/lib/auth';
import { query } from '@/lib/db';
import { logout } from '../actions';
import { AdminNav } from '@/components/admin/AdminNav';
import { PoweredBy } from '@/components/admin/PortalMark';
export const dynamic = 'force-dynamic';
export const metadata = { title: { default: 'Management', template: '%s · Management' }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const m = await requireManager();
  const [{ n }] = await query<{ n: number }>(`select count(*)::int n from app.enquiries where status='new'`);
  const out = <form action={logout}><button type="submit" className="ad-out">Sign out</button></form>;
  return (
    <div className="ad"><div className="ad-shell">
      <aside className="ad-side">
        <Link href="/admin" className="ad-brand" aria-label="Management home"><span className="pmark-dot" aria-hidden="true">360</span><span><b>360 Captures</b><i>Management</i></span></Link>
        <AdminNav newCount={n}>{out}</AdminNav>
        <div className="sp" />
        <div className="who"><b>{m.display_name}</b><span>{m.role === 'owner' ? 'Owner' : 'Manager'}</span></div>
        <div className="ad-side-out">{out}</div>
        <PoweredBy light />
      </aside>
      <div className="ad-stage">
        <header className="ad-bar"><Link href="/admin" className="ad-brand" aria-label="Management home"><span className="pmark-dot" aria-hidden="true">360</span><span><b>360 Captures</b><i>Management</i></span></Link><span className="ad-bar-user">{m.display_name}</span></header>
        <div className="ad-main">{children}</div>
      </div>
    </div></div>
  );
}
