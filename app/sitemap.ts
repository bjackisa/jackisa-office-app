import type { MetadataRoute } from 'next'
import { FEATURES } from '@/lib/features'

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

// Logged-in workspace pages, so search engines can map the full product. The
// two redirect-only pages (PAYE, income tax) and the super-admin console are
// excluded.
const appRoutes = [
  '/app',
  '/app/accounting',
  '/app/accounting/bookkeeping',
  '/app/accounting/chart-of-accounts',
  '/app/accounting/commission-settlements',
  '/app/accounting/credit-notes',
  '/app/accounting/debit-notes',
  '/app/accounting/expenses',
  '/app/accounting/invoices',
  '/app/accounting/ura',
  '/app/accounting/vat',
  '/app/affiliate',
  '/app/catalog',
  '/app/clients',
  '/app/cms',
  '/app/dividends',
  '/app/domains',
  '/app/education',
  '/app/education/coursework',
  '/app/education/exams',
  '/app/education/grades',
  '/app/education/modules',
  '/app/education/schedules',
  '/app/education/students',
  '/app/helpdesk',
  '/app/hr',
  '/app/hr/attendance',
  '/app/hr/employees',
  '/app/hr/interview',
  '/app/hr/leave',
  '/app/hr/payroll',
  '/app/hr/performance',
  '/app/hr/points',
  '/app/hr/salary-structures',
  '/app/investment',
  '/app/investment/assets',
  '/app/investment/beneficiaries',
  '/app/investment/buy',
  '/app/investment/clubs',
  '/app/investment/liabilities',
  '/app/investment/my-portfolio',
  '/app/investment/projections',
  '/app/investment/reports',
  '/app/investment/revenue-share',
  '/app/investment/sell',
  '/app/legal',
  '/app/payments',
  '/app/sales',
  '/app/sales/commission',
  '/app/sales/commissions',
  '/app/sales/jumia',
  '/app/sales/orders',
  '/app/settings/billing',
  '/app/settings/company',
  '/app/settings/license',
  '/app/settings/roles',
  '/app/settings/subscription',
  '/app/settings/team',
  '/app/suppliers',
]

const appPages: SitemapPage[] = appRoutes.map((path) => ({
  path,
  priority: path === '/app' ? 0.6 : 0.5,
  changeFrequency: 'monthly',
}))

const featurePages: SitemapPage[] = [
  { path: '/features', priority: 0.9, changeFrequency: 'monthly' },
  ...FEATURES.map((feature) => ({ path: `/features/${feature.slug}`, priority: 0.8, changeFrequency: 'monthly' as const })),
]

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date()

  return [...pages, ...featurePages, ...appPages].map((page) => ({
    url: `${BASE}${page.path}`,
    lastModified,
    changeFrequency: page.changeFrequency,
    priority: page.priority,
    images: page.images?.map((image) => `${BASE}${image}`),
  }))
}
