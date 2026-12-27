import type { Metadata } from 'next'

export const SITE_URL = 'https://office.jackisa.com'
export const SITE_NAME = 'Jackisa Office'

export function marketingMetadata({
  title,
  description,
  path,
  keywords = [],
}: {
  title: string
  description: string
  path: string
  keywords?: string[]
}): Metadata {
  const url = `${SITE_URL}${path}`
  return {
    title,
    description,
    keywords,
    alternates: { canonical: path },
    openGraph: {
      title: `${title} · ${SITE_NAME}`,
      description,
      url,
      siteName: SITE_NAME,
      type: 'website',
      locale: 'en_UG',
      images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: `${SITE_NAME} — ${title}` }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} · ${SITE_NAME}`,
      description,
      images: ['/opengraph-image'],
    },
  }
}

export const softwareApplicationSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: SITE_NAME,
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  url: SITE_URL,
  description: 'The business operating system for finance, people, payments and control.',
  featureList: [
    'Dashboard and workspace overview',
    'Accounting: invoices, credit notes, debit notes, expenses, bookkeeping, chart of accounts',
    'VAT management and URA e-Filing (income tax and PAYE returns)',
    'Clients, suppliers, products and services, domains',
    'HR and payroll: employees, salary structures, payroll runs, attendance, leave, performance, HR points',
    'Sales: orders, commissions, Jumia',
    'Education: students, modules, coursework, exams, grades, schedules',
    'Investment: portfolio, assets, clubs, buy and sell, revenue share, liabilities, beneficiaries, projections, reports',
    'Payments, dividends, affiliate, helpdesk, CMS, legal documents',
    'Company settings, roles, team, billing, subscription and license',
  ],
  offers: {
    '@type': 'Offer',
    price: '25000',
    priceCurrency: 'UGX',
    description: 'Starter plan, billed monthly',
  },
  publisher: { '@type': 'Organization', name: 'Jackisa Technologies SMC Limited', url: 'https://jackisa.com' },
}

export const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Jackisa Technologies SMC Limited',
  alternateName: SITE_NAME,
  url: SITE_URL,
  logo: `${SITE_URL}/jackisa-mark.png`,
  email: 'info@jackisa.com',
  telephone: '+256702860347',
  sameAs: [
    'https://jackisa.com',
    'https://x.com/bjackisa',
    'https://www.linkedin.com/in/bjackisa',
    'https://bsky.app/profile/jackisa.com',
    'https://facebook.com/bjackisa',
    'https://youtube.com/@jackisacom',
  ],
  address: { '@type': 'PostalAddress', addressLocality: 'Kampala', addressCountry: 'UG' },
}

export const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE_NAME,
  url: SITE_URL,
  publisher: { '@type': 'Organization', name: 'Jackisa Technologies SMC Limited', url: 'https://jackisa.com' },
}

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  }
}
