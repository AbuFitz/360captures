'use client';
import { useEffect, useRef, useState } from 'react';
import { syncDialogScroll } from '@/lib/dialog-scroll';

import type { Photo } from '@/lib/photos';

/** Real photos with captions; tap to enlarge (native dialog: Esc, focus trap and backdrop click work). */
export function Gallery({ items, className = '' }: { items: Photo[]; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(0);
  const p = items[i];
  useEffect(() => { const el = ref.current; if (!el) return; el.addEventListener('close', syncDialogScroll); return () => { el.removeEventListener('close', syncDialogScroll); el.close(); syncDialogScroll(); }; }, []);
  return (
    <>
      <div className={`gal ${className}`}>
        {items.map((x, k) => (
          <figure key={x.src}>
            <button type="button" aria-label={`Enlarge photo: ${x.cap}`} onClick={() => { setI(k); ref.current?.showModal(); syncDialogScroll(); }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={x.src} alt={x.alt} width={x.w} height={x.h} loading="lazy" decoding="async" />
            </button>
            <figcaption>{x.cap}</figcaption>
          </figure>
        ))}
      </div>
      <dialog ref={ref} className="lb" aria-label="Photo viewer" onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
        <button type="button" className="lb-x" aria-label="Close photo" onClick={() => ref.current?.close()}>×</button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.src} alt={p.alt} />
        <p>{p.cap}</p>
      </dialog>
    </>
  );
}
