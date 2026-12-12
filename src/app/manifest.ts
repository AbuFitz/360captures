import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '360 Captures & Events', short_name: '360 Captures', description: '360 video booth hire in Hertfordshire and across the UK.',
    start_url: '/', display: 'standalone', background_color: '#080808', theme_color: '#080808',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
