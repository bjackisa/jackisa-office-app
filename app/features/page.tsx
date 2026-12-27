import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { MarketingShell } from '@/components/marketing/marketing-shell'
import { PageHero } from '@/components/marketing/page-hero'
import { CtaBand } from '@/components/marketing/cta-band'
import { JsonLd } from '@/components/marketing/json-ld'
import { Reveal } from '@/components/marketing/motion'
import { FEATURES } from '@/lib/features'
import { breadcrumbSchema, marketingMetadata, SITE_URL } from '@/lib/seo'

export const metadata: Metadata = marketingMetadata({
  title: 'Features',
  description:
    'Every module in Jackisa Office: invoicing, accounting, VAT and URA e-Filing, payroll and PAYE, HR, sales and commissions, education, investment, clients and payments.',
  path: '/features',
  keywords: ['business software features', 'accounting payroll VAT software Uganda', 'school management', 'investment software'],
})

const listSchema = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Jackisa Office features',
  itemListElement: FEATURES.map((feature, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: feature.name,
    url: `${SITE_URL}/features/${feature.slug}`,
  })),
}

export default function FeaturesPage() {
  return (
    <MarketingShell theme="auto">
      <JsonLd data={[breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Features', path: '/features' }]), listSchema]} />
      <PageHero
        eyebrow="Features"
        title="Everything the business runs on."
        description="Finance, people, commerce, education, capital and control — each a real module, each connected to the same ledger."
        primary={{ label: 'Start free trial', href: '/auth/register' }}
        secondary={{ label: 'See pricing', href: '/pricing' }}
      />

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon
            return (
              <Reveal key={feature.slug}>
                <Link
                  href={`/features/${feature.slug}`}
                  className="group flex h-full flex-col rounded-3xl border border-line/70 bg-surface p-6 shadow-soft transition-colors hover:border-line-strong"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-foreground/[0.04] text-foreground">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h2 className="text-[15px] font-semibold tracking-tight text-foreground">{feature.name}</h2>
                  </div>
                  <p className="mt-4 flex-1 text-[13px] leading-6 text-muted-foreground">{feature.tagline}</p>
                  <span className="mt-5 inline-flex items-center gap-1 text-[12px] font-medium text-foreground">
                    Learn more <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </Reveal>
            )
          })}
        </div>
      </section>

      <CtaBand />
    </MarketingShell>
  )
}
