'use client';
import { useEffect, useRef, useState } from 'react';
import { TIKTOK_IDS } from '@/lib/tiktok';
import { MOMENTS } from '@/components/Sections';
import { SITE } from '@/lib/site';

type Item = { k: 'p'; src: string; cap: string; from: string; href: string } | { k: 'v'; id: string };

/** Photos (from the client's Instagram/TikTok) interleaved with live TikTok players, repeated so the reel never ends. */
function build(): Item[] {
  const out: Item[] = []; let p = 0, v = 0;
  const pattern = 'PVPPVPV';
  for (let i = 0; p < MOMENTS.length || v < TIKTOK_IDS.length; i++) {
    let want = pattern[i % pattern.length];
    if (want === 'P' && p >= MOMENTS.length) want = 'V';
    if (want === 'V' && v >= TIKTOK_IDS.length) want = 'P';
    if (want === 'P') { const m = MOMENTS[p++]; out.push({ k: 'p', src: m.src, cap: m.cap, from: m.from, href: m.href }); }
    else out.push({ k: 'v', id: TIKTOK_IDS[v++] });
  }
  return out;
}
const ITEMS = build();

function Video({ id, eager, n }: { id: string; eager: boolean; n: number }) {
  const box = useRef<HTMLLIElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = box.current; if (!el) return;
    if (eager) { const t = setTimeout(() => setOn(true), 150 + n * 250); return () => clearTimeout(t); }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { rootMargin: '0px 1500px' });
    io.observe(el); return () => io.disconnect();
  }, []);
  return (
    <li ref={box} className="rl tt">
      {on && <iframe onLoad={(e) => e.currentTarget.classList.add('ready')} title="TikTok video from 360 Captures & Events" src={`https://www.tiktok.com/player/v1/${id}?autoplay=1&muted=1&loop=1&controls=0&description=0&music_info=0&rel=0&native_context_menu=0`} allow="autoplay; fullscreen; picture-in-picture" loading="eager" referrerPolicy="strict-origin-when-cross-origin" />}
      <a className="tt-link" href={`${SITE.tiktok}/video/${id}`} target="_blank" rel="noopener noreferrer">Watch on TikTok</a>
    </li>
  );
}

export function MediaReel() {
  const list = (dup: boolean) => ITEMS.map((it, i) => it.k === 'v'
    ? <Video key={`${dup}v${it.id}`} id={it.id} eager={!dup} n={i} />
    : (
      <li key={`${dup}p${it.src}`} className={`rl rph ${i % 2 ? 'tall' : ''}`}>
        <a href={it.href} target="_blank" rel="noopener noreferrer" tabIndex={dup ? -1 : 0}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={it.src} alt={dup ? '' : it.cap} width={405} height={720} decoding="async" />
          <span className="m-tag">{it.from}</span><span className="m-cap">{it.cap}</span>
        </a>
      </li>
    ));
  return (
    <div className="reel">
      <ul className="reel-track" aria-label="Moments from our Instagram and TikTok">
        {list(false)}
        <span className="reel-dup" aria-hidden="true" style={{ display: 'contents' }}>{list(true)}</span>
      </ul>
    </div>
  );
}
