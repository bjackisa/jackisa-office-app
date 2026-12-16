import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowUpRight,
  Banknote,
  BookOpen,
  Check,
  FileCheck2,
  GraduationCap,
  Landmark,
  Layers3,
  ShieldCheck,
  Store,
  Truck,
  Users,
  Wallet,
} from 'lucide-react'
import { MarketingShell } from '@/components/marketing/marketing-shell'
import { PageHero } from '@/components/marketing/page-hero'
import { CtaBand } from '@/components/marketing/cta-band'
import { JsonLd } from '@/components/marketing/json-ld'
import { Reveal } from '@/components/marketing/motion'
import { ShareBar } from '@/components/marketing/share-bar'
import { breadcrumbSchema, marketingMetadata } from '@/lib/seo'

export const metadata: Metadata = marketingMetadata({
  title: 'Product',
  description: 'One operating surface for finance, people, commerce, education, operations and control. See how Jackisa Office replaces the patchwork.',
  path: '/product',
  keywords: ['business operating system product', 'finance software', 'payroll software', 'treasury software Uganda'],
})

const MODULES = [
  { icon: BookOpen, title: 'Finance', copy: 'Invoices, expenses, credit notes, VAT and a real double-entry ledger.', points: ['Invoicing and receipts', 'Expense approvals', 'VAT position'], image: '/images/marketing/finance-desk.jpg', alt: 'A finance desk with a calculator and notebook' },
  { icon: Users, title: 'People', copy: 'Staff records, attendance, leave, payroll and performance in one place.', points: ['Payroll and PAYE', 'Leave and attendance', 'Performance points'], image: '/images/marketing/people-team.jpg', alt: 'A team collaborating around a laptop' },
  { icon: Store, title: 'Commerce', copy: 'Orders, commissions, stock and collections connected to the ledger.', points: ['Sales orders', 'Commissions', 'Collections'], image: '/images/marketing/retail-owner.jpg', alt: 'A shop owner at the entrance of a store' },
  { icon: GraduationCap, title: 'Education', copy: 'Students, guardians, fees, coursework, exams and staff in one record.', points: ['Student records', 'Fees and collections', 'Exams and grades'], image: '/images/marketing/education-class.jpg', alt: 'A teacher leading a classroom lesson' },
  { icon: Wallet, title: 'Treasury', copy: 'Collections, payouts, bank activity and reconciliation against the ledger.', points: ['Mobile money', 'Bank and cash', 'Exception handling'], image: '/images/marketing/mobile-payment.jpg', alt: 'A woman using a mobile phone' },
  { icon: Truck, title: 'Operations', copy: 'Stock, projects, procurement, payouts and exceptions in one view.', points: ['Stock and projects', 'Procurement', 'Exception queue'], image: '/images/marketing/logistics-warehouse.jpg', alt: 'A warehouse worker checking inventory' },
  { icon: Landmark, title: 'Capital', copy: 'Unit trusts, NAV, dividends, liabilities and investor reporting.', points: ['Unit trusts', 'NAV and dividends', 'Investor reports'], image: '/images/marketing/property-agent.jpg', alt: 'A property agent outside a modern building' },
  { icon: ShieldCheck, title: 'Control', copy: 'Roles, approvals, segregation of duties and a complete audit trail.', points: ['Role-based access', 'Maker-checker', 'Audit trail'], image: '/images/marketing/manufacturing-factory.jpg', alt: 'A worker inspecting a factory production line' },
]

const DAY = [
  { time: '08:00', title: 'The operating picture', copy: 'Collections, balances and exceptions are already reconciled. The team starts from facts.' },
  { time: '12:30', title: 'The work moves', copy: 'An invoice is issued, an expense is approved, a payout is requested. Each action hits the same ledger.' },
  { time: '18:00', title: 'The close is quiet', copy: 'Payroll, VAT and receivables are current. Month-end is a review, not a rescue.' },
]

const COMPARE = [
  ['One ledger', 'Six exports and a reconciliation spreadsheet'],
  ['One staff record', 'HR file, payroll sheet and attendance book'],
  ['One approval trail', 'Email threads and screenshots'],
  ['One operating picture', 'A monthly meeting to find out what happened'],
]

