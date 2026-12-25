import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'niche',
    short_name: 'niche',
    description: 'Your cozy personal archive for dramas, comics, hobbies, and quotes.',
    start_url: '/feed',
    display: 'standalone',
    background_color: '#121114',
    theme_color: '#121114',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  }
}