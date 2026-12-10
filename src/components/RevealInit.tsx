'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

const SEL = '.sec .in > *, .evrows li, .pk, .steps li, .incl > div, .closing .in > *';
/** Fade-and-rise on scroll. Content stays visible without JS or with reduced motion. */
export function RevealInit() {
  const path = usePathname();
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const els = [...document.querySelectorAll<HTMLElement>(SEL)];
    els.forEach((e) => { e.classList.add('r'); e.style.transitionDelay = `${Math.min([...(e.parentElement?.children ?? [])].indexOf(e), 6) * 70}ms`; });
    document.documentElement.classList.add('js-r');
    const io = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('r-in'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    els.forEach((e) => io.observe(e));
    const failsafe = setTimeout(() => els.forEach((e) => e.classList.add('r-in')), 5000); // never leave content hidden
    return () => { clearTimeout(failsafe); io.disconnect(); document.documentElement.classList.remove('js-r'); els.forEach((e) => e.classList.remove('r', 'r-in')); };
  }, [path]);
  return null;
}
