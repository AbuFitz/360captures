import { EVENT_TYPES } from '@/lib/format';
export const ENQ_STATUS: Record<string, [string, string]> = { new: ['New', 'new'], contacted: ['Contacted', 'off'], awaiting_confirmation: ['Awaiting confirmation', 'warn'], confirmed: ['Confirmed', 'ok'], declined: ['Declined', 'off'], closed: ['Closed', 'off'] };
export const BK_STATUS: Record<string, [string, string]> = { tentative: ['◌ Tentative hold', 'warn'], confirmed: ['● Confirmed', 'ok'], completed: ['✓ Completed', 'off'], cancelled: ['✕ Cancelled', 'bad'], expired: ['Hold expired', 'off'] };
export const Pill = ({ map, v }: { map: Record<string, [string, string]>; v: string }) => <span className={`pill ${map[v]?.[1] ?? 'off'}`}>{map[v]?.[0] ?? v}</span>;
export const evType = (t: string) => (EVENT_TYPES as Record<string, string>)[t] ?? t;
export function Flash({ ok, error }: { ok?: string; error?: string }) {
  if (error) return <div className="notice bad flash" role="alert">{error}</div>;
  if (ok) return <div className="notice ok flash" role="status">{ok}</div>;
  return null;
}
export const ACTION_LABEL: Record<string, string> = {
  'enquiry.created': 'Enquiry received', 'enquiry.status': 'Status changed', 'enquiry.reopened': 'Enquiry reopened', 'enquiry.updated': 'Enquiry updated', 'note.added': 'Note added',
  'booking.created': 'Booking created', 'booking.confirmed': 'Booking confirmed', 'booking.rescheduled': 'Booking rescheduled', 'booking.cancelled': 'Booking cancelled', 'booking.completed': 'Marked completed',
  'booking.updated': 'Details updated', 'booking.hold_expired': 'Tentative hold expired', 'assignment.added': 'Crew assigned', 'assignment.removed': 'Crew removed', 'assignment.acknowledged': 'Assignment acknowledged', 'assignment.declined': 'Assignment declined',
  'package.saved': 'Package saved', 'block.created': 'Availability blocked', 'block.released': 'Block released', 'team.invited': 'Team invitation', 'team.invite_accepted': 'Invitation accepted', 'team.role_changed': 'Role changed', 'team.revoked': 'Access revoked',
};
