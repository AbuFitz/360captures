'use client';
import { useEffect, useRef, useState } from 'react';
import { TIKTOK_IDS } from '@/lib/tiktok';
import { SITE } from '@/lib/site';

/** The client's own TikToks, playing muted in TikTok's official player. A player is mounted only while its tile is on screen. */
function Tile({ id }: { id: string }) {
  const box = useRef<HTMLLIElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: '0px 120px' });
    io.observe(el); return () => io.disconnect();
  }, []);
  return (
    <li ref={box} className="tt">
      {on && <iframe title="TikTok video from 360 Captures & Events" src={`https://www.tiktok.com/player/v1/${id}?autoplay=1&muted=1&loop=1&controls=0&description=0&music_info=0&rel=0&native_context_menu=0`} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />}
      <a className="tt-link" href={`${SITE.tiktok}/video/${id}`} target="_blank" rel="noopener noreferrer">Watch on TikTok</a>
    </li>
  );
}
export function TikTokStrip() {
  return <ul className="ttstrip" aria-label="Videos from our TikTok">{TIKTOK_IDS.map((id) => <Tile key={id} id={id} />)}</ul>;
}
