/** Looping gold bokeh texture (Pexels licence). Decorative; hidden for reduced motion. */
export function Bokeh({ opacity = 0.5 }: { opacity?: number }) {
  return <video className="bokeh" style={{ opacity }} src="/media/gold-bokeh.mp4" poster="/media/gold-bokeh-poster.jpg" autoPlay muted loop playsInline preload="metadata" aria-hidden="true" tabIndex={-1} />;
}
