'use client';

import { useEffect, useId, useRef } from 'react';

// Sculpted foil silhouettes, not an extruded font. Each character has its own
// lighting and motion layer; no canvas, third-party runtime or network assets.
const glyphs = [
  { x: 12, y: 17, angle: -9, path: 'M28 24 C52 4 103 2 127 23 C148 43 142 72 119 89 C151 99 161 131 145 159 C129 188 79 197 43 184 C21 176 8 160 10 143 C12 129 24 123 37 129 C49 136 51 147 67 151 C81 155 99 152 102 138 C105 123 91 117 70 118 C55 119 48 111 48 99 C47 85 54 79 70 73 C91 65 101 53 88 47 C78 42 62 49 49 57 C35 66 21 62 17 49 C14 39 20 30 28 24Z' },
  { x: 164, y: 5, angle: 6, path: 'M117 10 C135 9 145 20 140 35 C137 47 124 51 109 55 C91 60 75 68 65 83 C80 74 101 73 119 82 C146 94 156 120 149 145 C140 179 113 194 80 192 C36 191 10 163 10 117 C10 63 56 15 117 10Z M82 116 C67 115 57 126 58 140 C59 153 70 159 83 158 C98 157 106 147 105 135 C104 123 94 116 82 116Z' },
  { x: 316, y: 15, angle: -5, path: 'M79 8 C126 7 153 42 153 101 C153 159 126 194 81 194 C34 194 8 160 8 102 C8 43 34 9 79 8Z M80 51 C61 51 54 70 54 101 C54 133 62 151 81 151 C100 151 107 132 107 101 C107 70 99 51 80 51Z' },
  { x: 475, y: 3, angle: 10, path: 'M43 5 C65 5 82 22 82 44 C82 66 65 83 43 83 C21 83 4 66 4 44 C4 22 21 5 43 5Z M43 30 C35 30 29 36 29 44 C29 52 35 58 43 58 C51 58 57 52 57 44 C57 36 51 30 43 30Z' },
] as const;

export function ClosingBalloon() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const art = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = art.current;
    const section = el?.closest('section');
    if (!el || !section) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const groups = Array.from(el.querySelectorAll<SVGGElement>('[data-float]'));
    let frame = 0;
    let last = 0;
    let visible = true;
    let targetX = 0, targetY = 0, x = 0, y = 0, kick = 0;
    const render = (now: number) => {
      const dt = Math.min((now - (last || now)) / 16.67, 2);
      last = now;
      const ease = 1 - Math.pow(.84, dt);
      x += (targetX - x) * ease;
      y += (targetY - y) * ease;
      kick *= Math.pow(.94, dt);
      groups.forEach((g, i) => {
        const phase = i * 1.2;
        const amount = reduce.matches ? 0 : 1;
        const dy = (y * (4 + i) + Math.sin(now / 1800 + phase) * 2 + kick * Math.sin(now / 95 + phase) * 5) * amount;
        const dx = x * (5 + i * 2) * amount;
        const tilt = (x * (2 + i * .45) + y * 1.5) * amount;
        g.style.transform = `translate(${dx.toFixed(2)}px,${dy.toFixed(2)}px) rotate(${tilt.toFixed(2)}deg)`;
      });
      frame = visible && !reduce.matches ? requestAnimationFrame(render) : 0;
    };
    const start = () => { if (!frame && visible && !reduce.matches) { last = 0; frame = requestAnimationFrame(render); } };
    const move = (e: PointerEvent) => {
      if (reduce.matches || e.pointerType === 'touch') return;
      const bounds = section.getBoundingClientRect();
      targetX = Math.max(-1, Math.min(1, (e.clientX - bounds.left) / bounds.width * 2 - 1));
      targetY = Math.max(-1, Math.min(1, (e.clientY - bounds.top) / bounds.height * 2 - 1));
      start();
    };
    const reset = () => { targetX = 0; targetY = 0; };
    const pulse = (e: PointerEvent) => {
      if (reduce.matches || (e.target instanceof Element && e.target.closest('a,button,input'))) return;
      kick = 1;
      start();
    };
    const motionChange = () => {
      if (reduce.matches) { cancelAnimationFrame(frame); frame = 0; groups.forEach(g => { g.style.transform = ''; }); }
      else start();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) { cancelAnimationFrame(frame); frame = 0; } else start();
    });
    observer.observe(section);
    section.addEventListener('pointermove', move, { passive: true });
    section.addEventListener('pointerleave', reset);
    section.addEventListener('pointerdown', pulse, { passive: true });
    reduce.addEventListener('change', motionChange);
    start();
    return () => {
      observer.disconnect(); cancelAnimationFrame(frame);
      section.removeEventListener('pointermove', move);
      section.removeEventListener('pointerleave', reset);
      section.removeEventListener('pointerdown', pulse);
      reduce.removeEventListener('change', motionChange);
    };
  }, []);

  return (
    <div ref={art} className="closing-balloon" aria-hidden="true">
      <svg viewBox="-18 -20 600 252" fill="none" focusable="false" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id={uid + 'foil'} x1="0" y1="0" x2=".78" y2="1" gradientUnits="objectBoundingBox">
            <stop stopColor="#fff8e4"/><stop offset=".19" stopColor="#e7d6ae"/>
            <stop offset=".36" stopColor="#aa8b4e"/><stop offset=".48" stopColor="#fbefd1"/>
            <stop offset=".63" stopColor="#d9bd83"/><stop offset=".83" stopColor="#a48a58"/>
            <stop offset="1" stopColor="#eeddbc"/>
          </linearGradient>
          <filter id={uid + 'volume'} x="-25%" y="-25%" width="150%" height="160%" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceAlpha" stdDeviation="7" result="height"/>
            <feSpecularLighting in="height" surfaceScale="14" specularConstant=".9" specularExponent="16" lightingColor="#fffdf3" result="light">
              <feDistantLight azimuth="230" elevation="48"/>
            </feSpecularLighting>
            <feComposite in="light" in2="SourceAlpha" operator="in" result="clippedLight"/>
            <feComposite in="SourceGraphic" in2="clippedLight" operator="arithmetic" k2="1" k3=".72"/>
          </filter>
          <filter id={uid + 'shadow'} x="-35%" y="-35%" width="170%" height="180%">
            <feDropShadow dx="1" dy="12" stdDeviation="8" floodColor="#58451f" floodOpacity=".18"/>
          </filter>
        </defs>
        {glyphs.map((g, i) => (
          <g key={i} transform={`translate(${g.x} ${g.y})`}>
            <g data-float="" style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
              <g transform={`rotate(${g.angle} 80 100)`}>
                <path d={g.path} fillRule="evenodd" fill={`url(#${uid}foil)`} filter={`url(#${uid}shadow)`}/>
                <path d={g.path} fillRule="evenodd" fill={`url(#${uid}foil)`} filter={`url(#${uid}volume)`} stroke="#a38b5b" strokeWidth="1.15" strokeLinejoin="round"/>
                <path d={g.path} fillRule="evenodd" stroke="#fff8e4" strokeOpacity=".72" strokeWidth=".9" strokeLinejoin="round" transform="translate(-.5 -.6)"/>
              </g>
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
}
