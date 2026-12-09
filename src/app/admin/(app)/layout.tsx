import { requireManager } from '@/lib/auth';
import { query } from '@/lib/db';
import { logout } from '../actions';
import { AdminNav } from '@/components/admin/AdminNav';
export const dynamic = 'force-dynamic';
export const metadata = { title: { default: 'Management', template: '%s · Management' }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const m = await requireManager();
  const [{ n }] = await query<{ n: number }>(`select count(*)::int n from app.enquiries where status='new'`);
  return (
    <div className="ad"><div className="ad-shell">
      <aside className="ad-side">
        <div className="who"><b>{m.display_name}</b><span>{m.role === 'owner' ? 'Owner' : 'Manager'} · 360 Captures</span></div>
        <AdminNav newCount={n} isOwner={m.role === 'owner'} />
        <div className="sp" />
        <form action={logout}><button type="submit">Sign out</button></form>
      </aside>
      <div className="ad-main">{children}</div>
    </div></div>
  );
}
