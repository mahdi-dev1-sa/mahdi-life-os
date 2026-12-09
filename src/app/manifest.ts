import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Mahdi Life OS',
    short_name: 'Life OS',
    description: 'مساحتك الخاصة للتركيز والإنجاز',
    start_url: '/',
    display: 'standalone',
    background_color: '#07080d',
    theme_color: '#07080d',
    icons: [
      { src: '/icon-192.jpg', sizes: '192x192', type: 'image/jpeg' },
      { src: '/icon-512.jpg', sizes: '512x512', type: 'image/jpeg' },
      { src: '/icon-maskable-512.jpg', sizes: '512x512', type: 'image/jpeg', purpose: 'maskable' },
    ],
  };
}
