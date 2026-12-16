import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  GraduationCap,
  Landmark,
  ShieldCheck,
  Store,
  Truck,
  Users,
  Wallet,
} from 'lucide-react'
import { MarketingShell } from '@/components/marketing/marketing-shell'
import { AuthRedirect } from '@/components/marketing/auth-redirect'
import { CtaBand } from '@/components/marketing/cta-band'
import { JsonLd } from '@/components/marketing/json-ld'
import { Parallax, Reveal, ScrollStory, Spotlight, type StoryPanel } from '@/components/marketing/motion'
import { PricingPlans } from '@/components/marketing/pricing-plans'
import { ShareBar } from '@/components/marketing/share-bar'
import { breadcrumbSchema, softwareApplicationSchema } from '@/lib/seo'

export const metadata: Metadata = {
  title: { absolute: 'Jackisa Office — The business operating system' },
  description:
    'Jackisa Office is the business operating system: finance, people, commerce, education, operations and control in one calm workspace. Built in Uganda for organisations that intend to last.',
  keywords: ['business operating system', 'business management software Uganda', 'accounting software Uganda', 'payroll software Uganda', 'school management software Uganda', 'ERP Uganda', 'Jackisa Office'],
  alternates: { canonical: '/' },
  openGraph: {
    title: 'Jackisa Office — The business operating system',
    description: 'Finance, people, commerce, education, operations and control. One system that runs the whole organisation.',
    url: 'https://office.jackisa.com',
    siteName: 'Jackisa Office',
    type: 'website',
    locale: 'en_UG',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Jackisa Office — The business operating system' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Jackisa Office — The business operating system',
    description: 'Finance, people, commerce, education, operations and control. One system that runs the whole organisation.',
    images: ['/opengraph-image'],
  },
}

const MODULES = [
  { icon: BookOpen, title: 'Finance', copy: 'Invoices, expenses, VAT and a real double-entry ledger.', href: '/product', image: '/images/marketing/finance-desk.jpg', alt: 'Hands reviewing a calculator and notebook at a finance desk' },
  { icon: Users, title: 'People', copy: 'Payroll, leave, attendance and performance in one record.', href: '/product', image: '/images/marketing/people-team.jpg', alt: 'A team of African professionals collaborating in an office' },
  { icon: Store, title: 'Commerce', copy: 'Orders, commissions and collections in one flow.', href: '/product', image: '/images/marketing/retail-owner.jpg', alt: 'A smiling shop owner at the entrance of a store' },
  { icon: GraduationCap, title: 'Education', copy: 'Students, fees, exams and staff on one academic record.', href: '/solutions', image: '/images/marketing/education-class.jpg', alt: 'A teacher leading a lesson in a classroom' },
  { icon: Wallet, title: 'Treasury', copy: 'Mobile money, bank and cash reconciled against the books.', href: '/product', image: '/images/marketing/mobile-payment.jpg', alt: 'A woman using a mobile phone for a payment' },
  { icon: Truck, title: 'Operations', copy: 'Stock, projects, payouts and exceptions in one view.', href: '/solutions', image: '/images/marketing/logistics-warehouse.jpg', alt: 'A warehouse worker managing stock with a clipboard' },
  { icon: Landmark, title: 'Capital', copy: 'NAV, dividends, liabilities and investor reporting.', href: '/solutions', image: '/images/marketing/property-agent.jpg', alt: 'A property agent standing outside a modern building' },
  { icon: ShieldCheck, title: 'Control', copy: 'Roles, approvals and a complete audit trail by default.', href: '/security', image: '/images/marketing/manufacturing-factory.jpg', alt: 'A worker inspecting bottles on a factory line' },
]

