import imageSizes from './balloon-image-sizes.json';

/** Matching generated foil cutouts, shared by section labels and the three steps. */
export function Balloon({ n, className = '' }: { n: string; className?: string }) {
  const digits = [...n];
  if (digits.some(digit => !(digit in imageSizes))) return <span>{n}</span>;
  return (
    <span className={`balloon ${className}`} role="img" aria-label={n}>
      {digits.map((digit, i) => {
        const size = imageSizes[digit as keyof typeof imageSizes];
        // Native images keep these below-fold decorations independent of client JS.
        // eslint-disable-next-line @next/next/no-img-element
        return <img key={i} src={`/media/balloons/digit-${digit}.webp`} width={size.width} height={size.height} alt="" loading="lazy" decoding="async" />;
      })}
    </span>
  );
}
