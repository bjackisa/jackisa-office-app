import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, BookOpen, GraduationCap, Landmark, Users, Wallet } from 'lucide-react'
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
  { title: 'Professional services', copy: 'Projects, invoices, expenses and utilisation in one ledger.', image: '/images/marketing/entrepreneur-desk.jpg', alt: 'A professional working at a laptop' },
  { title: 'Schools & education', copy: 'Students, staff, fees and academic records on one system.', image: '/images/marketing/education-class.jpg', alt: 'A teacher leading a classroom lesson' },
  { title: 'Funds & investment clubs', copy: 'Capital, NAV, dividends and investor reporting without a second stack.', image: '/images/marketing/property-agent.jpg', alt: 'A property professional outside a modern building' },
  { title: 'Groups & holding companies', copy: 'Multiple companies, one operating standard and a clean audit trail.', image: '/images/marketing/hero-team.jpg', alt: 'A leadership team in a meeting' },
  { title: 'Retail & distribution', copy: 'Sales orders, commissions, collections and stock-aware finance.', image: '/images/marketing/retail-owner.jpg', alt: 'A shop owner at the entrance of a store' },
  { title: 'NGOs & associations', copy: 'Programme spend, people and approvals with a defensible trail.', image: '/images/marketing/community-meeting.jpg', alt: 'A community meeting outdoors' },
  { title: 'Hospitality', copy: 'Bookings, expenses, people and daily reconciliation.', image: '/images/marketing/hospitality-reception.jpg', alt: 'A hotel receptionist at the front desk' },
  { title: 'Construction & property', copy: 'Projects, procurement, approvals and site costs.', image: '/images/marketing/construction-engineers.jpg', alt: 'Engineers in safety equipment' },
  { title: 'Agriculture & logistics', copy: 'Harvest, movement, stock and settlement.', image: '/images/marketing/agriculture-farm.jpg', alt: 'A farmer inspecting crops' },
]

export default function SolutionsPage() {
  return (
    <MarketingShell theme="auto">
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Solutions', path: '/solutions' }])} />
      <PageHero
        eyebrow="Solutions"
        title={<>For the teams that <span className="font-editorial italic text-white/50">keep the business moving.</span></>}
        description="The same operating system, shaped around the work. Finance, people, commerce, education and operations each get the surface they need without giving up the single source of truth underneath."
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
            {INDUSTRIES.map((industry, index) => (
              <Reveal key={industry.title} delay={index * 45}>
                <div className="group relative aspect-[4/5] overflow-hidden rounded-3xl border border-white/10">
                  <Image src={industry.image} alt={industry.alt} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover opacity-80 transition-transform duration-700 group-hover:scale-[1.04]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050914] via-[#050914]/25 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5">
                    <p className="font-mono text-[9px] text-white/35">0{index + 1}</p>
                    <h3 className="mt-2 text-[15px] font-semibold">{industry.title}</h3>
                    <p className="mt-1 text-[11px] leading-5 text-white/50">{industry.copy}</p>
                  </div>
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
            <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] border border-line/70 shadow-elevated">
              <Image src="/images/marketing/people-team.jpg" alt="A team working from the same operating record" fill sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#050914]/90 via-[#050914]/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 grid grid-cols-2 gap-2 p-4 sm:grid-cols-4">
                {[
                  ['Finance', 'Ledger'],
                  ['People', 'Payroll'],
                  ['Commerce', 'Orders'],
                  ['Control', 'Audit'],
                ].map(([title, copy]) => (
                  <div key={title} className="rounded-2xl border border-white/12 bg-[#050914]/45 p-3 backdrop-blur-md">
                    <p className="text-[11px] font-semibold text-white">{title}</p>
                    <p className="mt-0.5 text-[9px] uppercase tracking-[0.12em] text-white/40">{copy}</p>
                  </div>
                ))}
              </div>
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
