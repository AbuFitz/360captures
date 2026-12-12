import { query } from './db';
/** Ids of team members who have uploaded a photo. */
export async function photoIds(): Promise<Set<string>> {
  try { return new Set((await query<{ staff_id: string }>(`select staff_id from app.staff_photos`)).map((r) => r.staff_id)); } catch { return new Set(); }
}
