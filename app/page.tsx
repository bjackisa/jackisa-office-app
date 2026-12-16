import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Check,
  FileCheck2,
  Landmark,
  LockKeyhole,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react'
import { MarketingShell } from '@/components/marketing/marketing-shell'
import { AuthRedirect } from '@/components/marketing/auth-redirect'
import { CtaBand } from '@/components/marketing/cta-band'
import { JsonLd } from '@/components/marketing/json-ld'
import { Parallax, Reveal, ScrollStory, Spotlight, type StoryPanel } from '@/components/marketing/motion'
import { ShareBar } from '@/components/marketing/share-bar'
import { PLANS } from '@/lib/marketing/plans'
import { formatMoney } from '@/lib/format'
import { breadcrumbSchema, softwareApplicationSchema } from '@/lib/seo'

export const metadata: Metadata = {
  title: { absolute: 'Jackisa Office — The business operating system' },
  description:
    'Jackisa Office is the business operating system: accounting, payroll, payments, sales and control in one calm workspace. Built in Uganda for companies that intend to last.',
  keywords: ['business operating system', 'business management software Uganda', 'accounting software Uganda', 'payroll software Uganda', 'ERP Uganda', 'Jackisa Office'],
  alternates: { canonical: '/' },
  openGraph: {
    title: 'Jackisa Office — The business operating system',
    description: 'Accounting, people, payments and control. One system that runs the whole company.',
    url: 'https://office.jackisa.com',
    siteName: 'Jackisa Office',
    type: 'website',
    locale: 'en_UG',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Jackisa Office — The business operating system' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Jackisa Office — The business operating system',
    description: 'Accounting, people, payments and control. One system that runs the whole company.',
    images: ['/opengraph-image'],
  },
}

const MODULES = [
  { icon: BookOpen, title: 'Ledger', copy: 'Invoices, expenses, VAT and a real double-entry book underneath.', href: '/product' },
  { icon: Users, title: 'People', copy: 'Payroll, PAYE, leave, attendance and performance in one record.', href: '/product' },
  { icon: Wallet, title: 'Treasury', copy: 'Mobile money, bank and cash reconciled against the same books.', href: '/product' },
  { icon: BarChart3, title: 'Revenue', copy: 'Sales, commissions, affiliates and pipeline without a second system.', href: '/product' },
  { icon: Landmark, title: 'Capital', copy: 'Unit trusts, NAV, dividends and investor reporting for funds.', href: '/solutions' },
  { icon: ShieldCheck, title: 'Control', copy: 'Roles, approvals, segregation of duties and a complete audit trail.', href: '/security' },
]

const STORY: StoryPanel[] = [
  {
    eyebrow: '01 · Finance',
    title: 'The books close themselves.',
    body: 'Every invoice, receipt and expense lands in the same ledger. VAT and PAYE are native, not bolted on at the end of the month.',
    points: ['Double-entry ledger with a clean audit trail', 'Invoices, credit notes and receipts in one flow', 'VAT and PAYE positions you can trust'],
    metric: { value: 'One ledger', label: 'No reconciliation gap' },
  },
  {
    eyebrow: '02 · People',
    title: 'Payroll without the panic.',
    body: 'Staff records, attendance, leave and payroll live together. The month-end run starts from facts, not a spreadsheet chase.',
    points: ['Payroll from the same account that holds the cash', 'PAYE, deductions and payslips in one run', 'Leave, attendance and performance attached to the person'],
    metric: { value: 'One record', label: 'Per person, per month' },
  },
  {
    eyebrow: '03 · Treasury',
    title: 'Every shilling accounted for.',
    body: 'Collections, payouts and bank activity reconcile to the ledger. You see the operating picture while it is happening.',
    points: ['Mobile money and bank collections in one view', 'Payouts that require a destination and an approval', 'Exceptions surfaced before they become losses'],
    metric: { value: 'Live', label: 'Operating picture' },
  },
  {
    eyebrow: '04 · Control',
    title: 'The work behind the work.',
    body: 'Permissions, maker-checker approvals and immutable history are part of the product. Control is not a settings page you hope nobody visits.',
    points: ['Role-based access on every screen and action', 'Maker-checker on money movement', 'A timestamped trail for every decision'],
    metric: { value: 'By default', label: 'Not an afterthought' },
  },
]

