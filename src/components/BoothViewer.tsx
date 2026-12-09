'use client';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';

const Scene = dynamic(() => import('./BoothScene'), { ssr: false });

/** Static fallback: also what shows before WebGL loads, with reduced motion, or if WebGL is unavailable. */
function Poster() {
  return (
    <svg viewBox="0 0 600 600" className="booth-poster" role="img" aria-label="Illustration of the 360 booth: a round LED-rimmed platform with an arm holding a phone">
      <defs>
        <radialGradient id="bp-g" cx="50%" cy="60%" r="55%"><stop offset="0" stopColor="#7a3ff0" stopOpacity=".5" /><stop offset="1" stopColor="#7a3ff0" stopOpacity="0" /></radialGradient>
        <linearGradient id="bp-r" x1="0" x2="1"><stop offset="0" stopColor="#ff3df0" /><stop offset=".33" stopColor="#ffd24a" /><stop offset=".66" stopColor="#3dd6ff" /><stop offset="1" stopColor="#8a5cff" /></linearGradient>
      </defs>
      <ellipse cx="300" cy="440" rx="290" ry="120" fill="url(#bp-g)" />
      <ellipse cx="300" cy="420" rx="200" ry="62" fill="#0d0a12" /><ellipse cx="300" cy="420" rx="200" ry="62" fill="none" stroke="url(#bp-r)" strokeWidth="6" />
      <ellipse cx="300" cy="408" rx="180" ry="52" fill="#efe9dc" />
      <text x="300" y="418" textAnchor="middle" fontFamily="serif" fontSize="52" fill="#b98a2a">360°</text>
      <rect x="470" y="150" width="12" height="270" rx="3" fill="#0d0a12" /><rect x="410" y="150" width="72" height="8" rx="3" fill="#0d0a12" /><rect x="402" y="150" width="9" height="44" rx="3" fill="#2a2240" />
    </svg>
  );
}

export function BoothViewer({ className = '', hint = true }: { className?: string; hint?: boolean }) {
  const [state, setState] = useState<'poster' | 'live' | 'failed'>('poster');
  const [still, setStill] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const fail = useCallback(() => setState('failed'), []);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)'); setStill(mq.matches);
    const el = wrap.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setState((s) => (s === 'poster' ? 'live' : s)); io.disconnect(); } }, { rootMargin: '200px' });
    io.observe(el); return () => io.disconnect();
  }, []);
  return (
    <div ref={wrap} className={`booth ${className}`}>
      {state !== 'live' && <Poster />}
      {state === 'live' && <Scene onFail={fail} still={still} />}
      {hint && state === 'live' && <span className="booth-hint" aria-hidden="true">Drag to turn</span>}
    </div>
  );
}
