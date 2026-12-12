'use client';
import { useState } from 'react';

export type Snap = { src: string; alt: string; cap: string };
const POS = [
  { x: 0, y: 0, r: -2 }, { x: 14, y: -10, r: 5 }, { x: -16, y: 8, r: -7 }, { x: 10, y: 16, r: 8 }, { x: -8, y: -14, r: -4 },
];
/** A pile of photos you can flick through: tap the top one and it slides to the back. */
export function PolaroidStack({ items, tilt = 1, label }: { items: Snap[]; tilt?: 1 | -1; label: string }) {
  const [order, setOrder] = useState(() => items.map((_, i) => i));
  const flick = () => setOrder((o) => [...o.slice(1), o[0]]);
  return (
    <div className="pstack" role="group" aria-label={label}>
      {order.map((idx, depth) => {
        const it = items[idx]; const p = POS[depth % POS.length];
        return (
          <figure key={it.src} className={`pcard${depth === 0 ? ' top' : ''}`} style={{ ['--x' as string]: `${p.x * tilt}%`, ['--y' as string]: `${p.y}%`, ['--r' as string]: `${p.r * tilt}deg`, zIndex: items.length - depth }}>
            {depth === 0
              ? <button type="button" className="pcard-btn" onClick={flick} aria-label={`${it.cap}. Show the next photo`}><img src={it.src} alt={it.alt} loading="lazy" decoding="async" /></button>
              : <img src={it.src} alt="" loading="lazy" decoding="async" />}
            <figcaption>{it.cap}</figcaption>
          </figure>
        );
      })}
    </div>
  );
}
