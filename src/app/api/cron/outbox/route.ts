import { NextResponse } from 'next/server';
import { processOutbox } from '@/lib/outbox';
export const dynamic = 'force-dynamic';
async function handle(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'unauthorised' }, { status: 401 });
  return NextResponse.json(await processOutbox());
}

// Vercel Cron calls GET with `Authorization: Bearer $CRON_SECRET`; POST is kept for manual triggers.
export const GET = handle;
export const POST = handle;
