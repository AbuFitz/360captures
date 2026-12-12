import 'server-only';
import { pool } from '@/lib/db';
import { beginSession, createCredential } from '@/lib/auth';
import crypto from 'node:crypto';

/**
 * TEMPORARY TESTING AID. When PORTAL_TEST_BYPASS=yes the sign-in button signs straight in as the owner,
 * no credentials needed. It is OFF unless that variable is set, and it is always off once LAUNCH_APPROVED=yes.
 * Before launch: delete PORTAL_TEST_BYPASS from the host, then (optionally) delete this file, its two call sites
 * (login action, portal layout banner) and the "Test owner" account. See docs/LAUNCH-CHECKLIST.md.
 */
export const bypassActive = () => process.env.PORTAL_TEST_BYPASS === 'yes' && process.env.LAUNCH_APPROVED !== 'yes';

export async function bypassSignIn(): Promise<boolean> {
  if (!bypassActive()) return false;
  let { rows } = await pool.query(`select user_id from app.staff_members where role='owner' and active and revoked_at is null order by created_at limit 1`);
  if (!rows[0]) {
    const email = 'test-owner@360captures.invalid';
    const userId = await createCredential(email, crypto.randomBytes(24).toString('base64url'));   // password is random and never shown
    await pool.query(`select app.bootstrap_owner($1,$2,$3)`, [userId, email, 'Test owner']);
    ({ rows } = await pool.query(`select user_id from app.staff_members where user_id=$1`, [userId]));
  }
  if (!rows[0]) return false;
  await beginSession(rows[0].user_id);
  return true;
}
