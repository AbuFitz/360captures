import Image from 'next/image';
import Link from 'next/link';
import { SITE } from '@/lib/site';

/** Client logo (docs/MEDIA-MANIFEST.md). Transparent artwork, designed for dark backgrounds. */
export function Brand({ size = 52 }: { size?: number }) {
  return (
    <Link href="/" className="brand" aria-label={`${SITE.name} — home`}>
      <Image src="/media/logo.webp" alt="" width={1176} height={873} priority style={{ height: size, width: 'auto' }} />
    </Link>
  );
}
