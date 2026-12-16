import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/app/', '/api/', '/auth/callback', '/preview'],
      },
    ],
    sitemap: 'https://office.jackisa.com/sitemap.xml',
    host: 'https://office.jackisa.com',
  }
}
