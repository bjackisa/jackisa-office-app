import type { MetadataRoute } from 'next'

const BASE = 'https://office.jackisa.com'

const marketingImage = (name: string) => `/images/marketing/${name}.jpg`

const homeImages = [
  'hero-operations',
  'finance-desk',
  'people-team',
  'retail-owner',
  'education-class',
  'mobile-payment',
  'logistics-warehouse',
  'property-agent',
  'manufacturing-factory',
  'construction-engineers',
  'entrepreneur-desk',
  'hospitality-reception',
  'agriculture-farm',
  'health-clinic',
  'community-meeting',
].map(marketingImage)

const productImages = [
  'finance-desk',
  'people-team',
  'retail-owner',
  'education-class',
  'mobile-payment',
  'logistics-warehouse',
  'property-agent',
  'manufacturing-factory',
  'hospitality-reception',
].map(marketingImage)

const solutionImages = [
  'hero-team',
  'people-team',
  'retail-owner',
  'education-class',
  'property-agent',
  'construction-engineers',
  'entrepreneur-desk',
  'hospitality-reception',
  'agriculture-farm',
  'health-clinic',
  'community-meeting',
].map(marketingImage)

type SitemapPage = {
  path: string
  priority: number
  changeFrequency: 'weekly' | 'monthly' | 'yearly'
  images?: string[]
}

const pages: SitemapPage[] = [
  { path: '/', priority: 1, changeFrequency: 'weekly', images: homeImages },
  { path: '/product', priority: 0.9, changeFrequency: 'monthly', images: productImages },
  { path: '/solutions', priority: 0.9, changeFrequency: 'monthly', images: solutionImages },
  { path: '/pricing', priority: 0.9, changeFrequency: 'monthly' },
  { path: '/security', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/company', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/contact', priority: 0.7, changeFrequency: 'yearly' },
  { path: '/legal/privacy', priority: 0.4, changeFrequency: 'yearly' },
  { path: '/legal/terms', priority: 0.4, changeFrequency: 'yearly' },
]

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date()

  return pages.map((page) => ({
    url: `${BASE}${page.path}`,
    lastModified,
    changeFrequency: page.changeFrequency,
    priority: page.priority,
    images: page.images?.map((image) => `${BASE}${image}`),
  }))
}
