'use client';

import dynamic from 'next/dynamic';
import { Component, useEffect, useRef, useState, type ReactNode } from 'react';

const Scene = dynamic(() => import('./closing-balloon/BalloonScene'), { ssr: false });

// A GPU/context/asset failure must never take the booking CTA down with it.
class BalloonBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export function ClosingBalloon() {
  const host = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [near, setNear] = useState(false);
  const [active, setActive] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    const update = () => { setReduced(motion.matches); setActive(visible && !document.hidden); };
    const preload = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setNear(true); preload.disconnect(); }
    }, { rootMargin: '400px' });
    const observe = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
    preload.observe(el); observe.observe(el);
    motion.addEventListener('change', update); document.addEventListener('visibilitychange', update);
    update();
    return () => { preload.disconnect(); observe.disconnect(); motion.removeEventListener('change', update); document.removeEventListener('visibilitychange', update); };
  }, []);

  useEffect(() => {
    if (!near) return;
    // Defer even the capability probe until the artwork approaches the viewport.
    const probe = document.createElement('canvas');
    const context = probe.getContext('webgl2');
    if (!context) setFailed(true);
    else context.getExtension('WEBGL_lose_context')?.loseContext();
    setLoaded(true);
  }, [near]);

  return (
    <div ref={host} className="closing-balloon" aria-hidden="true" data-renderer={failed ? 'fallback' : ready ? 'webgl' : 'pending'}>
      {/* This is a still render of these exact meshes, used only while loading / without WebGL. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="closing-balloon-fallback" src="/media/balloons/360-foil-fallback.webp" alt="" width="1500" height="860" loading="lazy" hidden={ready && !failed} />
      {loaded && near && !failed && <BalloonBoundary onError={() => setFailed(true)}>
        <Scene active={active} reduced={reduced} onReady={() => setReady(true)} onFailure={() => { setFailed(true); setReady(false); }} />
      </BalloonBoundary>}
    </div>
  );
}