const STORY: StoryPanel[] = [
  {
    eyebrow: '01 · Finance',
    title: 'The books close themselves.',
    body: 'Every invoice, receipt and expense lands in the same ledger. VAT and PAYE are native, not bolted on at month-end.',
    image: '/images/marketing/finance-desk.jpg',
    imageAlt: 'A finance team reviewing a calculator, notebook and documents',
    metric: { value: 'One ledger', label: 'No reconciliation gap' },
  },
  {
    eyebrow: '02 · People',
    title: 'Payroll without the panic.',
    body: 'Staff records, attendance, leave and payroll share the same month, so the run starts from facts.',
    image: '/images/marketing/people-team.jpg',
    imageAlt: 'A team of African professionals working together around a laptop',
    metric: { value: 'One record', label: 'Per person, per month' },
  },
  {
    eyebrow: '03 · Commerce',
    title: 'Sell, invoice, reconcile.',
    body: 'Orders, commissions, stock and collections move through one system instead of four hand-offs.',
    image: '/images/marketing/retail-owner.jpg',
    imageAlt: 'A shop owner welcoming customers at the entrance of a store',
    metric: { value: 'One flow', label: 'From order to cash' },
  },
  {
    eyebrow: '04 · Education',
    title: 'Run the school, not the spreadsheets.',
    body: 'Students, guardians, fees, staff, coursework and results sit on the same academic record.',
    image: '/images/marketing/education-class.jpg',
    imageAlt: 'A teacher and students working through a lesson',
    metric: { value: 'One campus', label: 'Every term, one truth' },
  },
  {
    eyebrow: '05 · Operations',
    title: 'See the work move.',
    body: 'Stock, projects, payouts and exceptions stay visible while the work is happening, not after it.',
    image: '/images/marketing/logistics-warehouse.jpg',
    imageAlt: 'A warehouse worker checking inventory',
    metric: { value: 'Live', label: 'Operating picture' },
  },
  {
    eyebrow: '06 · Control',
    title: 'Control is part of the work.',
    body: 'Roles, maker-checker approvals and a timestamped trail are built into every action.',
    image: '/images/marketing/construction-engineers.jpg',
    imageAlt: 'Two engineers in safety equipment reviewing work',
    metric: { value: 'By default', label: 'Not an afterthought' },
  },
]

const INDUSTRIES = [
  { title: 'Schools & universities', copy: 'Students, fees, exams and staff.', image: '/images/marketing/education-class.jpg', alt: 'A classroom lesson in progress' },
  { title: 'Retail & distribution', copy: 'Orders, stock and collections.', image: '/images/marketing/retail-owner.jpg', alt: 'A shop owner at the entrance of a store' },
  { title: 'Professional services', copy: 'Projects, utilisation and billing.', image: '/images/marketing/entrepreneur-desk.jpg', alt: 'A professional working at a laptop' },
  { title: 'Hospitality', copy: 'Bookings, expenses and people.', image: '/images/marketing/hospitality-reception.jpg', alt: 'A hotel receptionist at the front desk' },
  { title: 'Construction & property', copy: 'Projects, procurement and approvals.', image: '/images/marketing/construction-engineers.jpg', alt: 'Engineers wearing safety equipment' },
  { title: 'Agriculture & logistics', copy: 'Harvest, movement and settlement.', image: '/images/marketing/agriculture-farm.jpg', alt: 'A farmer inspecting crops in a field' },
  { title: 'Healthcare & pharmacy', copy: 'Patients, stock and reconciliation.', image: '/images/marketing/health-clinic.jpg', alt: 'A doctor and nurse reviewing a medical chart' },
  { title: 'NGOs & community', copy: 'Programmes, people and a clean trail.', image: '/images/marketing/community-meeting.jpg', alt: 'A community meeting under a tree' },
]

const MARQUEE = ['Accounting', 'Payroll', 'Treasury', 'Invoicing', 'VAT', 'PAYE', 'Commerce', 'Education', 'Operations', 'Capital', 'Control', 'Uganda']

