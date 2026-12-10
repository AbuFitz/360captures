/** Foil-balloon numerals: each digit is a fat tube drawn as stacked strokes (shadow → body → light → specular). */
const D: Record<string, string> = {
  '0': 'M30 14 C6 14 6 86 30 86 C54 86 54 14 30 14Z',
  '1': 'M16 32 L36 14 L36 86',
  '2': 'M13 34 C13 6 51 6 51 34 C51 54 16 68 14 86 L54 86',
  '3': 'M13 16 L50 16 L30 44 C62 40 60 88 30 88 C19 88 13 82 11 74',
  '4': 'M44 86 L44 14 L11 62 L56 62',
  '5': 'M50 14 L18 14 L14 46 C44 36 58 56 54 70 C50 90 20 92 11 78',
  '6': 'M47 18 C20 4 11 32 11 60 C11 98 54 98 54 66 C54 40 20 40 13 62',
  '7': 'M11 16 L54 16 L26 86',
  '8': 'M32 48 C8 40 14 14 32 14 C50 14 56 40 32 48 C4 58 12 88 32 88 C52 88 60 58 32 48Z',
  '9': 'M47 18 C20 4 11 32 11 60 C11 98 54 98 54 66 C54 40 20 40 13 62',
};
let uid = 0;
export function Balloon({ n, className = '' }: { n: string; className?: string }) {
  const id = `bg${++uid}`;
  const chars = [...n];
  const w = chars.length * 66;
  return (
    <svg className={`balloon ${className}`} viewBox={`0 0 ${w} 100`} role="img" aria-label={n} focusable="false" preserveAspectRatio="xMinYMid meet">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fbe9ae" /><stop offset=".5" stopColor="#e0b247" /><stop offset="1" stopColor="#a87315" /></linearGradient>
        <filter id={`${id}b`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.6" /></filter>
        <filter id={`${id}s`} x="-30%" y="-30%" width="160%" height="170%"><feGaussianBlur stdDeviation="3" /></filter>
      </defs>
      {chars.map((c, i) => {
        const d = D[c]; if (!d) return null;
        const t = `translate(${i * 66 + 3} 0)`; const r = c === '9' ? 'rotate(180 32 50)' : '';
        return (
          <g key={i} transform={`${t} ${r}`.trim()} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={d} stroke="rgba(0,0,0,.55)" strokeWidth="24" transform="translate(3 6)" filter={`url(#${id}s)`} />
            <path d={d} stroke="#6f4709" strokeWidth="23" />
            <path d={d} stroke={`url(#${id})`} strokeWidth="19" />
            <path d={d} stroke="#f6dc8e" strokeWidth="11" opacity=".75" filter={`url(#${id}b)`} transform="translate(-1.5 -2)" />
            <path d={d} stroke="#fffaf0" strokeWidth="3.6" opacity=".95" filter={`url(#${id}b)`} transform="translate(-4 -5)" />
          </g>
        );
      })}
    </svg>
  );
}
