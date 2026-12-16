import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Jackisa Office — The business operating system',
    short_name: 'Jackisa Office',
    description: 'Accounting, people, payments and control in one calm workspace.',
    start_url: '/app',
    display: 'standalone',
    background_color: '#070b14',
    theme_color: '#2563eb',
    orientation: 'portrait-primary',
    categories: ['business', 'finance', 'productivity'],
    icons: [
      {
        src: '/jackisa-mark.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  }
}
