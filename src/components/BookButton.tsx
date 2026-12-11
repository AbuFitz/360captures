'use client';
import { useBooking } from './BookingProvider';

/** Opens the booking popup. Renders a real link (to /book, which redirects into the popup) so it also works without JavaScript. */
export function BookButton({ type, packageId, hireHours, className = 'btn btn-gold', children = 'Book now' }: { type?: string; packageId?: string; hireHours?: number; className?: string; children?: React.ReactNode }) {
  const { open } = useBooking();
  const qs = new URLSearchParams(); if (type) qs.set('type', type); if (packageId) qs.set('package', packageId); if (hireHours) qs.set('hours', String(hireHours));
  return <a href={`/book${qs.size ? `?${qs}` : ''}`} className={className} onClick={(e) => { e.preventDefault(); open({ type, packageId, hireHours }); }}>{children}</a>;
}
