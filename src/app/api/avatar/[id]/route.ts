import { getMember } from '@/lib/auth';
import { query } from '@/lib/db';
export const dynamic = 'force-dynamic';

/** Team photos are only served to signed-in team members. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id) || !(await getMember())) return new Response('Not found', { status: 404 });
  const r = await query<{ mime: string; data: Buffer }>(`select mime, data from app.staff_photos where staff_id = $1`, [id]);
  if (!r[0]) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(r[0].data), { headers: { 'Content-Type': r[0].mime, 'Cache-Control': 'private, max-age=600', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'" } });
}
