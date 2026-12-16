import type { Metadata } from 'next'
import { MarketingShell } from '@/components/marketing/marketing-shell'
import { JsonLd } from '@/components/marketing/json-ld'
import { marketingMetadata } from '@/lib/seo'

export const metadata: Metadata = marketingMetadata({
  title: 'Privacy',
  description: 'How Jackisa Office collects, uses, stores and protects personal and business information.',
  path: '/legal/privacy',
  keywords: ['Jackisa Office privacy', 'data protection Uganda', 'privacy policy'],
})

const SECTIONS = [
  ['Information we collect', 'We collect account information (name, email, company), workspace content you create (invoices, records, messages) and technical information needed to operate and secure the service. Payment and identity verification may be handled by regulated partners.'],
  ['How we use information', 'We use information to provide the service, authenticate users, process transactions, maintain audit records, prevent fraud, provide support and improve the product. We do not sell personal information.'],
  ['Legal bases', 'We process information to perform our contract with you, to comply with legal obligations, to protect legitimate business interests and, where required, with your consent.'],
  ['Sharing', 'We share information with infrastructure, payment and identity partners only as needed to run the service, and with authorities where the law requires it. Partners are bound by confidentiality and data protection obligations.'],
  ['Retention', 'We retain workspace records for as long as the account is active and for the period required to meet legal, tax and audit obligations. When records are deleted, backups are aged out on a defined schedule.'],
  ['Security', 'We use role-based access, least privilege, encryption in transit, audit trails and operational monitoring. No system is perfectly secure; we work to reduce risk and respond quickly to incidents.'],
  ['Your rights', 'Subject to applicable law, you may request access, correction, export or deletion of personal information. Workspace administrators can manage most records directly. Contact us for requests we must handle.'],
  ['Cookies', 'We use essential cookies and local storage for authentication, preferences and security. We do not use advertising cookies.'],
  ['Contact', 'Questions about privacy can be sent to hello@jackisa.com. We will respond within a reasonable period.'],
]

export default function PrivacyPage() {
  return (
    <MarketingShell>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Privacy', url: 'https://office.jackisa.com/legal/privacy' }} />
      <section className="px-5 pb-20 pt-20 sm:px-8 sm:pt-28">
        <div className="mx-auto max-w-3xl">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">Legal</p>
          <h1 className="mt-4 text-[clamp(2.6rem,6vw,4.6rem)] font-semibold leading-[0.95] tracking-[-0.06em]">Privacy policy.</h1>
          <p className="mt-5 text-sm leading-7 text-muted-foreground">Last updated: 16 December 2026. This policy explains how Jackisa Office handles information across the service.</p>
          <div className="mt-10 space-y-8">
            {SECTIONS.map(([title, body], index) => (
              <section key={title} className="border-t border-line/70 pt-6">
                <p className="font-mono text-[10px] text-faint">0{index + 1}</p>
                <h2 className="mt-2 text-lg font-semibold tracking-[-0.02em]">{title}</h2>
                <p className="mt-2 text-[13px] leading-7 text-muted-foreground">{body}</p>
              </section>
            ))}
          </div>
        </div>
      </section>
    </MarketingShell>
  )
}
