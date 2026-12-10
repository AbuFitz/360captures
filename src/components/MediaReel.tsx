'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { MOMENTS } from './Sections';
import { SITE } from '@/lib/site';

/** A browsable contact sheet of real moments. No duplicate players or unsolicited autoplay. */
export function MediaReel() {
  const rail = useRef<HTMLDivElement>(null);
  const id = useId();
  const [edges, setEdges] = useState({ start: true, end: false });
  useEffect(() => {
    const el = rail.current; if (!el) return;
    const update = () => setEdges({ start: el.scrollLeft < 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
    el.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update); observer.observe(el); update();
    return () => { observer.disconnect(); el.removeEventListener('scroll', update); };
  }, []);
  const move = (direction: number) => rail.current?.scrollBy({ left: direction * rail.current.clientWidth * .8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  return <div className="moment-sheet">
    <div className="reel-toolbar"><a className="tlink" href={SITE.tiktok} target="_blank" rel="noopener noreferrer">Watch the videos on TikTok</a><div><button type="button" aria-label="Previous moments" aria-controls={id} disabled={edges.start} onClick={() => move(-1)}>←</button><button type="button" aria-label="Next moments" aria-controls={id} disabled={edges.end} onClick={() => move(1)}>→</button></div></div>
    <div className="reel" id={id} ref={rail}><ul className="reel-track" aria-label="Moments from our Instagram and TikTok">{MOMENTS.map((moment, index) => <li className="rl photo-print" key={moment.src}><a href={moment.href} target="_blank" rel="noopener noreferrer"><img src={moment.src} alt={moment.cap} width="405" height="720" loading="lazy" decoding="async" /><span className="print-caption"><span>{String(index + 1).padStart(2, '0')}</span>{moment.cap}<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10" /></svg></span></a></li>)}</ul></div>
  </div>;
}
