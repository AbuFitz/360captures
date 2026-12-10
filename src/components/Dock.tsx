'use client';
import { useEffect, useState } from 'react';
import { useBooking } from './BookingProvider';

/** Thumb-reach booking button on phones; appears once the hero has scrolled away. */
export function Dock() {
  const { open } = useBooking();
  const [on, setOn] = useState(false);
  useEffect(() => { const f = () => setOn(window.scrollY > window.innerHeight * 0.55); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f); }, []);
  return <div className={`dock${on ? ' on' : ''}`} aria-hidden={!on}><button type="button" className="btn btn-gold" tabIndex={on ? 0 : -1} onClick={() => open()}>Check your date</button></div>;
}
