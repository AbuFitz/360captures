import { NextResponse } from 'next/server';
import { processOutbox } from '@/lib/outbox';
export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'unauthorised' }, { status: 401 });
  return NextResponse.json(await processOutbox());
}
