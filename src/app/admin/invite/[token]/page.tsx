import { pool } from '@/lib/db';
import { sha256 } from '@/lib/tokens';
import { acceptInvite } from '../../actions';
import { Flash } from '@/components/admin/bits';
import { PortalMark } from '@/components/admin/PortalMark';
export const metadata = { title: 'Accept invitation', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function Invite({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ error?: string }> }) {
  const { token } = await params; const sp = await searchParams;
  const inv = (await pool.query(`select email, role, expires_at, accepted_at, revoked_at from app.staff_invites where token_hash=$1`, [sha256(token)])).rows[0];
  const bad = !inv ? 'This invitation link is not valid.' : inv.revoked_at ? 'This invitation was revoked.' : inv.accepted_at ? 'This invitation has already been used.' : inv.expires_at < new Date() ? 'This invitation has expired. Ask the owner for a new one.' : '';
  return (
    <div className="pt login-wrap"><div className="login-card">
      <PortalMark />
      <h1>Join the team</h1>
      {bad ? <div className="notice bad" role="alert">{bad}</div> : (
        <form className="form" action={acceptInvite}>
          <Flash error={sp.error} />
          <p className="muted small">You&rsquo;ve been invited as <strong>{inv.role.replace('_', ' ')}</strong>. The email below must match the invitation.</p>
          <input type="hidden" name="token" value={token} />
          <div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="username" required /></div>
          <div className="field"><label htmlFor="name">Your name</label><input id="name" name="name" type="text" autoComplete="name" required /></div>
          <div className="field"><label htmlFor="pw">Choose a password</label><input id="pw" name="password" type="password" autoComplete="new-password" minLength={10} required /><span className="hint">At least 10 characters.</span></div>
          <button className="btn btn-primary" type="submit">Create account</button>
        </form>)}
    </div></div>
  );
}
