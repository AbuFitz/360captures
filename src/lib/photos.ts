export type Photo = { src: string; w: number; h: number; alt: string; cap: string };
export const PHOTOS: Record<'enclosure' | 'platform', Photo> = {
  enclosure: { src: '/media/booth-enclosure.webp', w: 1320, h: 943, alt: '360 Captures & Events booth: black curved enclosure with blue LED strips, branded totem, rope barriers and a props table', cap: 'Curved enclosure with LED strips, branded totem and a props table, set up at a venue.' },
  platform: { src: '/media/booth-platform.webp', w: 1213, h: 1600, alt: 'Branded 360 platform with multicolour LED edge, ring light on a pole and the branded totem', cap: 'The platform with its colour-changing LED edge, ring light and totem.' },
};

