'use client';
import Image from 'next/image';
import { useRef, useState } from 'react';

const PHOTOS = [
  { src: '/media/booth-enclosure.webp', w: 1320, h: 943, alt: '360 Captures & Events booth: black curved enclosure with blue LED strips, branded totem, rope barriers and a props table', cap: 'The booth set up at a venue: curved enclosure, LED strips, branded totem and props.', cls: '' },
  { src: '/media/booth-platform.webp', w: 1213, h: 1600, alt: 'Branded 360 platform with multicolour LED edge, ring light on a pole and the branded totem', cap: 'The platform, with its colour-changing LED edge and ring light.', cls: 'tall' },
] as const;

/** Real client photography with captions and an accessible lightbox (native dialog). */
export function RealBooth() {
  const ref = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(0);
  const p = PHOTOS[i];
  return (
    <>
      <div className="gal">
        {PHOTOS.map((x, k) => (
          <figure key={x.src} className={x.cls}>
            <button type="button" aria-label={`Enlarge photo: ${x.cap}`} onClick={() => { setI(k); ref.current?.showModal(); }}>
              <Image src={x.src} alt={x.alt} width={x.w} height={x.h} sizes="(max-width:720px) 100vw, 50vw" />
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
