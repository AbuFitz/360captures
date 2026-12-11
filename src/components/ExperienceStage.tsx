'use client';
import { useState } from 'react';
import { Balloon } from './Balloon';

const SHOTS = [
  { src: '/media/social/celebration-booth.webp', alt: 'Guests on the 360 platform', cap: 'Step into the frame' },
  { src: '/media/social/friends-platform.webp', alt: 'Friends posing together as the camera circles', cap: 'A spin with your people' },
  { src: '/media/social/couple-overlay.webp', alt: 'A couple in their finished video with a custom overlay', cap: 'A clip to take away' },
];

/** The three stages share one camera frame. Buttons work with touch and keyboard. */
export function ExperienceStage({ steps }: { steps: readonly (readonly [string, string])[] }) {
  const [active, setActive] = useState(0);
  return <div className="spin-layout">
    <figure className="spin-stage">
      <span className="spin-orbit" aria-hidden="true" />
      <div className="spin-photo"><img src={SHOTS[active].src} alt={SHOTS[active].alt} width="405" height="720" loading="lazy" decoding="async" /><span className="frame-corners" aria-hidden="true" /></div>
      <span className="spin-angle" aria-hidden="true">360°</span>
      <figcaption aria-live="polite"><span>{String(active + 1).padStart(2, '0')} / 03</span>{SHOTS[active].cap}</figcaption>
    </figure>
    <div className="spin-controls" role="group" aria-label="Explore how the booth works">{steps.map(([title, description], index) => <button type="button" className="spin-step" key={title} aria-pressed={active === index} onClick={() => setActive(index)}>
      <span className="spin-number" aria-hidden="true"><Balloon n={String(index + 1)} /></span><span><strong>{title}</strong><span className="spin-description">{description}</span></span><span className="spin-select" aria-hidden="true">{active === index ? '−' : '+'}</span>
    </button>)}</div>
  </div>;
}
