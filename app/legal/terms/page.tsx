import type { Metadata } from 'next'
import { MarketingShell } from '@/components/marketing/marketing-shell'
import { JsonLd } from '@/components/marketing/json-ld'
import { marketingMetadata } from '@/lib/seo'

export const metadata: Metadata = marketingMetadata({
  title: 'Terms',
  description: 'The terms that govern use of Jackisa Office, including accounts, subscriptions, acceptable use and data.',
  path: '/legal/terms',
  keywords: ['Jackisa Office terms', 'terms of service', 'software terms Uganda'],
})

const SECTIONS = [
  ['Acceptance', 'By creating an account or using Jackisa Office, you agree to these terms on behalf of yourself and the company you represent. If you do not agree, do not use the service.'],
  ['Accounts', 'You are responsible for the accuracy of account information, the security of credentials and the actions of users you invite. Notify us promptly if you believe an account has been compromised.'],
  ['Subscriptions and billing', 'Paid plans are billed in advance on a monthly or annual basis. Trials are time-limited. Fees are exclusive of applicable taxes unless stated otherwise. Refunds are handled according to the plan terms presented at purchase.'],
  ['Acceptable use', 'You may not use the service to break the law, infringe rights, distribute malware, attempt unauthorized access, interfere with the service or misrepresent records. We may suspend accounts that create a security or legal risk.'],
  ['Your data', 'You own the business records you create. You grant us the rights needed to host, process and back up that data to provide the service. You are responsible for having the right to upload the data.'],
  ['Our property', 'The service, brand, software and documentation remain our property. These terms do not transfer ownership of the product.'],
  ['Availability', 'We work to keep the service available and secure, but it is provided on an as-available basis. Maintenance, third-party outages and events outside our control may affect availability.'],
  ['Limitation', 'To the extent permitted by law, we are not liable for indirect or consequential loss, lost profits or lost data. Our aggregate liability is limited to the fees paid for the service in the preceding twelve months.'],
  ['Termination', 'You may stop using the service at any time. We may suspend or terminate access for breach, non-payment or legal risk. On termination, records are handled according to the retention and export terms.'],
  ['Governing law', 'These terms are governed by the laws of Uganda. Disputes will be handled by the courts of Uganda unless applicable law requires otherwise.'],
  ['Contact', 'Questions about these terms can be sent to hello@jackisa.com.'],
]

export default function TermsPage() {
  return (
    <MarketingShell>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Terms', url: 'https://office.jackisa.com/legal/terms' }} />
      <section className="px-5 pb-20 pt-20 sm:px-8 sm:pt-28">
        <div className="mx-auto max-w-3xl">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">Legal</p>
          <h1 className="mt-4 text-[clamp(2.6rem,6vw,4.6rem)] font-semibold leading-[0.95] tracking-[-0.06em]">Terms of service.</h1>
          <p className="mt-5 text-sm leading-7 text-muted-foreground">Last updated: 16 December 2026. These terms govern access to and use of Jackisa Office.</p>
          <div className="mt-10 space-y-8">
            {SECTIONS.map(([title, body], index) => (
              <section key={title} className="border-t border-line/70 pt-6">
                <p className="font-mono text-[10px] text-faint">{String(index + 1).padStart(2, '0')}</p>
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
