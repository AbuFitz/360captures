import { EVENT_TYPES } from '@/lib/format';
import { Archive, Ban, CheckCheck, CircleCheck, CircleX, Clock, Flag, Hourglass, MessageCircle, Sparkles, TimerOff, type LucideIcon } from 'lucide-react';
type Tone = 'gold' | 'dark' | 'ok' | 'hold' | 'wait' | 'off' | 'bad';
export type StatusDef = { label: string; tone: Tone; Icon: LucideIcon; hint: string };
/** One status language for the whole portal: icon + plain-English label + a colour that means the same thing everywhere. */
export const ENQ_STATUS: Record<string, StatusDef> = {
  new: { label: 'New', tone: 'gold', Icon: Sparkles, hint: 'Nobody has replied yet' },
  contacted: { label: 'Replied', tone: 'off', Icon: MessageCircle, hint: 'You have been in touch' },
  awaiting_confirmation: { label: 'Waiting on customer', tone: 'wait', Icon: Hourglass, hint: 'Customer needs to confirm' },
  confirmed: { label: 'Booked', tone: 'ok', Icon: CircleCheck, hint: 'Turned into a booking' },
  declined: { label: 'Declined', tone: 'off', Icon: CircleX, hint: 'You said no' },
  closed: { label: 'Closed', tone: 'off', Icon: Archive, hint: 'No longer active' },
};
export const BK_STATUS: Record<string, StatusDef> = {
  tentative: { label: 'On hold', tone: 'hold', Icon: Clock, hint: 'Date held for the customer, not confirmed' },
  confirmed: { label: 'Confirmed', tone: 'dark', Icon: CheckCheck, hint: 'Locked in' },
  completed: { label: 'Done', tone: 'ok', Icon: Flag, hint: 'Event has happened' },
  cancelled: { label: 'Cancelled', tone: 'bad', Icon: Ban, hint: 'Cancelled, date released' },
  expired: { label: 'Hold ended', tone: 'off', Icon: TimerOff, hint: 'The hold ran out and the date was released' },
};
export function Pill({ map, v }: { map: Record<string, StatusDef>; v: string }) {
  const d = map[v]; if (!d) return <span className="status tone-off">{v}</span>;
  return <span className={`status tone-${d.tone}`} title={d.hint}><d.Icon size={14} strokeWidth={2.2} aria-hidden="true" /><span>{d.label}</span></span>;
}
export const evType = (t: string) => (EVENT_TYPES as Record<string, string>)[t] ?? t;
export function Flash({ ok, error }: { ok?: string; error?: string }) {
  if (error) return <div className="notice bad flash" role="alert">{error}</div>;
  if (ok) return <div className="notice ok flash" role="status">{ok}</div>;
  return null;
}
export const ACTION_LABEL: Record<string, string> = {
  'enquiry.created': 'Enquiry received', 'enquiry.status': 'Status changed', 'enquiry.reopened': 'Enquiry reopened', 'enquiry.updated': 'Enquiry updated', 'note.added': 'Note added',
  'booking.created': 'Booking created', 'booking.confirmed': 'Booking confirmed', 'booking.rescheduled': 'Booking rescheduled', 'booking.cancelled': 'Booking cancelled', 'booking.completed': 'Marked completed',
  'booking.updated': 'Details updated', 'booking.hold_expired': 'Hold ended', 'assignment.added': 'Crew assigned', 'assignment.removed': 'Crew removed', 'assignment.acknowledged': 'Assignment acknowledged', 'assignment.declined': 'Assignment declined',
  'package.saved': 'Package saved', 'block.created': 'Availability blocked', 'block.released': 'Block released', 'team.invited': 'Team invitation', 'team.invite_accepted': 'Invitation accepted', 'team.role_changed': 'Role changed', 'team.revoked': 'Access revoked',
  'pricing.added': 'Price added', 'pricing.removed': 'Price removed', 'pricing.updated': 'Price updated', 'team.bootstrap_owner': 'Owner account set up',
};
/** Readable label for any action key, including ones without a hand-written entry. */
export const actionLabel = (a: string) => ACTION_LABEL[a] ?? (() => { const t = a.replace(/[._]/g, ' '); return t.charAt(0).toUpperCase() + t.slice(1); })();

/* ---------- facts: one consistent way to show "label + value" with an icon ---------- */
import type { ReactNode } from 'react';
export function Facts({ children, cols = 2 }: { children: ReactNode; cols?: 1 | 2 | 3 }) { return <div className={`facts cols-${cols}`}>{children}</div>; }
export function Fact({ icon: Icon, label, children, wide = false }: { icon: LucideIcon; label: string; children: ReactNode; wide?: boolean }) {
  return <div className={wide ? 'fact wide' : 'fact'}><span className="fact-ic" aria-hidden="true"><Icon size={16} strokeWidth={1.9} /></span><div className="fact-b"><div className="fact-l">{label}</div><div className="fact-v">{children}</div></div></div>;
}
