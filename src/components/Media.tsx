import Image from 'next/image';
import { MEDIA, mediaExists } from '@/lib/media';

type Slot = Exclude<keyof typeof MEDIA, 'logo'>;
/** Renders the real photograph if (and only if) the file has been supplied; otherwise renders nothing / the given fallback. */
export function Media({ slot, ratio, priority, sizes, fallback = null, className = '' }: { slot: Slot; ratio: string; priority?: boolean; sizes: string; fallback?: React.ReactNode; className?: string }) {
  const m = MEDIA[slot];
  if (!mediaExists(m.file)) return <>{fallback}</>;
  return (
    <div className={`media ${className}`} style={{ aspectRatio: ratio }}>
      <Image src={`/media/${m.file}`} alt={m.alt} width={m.w} height={m.h} sizes={sizes} priority={priority} />
    </div>
  );
}
