'use client';
import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';

export type Pin = { name: string; lat: number; lng: number; href?: string; active?: boolean };
/** Interactive coverage map (Leaflet + OpenStreetMap tiles). Loads only when scrolled near. Pins are towns we cover, not addresses. */
export function AreaMap({ pins, center, zoom, label = 'Map of the areas we cover' }: { pins: Pin[]; center: [number, number]; zoom: number; label?: string }) {
  const el = useRef<HTMLDivElement>(null);
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    const box = el.current; if (!box) return;
    let map: import('leaflet').Map | undefined; let gone = false;
    const io = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return; io.disconnect();
      let L: typeof import('leaflet');
      try { L = (await import('leaflet')).default; } catch { if (!gone) setUnavailable(true); return; }
      if (gone || !el.current) return;
      map = L.map(el.current, { center, zoom, scrollWheelZoom: false, dragging: !L.Browser.mobile, attributionControl: true });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).on('tileerror', () => { if (!gone) setUnavailable(true); }).addTo(map);
      for (const p of pins) {
        const m = L.marker([p.lat, p.lng], { icon: L.divIcon({ className: `pin${p.active ? ' on' : ''}`, html: '<span></span>', iconSize: [28, 28], iconAnchor: [14, 14] }), keyboard: !!p.href, title: p.name }).addTo(map);
        m.bindTooltip(p.name, { permanent: true, direction: 'top', offset: [0, -10], className: 'pin-tip' });
        if (p.href) m.on('click', () => { window.location.assign(p.href!); });
      }
    }, { rootMargin: '300px' });
    io.observe(box);
    return () => { gone = true; io.disconnect(); map?.remove(); };
  }, [pins, center, zoom]);
  return <div className="areamap" role="region" aria-label={label}>
    <div ref={el} className="map-canvas" aria-hidden={unavailable} hidden={unavailable} />
    {unavailable && <div className="map-fallback"><p>Hertfordshire &amp; beyond.</p><span>Explore the areas we cover</span><ul>{pins.map(pin => <li key={pin.name}>{pin.href ? <a href={pin.href}>{pin.name}</a> : pin.name}</li>)}</ul></div>}
  </div>;
}
