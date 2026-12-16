'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { CashFlowChart } from '@/components/product/charts'
import { formatMoney } from '@/lib/format'
import {
  ArrowRight,
  Banknote,
  BarChart3,
  BookOpen,
  Check,
  ChevronRight,
  CreditCard,
  FileCheck,
  GraduationCap,
  Landmark,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react'

const LOGO = 'https://res.cloudinary.com/dsijcu1om/image/upload/v1772089694/2_en3tei.png'

const FEATURES = [
  { icon: FileCheck, title: 'Accounting', copy: 'Invoices, expenses, VAT and a real ledger.', href: '/auth/register' },
  { icon: Users, title: 'People', copy: 'Payroll, PAYE, leave and performance.', href: '/auth/register' },
  { icon: CreditCard, title: 'Payments', copy: 'Mobile money, bank and cash in one view.', href: '/auth/register' },
  { icon: GraduationCap, title: 'Education', copy: 'Students, coursework, exams and grades.', href: '/auth/register' },
  { icon: Landmark, title: 'Investments', copy: 'Unit trusts, NAV, dividends and reports.', href: '/auth/register' },
  { icon: ShieldCheck, title: 'Compliance', copy: 'URA-ready records, roles and audit trails.', href: '/auth/register' },
]

const CONTROL = [
  { icon: LockKeyhole, title: 'Role-based access', copy: 'Every screen and action respects the role.' },
  { icon: FileCheck, title: 'Approvals that leave a trail', copy: 'Maker, checker and a timestamp for every decision.' },
  { icon: BarChart3, title: 'Numbers you can trust', copy: 'One source of truth across finance and people.' },
]

const PLANS = [
  {
    name: 'Starter',
    code: 'basic_1m',
    annualCode: 'basic_12m',
    monthly: 25000,
    annual: 264000,
    copy: 'Get organised and in control.',
    features: ['Invoicing and expenses', 'Real ledger bookkeeping', 'Staff records and attendance', 'PAYE and VAT tracking', 'Mobile money collections'],
  },
  {
    name: 'Growth',
    code: 'pro_1m',
    annualCode: 'pro_12m',
    monthly: 75000,
    annual: 792000,
    copy: 'Run the whole business.',
    featured: true,
    features: ['Everything in Starter', 'Payroll paid from your account', 'Performance and HR points', 'Sales, commissions and affiliates', 'School and education module'],
  },
  {
    name: 'Enterprise',
    code: 'platinum_1m',
    annualCode: 'platinum_12m',
    monthly: 150000,
    annual: 1584000,
    copy: 'For funds, groups and scale.',
    features: ['Everything in Growth', 'Unit trusts, NAV and dividends', 'Income tax evaluator', 'KYC and gold verification', 'API access and integrations'],
  },
]

export default function HomePage() {
  const router = useRouter()
  const [annual, setAnnual] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) router.push('/app')
    })
  }, [router])

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b border-line/70 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[hsl(222_40%_8%)] p-1.5 ring-1 ring-white/10">
              <img src={LOGO} alt="" className="h-full w-full object-contain" />
            </span>
            <span className="text-[15px] font-semibold tracking-tight">Jackisa Office</span>
          </Link>
          <nav className="hidden items-center gap-7 md:flex" aria-label="Main">
            <Link href="#product" className="text-[13px] text-muted-foreground transition-colors hover:text-foreground">Product</Link>
            <Link href="#control" className="text-[13px] text-muted-foreground transition-colors hover:text-foreground">Control</Link>
            <Link href="#pricing" className="text-[13px] text-muted-foreground transition-colors hover:text-foreground">Pricing</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/auth/login" className="hidden rounded-lg px-3 py-2 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:block">Sign in</Link>
            <Button asChild size="sm" className="h-9">
              <Link href="/auth/register">Start free <ArrowRight className="ml-1.5 h-3.5 w-3.5" /></Link>
            </Button>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden border-b border-line/60">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,hsl(var(--primary)/0.06),transparent_55%)]" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-[1.02fr_1fr] lg:gap-10 lg:px-8 lg:pb-24 lg:pt-20">
          <div>
            <Badge variant="secondary" className="gap-1.5 border-line bg-surface px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              <Sparkles className="h-3 w-3 text-primary" /> Business operations platform
            </Badge>
            <h1 className="mt-5 max-w-xl text-[2.6rem] font-semibold leading-[1.04] tracking-[-0.045em] sm:text-6xl">
              Run the whole business.
              <span className="mt-1 block text-muted-foreground">Not just the books.</span>
            </h1>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
              Accounting, payroll, payments and compliance in one calm workspace. Built for teams that would rather move the business forward.
            </p>
            <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
              <Button asChild size="lg" className="h-11">
                <Link href="/auth/register">Start free trial <ArrowRight className="ml-2 h-4 w-4" /></Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-11">
                <Link href="#product">See the workspace</Link>
              </Button>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1.5"><Check className="h-3 w-3 text-success" /> 14-day trial</span>
              <span className="flex items-center gap-1.5"><Check className="h-3 w-3 text-success" /> No card required</span>
              <span className="flex items-center gap-1.5"><Check className="h-3 w-3 text-success" /> Uganda VAT &amp; PAYE ready</span>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 rounded-[2rem] bg-[radial-gradient(ellipse_at_center,hsl(var(--primary)/0.10),transparent_70%)] blur-2xl" />
            <div className="relative overflow-hidden rounded-2xl border border-line bg-surface shadow-3">
              <div className="flex items-center justify-between border-b border-line bg-surface-2 px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-danger/60" />
                  <span className="h-2 w-2 rounded-full bg-warning/60" />
                  <span className="h-2 w-2 rounded-full bg-success/60" />
                  <span className="ml-2 text-[10px] font-medium text-muted-foreground">Workspace overview</span>
                </div>
                <span className="rounded-full border border-success/15 bg-success-soft px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-success">Live</span>
              </div>
              <div className="p-4">
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Collected', value: 48200000, tone: 'text-foreground' },
                    { label: 'Outstanding', value: 12600000, tone: 'text-warning' },
                    { label: 'Runway', value: null, text: '8.4 mo', tone: 'text-success' },
                  ].map((metric) => (
                    <div key={metric.label} className="rounded-lg border border-line bg-surface-2 px-2.5 py-2">
                      <p className="text-[9px] uppercase tracking-[0.08em] text-muted-foreground">{metric.label}</p>
                      <p className={`mt-1 truncate text-[13px] font-semibold tabular-nums ${metric.tone}`}>{metric.text || formatMoney(metric.value, 'UGX', true)}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 rounded-lg border border-line p-2">
                  <div className="flex items-center justify-between px-1 pb-1">
                    <p className="text-[10px] font-medium text-muted-foreground">Cash flow</p>
                    <p className="text-[9px] text-faint">Last 6 months</p>
                  </div>
                  <CashFlowChart
                    height={148}
                    data={[
                      { label: 'Jul', collected: 24, spent: 18 },
                      { label: 'Aug', collected: 31, spent: 21 },
                      { label: 'Sep', collected: 28, spent: 25 },
                      { label: 'Oct', collected: 39, spent: 24 },
                      { label: 'Nov', collected: 42, spent: 29 },
                      { label: 'Dec', collected: 48, spent: 31 },
                    ]}
                  />
                </div>
                <div className="mt-3 space-y-1.5">
                  {[
                    { name: 'Invoice INV-1042', meta: 'Acme Ltd', amount: 4200000, status: 'Paid', tone: 'text-success' },
                    { name: 'Payroll · November', meta: '18 employees', amount: 28600000, status: 'Approved', tone: 'text-info' },
                    { name: 'VAT return', meta: 'Due in 6 days', amount: 3180000, status: 'Pending', tone: 'text-warning' },
                  ].map((row) => (
                    <div key={row.name} className="flex items-center justify-between rounded-lg border border-line/70 px-2.5 py-2">
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-medium">{row.name}</p>
                        <p className="truncate text-[9px] text-muted-foreground">{row.meta}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="font-mono text-[10px] tabular-nums text-muted-foreground">{formatMoney(row.amount, 'UGX', true)}</span>
                        <span className={`text-[9px] font-medium ${row.tone}`}>{row.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="product" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">Platform</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">One workspace. Every department.</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Replace the spreadsheet chain with a single, calm operating system.</p>
        </div>

        <div className="mt-10 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <Link key={feature.title} href={feature.href} className="group rounded-xl border border-line bg-surface p-5 transition-colors hover:border-line-strong hover:bg-surface-2">
              <div className="flex items-start justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                  <feature.icon className="h-4 w-4" />
                </div>
                <ArrowRight className="mt-1 h-3.5 w-3.5 text-faint transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
              </div>
              <h3 className="mt-4 text-[14px] font-semibold tracking-tight">{feature.title}</h3>
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{feature.copy}</p>
            </Link>
          ))}
        </div>
      </section>

      <section id="control" className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl bg-[hsl(222_40%_8%)] text-white">
          <div className="grid gap-10 p-8 lg:grid-cols-[0.9fr_1.1fr] lg:p-12">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-blue-300/80">Control</p>
              <h2 className="mt-3 max-w-sm text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">Built for the work behind the work.</h2>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/50">Permissions, approvals and a clean audit trail are part of the product, not an afterthought.</p>
              <Button asChild variant="secondary" size="sm" className="mt-6 bg-white text-[hsl(222_40%_8%)] hover:bg-white/90">
                <Link href="/auth/register">See it in action <ArrowRight className="ml-1.5 h-3.5 w-3.5" /></Link>
              </Button>
            </div>
            <div className="space-y-2.5">
              {CONTROL.map((item) => (
                <div key={item.title} className="flex gap-3 rounded-xl border border-white/[0.07] bg-white/[0.035] p-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-blue-200">
                    <item.icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[13px] font-medium">{item.title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-white/45">{item.copy}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="pricing" className="border-t border-line/60 bg-surface-2/40">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">Pricing</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">Simple, transparent pricing.</h2>
              <p className="mt-2 text-sm text-muted-foreground">Start free. Upgrade when the business is ready.</p>
            </div>
            <div className="inline-flex w-fit items-center rounded-lg border border-line bg-surface p-1">
              <button type="button" onClick={() => setAnnual(false)} className={`rounded-md px-3 py-1.5 text-[11px] font-medium transition-colors ${!annual ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'}`}>Monthly</button>
              <button type="button" onClick={() => setAnnual(true)} className={`rounded-md px-3 py-1.5 text-[11px] font-medium transition-colors ${annual ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'}`}>Annual <span className="ml-1 text-success">−12%</span></button>
            </div>
          </div>

          <div className="mt-10 grid gap-4 lg:grid-cols-3">
            {PLANS.map((plan) => (
              <div key={plan.name} className={`relative flex flex-col rounded-xl border bg-surface p-6 ${plan.featured ? 'border-primary/30 shadow-2' : 'border-line'}`}>
                {plan.featured ? (
                  <span className="absolute -top-2.5 left-6 rounded-full bg-primary px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-primary-foreground">Most popular</span>
                ) : null}
                <div className="flex items-center justify-between">
                  <h3 className="text-[15px] font-semibold">{plan.name}</h3>
                  {plan.featured ? <Sparkles className="h-4 w-4 text-primary" /> : null}
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">{plan.copy}</p>
                <div className="mt-5">
                  <span className="text-3xl font-semibold tracking-tight tabular-nums">{formatMoney(annual ? plan.annual : plan.monthly, 'UGX')}</span>
                  <span className="ml-1 text-[11px] text-muted-foreground">{annual ? '/ year' : '/ month'}</span>
                </div>
                <Button asChild className="mt-5 w-full" variant={plan.featured ? 'default' : 'outline'}>
                  <Link href={`/auth/register?plan=${annual ? plan.annualCode : plan.code}`}>Start free trial</Link>
                </Button>
                <ul className="mt-5 space-y-2.5 border-t border-line pt-5">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-[12px] text-muted-foreground">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" /> {feature}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-5 text-center text-[11px] text-muted-foreground">All plans include unlimited invoices, mobile money collections and email support.</p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl border border-line bg-surface p-8 text-center sm:p-12">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,hsl(var(--primary)/0.07),transparent_60%)]" />
          <div className="relative">
            <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">Bring the whole business into one place.</h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground">Start with the books. Stay for payroll, payments and the rest of the work.</p>
            <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
              <Button asChild size="lg" className="h-11"><Link href="/auth/register">Start free trial <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
              <Button asChild variant="outline" size="lg" className="h-11"><Link href="/auth/login">Sign in</Link></Button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-line/60">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-[1.2fr_1fr_1fr_1fr]">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[hsl(222_40%_8%)] p-1.5">
                  <img src={LOGO} alt="" className="h-full w-full object-contain" />
                </span>
                <span className="text-[13px] font-semibold">Jackisa Office</span>
              </div>
              <p className="mt-3 max-w-xs text-[11px] leading-relaxed text-muted-foreground">Professional operations for modern companies. A product of Jackisa OPC.</p>
            </div>
            {[
              { title: 'Product', links: [['Features', '#product'], ['Control', '#control'], ['Pricing', '#pricing']] },
              { title: 'Company', links: [['About', '#'], ['Contact', '#'], ['Careers', '#']] },
              { title: 'Legal', links: [['Privacy', '/privacy'], ['Terms', '/terms'], ['Security', '#']] },
            ].map((column) => (
              <div key={column.title}>
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{column.title}</p>
                <ul className="mt-3 space-y-2">
                  {column.links.map(([label, href]) => (
                    <li key={label}><Link href={href} className="text-[11px] text-muted-foreground transition-colors hover:text-foreground">{label}</Link></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-line pt-6 text-[10px] text-muted-foreground sm:flex-row">
            <p>&copy; {new Date().getFullYear()} Jackisa Office. All rights reserved.</p>
            <p className="flex items-center gap-1.5"><ShieldCheck className="h-3 w-3" /> Built for Ugandan businesses</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
