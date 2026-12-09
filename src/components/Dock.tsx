'use client';
import { useBooking } from './BookingProvider';
/** Mobile-first: a persistent thumb-reach booking bar. Hidden on larger screens (the nav pill has the button). */
export function Dock() {
  const { open } = useBooking();
  return <div className="dock"><button type="button" className="btn btn-gold" onClick={() => open()}>Check your date</button></div>;
}
