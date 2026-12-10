'use client';
import { useState } from 'react';
import type { Photo } from '@/lib/photos';

export type Spot = { x: number; y: number; label: string };
/** A real photo with tappable dots naming what is visible in it. Positions are percentages of the photo. */
export function Hotspots({ photo, spots, className = '' }: { photo: Photo; spots: Spot[]; className?: string }) {
  const [on, setOn] = useState(0);
  return (
    <figure className={`hs ${className}`}>
      <div className="hs-img">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.src} alt={photo.alt} width={photo.w} height={photo.h} loading="lazy" decoding="async" />
        {spots.map((s, i) => (
          <button key={s.label} type="button" className={`dot${i === on ? ' on' : ''}`} style={{ left: `${s.x}%`, top: `${s.y}%` }} onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)} onClick={() => setOn(i)} aria-label={s.label} aria-pressed={i === on}><span /></button>
        ))}
      </div>
      <figcaption aria-live="polite"><b>{String(on + 1).padStart(2, '0')}</b> {spots[on].label}</figcaption>
    </figure>
  );
}
