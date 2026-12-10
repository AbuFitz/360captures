'use client';
import { useRef } from 'react';
import { IconFacebook, IconInstagram, IconTikTok } from './Icons';
import { SITE } from '@/lib/site';

/** Follow-along strip. Cards link only to the client's two real profiles. Real clip covers slot in here once approved. */
const CARDS = [
  { c: 'rc-ig', href: SITE.instagram, k: 'Instagram', icon: <IconInstagram />, h: '@360captures_events', p: 'Posts and reels from the booth.', more: 'Follow on Instagram' },
  { c: 'rc-tt', href: SITE.tiktok, k: 'TikTok', icon: <IconTikTok />, h: '@360capturesevents', p: 'The latest 360 videos.', more: 'Watch on TikTok' },
  { c: 'rc-fb', href: SITE.facebook, k: 'Facebook', icon: <IconFacebook />, h: '360 Captures & Events', p: 'Party entertainment service. Find us and send a message.', more: 'Visit our Facebook page' },
  { c: 'rc-a', href: SITE.instagram, k: 'LED enclosure', icon: null, h: 'Lit from every side', p: 'See the enclosure in action.', more: 'See it on Instagram' },
  { c: 'rc-b', href: SITE.tiktok, k: '4K visuals', icon: null, h: 'Crisp, slow, shareable', p: 'Watch sample 360 clips.', more: 'See clips on TikTok' },
  { c: 'rc-c', href: SITE.instagram, k: 'Custom filters', icon: null, h: 'Made for your event', p: 'Ask us what we can tailor.', more: 'See examples' },
];

export function SocialReel() {
  const ref = useRef<HTMLUListElement>(null);
  const by = (d: number) => ref.current?.scrollBy({ left: d * (ref.current.firstElementChild as HTMLElement).offsetWidth * 1.05, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  return (
    <div>
      <div className="wrap reel-head">
        <div className="sec-head" style={{ marginBottom: 0 }}><span className="eyebrow">Follow along</span><h2 id="soc-h" className="serif t-xl">See the booth <em>in motion</em></h2></div>
        <div className="reel-ctl"><button className="round" type="button" onClick={() => by(-1)} aria-label="Previous">←</button><button className="round" type="button" onClick={() => by(1)} aria-label="Next">→</button></div>
      </div>
      <ul className="reel" ref={ref} tabIndex={0} aria-label="Social channels" style={{ listStyle: 'none', margin: '36px 0 0' }}>
        {CARDS.map((c) => (
          <li key={c.h} style={{ display: 'contents' }}>
            <a className={`rcard ${c.c}`} href={c.href} target="_blank" rel="noopener noreferrer">
              <span className="k"><span>{c.k}</span>{c.icon}</span>
              <span><h3>{c.h}</h3><p>{c.p}</p><span className="more">{c.more} ↗</span></span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
