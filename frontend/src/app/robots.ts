import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/login', '/register', '/privacy', '/terms'],
        disallow: [
          '/dashboard',
          '/dictionary',
          '/lesson',
          '/plan',
          '/progress',
          '/settings',
          '/vocabulary',
          '/mascot',
          '/api/',
        ],
      },
    ],
  }
}
