/** Decorative: the 360° path around the platform, ringed in the LED colours seen on the real equipment. Not a photograph. */
export function Orbit() {
  const ticks = Array.from({ length: 120 }, (_, i) => { const a = (i * 3 * Math.PI) / 180, major = i % 10 === 0, r1 = major ? 452 : 462, r2 = 474; return <line key={i} x1={500 + r1 * Math.sin(a)} y1={500 - r1 * Math.cos(a)} x2={500 + r2 * Math.sin(a)} y2={500 - r2 * Math.cos(a)} strokeWidth={major ? 2.4 : 1.2} />; });
  return (
    <div className="s-orbit" aria-hidden="true">
      <svg viewBox="0 0 1000 1000" focusable="false">
        <defs>
          <linearGradient id="led" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2f6bff" /><stop offset=".3" stopColor="#a24bff" /><stop offset=".55" stopColor="#ff3d6e" /><stop offset=".8" stopColor="#ff9a2e" /><stop offset="1" stopColor="#35d07f" /></linearGradient>
          <linearGradient id="gd" x1="0" x2="1"><stop offset="0" stopColor="#b98623" /><stop offset=".45" stopColor="#f6dc8b" /><stop offset="1" stopColor="#c99a2e" /></linearGradient>
          <path id="circ" d="M500,500 m-392,0 a392,392 0 1,1 784,0 a392,392 0 1,1 -784,0" />
          <filter id="glow"><feGaussianBlur stdDeviation="9" /></filter>
        </defs>
        <circle cx="500" cy="500" r="330" fill="none" stroke="url(#led)" strokeWidth="16" opacity=".55" filter="url(#glow)" />
        <circle cx="500" cy="500" r="330" fill="none" stroke="url(#led)" strokeWidth="5" />
        <circle cx="500" cy="500" r="296" fill="#0a0a0b" stroke="#2a2a31" />
        <g className="spin" stroke="#f4d57f" opacity=".75">{ticks}</g>
        <g className="spin2"><text fontFamily="var(--cond)" fontWeight="800" fontSize="44" letterSpacing="9" fill="none" stroke="url(#gd)" strokeWidth="1.2"><textPath href="#circ">360 PHOTO BOOTH ✦ LED ENCLOSURE ✦ 4K VISUALS ✦ CUSTOM FILTERS ✦ PROPS ✦ </textPath></text></g>
      </svg>
    </div>
  );
}
