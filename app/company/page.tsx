import type { Metadata } from 'next'
import Image from 'next/image'
import { ArrowUpRight, Compass, Hammer, Layers3, MapPin, ShieldCheck } from 'lucide-react'
import { MarketingShell } from '@/components/marketing/marketing-shell'
import { PageHero } from '@/components/marketing/page-hero'
import { CtaBand } from '@/components/marketing/cta-band'
import { JsonLd } from '@/components/marketing/json-ld'
import { Reveal } from '@/components/marketing/motion'
import { ShareBar } from '@/components/marketing/share-bar'
import { breadcrumbSchema, marketingMetadata } from '@/lib/seo'

export const metadata: Metadata = marketingMetadata({
  title: 'Company',
  description: 'Jackisa Technologies SMC Limited builds the business operating system from Kampala, Uganda. Our mission, principles and the work behind Jackisa Office.',
  path: '/company',
  keywords: ['Jackisa Technologies', 'Jackisa Office company', 'Uganda software company', 'business operating system Uganda'],
})

const PRINCIPLES = [
  { icon: Compass, title: 'Clarity over cleverness', copy: 'The product should make the next decision obvious. If it needs a manual, it is not finished.' },
  { icon: Layers3, title: 'One system, not six', copy: 'The value is in the seam. We build the whole surface, not another integration layer.' },
  { icon: ShieldCheck, title: 'Control is respect', copy: 'People do better work when the rules are clear, the approvals are honest and the record is fair.' },
  { icon: Hammer, title: 'Built for the work', copy: 'Uganda VAT, PAYE and mobile money are not edge cases. They are the work.' },
]

const TIMELINE = [
  ['The observation', 'Businesses were running on a chain of spreadsheets, messages and memory. The truth existed, but never in one place.'],
  ['The decision', 'Build the operating system the company actually needs: finance, people, payments and control on one record.'],
  ['The work', 'Jackisa Office is built in Kampala, for companies that intend to last. Every module shares the same ledger, roles and audit trail.'],
  ['The direction', 'A calmer operating standard for growing companies: fewer tools, better records, more control.'],
]

export default function CompanyPage() {
  return (
    <MarketingShell theme="auto">
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Company', path: '/company' }])} />
      <PageHero
        eyebrow="Company"
        title={<>We build the system <span className="font-editorial italic text-white/50">we wished we had.</span></>}
        description="Jackisa Technologies SMC Limited is a Ugandan software company. Jackisa Office is our answer to the patchwork: one operating system for the whole organisation, built with the control layer included."
        primary={{ label: 'Talk to us', href: '/contact' }}
        secondary={{ label: 'See the product', href: '/product' }}
        meta={<><span>Kampala, Uganda</span><span>Jackisa Technologies</span><span>Built for the long term</span></>}
      />

      <section className="relative -mt-10 px-5 sm:px-8">
        <div className="mx-auto grid max-w-7xl grid-cols-3 gap-3">
          {[
            ['/images/marketing/hero-team.jpg', 'The team in a working session'],
            ['/images/marketing/community-meeting.jpg', 'A community meeting in Uganda'],
            ['/images/marketing/education-class.jpg', 'A classroom in session'],
          ].map(([src, alt], index) => (
            <Reveal key={src} delay={index * 60}>
              <div className={`relative overflow-hidden rounded-3xl border border-line/70 shadow-soft ${index === 1 ? 'aspect-[4/5] md:-mt-8' : 'aspect-[4/5]'}`}>
                <Image src={src} alt={alt} fill sizes="33vw" className="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050914]/45 to-transparent" />
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="px-5 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <Reveal>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">The mission</p>
            <h2 className="mt-4 text-[clamp(2.2rem,4.5vw,3.8rem)] font-semibold leading-[0.98] tracking-[-0.055em]">Make the whole company <span className="font-editorial italic text-muted-foreground">legible.</span></h2>
            <p className="mt-6 max-w-md text-sm leading-7 text-muted-foreground">
              A company should not have to reconstruct its own truth every month. The ledger, the people, the payments and the decisions should be one continuous record.
            </p>
            <div className="mt-7 flex items-center gap-2 text-[11px] text-muted-foreground"><MapPin className="h-3.5 w-3.5 text-primary" /> Built in Kampala. Designed for the work here.</div>
          </Reveal>
          <div className="grid gap-3 sm:grid-cols-2">
            {PRINCIPLES.map((principle, index) => (
              <Reveal key={principle.title} delay={index * 70}>
                <div className="h-full rounded-3xl border border-line/70 bg-surface p-5 shadow-soft">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/[0.07] text-primary"><principle.icon className="h-4.5 w-4.5" /></span>
                  <p className="mt-5 text-[13px] font-semibold">{principle.title}</p>
                  <p className="mt-2 text-[11px] leading-5 text-muted-foreground">{principle.copy}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section data-nav-dark className="relative overflow-hidden mesh-ink px-5 py-20 text-white sm:px-8 sm:py-28">
        <Image src="/images/marketing/community-meeting.jpg" alt="" fill sizes="100vw" className="object-cover opacity-15" />
        <div className="pointer-events-none absolute inset-0 bg-[#050914]/80" />
        <div className="pointer-events-none absolute inset-0 hero-grid opacity-40" />
        <div className="relative mx-auto max-w-7xl">
          <Reveal>
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-blue-300/80">The story</p>
            <h2 className="mt-4 max-w-2xl text-[clamp(2.2rem,4.5vw,3.8rem)] font-semibold leading-[0.98] tracking-[-0.055em]">From a gap in the tools <span className="font-editorial italic text-white/50">to a system.</span></h2>
          </Reveal>
          <div className="mt-10 grid gap-3 md:grid-cols-2">
            {TIMELINE.map(([title, copy], index) => (
              <Reveal key={title} delay={index * 80}>
                <div className="glass-panel h-full rounded-3xl p-6">
                  <p className="font-mono text-[10px] text-white/30">0{index + 1}</p>
                  <h3 className="mt-6 text-[15px] font-semibold">{title}</h3>
                  <p className="mt-2 text-[12px] leading-6 text-white/45">{copy}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 rounded-[2rem] border border-line/70 bg-surface p-8 shadow-soft sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">Work with us</p>
            <h2 className="mt-3 text-[clamp(1.8rem,3.5vw,2.8rem)] font-semibold leading-[1] tracking-[-0.045em]">Bring the whole business into one place.</h2>
            <p className="mt-3 max-w-lg text-sm text-muted-foreground">We work with companies that want a calmer operating standard, not another tool to manage.</p>
          </div>
          <a href="mailto:info@jackisa.com" className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#070b14] px-5 text-[11px] font-semibold text-white transition-colors hover:bg-[#111827]">
            info@jackisa.com <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </section>

      <div className="mx-auto flex max-w-7xl justify-center px-5 py-12 sm:px-8">
        <ShareBar path="/company" title="Jackisa Office Company" description="We build the business operating system from Kampala, Uganda." />
      </div>
      <CtaBand eyebrow="The long term" title="A calmer operating standard for growing companies." copy="Start with the books. Build the record. Keep the control." />
    </MarketingShell>
  )
}
