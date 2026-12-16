import type { Metadata } from 'next'
import Image from 'next/image'
import { Check, Fingerprint, KeyRound, LockKeyhole, ScrollText, Server, ShieldCheck, UserCheck } from 'lucide-react'
import { MarketingShell } from '@/components/marketing/marketing-shell'
import { PageHero } from '@/components/marketing/page-hero'
import { CtaBand } from '@/components/marketing/cta-band'
import { JsonLd } from '@/components/marketing/json-ld'
import { Reveal } from '@/components/marketing/motion'
import { ShareBar } from '@/components/marketing/share-bar'
import { breadcrumbSchema, marketingMetadata } from '@/lib/seo'

export const metadata: Metadata = marketingMetadata({
  title: 'Security',
  description: 'The Jackisa Office security model: least privilege, segregation of duties, maker-checker approvals, audit trails and data boundaries.',
  path: '/security',
  keywords: ['business software security', 'role-based access', 'audit trail', 'maker checker', 'data protection Uganda'],
})

const PILLARS = [
  { icon: Fingerprint, title: 'Identity', copy: 'Every action belongs to a person. Sessions are scoped to the workspace and the role.' },
  { icon: KeyRound, title: 'Least privilege', copy: 'Roles start with the minimum and expand deliberately. Sensitive actions are separate grants.' },
  { icon: UserCheck, title: 'Segregation of duties', copy: 'The person who requests money movement is not the person who approves it.' },
  { icon: ScrollText, title: 'Audit trail', copy: 'Who, what, when and where. Records carry their history so the close is defensible.' },
  { icon: Server, title: 'Data boundaries', copy: 'Workspace data is isolated. Credentials and privileged operations are separated from the web surface.' },
  { icon: ShieldCheck, title: 'Resilience', copy: 'Backups, recovery paths and monitored operations are part of running the system, not an afterthought.' },
]

const APPROVAL = [
  { step: '01', title: 'Request', copy: 'A maker creates the payout with a saved destination. No raw account numbers in the request.' },
  { step: '02', title: 'Check', copy: 'A checker reviews the amount, destination and business reason against the ledger.' },
  { step: '03', title: 'Authorize', copy: 'The approval is signed, time-bound and tied to the exact intent. It cannot be replayed.' },
  { step: '04', title: 'Record', copy: 'The action and its approval are written to the audit trail before the money moves.' },
]

export default function SecurityPage() {
  return (
    <MarketingShell theme="auto">
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Security', path: '/security' }])} />
      <PageHero
        eyebrow="Security & control"
        title={<>Control is <span className="font-editorial italic text-white/50">the product.</span></>}
        description="Jackisa Office is built around least privilege, segregation of duties and a complete audit trail. The controls are part of the system, not a policy document bolted on afterwards."
        primary={{ label: 'Read the model', href: '#model' }}
        secondary={{ label: 'Talk to us', href: '/contact' }}
        meta={<><span>Role-based access</span><span>Maker-checker</span><span>Audit trail</span><span>Data boundaries</span></>}
      />

      <section id="model" className="px-5 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto max-w-7xl">
          <Reveal>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">The model</p>
            <h2 className="mt-4 max-w-2xl text-[clamp(2.2rem,4.5vw,3.8rem)] font-semibold leading-[0.98] tracking-[-0.055em]">Six controls. <span className="font-editorial italic text-muted-foreground">No gaps.</span></h2>
          </Reveal>
          <div className="mt-10 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {PILLARS.map((pillar, index) => (
              <Reveal key={pillar.title} delay={index * 60}>
                <div className="flex h-full flex-col rounded-3xl border border-line/70 bg-surface p-6 shadow-soft">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/[0.07] text-primary"><pillar.icon className="h-5 w-5" /></span>
                  <h3 className="mt-7 text-[15px] font-semibold">{pillar.title}</h3>
                  <p className="mt-2 text-[12px] leading-6 text-muted-foreground">{pillar.copy}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section data-nav-dark className="relative overflow-hidden mesh-ink px-5 py-20 text-white sm:px-8 sm:py-28">
        <Image src="/images/marketing/finance-desk.jpg" alt="" fill sizes="100vw" className="object-cover opacity-15" />
        <div className="pointer-events-none absolute inset-0 bg-[#050914]/80" />
        <div className="pointer-events-none absolute inset-0 hero-grid opacity-40" />
        <div className="relative mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
          <Reveal>
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-emerald-300/80">Money movement</p>
            <h2 className="mt-4 max-w-lg text-[clamp(2.3rem,4.8vw,4.2rem)] font-semibold leading-[0.98] tracking-[-0.055em]">A payout is a <span className="font-editorial italic text-white/50">decision, not a click.</span></h2>
            <p className="mt-5 max-w-md text-sm leading-7 text-white/45">The system separates the request, the check and the authorization. The audit trail is written before the money moves.</p>
          </Reveal>
          <div className="space-y-3">
            {APPROVAL.map((item, index) => (
              <Reveal key={item.step} delay={index * 80}>
                <div className="glass-panel flex gap-4 rounded-3xl p-5">
                  <span className="font-mono text-[10px] text-blue-300/80">{item.step}</span>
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
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <Reveal>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">Trust questions</p>
            <h2 className="mt-4 text-[clamp(2.2rem,4.5vw,3.8rem)] font-semibold leading-[0.98] tracking-[-0.055em]">What we will <span className="font-editorial italic text-muted-foreground">not compromise.</span></h2>
            <p className="mt-5 max-w-md text-sm leading-7 text-muted-foreground">If a control is not in the product, it is not a control. These are the lines we hold.</p>
          </Reveal>
          <Reveal delay={100}>
            <div className="space-y-3">
              {[
                'No shared administrator account for everyday work.',
                'No payout without a saved destination and an approval.',
                'No silent edits to a financial record. Corrections are new entries.',
                'No reliance on the web surface for privileged credentials.',
                'No audit trail that can be quietly rewritten.',
              ].map((line) => (
                <div key={line} className="flex items-start gap-3 rounded-2xl border border-line/70 bg-surface p-4 shadow-soft">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  <p className="text-[12px] leading-6">{line}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section className="bg-surface-2/60 px-5 py-16 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <LockKeyhole className="h-5 w-5 text-primary" />
            <p className="text-[12px] text-muted-foreground">Need a security review or a control walkthrough? We will do it with your team.</p>
          </div>
          <ShareBar path="/security" title="Jackisa Office Security" description="Least privilege, segregation of duties and a complete audit trail." />
        </div>
      </section>

      <CtaBand eyebrow="Control from day one" title="Put the controls in the product, not the policy." copy="Start with a workspace that already respects roles, approvals and the audit trail." />
    </MarketingShell>
  )
}