export default function ProductPage() {
  return (
    <MarketingShell theme="auto">
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Product', path: '/product' }])} />
      <PageHero
        eyebrow="The platform"
        title={<>One surface. <span className="font-editorial italic text-white/50">Every function.</span></>}
        description="Jackisa Office is built as one product, not a bundle of tools. Finance, people, commerce, education, operations, capital and control share the same records, the same rules and the same truth."
        primary={{ label: 'Start free trial', href: '/auth/register' }}
        secondary={{ label: 'See pricing', href: '/pricing' }}
        meta={<><span>Finance</span><span>People</span><span>Commerce</span><span>Education</span><span>Operations</span><span>Control</span></>}
      />

      <section className="relative -mt-10 px-5 sm:px-8">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 md:grid-cols-4">
          {[
            ['/images/marketing/people-team.jpg', 'A team working together'],
            ['/images/marketing/education-class.jpg', 'A classroom lesson'],
            ['/images/marketing/logistics-warehouse.jpg', 'A warehouse team'],
            ['/images/marketing/hospitality-reception.jpg', 'A hotel reception'],
          ].map(([src, alt], index) => (
            <Reveal key={src} delay={index * 60}>
              <div className={`relative overflow-hidden rounded-3xl border border-line/70 shadow-soft ${index === 0 ? 'aspect-[4/5]' : 'aspect-[4/5] md:mt-10'}`}>
                <Image src={src} alt={alt} fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050914]/45 to-transparent" />
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="relative overflow-hidden px-5 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto max-w-7xl">
          <Reveal>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">The operating surface</p>
            <h2 className="mt-4 max-w-2xl text-[clamp(2.2rem,4.5vw,3.8rem)] font-semibold leading-[0.98] tracking-[-0.055em]">Every function. <span className="font-editorial italic text-muted-foreground">One record.</span></h2>
          </Reveal>
          <div className="mt-10 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((module, index) => (
              <Reveal key={module.title} delay={index * 60}>
                <div className="group flex h-full flex-col overflow-hidden rounded-3xl border border-line/70 bg-surface shadow-soft transition-all duration-500 hover:-translate-y-1 hover:border-primary/20 hover:shadow-elevated">
                  <div className="relative aspect-[16/9] overflow-hidden">
                    <Image src={module.image} alt={module.alt} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050914]/55 to-transparent" />
                    <span className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#050914]/45 text-white backdrop-blur-md"><module.icon className="h-4.5 w-4.5" /></span>
                    <span className="absolute right-4 top-4 font-mono text-[9px] text-white/55">0{index + 1}</span>
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <h3 className="text-lg font-semibold tracking-[-0.02em]">{module.title}</h3>
                    <p className="mt-2 text-[12px] leading-6 text-muted-foreground">{module.copy}</p>
                    <ul className="mt-5 space-y-2 border-t border-line/70 pt-4">
                      {module.points.map((point) => (
                        <li key={point} className="flex items-center gap-2 text-[11px] text-muted-foreground"><Check className="h-3 w-3 text-success" /> {point}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section data-nav-dark className="relative overflow-hidden mesh-ink px-5 py-20 text-white sm:px-8 sm:py-28">
        <Image src="/images/marketing/logistics-warehouse.jpg" alt="" fill sizes="100vw" className="object-cover opacity-20" />
        <div className="pointer-events-none absolute inset-0 bg-[#050914]/75" />
        <div className="pointer-events-none absolute inset-0 hero-grid opacity-40" />
        <div className="relative mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <Reveal>
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-blue-300/80">A day in the system</p>
            <h2 className="mt-4 max-w-lg text-[clamp(2.3rem,4.8vw,4.2rem)] font-semibold leading-[0.98] tracking-[-0.055em]">The work moves. <span className="font-editorial italic text-white/50">The system keeps up.</span></h2>
            <p className="mt-5 max-w-md text-sm leading-7 text-white/45">Not a monthly export. The operating picture changes as the company does.</p>
          </Reveal>
          <div className="space-y-3">
            {DAY.map((item, index) => (
              <Reveal key={item.time} delay={index * 90}>
                <div className="glass-panel grid gap-4 rounded-3xl p-5 sm:grid-cols-[5rem_1fr]">
                  <p className="font-mono text-[11px] text-blue-300/80">{item.time}</p>
                  <div>
                    <p className="text-[14px] font-semibold">{item.title}</p>
                    <p className="mt-1 text-[12px] leading-6 text-white/45">{item.copy}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <Reveal>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">The difference</p>
            <h2 className="mt-4 text-[clamp(2.2rem,4.5vw,3.8rem)] font-semibold leading-[0.98] tracking-[-0.055em]">Patchwork or <span className="font-editorial italic text-muted-foreground">system.</span></h2>
            <p className="mt-5 max-w-md text-sm leading-7 text-muted-foreground">The tools are not the problem. The gaps between them are. Jackisa Office removes the gaps.</p>
          </Reveal>
          <Reveal delay={100}>
            <div className="overflow-hidden rounded-3xl border border-line/70 bg-surface shadow-soft">
              <div className="grid grid-cols-2 border-b border-line/70 bg-surface-2/70 px-5 py-3 text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                <span>Jackisa Office</span>
                <span>The patchwork</span>
              </div>
              {COMPARE.map(([good, bad]) => (
                <div key={good} className="grid grid-cols-2 gap-4 border-b border-line/60 px-5 py-4 last:border-b-0">
                  <p className="flex items-start gap-2 text-[12px] font-medium"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" /> {good}</p>
                  <p className="text-[11px] leading-5 text-muted-foreground">{bad}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section className="bg-surface-2/60 px-5 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-3">
          {[
            { icon: FileCheck2, title: 'VAT native', copy: 'Taxable amounts, VAT and credit notes are part of the invoice, not a separate calculation.' },
            { icon: Banknote, title: 'PAYE native', copy: 'Payroll deductions and statutory lines are part of the run, not a year-end surprise.' },
            { icon: Layers3, title: 'Audit native', copy: 'Every record carries its history. The trail is the product, not an export.' },
          ].map((item, index) => (
            <Reveal key={item.title} delay={index * 90}>
              <div className="flex h-full flex-col rounded-3xl border border-line/70 bg-surface p-6 shadow-soft">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/[0.07] text-primary"><item.icon className="h-5 w-5" /></span>
                <h3 className="mt-6 text-[15px] font-semibold">{item.title}</h3>
                <p className="mt-2 text-[12px] leading-6 text-muted-foreground">{item.copy}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <div className="mx-auto flex max-w-7xl justify-center px-5 py-12 sm:px-8">
        <ShareBar path="/product" title="Jackisa Office Product" description="One operating surface for finance, people, commerce, education, operations and control." />
      </div>
      <CtaBand eyebrow="See it for yourself" title="Put the whole company on one surface." copy="Start with the books. Add people, treasury and control when the business is ready." />
    </MarketingShell>
  )
}
