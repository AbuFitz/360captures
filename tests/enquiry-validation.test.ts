import { afterEach, describe, expect, it, vi } from 'vitest';
import { enquirySchema } from '../src/lib/validation';
import { displayEventDate, isCalendarDate, londonToday } from '../src/lib/enquiry-date';
const valid = { idempotency_key: 'qa-draft-0001', name: 'Test Guest', email: 'guest@example.test', phone: '+44 (0) 7123 456789', event_type: 'wedding', venue_name: 'Hemel Hempstead', guest_count: '100', preferred_date: '2027-06-20', preferred_start: '18:30' };
const accepts = (change = {}) => enquirySchema.safeParse({ ...valid, ...change }).success;
afterEach(() => vi.useRealTimers());
describe('public enquiry validation', () => {
  it('accepts normal UK contact details and numeric input strings', () => { expect(accepts()).toBe(true); });
  it.each(['letters123456789', '07123abc456789', '123', ''])('rejects unusable phone %s', phone => { expect(accepts({ phone })).toBe(false); });
  it.each(['0', '-2', '12.5', '5001', 'abc'])('rejects unusable guest count %s', guest_count => { expect(accepts({ guest_count })).toBe(false); });
  it('requires a guest count or an explicit undecided choice', () => { expect(accepts({ guest_count: '' })).toBe(false); expect(accepts({ guest_count: '', guest_count_unknown: true })).toBe(true); });
  it('requires a date or an explicit undecided choice', () => { expect(accepts({ preferred_date: '' })).toBe(false); expect(accepts({ preferred_date: '', date_not_set: true, preferred_start: '' })).toBe(true); });
  it.each(['2027-02-29', '2027-04-31', '2027-13-01'])('rejects impossible calendar date %s', preferred_date => { expect(accepts({ preferred_date })).toBe(false); });
  it.each(['24:00', '12:60', '99:99'])('rejects impossible time %s', preferred_start => { expect(accepts({ preferred_start })).toBe(false); });
  it('rejects yesterday and accepts today using the business timezone', () => { vi.useFakeTimers(); vi.setSystemTime(new Date('2027-06-01T23:30:00Z')); expect(londonToday()).toBe('2027-06-02'); expect(accepts({ preferred_date: '2027-06-01' })).toBe(false); expect(accepts({ preferred_date: '2027-06-02' })).toBe(true); });
  it('accepts a leap day and displays British dates', () => { expect(isCalendarDate('2028-02-29')).toBe(true); expect(displayEventDate('2028-02-29')).toBe('29 February 2028'); expect(displayEventDate('')).toBe('Date to be decided'); });
  it('rejects invalid event types and package IDs', () => { expect(accepts({ event_type: 'unknown' })).toBe(false); expect(accepts({ package_id: 'expired' })).toBe(false); });
  it('allows the longest UI message plus hire preferences', () => { expect(accepts({ message: 'Hire preference: 6 hours; LED enclosure: without.\n\n' + 'a'.repeat(1700) })).toBe(true); });
});