const PROOF = [
  { value: '01', label: 'System of record', copy: 'One organisation, one ledger, one place to look.' },
  { value: '02', label: 'Built for the work', copy: 'Uganda VAT, PAYE and mobile money are native.' },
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

        <div className="relative mx-auto grid min-h-[calc(100svh-4.5rem)] max-w-7xl items-center gap-14 px-5 py-16 sm:px-8 lg:grid-cols-[1.06fr_0.94fr] lg:py-20">
          <Spotlight className="relative">
            <Reveal>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.05] px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-white/55 backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,.9)]" />
                Business OS · Built in Uganda
              </div>
              <h1 className="mt-6 max-w-4xl text-[clamp(2.8rem,6.4vw,6rem)] font-semibold leading-[0.9] tracking-[-0.07em]">
                Run every part
                <span className="mt-1 block font-editorial italic text-gradient">of the business.</span>
              </h1>
              <p className="mt-7 max-w-xl text-[15px] leading-7 text-white/55">
                Finance, people, commerce, education, operations and control in one calm system. One record from the first invoice to the last approval.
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
            <div className="relative aspect-[4/5] max-h-[42rem] overflow-hidden rounded-[2rem] border border-white/12 shadow-[0_30px_90px_rgba(2,6,23,.45)]">
              <Image src="/images/marketing/hero-team.jpg" alt="A team of professionals meeting in a bright office" fill priority sizes="(min-width: 1024px) 44vw, 100vw" className="object-cover" />
              <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,9,20,.12)_0%,rgba(5,9,20,.05)_35%,rgba(5,9,20,.92)_100%)]" />
              <div className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#050914]/45 px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-white/65 backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Live workspace
              </div>
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/45">One operating picture</p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {[['08', 'functions'], ['01', 'ledger'], ['0', 're-keying']].map(([value, label]) => (
                    <div key={label} className="rounded-2xl border border-white/12 bg-white/[0.07] p-3 backdrop-blur-md">
                      <p className="text-xl font-semibold tracking-tight">{value}</p>
                      <p className="mt-0.5 text-[9px] uppercase tracking-[0.14em] text-white/40">{label}</p>
                    </div>
                  ))}
                </div>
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
        <div className="relative mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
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
            <div className="mt-10 grid gap-3 sm:grid-cols-3">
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
          </Reveal>

          <Reveal delay={120}>
            <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] border border-line/70 shadow-elevated">
              <Image src="/images/marketing/entrepreneur-desk.jpg" alt="A business owner working at a laptop in a modern office" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#050914]/80 via-transparent to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                <p className="max-w-md text-xl font-semibold leading-[1.15] tracking-[-0.03em] text-white">“The truth should not need a meeting to find.”</p>
                <p className="mt-2 text-[10px] uppercase tracking-[0.16em] text-white/45">The case for one record</p>
              </div>
            </div>
          </Reveal>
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
            <p className="mt-5 max-w-xl text-sm leading-7 text-white/45">Scroll through the work. Each chapter is a different team, the same record underneath.</p>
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
                Built as one product, <span className="font-editorial italic text-muted-foreground">not eight.</span>
              </h2>
            </div>
            <Link href="/product" className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-4 text-[11px] font-semibold transition-colors hover:border-line-strong">
              Explore the platform <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </Reveal>

          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {MODULES.map((module, index) => (
              <Reveal key={module.title} delay={index * 45}>
                <Link href={module.href} className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-line/70 bg-surface shadow-soft transition-all duration-500 hover:-translate-y-1 hover:border-primary/20 hover:shadow-elevated">
                  <div className="relative aspect-[16/10] overflow-hidden">
                    <Image src={module.image} alt={module.alt} fill sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050914]/55 to-transparent" />
                    <span className="absolute left-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-[#050914]/45 text-white backdrop-blur-md">
                      <module.icon className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[15px] font-semibold tracking-[-0.02em]">{module.title}</h3>
                      <ArrowUpRight className="h-4 w-4 text-faint transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
                    </div>
                    <p className="mt-2 text-[11px] leading-5 text-muted-foreground">{module.copy}</p>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-surface-2/60 px-5 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto max-w-7xl">
          <Reveal className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">Every kind of business</p>
              <h2 className="mt-4 max-w-2xl text-[clamp(2.2rem,4.5vw,3.8rem)] font-semibold leading-[0.98] tracking-[-0.055em]">
                Built for the work <span className="font-editorial italic text-muted-foreground">you actually do.</span>
              </h2>
            </div>
            <Link href="/solutions" className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface px-4 text-[11px] font-semibold transition-colors hover:border-line-strong">
              See solutions <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </Reveal>

          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {INDUSTRIES.map((industry, index) => (
              <Reveal key={industry.title} delay={index * 45}>
                <Link href="/solutions" className="group relative block aspect-[4/5] overflow-hidden rounded-3xl">
                  <Image src={industry.image} alt={industry.alt} fill sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050914]/90 via-[#050914]/20 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                    <h3 className="text-[14px] font-semibold tracking-[-0.02em]">{industry.title}</h3>
                    <p className="mt-1 text-[10px] leading-5 text-white/55">{industry.copy}</p>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section data-nav-dark className="relative overflow-hidden mesh-ink px-5 py-20 text-white sm:px-8 sm:py-28">
        <Image src="/images/marketing/manufacturing-factory.jpg" alt="" fill sizes="100vw" className="object-cover opacity-20" />
        <div className="pointer-events-none absolute inset-0 bg-[#050914]/75" />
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
              { icon: ShieldCheck, title: 'Role-based access', copy: 'Every screen, action and export respects the role.' },
              { icon: BookOpen, title: 'Maker-checker approvals', copy: 'Money movement requires a second pair of eyes.' },
              { icon: Landmark, title: 'Complete audit trail', copy: 'Who did what, when, and from where. Immutable.' },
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
          <div className="mt-10">
            <PricingPlans />
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-7xl justify-center px-5 pb-16 sm:px-8">
        <ShareBar path="/" title="Jackisa Office — The business operating system" description="Finance, people, commerce, education, operations and control in one calm system." />
      </div>

      <CtaBand title="Bring the whole organisation into one system." copy="Start with the books. Stay for people, commerce, education, payments and the control layer that holds it together." />
    </MarketingShell>
  )
}
