'use client';
import { useEffect, useRef, useState } from 'react';
import { TIKTOK_IDS } from '@/lib/tiktok';
import { SITE } from '@/lib/site';

/** The client's own TikToks, playing muted in TikTok's official player. A player is mounted shortly before its tile scrolls into view and then kept, so it is already playing on arrival. */
function Tile({ id }: { id: string }) {
  const box = useRef<HTMLLIElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = box.current; if (!el) return;
    // Start loading well before the tile is seen (a screen-and-a-half either way) and keep it loaded, so it is already playing when you scroll to it.
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { rootMargin: '1200px 900px' });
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
