import { passwordLinkValid } from '@/lib/auth';
import { resetPassword } from '../../actions';
import { Flash } from '@/components/admin/bits';
import { PortalMark } from '@/components/admin/PortalMark';
export const metadata = { title: 'Set your password', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function Reset({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ error?: string }> }) {
  const { token } = await params; const sp = await searchParams;
  const ok = await passwordLinkValid(token);
  return (
    <div className="pt login-wrap"><div className="login-card">
      <PortalMark />
      <h1>Set your password</h1>
      {!ok ? <div className="notice bad" role="alert">This link is not valid any more. Ask the owner for a new one.</div> : (
        <form className="form" action={resetPassword}>
          <Flash error={sp.error} />
          <input type="hidden" name="token" value={token} />
          <div className="field"><label htmlFor="pw">New password</label><input id="pw" name="password" type="password" autoComplete="new-password" minLength={10} required /><span className="hint">At least 10 characters. You&rsquo;ll be signed out of any other devices.</span></div>
          <div className="field"><label htmlFor="pw2">Repeat password</label><input id="pw2" name="password2" type="password" autoComplete="new-password" minLength={10} required /></div>
          <button className="btn btn-primary" type="submit">Save password</button>
        </form>)}
    </div></div>
  );
}
