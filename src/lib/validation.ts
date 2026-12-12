import { z } from 'zod';
import { isCalendarDate, londonToday } from './enquiry-date';

const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
/** Uppercase with the single space before the inward code, e.g. "wd171ab" -> "WD17 1AB". Left alone if it doesn't look like a postcode. */
export function normalisePostcode(v: string): string {
  const c = v.toUpperCase().replace(/\s+/g, '');
  return /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(c) ? `${c.slice(0, -3)} ${c.slice(-3)}` : v.trim().toUpperCase();
}
export const isUkPostcode = (v: string) => /^[A-Z]{1,2}\d[A-Z\d]? \d[A-Z]{2}$/.test(normalisePostcode(v));
const text = (max: number) => z.string().transform(clean).pipe(z.string().max(max));

export const enquirySchema = z.object({
  idempotency_key: z.string().min(8).max(100),
  name: text(120).pipe(z.string().min(2, 'Enter your name')),
  email: text(254).pipe(z.string().regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'Enter a valid email address')),
  phone: text(30).pipe(z.string().refine((v) => v.replace(/\D/g, '').length >= 9 && /^[+\d][\d\s()+-]*$/.test(v), 'Enter a phone number we can reach you on')),
  event_type: z.enum(['wedding', 'corporate', 'private', 'other'], { error: 'Choose an event type' }),
  venue_undecided: z.boolean().optional().default(false),
  venue_name: text(160).optional().default(''),
  venue_address: text(200).optional().default(''),
  venue_town: text(100).pipe(z.string().min(2, 'Enter the town or city')),
  venue_postcode: text(12).optional().default('').transform(normalisePostcode),
  guest_count: z.union([z.coerce.number().int().min(1, 'Guest count must be at least 1').max(5000), z.literal('').transform(() => null), z.null()], { error: 'Enter a whole guest count from 1 to 5,000' }).optional(),
  guest_count_unknown: z.boolean().optional().default(false),
  preferred_date: z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a valid date'), z.literal(''), z.null()]).optional(),
  date_not_set: z.boolean().optional().default(false),
  preferred_start: z.union([z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, 'Choose a valid start time'), z.literal(''), z.null()]).optional(),
  message: text(2000).optional().default(''),
  package_id: z.union([z.string().uuid(), z.literal(''), z.null()]).optional(),
  website: z.string().max(0).optional().default(''),   // honeypot: real people leave it empty
}).superRefine((v, ctx) => {
  if (!v.venue_undecided) {
    if (v.venue_name.length < 2) ctx.addIssue({ code: 'custom', path: ['venue_name'], message: 'Enter the venue name' });
    if (v.venue_address.length < 3) ctx.addIssue({ code: 'custom', path: ['venue_address'], message: 'Enter the street address' });
    if (!isUkPostcode(v.venue_postcode)) ctx.addIssue({ code: 'custom', path: ['venue_postcode'], message: 'Enter a UK postcode, for example WD17 1AB' });
  } else if (v.venue_postcode && !isUkPostcode(v.venue_postcode)) ctx.addIssue({ code: 'custom', path: ['venue_postcode'], message: 'Enter a UK postcode, for example WD17 1AB' });
  if (v.guest_count == null && !v.guest_count_unknown) ctx.addIssue({ code: 'custom', path: ['guest_count'], message: 'Enter a guest count, or tap “I’m not sure of numbers yet”' });
  if (!v.preferred_date && !v.date_not_set) ctx.addIssue({ code: 'custom', path: ['preferred_date'], message: 'Choose a date, or tap “I don’t have a date yet”' });
  if (v.preferred_date) {
    if (!isCalendarDate(v.preferred_date)) ctx.addIssue({ code: 'custom', path: ['preferred_date'], message: 'Choose a valid date' });
    else if (v.preferred_date < londonToday()) ctx.addIssue({ code: 'custom', path: ['preferred_date'], message: 'That date is in the past' });
  }
});
export type EnquiryInput = z.infer<typeof enquirySchema>;

/** Tiny in-memory limiter: fine for a single instance. Multi-instance deployments should add an edge/KV limiter (documented in docs/QA.md). */
const hits = new Map<string, number[]>();
export function rateLimited(key: string, max = 6, windowMs = 10 * 60_000): boolean {
  const now = Date.now(); const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  arr.push(now); hits.set(key, arr);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return arr.length > max;
}
