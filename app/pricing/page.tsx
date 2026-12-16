import type { Metadata } from 'next'
import { Check, Minus } from 'lucide-react'
import { MarketingShell } from '@/components/marketing/marketing-shell'
import { PageHero } from '@/components/marketing/page-hero'
import { CtaBand } from '@/components/marketing/cta-band'
import { JsonLd } from '@/components/marketing/json-ld'
import { Reveal } from '@/components/marketing/motion'
import { PricingPlans } from '@/components/marketing/pricing-plans'
import { ShareBar } from '@/components/marketing/share-bar'
import { PLAN_COMPARISON } from '@/lib/marketing/plans'
import { breadcrumbSchema, marketingMetadata } from '@/lib/seo'

export const metadata: Metadata = marketingMetadata({
  title: 'Pricing',
  description: 'Simple, transparent pricing for Jackisa Office. Start free, then choose Starter, Growth or Enterprise. Monthly or annual.',
  path: '/pricing',
  keywords: ['Jackisa Office pricing', 'business software pricing Uganda', 'accounting software price Uganda', 'payroll software price'],
})

const FAQ = [
  {
    q: 'Is there a free trial?',
    a: 'Yes. Every workspace starts with a 14-day trial. No card is required to begin.',
  },
  {
    q: 'Can I change plans later?',
    a: 'Yes. You can move up or down as the business changes. Annual plans are billed once a year at a discount.',
  },
  {
    q: 'What is included in every plan?',
    a: 'Every plan includes the core ledger, invoicing, expenses, staff records, mobile money collections and email support.',
  },
  {
    q: 'Do you support VAT and PAYE?',
    a: 'Yes. Uganda VAT and PAYE are native to the product, including the records and reports needed to support them.',
  },
  {
    q: 'Can we pay annually?',
    a: 'Yes. Annual billing is available on every plan and saves roughly 12% compared with monthly billing.',
  },
]

export default function PricingPage() {
  return (
    <MarketingShell theme="auto">
      <JsonLd
        data={[
          breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Pricing', path: '/pricing' }]),
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: FAQ.map((item) => ({
              '@type': 'Question',
              name: item.q,
              acceptedAnswer: { '@type': 'Answer', text: item.a },
            })),
          },
        ]}
      />
      <PageHero
        eyebrow="Pricing"
        title={<>Pricing that <span className="font-editorial italic text-white/50">scales with the business.</span></>}
        description="Start with the books. Add people, treasury and control when the work grows. No setup fee. No surprise line items."
        primary={{ label: 'Start free trial', href: '/auth/register' }}
        secondary={{ label: 'Talk to sales', href: '/contact' }}
        meta={<><span>14-day trial</span><span>No card required</span><span>Cancel anytime</span></>}
      />

      <section className="px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-7xl">
          <PricingPlans />
          <p className="mt-6 text-center text-[11px] text-muted-foreground">All plans include unlimited invoices, mobile money collections and email support.</p>
        </div>
      </section>

      <section className="bg-surface-2/60 px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-7xl">
          <Reveal>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">Compare</p>
            <h2 className="mt-4 text-[clamp(2rem,4vw,3.2rem)] font-semibold leading-[0.98] tracking-[-0.05em]">What is in each plan.</h2>
          </Reveal>
          <div className="mt-8 overflow-x-auto rounded-3xl border border-line/70 bg-surface shadow-soft">
            <table className="w-full min-w-[42rem] border-collapse text-left">
              <thead>
                <tr className="border-b border-line/70 bg-surface-2/70 text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
                  <th className="px-5 py-4 font-semibold">Capability</th>
                  <th className="px-5 py-4 text-center font-semibold">Starter</th>
                  <th className="px-5 py-4 text-center font-semibold">Growth</th>
                  <th className="px-5 py-4 text-center font-semibold">Enterprise</th>
                </tr>
              </thead>
              <tbody>
                {PLAN_COMPARISON.map((row, index) => (
                  <tr key={`${row.group}-${row.feature}`} className={`border-b border-line/50 last:border-b-0 ${index === 0 || PLAN_COMPARISON[index - 1].group !== row.group ? 'bg-surface-2/30' : ''}`}>
                    <td className="px-5 py-3.5 text-[12px]">
                      <span className="mr-2 font-mono text-[9px] uppercase text-faint">{row.group}</span>
                      {row.feature}
                    </td>
                    {[row.starter, row.growth, row.enterprise].map((value, cellIndex) => (
                      <td key={cellIndex} className="px-5 py-3.5 text-center">
                        {value ? <Check className="mx-auto h-4 w-4 text-success" /> : <Minus className="mx-auto h-4 w-4 text-faint" />}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <Reveal>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">Questions</p>
            <h2 className="mt-4 text-[clamp(2rem,4vw,3.2rem)] font-semibold leading-[0.98] tracking-[-0.05em]">The things people ask.</h2>
            <p className="mt-4 max-w-sm text-sm leading-7 text-muted-foreground">Still unsure? Talk to the team and we will map the plan to the way the business actually runs.</p>
          </Reveal>
          <Reveal delay={100}>
            <div className="divide-y divide-line/70 overflow-hidden rounded-3xl border border-line/70 bg-surface shadow-soft">
              {FAQ.map((item) => (
                <details key={item.q} className="group px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[13px] font-medium">
                    {item.q}
                    <span className="text-faint transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 text-[12px] leading-6 text-muted-foreground">{item.a}</p>
                </details>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <div className="mx-auto flex max-w-7xl justify-center px-5 py-12 sm:px-8">
        <ShareBar path="/pricing" title="Jackisa Office Pricing" description="Simple, transparent pricing for the business operating system." />
      </div>
      <CtaBand eyebrow="Start small" title="Start with the books. Grow into the system." copy="A 14-day trial, no card, and a workspace that is ready when the business is." />
    </MarketingShell>
  )
}
