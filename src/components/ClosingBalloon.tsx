/** Generated foil sculpture, layered behind the existing booking content. */
export function ClosingBalloon() {
  return (
    <div className="closing-balloon" aria-hidden="true">
      <picture>
        <source media="(max-width: 899px)" srcSet="/media/balloons/360-gold-800.webp" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/media/balloons/360-gold-1600.webp" alt="" width="1600" height="802" loading="lazy" decoding="async" />
      </picture>
    </div>
  );
}
