import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight, BookOpen, GraduationCap, Landmark, ShieldCheck, Users, Wallet } from 'lucide-react'
import { MarketingShell } from '@/components/marketing/marketing-shell'
import { PageHero } from '@/components/marketing/page-hero'
import { CtaBand } from '@/components/marketing/cta-band'
import { JsonLd } from '@/components/marketing/json-ld'
import { Reveal } from '@/components/marketing/motion'
import { ShareBar } from '@/components/marketing/share-bar'
import { breadcrumbSchema, marketingMetadata } from '@/lib/seo'

export const metadata: Metadata = marketingMetadata({
  title: 'Solutions',
  description: 'Jackisa Office for founders, finance teams, people teams, schools, funds and groups. One operating system, shaped around the work.',
  path: '/solutions',
  keywords: ['business solutions Uganda', 'school management software', 'fund administration software', 'HR software Uganda'],
})

const ROLES = [
  { icon: Users, title: 'Founders & CEOs', copy: 'The operating picture in one place. Know the cash, the people cost and the exceptions without asking four people.', points: ['One dashboard for the company', 'Approvals that do not stall', 'A system that survives growth'] },
  { icon: BookOpen, title: 'Finance teams', copy: 'A real ledger, clean receivables and a close that does not depend on a spreadsheet chain.', points: ['Invoices and receipts', 'VAT and PAYE positions', 'Audit-ready records'] },
  { icon: Users, title: 'People teams', copy: 'Staff records, attendance, leave and payroll in one flow, with the numbers already attached.', points: ['Payroll runs', 'Leave and attendance', 'Performance history'] },
  { icon: Wallet, title: 'Operations', copy: 'Collections, payouts and exceptions in one operating view, reconciled to the books.', points: ['Mobile money and bank', 'Payout approvals', 'Exception queue'] },
  { icon: GraduationCap, title: 'Schools', copy: 'Students, coursework, exams and fees connected to the same finance and people records.', points: ['Student records', 'Exams and grades', 'Fees and collections'] },
  { icon: Landmark, title: 'Funds & groups', copy: 'Unit trusts, NAV, dividends, liabilities and investor reporting in one capital stack.', points: ['NAV and unit pricing', 'Dividends and liabilities', 'Investor reporting'] },
]

const INDUSTRIES = [
  ['Professional services', 'Projects, invoices, expenses and utilisation in one ledger.'],
  ['Schools & education', 'Students, staff, fees and academic records on one system.'],
  ['Funds & investment clubs', 'Capital, NAV, dividends and investor reporting without a second stack.'],
  ['Groups & holding companies', 'Multiple companies, one operating standard and a clean audit trail.'],
  ['Retail & distribution', 'Sales orders, commissions, collections and stock-aware finance.'],
  ['NGOs & associations', 'Programme spend, people and approvals with a defensible trail.'],
]

export default function SolutionsPage() {
  return (
    <MarketingShell theme="auto">
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Solutions', path: '/solutions' }])} />
      <PageHero
        eyebrow="Solutions"
        title={<>For the teams that <span className="font-editorial italic text-white/50">keep the business moving.</span></>}
        description="The same operating system, shaped around the work. Jackisa Office gives every team the surface it needs without giving up the single source of truth underneath."
        primary={{ label: 'Start free trial', href: '/auth/register' }}
        secondary={{ label: 'Talk to us', href: '/contact' }}
        meta={<><span>Founders</span><span>Finance</span><span>People</span><span>Operations</span><span>Schools</span><span>Funds</span></>}
      />

      <section className="px-5 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto max-w-7xl">
          <Reveal>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">By role</p>
            <h2 className="mt-4 max-w-2xl text-[clamp(2.2rem,4.5vw,3.8rem)] font-semibold leading-[0.98] tracking-[-0.055em]">The same truth, <span className="font-editorial italic text-muted-foreground">different lenses.</span></h2>
          </Reveal>
          <div className="mt-10 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {ROLES.map((role, index) => (
              <Reveal key={role.title} delay={index * 60}>
                <div className="group flex h-full flex-col rounded-3xl border border-line/70 bg-surface p-6 shadow-soft transition-all duration-500 hover:-translate-y-1 hover:border-primary/20 hover:shadow-elevated">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-foreground/[0.04] text-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary"><role.icon className="h-5 w-5" /></span>
                  <h3 className="mt-7 text-lg font-semibold tracking-[-0.02em]">{role.title}</h3>
                  <p className="mt-2 text-[12px] leading-6 text-muted-foreground">{role.copy}</p>
                  <ul className="mt-5 space-y-2 border-t border-line/70 pt-4">
                    {role.points.map((point) => <li key={point} className="flex items-center gap-2 text-[11px] text-muted-foreground"><span className="h-1 w-1 rounded-full bg-primary" /> {point}</li>)}
                  </ul>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden mesh-ink px-5 py-20 text-white sm:px-8 sm:py-28">
        <div className="pointer-events-none absolute inset-0 hero-grid opacity-40" />
        <div className="relative mx-auto max-w-7xl">
          <Reveal>
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-emerald-300/80">By industry</p>
            <h2 className="mt-4 max-w-2xl text-[clamp(2.2rem,4.5vw,3.8rem)] font-semibold leading-[0.98] tracking-[-0.055em]">Built for the way <span className="font-editorial italic text-white/50">your work actually runs.</span></h2>
          </Reveal>
          <div className="mt-10 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {INDUSTRIES.map(([title, copy], index) => (
              <Reveal key={title} delay={index * 60}>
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

      <section className="px-5 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <Reveal>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">One source of truth</p>
            <h2 className="mt-4 text-[clamp(2.2rem,4.5vw,3.8rem)] font-semibold leading-[0.98] tracking-[-0.055em]">Every team. <span className="font-editorial italic text-muted-foreground">One record.</span></h2>
            <p className="mt-5 max-w-md text-sm leading-7 text-muted-foreground">A finance team and a people team should not be reconciling two versions of the same month. In Jackisa Office they are reading the same record.</p>
            <Link href="/product" className="mt-7 inline-flex items-center gap-2 text-[12px] font-semibold text-primary link-underline">Explore the platform <ArrowUpRight className="h-4 w-4" /></Link>
          </Reveal>
          <Reveal delay={100}>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ['Finance', 'Ledger, VAT, receivables'],
                ['People', 'Payroll, leave, performance'],
                ['Treasury', 'Collections, payouts, reconciliation'],
                ['Control', 'Roles, approvals, audit'],
              ].map(([title, copy]) => (
                <div key={title} className="glass-panel-light rounded-3xl p-5">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  <p className="mt-5 text-[13px] font-semibold">{title}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{copy}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <div className="mx-auto flex max-w-7xl justify-center px-5 py-12 sm:px-8">
        <ShareBar path="/solutions" title="Jackisa Office Solutions" description="One operating system, shaped around the work of every team." />
      </div>
      <CtaBand eyebrow="Find your fit" title="Bring your team onto one operating system." copy="Tell us how the business runs. We will show you where the system fits." />
    </MarketingShell>
  )
}
