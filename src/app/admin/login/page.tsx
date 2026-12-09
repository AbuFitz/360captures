import { redirect } from 'next/navigation';
import { getMember } from '@/lib/auth';
import { login } from '../actions';
import { Flash } from '@/components/admin/bits';
import { Brand } from '@/components/Brand';
export const metadata = { title: 'Sign in', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const sp = await searchParams;
  const m = await getMember();
  if (m) redirect(m.role === 'owner' || m.role === 'manager' ? '/admin' : '/staff');
  return (
    <div className="ad login-wrap"><form className="login-card form" action={login}>
      <Brand />
      <h1>Team sign in</h1>
      <p className="muted small">Invite-only. If you need access, ask the owner for an invitation.</p>
      {sp.error === 'no-access' ? <Flash error="This account is not an active team member." /> : <Flash error={sp.error} />}
      <input type="hidden" name="next" value={sp.next ?? ''} />
      <div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="username" required /></div>
      <div className="field"><label htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete="current-password" required /></div>
      <button className="btn btn-primary" type="submit">Sign in</button>
    </form></div>
  );
}
