import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Palabras — Spanish Vocab Capture',
    short_name: 'Palabras',
    description:
      'Capture Spanish words and sentences while watching series, synced across phone and laptop.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f9f8f6',
    theme_color: '#c96442',
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
