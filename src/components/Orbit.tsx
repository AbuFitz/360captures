/** Decorative LED-ring turntable. Pure SVG, aria-hidden: it is a graphic, not a photograph of the client's equipment. */
export function Orbit() {
  const leds = Array.from({ length: 36 }, (_, i) => { const a = (i * 10 * Math.PI) / 180; const hue = [262, 300, 45][i % 3]; return { x: 300 + 232 * Math.sin(a), y: 300 - 232 * Math.cos(a), hue, d: (i % 6) * 0.45 }; });
  return (
    <svg className="orbit" viewBox="0 0 600 600" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="o-disc" cx="50%" cy="42%" r="60%"><stop offset="0" stopColor="#2a2238" /><stop offset="1" stopColor="#0b0911" /></radialGradient>
        <linearGradient id="o-gold" x1="0" x2="1"><stop offset="0" stopColor="#a9741a" /><stop offset=".45" stopColor="#f6dd93" /><stop offset="1" stopColor="#d9a63b" /></linearGradient>
        <radialGradient id="o-glow" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#7a3fe0" stopOpacity=".55" /><stop offset="1" stopColor="#7a3fe0" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="300" cy="300" r="290" fill="url(#o-glow)" />
      <g className="ring2"><circle cx="300" cy="300" r="268" fill="none" stroke="url(#o-gold)" strokeWidth="1.5" strokeDasharray="2 12" strokeLinecap="round" /></g>
      <circle cx="300" cy="300" r="250" fill="url(#o-disc)" stroke="url(#o-gold)" strokeWidth="3" />
      <g className="ring">{leds.map((l, i) => <circle key={i} className="led" style={{ animationDelay: `${l.d}s` }} cx={l.x} cy={l.y} r="7" fill={`hsl(${l.hue} 90% 62%)`} />)}</g>
      <circle cx="300" cy="300" r="196" fill="none" stroke="rgba(246,221,147,.35)" strokeWidth="1.5" />
      <text x="300" y="318" textAnchor="middle" fontFamily="var(--display)" fontWeight="900" fontSize="96" letterSpacing="10" fill="url(#o-gold)">360°</text>
      <text x="300" y="356" textAnchor="middle" fontFamily="var(--display)" fontWeight="800" fontSize="22" letterSpacing="9" fill="#e9e6ef">CAPTURES</text>
      <path d="M300 300 C 372 232 430 196 486 120" fill="none" stroke="#d6d1e2" strokeWidth="5" strokeLinecap="round" opacity=".55" />
      <circle cx="486" cy="120" r="11" fill="#08070b" stroke="url(#o-gold)" strokeWidth="3" />
    </svg>
  );
}
