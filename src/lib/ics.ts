import ical, { ICalCalendarMethod, ICalEventStatus } from 'ical-generator';

export type FeedRow = { uid: string; booking_ref: string; status: string; start_at: Date; end_at: Date; venue_name: string | null; sequence: number; updated_at: Date };

/** Build an iCalendar document from SANITISED rows only (no customer, price or notes). Stable UID, rising SEQUENCE, UTC times. */
export function buildIcs(rows: FeedRow[], name: string): string {
  const cal = ical({ name, prodId: { company: '360 Captures & Events', product: 'booking-feed', language: 'EN' }, method: ICalCalendarMethod.PUBLISH, ttl: 3600 });
  for (const r of rows) {
    cal.createEvent({
      id: `${r.uid}@360captures-events`, sequence: r.sequence, start: new Date(r.start_at), end: new Date(r.end_at),
      stamp: new Date(r.updated_at), summary: '360 Captures — confirmed event',
      location: r.venue_name ?? undefined, description: `Reference ${r.booking_ref}`,
      status: r.status === 'cancelled' ? ICalEventStatus.CANCELLED : ICalEventStatus.CONFIRMED,
    });
  }
  return cal.toString();
}