const MARQUEE = ['Accounting', 'Payroll', 'Treasury', 'Invoicing', 'VAT', 'PAYE', 'People', 'Sales', 'Capital', 'Control', 'Uganda']

const PROOF = [
  { value: '01', label: 'System of record', copy: 'One company, one ledger, one place to look.' },
  { value: '02', label: 'Built for the work', copy: 'Uganda VAT and PAYE are native, not add-ons.' },
  { value: '03', label: 'Control first', copy: 'Roles, approvals and audit are part of the product.' },
]

export default function HomePage() {
  return (
    <MarketingShell theme="auto">
      <AuthRedirect />
      <JsonLd data={[softwareApplicationSchema, breadcrumbSchema([{ name: 'Home', path: '/' }])]} />

      <section data-nav-dark className="relative isolate overflow-hidden mesh-ink grain text-white">
        <div className="pointer-events-none absolute inset-0 hero-grid opacity-80" />
        <Parallax speed={0.2} className="pointer-events-none absolute -left-40 top-24 h-[34rem] w-[34rem] rounded-full bg-blue-600/20 blur-[130px]" />
        <Parallax speed={-0.12} className="pointer-events-none absolute -right-24 top-0 h-[28rem] w-[28rem] rounded-full bg-emerald-400/10 blur-[110px]" />

        <div className="relative mx-auto grid min-h-[calc(100svh-4.5rem)] max-w-7xl items-center gap-16 px-5 py-16 sm:px-8 lg:grid-cols-[1.08fr_0.92fr] lg:py-24">
          <Spotlight className="relative">
            <Reveal>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.05] px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-white/55 backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,.9)]" />
                Jackisa Office · Business OS
              </div>
              <h1 className="mt-6 max-w-3xl text-[clamp(3.2rem,8.2vw,7.4rem)] font-semibold leading-[0.88] tracking-[-0.07em]">
                The business
                <span className="mt-1 block font-editorial italic text-gradient">operating system.</span>
              </h1>
              <p className="mt-7 max-w-xl text-[15px] leading-7 text-white/52">
                Accounting, people, payments and control in one calm system. Not another dashboard. The system the company actually runs on.
              </p>
              <div className="mt-8 flex flex-col gap-2.5 sm:flex-row">
                <Link href="/auth/register" className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-6 text-[12px] font-semibold text-[#070b14] transition-all duration-300 hover:bg-blue-100">
                  Start free trial <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
                <Link href="/product" className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/15 px-6 text-[12px] font-medium text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white">
                  See the system <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[10px] uppercase tracking-[0.14em] text-white/35">
                <span className="flex items-center gap-1.5"><Check className="h-3 w-3 text-emerald-400" /> 14-day trial</span>
                <span className="flex items-center gap-1.5"><Check className="h-3 w-3 text-emerald-400" /> No card required</span>
                <span className="flex items-center gap-1.5"><Check className="h-3 w-3 text-emerald-400" /> VAT &amp; PAYE native</span>
              </div>
            </Reveal>
          </Spotlight>

          <Reveal delay={120} className="relative hidden lg:block">
            <div className="relative mx-auto aspect-square w-full max-w-[34rem]">
              <div className="absolute inset-[2%] rounded-full border border-white/10" />
              <div className="animate-orbit absolute inset-[2%] rounded-full border border-dashed border-white/10" />
              <div className="animate-orbit-reverse absolute inset-[13%] rounded-full border border-white/10" />
              <div className="absolute inset-[24%] rounded-full border border-white/10" />
              <div className="animate-pulse-ring absolute inset-[27%] rounded-full bg-blue-500/15 blur-3xl" />
              <div className="glass-panel absolute inset-[30%] flex flex-col items-center justify-center rounded-full text-center">
                <span className="text-[8px] font-semibold uppercase tracking-[0.32em] text-white/35">Jackisa</span>
                <span className="font-editorial text-[5.2rem] italic leading-none text-gradient">OS</span>
                <span className="text-[8px] font-semibold uppercase tracking-[0.22em] text-white/30">One company</span>
              </div>

              <div className="glass-panel animate-float-soft absolute left-0 top-[16%] w-40 rounded-2xl p-3.5" style={{ animationDelay: '-1.4s' }}>
                <div className="flex items-center gap-2"><BookOpen className="h-3.5 w-3.5 text-blue-300" /><span className="text-[9px] uppercase tracking-[0.16em] text-white/40">Ledger</span></div>
                <p className="mt-2 font-mono text-[13px] text-white">Balanced</p>
              </div>
              <div className="glass-panel animate-float-soft absolute right-0 top-[28%] w-44 rounded-2xl p-3.5" style={{ animationDelay: '-3.2s' }}>
                <div className="flex items-center gap-2"><Users className="h-3.5 w-3.5 text-emerald-300" /><span className="text-[9px] uppercase tracking-[0.16em] text-white/40">People</span></div>
                <p className="mt-2 font-mono text-[13px] text-white">Payroll ready</p>
              </div>
              <div className="glass-panel animate-float-soft absolute bottom-[18%] left-[8%] w-44 rounded-2xl p-3.5" style={{ animationDelay: '-2.1s' }}>
                <div className="flex items-center gap-2"><Wallet className="h-3.5 w-3.5 text-cyan-300" /><span className="text-[9px] uppercase tracking-[0.16em] text-white/40">Treasury</span></div>
                <p className="mt-2 font-mono text-[13px] text-white">Reconciled</p>
              </div>
              <div className="glass-panel animate-float-soft absolute bottom-[10%] right-[2%] w-40 rounded-2xl p-3.5" style={{ animationDelay: '-4.4s' }}>
                <div className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-amber-300" /><span className="text-[9px] uppercase tracking-[0.16em] text-white/40">Control</span></div>
                <p className="mt-2 font-mono text-[13px] text-white">Approved</p>
              </div>
            </div>
          </Reveal>
        </div>

        <div className="relative border-y border-white/10 py-4">
          <div className="marquee overflow-hidden">
            <div className="marquee-track flex gap-10 text-[9px] font-semibold uppercase tracking-[0.28em] text-white/25">
              {[...MARQUEE, ...MARQUEE].map((item, index) => (
                <span key={`${item}-${index}`} className="flex items-center gap-10 whitespace-nowrap">
                  {item} <span className="h-1 w-1 rounded-full bg-white/20" />
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mesh-light relative overflow-hidden px-5 py-20 sm:px-8 sm:py-28">
        <div className="pointer-events-none absolute inset-0 hero-grid-dark opacity-60" />
        <div className="relative mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
          <Reveal>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">The problem</p>
            <h2 className="mt-4 max-w-xl text-[clamp(2.4rem,5vw,4.4rem)] font-semibold leading-[0.98] tracking-[-0.055em]">
              The business is one thing.
              <span className="mt-1 block font-editorial italic text-muted-foreground">The tools are not.</span>
            </h2>
            <p className="mt-6 max-w-md text-sm leading-7 text-muted-foreground">
              A spreadsheet for the books. Another for payroll. A folder for approvals. A chat for the rest. The company runs, but the truth is scattered.
            </p>
            <Link href="/product" className="mt-7 inline-flex items-center gap-2 text-[12px] font-semibold text-primary link-underline">
              See how the system fits together <ArrowUpRight className="h-4 w-4" />
            </Link>
          </Reveal>

          <div className="grid gap-3 sm:grid-cols-3">
            {PROOF.map((item, index) => (
              <Reveal key={item.label} delay={index * 90}>
                <div className="glass-panel-light h-full rounded-3xl p-5">
                  <p className="font-mono text-[10px] text-primary">{item.value}</p>
                  <p className="mt-6 text-[13px] font-semibold tracking-tight">{item.label}</p>
                  <p className="mt-2 text-[11px] leading-5 text-muted-foreground">{item.copy}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section data-nav-dark className="relative mesh-ink text-white">
        <div className="pointer-events-none absolute inset-0 hero-grid opacity-50" />
        <div className="relative mx-auto max-w-7xl px-5 pb-10 pt-20 sm:px-8 sm:pt-24">
          <Reveal>
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-blue-300/80">The operating surface</p>
            <h2 className="mt-4 max-w-3xl text-[clamp(2.4rem,5vw,4.4rem)] font-semibold leading-[0.98] tracking-[-0.055em]">
              One system. <span className="font-editorial italic text-white/50">Every function.</span>
            </h2>
          </Reveal>
        </div>
        <ScrollStory panels={STORY} />
      </section>

      <section className="relative overflow-hidden px-5 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto max-w-7xl">
          <Reveal className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">The surface</p>
              <h2 className="mt-4 max-w-2xl text-[clamp(2.2rem,4.5vw,3.8rem)] font-semibold leading-[0.98] tracking-[-0.055em]">
                Built as one product, <span className="font-editorial italic text-muted-foreground">not six.</span>
              </h2>
            </div>
            <Link href="/product" className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-4 text-[11px] font-semibold transition-colors hover:border-line-strong">
              Explore the platform <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </Reveal>

          <div className="mt-10 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((module, index) => (
              <Reveal key={module.title} delay={index * 60}>
                <Link href={module.href} className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-line/70 bg-surface p-6 shadow-soft transition-all duration-500 hover:-translate-y-1 hover:border-primary/20 hover:shadow-elevated">
                  <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-primary/[0.06] blur-2xl transition-opacity duration-500 group-hover:opacity-100" />
                  <div className="relative flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-foreground/[0.04] text-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                      <module.icon className="h-5 w-5" />
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-faint transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
                  </div>
                  <h3 className="relative mt-8 text-lg font-semibold tracking-[-0.02em]">{module.title}</h3>
                  <p className="relative mt-2 text-[12px] leading-6 text-muted-foreground">{module.copy}</p>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section data-nav-dark className="relative overflow-hidden mesh-ink px-5 py-20 text-white sm:px-8 sm:py-28">
        <div className="pointer-events-none absolute inset-0 hero-grid opacity-40" />
        <div className="relative mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <Reveal>
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-emerald-300/80">Control</p>
            <h2 className="mt-4 max-w-lg text-[clamp(2.3rem,4.8vw,4.2rem)] font-semibold leading-[0.98] tracking-[-0.055em]">
              The work behind <span className="font-editorial italic text-white/50">the work.</span>
            </h2>
            <p className="mt-5 max-w-md text-sm leading-7 text-white/45">
              Permissions, approvals and a clean audit trail are not a settings page. They are the product.
            </p>
            <Link href="/security" className="mt-7 inline-flex items-center gap-2 text-[12px] font-semibold text-white link-underline">
              Read the security model <ArrowUpRight className="h-4 w-4" />
            </Link>
          </Reveal>

          <div className="space-y-3">
            {[
              { icon: LockKeyhole, title: 'Role-based access', copy: 'Every screen, action and export respects the role.' },
              { icon: FileCheck2, title: 'Maker-checker approvals', copy: 'Money movement requires a second pair of eyes.' },
              { icon: ShieldCheck, title: 'Complete audit trail', copy: 'Who did what, when, and from where. Immutable.' },
            ].map((item, index) => (
              <Reveal key={item.title} delay={index * 90}>
                <div className="glass-panel flex gap-4 rounded-3xl p-5 transition-transform duration-500 hover:translate-x-1">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-blue-200"><item.icon className="h-5 w-5" /></span>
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

      <section className="relative overflow-hidden bg-surface-2/60 px-5 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-3">
          {[
            { value: 'One', label: 'system of record', copy: 'Finance, people and payments read from the same source.' },
            { value: 'Zero', label: 'reconciliation gaps', copy: 'Collections and expenses post to the same ledger.' },
            { value: '24/7', label: 'operating picture', copy: 'The company stays visible while the work happens.' },
          ].map((stat, index) => (
            <Reveal key={stat.label} delay={index * 100}>
              <div className="border-l border-line pl-6">
                <p className="font-editorial text-[clamp(3.2rem,7vw,5.8rem)] italic leading-none tracking-[-0.04em] text-gradient-blue">{stat.value}</p>
                <p className="mt-3 text-[13px] font-semibold uppercase tracking-[0.16em]">{stat.label}</p>
                <p className="mt-2 max-w-xs text-[12px] leading-6 text-muted-foreground">{stat.copy}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="px-5 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto max-w-7xl">
          <Reveal className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">Pricing</p>
              <h2 className="mt-4 text-[clamp(2.2rem,4.5vw,3.8rem)] font-semibold leading-[0.98] tracking-[-0.055em]">Start where the business is.</h2>
              <p className="mt-3 text-sm text-muted-foreground">Monthly or annual. Upgrade when the work grows.</p>
            </div>
            <Link href="/pricing" className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-4 text-[11px] font-semibold transition-colors hover:border-line-strong">
              Compare plans <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </Reveal>

          <div className="mt-10 grid gap-3 lg:grid-cols-3">
            {PLANS.map((plan, index) => (
              <Reveal key={plan.name} delay={index * 80}>
                <div className={`relative flex h-full flex-col rounded-3xl border p-6 ${plan.featured ? 'border-primary/25 bg-[#070b14] text-white shadow-float' : 'border-line/70 bg-surface shadow-soft'}`}>
                  {plan.featured ? <span className="absolute right-5 top-5 rounded-full bg-white/10 px-2.5 py-1 text-[8px] font-semibold uppercase tracking-[0.18em] text-white/60">Most chosen</span> : null}
                  <p className={`text-[10px] font-semibold uppercase tracking-[0.18em] ${plan.featured ? 'text-white/40' : 'text-muted-foreground'}`}>{plan.name}</p>
                  <p className={`mt-5 text-3xl font-semibold tracking-[-0.04em] ${plan.featured ? 'text-white' : 'text-foreground'}`}>{formatMoney(plan.monthly, 'UGX')}<span className={`ml-1 text-[10px] font-medium ${plan.featured ? 'text-white/35' : 'text-muted-foreground'}`}>/mo</span></p>
                  <p className={`mt-2 text-[11px] ${plan.featured ? 'text-white/45' : 'text-muted-foreground'}`}>{plan.copy}</p>
                  <ul className={`mt-6 flex-1 space-y-2.5 border-t pt-5 ${plan.featured ? 'border-white/10' : 'border-line/70'}`}>
                    {plan.features.map((feature) => (
                      <li key={feature} className={`flex items-start gap-2 text-[11px] leading-5 ${plan.featured ? 'text-white/60' : 'text-muted-foreground'}`}>
                        <Check className={`mt-0.5 h-3 w-3 shrink-0 ${plan.featured ? 'text-emerald-400' : 'text-success'}`} /> {feature}
                      </li>
                    ))}
                  </ul>
                  <Link href={`/auth/register?plan=${plan.code}`} className={`mt-6 inline-flex h-10 items-center justify-center rounded-full text-[11px] font-semibold transition-colors ${plan.featured ? 'bg-white text-[#070b14] hover:bg-blue-100' : 'border border-line hover:border-line-strong'}`}>
                    Start free trial
                  </Link>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-7xl justify-center px-5 pb-16 sm:px-8">
        <ShareBar path="/" title="Jackisa Office — The business operating system" description="Accounting, people, payments and control in one calm system." />
      </div>

      <CtaBand />
    </MarketingShell>
  )
}
