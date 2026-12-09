import Image from 'next/image';
import Link from 'next/link';
import { MEDIA, mediaExists } from '@/lib/media';
import { SITE } from '@/lib/site';

/** Uses the client's real logo when public/media/logo.webp exists. Otherwise a typographic stand-in (NOT a recreation of the logo). */
export function Brand({ dark = false }: { dark?: boolean }) {
  const hasLogo = mediaExists(MEDIA.logo.file);
  return (
    <Link href="/" className="brand" aria-label={`${SITE.name} — home`} style={dark ? { color: '#fff' } : undefined}>
      {hasLogo
        ? <Image className="brand-logo" src={`/media/${MEDIA.logo.file}`} alt="" width={88} height={88} priority />
        : <svg className="brand-mark" viewBox="0 0 44 44" width="44" height="44" aria-hidden="true"><defs><linearGradient id="bg" x1="0" x2="1"><stop offset="0" stopColor="#b98623" /><stop offset=".45" stopColor="#f6dc8b" /><stop offset="1" stopColor="#c99a2e" /></linearGradient></defs><circle cx="22" cy="22" r="22" fill="#0a0a0b" /><circle cx="22" cy="22" r="17" fill="none" stroke="url(#bg)" strokeWidth="1.6" /><text x="22" y="27" textAnchor="middle" fontFamily="var(--cond)" fontWeight="900" fontSize="14" fill="url(#bg)">360</text></svg>}
      <span className="brand-name">360 Captures<small>&amp; Events</small></span>
    </Link>
  );
}
