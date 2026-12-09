import 'server-only';
import { asStaffRole } from './db';

/** All staff reads go through the restricted app_staff DB role and the staff_* views only. */
export async function staffEvents(userId: string, role: string) {
  return asStaffRole(userId, async (c) => {
    if (role === 'viewer') return (await c.query(`select booking_id, status, event_type, start_at, end_at, venue_name, null::text as assignment_status, null::text as public_ref, null::text as role_on_event from app.viewer_schedule order by start_at`)).rows;
    return (await c.query(`select * from app.staff_events order by start_at`)).rows;
  });
}
export async function staffEvent(userId: string, id: string) {
  return asStaffRole(userId, async (c) => {
    const e = (await c.query(`select * from app.staff_events where booking_id=$1`, [id])).rows[0];
    if (!e) return null;
    const [tasks, crew] = await Promise.all([
      c.query(`select * from app.staff_event_tasks where booking_id=$1 order by sort_order`, [id]),
      c.query(`select display_name, role_on_event, assignment_status from app.staff_event_crew where booking_id=$1`, [id]),
    ]);
    return { e, tasks: tasks.rows, crew: crew.rows };
  });
}
