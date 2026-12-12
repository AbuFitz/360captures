import { getMember } from '@/lib/auth';
import { query } from '@/lib/db';
export const dynamic = 'force-dynamic';
const json = (b: unknown, status = 200) => Response.json(b, { status, headers: { 'Cache-Control': 'no-store' } });

function sniff(b: Uint8Array): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp';
  return null;
}
function sameOrigin(req: Request) { const o = req.headers.get('origin'), h = req.headers.get('host'); return !!o && !!h && new URL(o).host === h; }

/** Set my own photo. The browser shrinks it first; the server still checks type and size. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ ok: false, error: 'Request blocked.' }, 403);
  const m = await getMember(); if (!m) return json({ ok: false, error: 'Please sign in again.' }, 401);
  const f = (await req.formData()).get('photo');
  if (!(f instanceof File)) return json({ ok: false, error: 'Choose a photo first.' }, 400);
  if (f.size > 262144) return json({ ok: false, error: 'That photo is too big. Try a smaller one.' }, 413);
  const buf = new Uint8Array(await f.arrayBuffer()); const mime = sniff(buf);
  if (!mime) return json({ ok: false, error: 'Please use a JPG, PNG or WebP photo.' }, 415);
  await query(`insert into app.staff_photos (staff_id, mime, data) values ($1, $2, $3) on conflict (staff_id) do update set mime = excluded.mime, data = excluded.data, updated_at = now()`, [m.id, mime, Buffer.from(buf)]);
  return json({ ok: true });
}
export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return json({ ok: false, error: 'Request blocked.' }, 403);
  const m = await getMember(); if (!m) return json({ ok: false, error: 'Please sign in again.' }, 401);
  await query(`delete from app.staff_photos where staff_id = $1`, [m.id]);
  return json({ ok: true });
}
