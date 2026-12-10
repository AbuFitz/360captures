import Image from 'next/image';
import Link from 'next/link';
import { MEDIA, mediaExists } from '@/lib/media';
import { SITE } from '@/lib/site';

/**
 * Uses the client's real logo file when public/media/logo.webp exists.
 * Until then: a PROVISIONAL typographic lockup that follows the layout seen in the old site
 * (gold "360°", silver "CAPTURES", script "& Events"). It is not the client's artwork — see docs/MEDIA-STATUS.md.
 */
export function Brand({ dark: _dark = false }: { dark?: boolean }) {
  const hasLogo = mediaExists(MEDIA.logo.file);
  return (
    <Link href="/" className="brand" aria-label={`${SITE.name} — home`}>
      {hasLogo
        ? <Image className="brand-logo" src={`/media/${MEDIA.logo.file}`} alt="" width={1176} height={873} priority />
        : <span className="lockup" aria-hidden="true"><b>360<sup>°</sup></b><i>CAPTURES</i><em>&amp; Events</em></span>}
    </Link>
  );
}
