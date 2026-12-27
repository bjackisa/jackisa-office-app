import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/app/'],
        disallow: ['/api/', '/auth/callback', '/preview', '/app/admin/'],
      },
    ],
    sitemap: 'https://office.jackisa.com/sitemap.xml',
    host: 'https://office.jackisa.com',
  }
}
