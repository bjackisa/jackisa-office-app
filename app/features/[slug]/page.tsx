import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, Check } from 'lucide-react'
import { MarketingShell } from '@/components/marketing/marketing-shell'
import { PageHero } from '@/components/marketing/page-hero'
import { CtaBand } from '@/components/marketing/cta-band'
import { JsonLd } from '@/components/marketing/json-ld'
import { Reveal } from '@/components/marketing/motion'
import { FEATURES, featureBySlug } from '@/lib/features'
import { breadcrumbSchema, marketingMetadata, SITE_URL } from '@/lib/seo'

export function generateStaticParams() {
  return FEATURES.map((feature) => ({ slug: feature.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const feature = featureBySlug(slug)
  if (!feature) return {}
  return marketingMetadata({
    title: feature.name,
    description: feature.description,
    path: `/features/${feature.slug}`,
    keywords: feature.keywords,
  })
}

export default async function FeaturePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const feature = featureBySlug(slug)
  if (!feature) notFound()

  const related = feature.related
    .map((slug) => featureBySlug(slug))
    .filter((item): item is NonNullable<typeof item> => Boolean(item))

  const pageSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: feature.name,
    description: feature.description,
    url: `${SITE_URL}/features/${feature.slug}`,
    isPartOf: { '@type': 'WebSite', name: 'Jackisa Office', url: SITE_URL },
    about: { '@type': 'SoftwareApplication', name: 'Jackisa Office', applicationCategory: 'BusinessApplication' },
  }

  return (
    <MarketingShell theme="auto">
      <JsonLd
        data={[
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Features', path: '/features' },
            { name: feature.name, path: `/features/${feature.slug}` },
          ]),
          pageSchema,
        ]}
      />
      <PageHero
        eyebrow="Feature"
        title={feature.heroTitle}
        description={feature.heroCopy}
        primary={{ label: 'Start free trial', href: '/auth/register' }}
        secondary={{ label: 'All features', href: '/features' }}
        meta={<><span>{feature.name}</span><span>·</span><span>Connected to one ledger</span></>}
      />

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-[1fr_0.9fr] lg:items-center">
          <Reveal>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">What you get</p>
            <h2 className="mt-4 text-[clamp(1.9rem,4vw,3rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-foreground">{feature.tagline}</h2>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {feature.benefits.map((benefit) => (
                <li key={benefit} className="flex items-start gap-2.5 text-[13px] leading-6 text-foreground">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
                    <Check className="h-3 w-3" />
                  </span>
                  {benefit}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal>
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-line/70 bg-surface-2">
              <Image src={feature.image} alt={feature.name} fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
            </div>
          </Reveal>
        </div>
      </section>

      <section className="border-y border-line/60 bg-surface-2/40">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">Inside the module</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {feature.modules.map((module) => (
              <Reveal key={module.title}>
                <div className="h-full rounded-2xl border border-line/70 bg-surface p-5">
                  <h3 className="text-[13px] font-semibold text-foreground">{module.title}</h3>
                  <p className="mt-2 text-[12px] leading-6 text-muted-foreground">{module.copy}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {related.length > 0 ? (
        <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Works well with</h2>
            <Link href="/features" className="inline-flex items-center gap-1 text-[12px] font-medium text-foreground">
              All features <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => {
              const Icon = item.icon
              return (
                <Link key={item.slug} href={`/features/${item.slug}`} className="group flex items-center gap-3 rounded-2xl border border-line/70 bg-surface p-4 transition-colors hover:border-line-strong">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-foreground/[0.04] text-foreground">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-[12px] font-medium text-foreground">{item.name}</span>
                </Link>
              )
            })}
          </div>
        </section>
      ) : null}

      <CtaBand />
    </MarketingShell>
  )
}
