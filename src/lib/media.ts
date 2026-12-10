import 'server-only';
import fs from 'node:fs';
import path from 'node:path';

/** Slots from docs/MEDIA-STATUS.md. A slot renders only when its real file exists in public/media. */
export function mediaExists(name: string): boolean {
  return fs.existsSync(path.join(process.cwd(), 'public', 'media', name));
}
export const MEDIA = {
  enclosure: { file: 'booth-enclosure.webp', alt: '360 Captures & Events booth: black curved enclosure with blue LED strips, branded totem, rope barriers and a props table', w: 1320, h: 943 },
  platform: { file: 'booth-platform.webp', alt: 'Branded 360 platform with multicolour LED edge, ring light on a pole and the branded totem', w: 1213, h: 1600 },
  detail: { file: 'booth-detail.webp', alt: 'Close view of the 360 booth setup', w: 1600, h: 1067 },
  logo: { file: 'logo.webp', alt: '360 Captures & Events', w: 1176, h: 873 },
} as const;
