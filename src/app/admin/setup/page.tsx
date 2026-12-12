import { redirect } from 'next/navigation';
import { query } from '@/lib/db';
import { setupOwner } from '../actions';
import { Flash } from '@/components/admin/bits';
import { PortalMark } from '@/components/admin/PortalMark';
export const metadata = { title: 'First-time setup', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function Setup({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  const [{ n }] = await query<{ n: number }>(`select count(*)::int n from app.staff_members`);
  if (n > 0) redirect('/admin/login');
  const enabled = (process.env.SETUP_CODE ?? '').length >= 16;
  return (
    <div className="ad login-wrap"><div className="login-card">
      <PortalMark />
      <h1>Set up your portal</h1>
      {!enabled ? <div className="notice warn" role="alert">First-time setup is switched off. Ask your developer to set the SETUP_CODE on the server.</div> : (
        <form className="form" action={setupOwner}>
          <p className="muted small">Create the owner account. You&rsquo;ll need the setup code you were given. This page switches itself off once the account exists.</p>
          <Flash error={sp.error} />
          <div className="field"><label htmlFor="code">Setup code</label><input id="code" name="code" type="password" autoComplete="off" required /></div>
          <div className="field"><label htmlFor="name">Your name</label><input id="name" name="name" type="text" autoComplete="name" required /></div>
          <div className="field"><label htmlFor="email">Email (you&rsquo;ll sign in with this)</label><input id="email" name="email" type="email" autoComplete="username" required /></div>
          <div className="field"><label htmlFor="pw">Password</label><input id="pw" name="password" type="password" autoComplete="new-password" minLength={10} required /><span className="hint">At least 10 characters.</span></div>
          <div className="field"><label htmlFor="pw2">Repeat password</label><input id="pw2" name="password2" type="password" autoComplete="new-password" minLength={10} required /></div>
          <button className="btn btn-primary" type="submit">Create owner account</button>
        </form>)}
    </div></div>
  );
}
