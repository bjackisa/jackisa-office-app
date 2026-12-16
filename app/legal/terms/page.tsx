import type { Metadata } from 'next'
import { LegalPage, type LegalSection } from '@/components/marketing/legal-page'
import { JsonLd } from '@/components/marketing/json-ld'
import { marketingMetadata } from '@/lib/seo'

export const metadata: Metadata = marketingMetadata({
  title: 'Terms of service',
  description: 'The terms that govern access to and use of Jackisa Office, including accounts, subscriptions, payments, data and acceptable use.',
  path: '/legal/terms',
  keywords: ['Jackisa Office terms', 'terms of service', 'software terms Uganda'],
})

const SECTIONS: LegalSection[] = [
  {
    id: 'who-we-are',
    title: 'Who we are',
    body: [
      'Jackisa Office is a business operating system operated by Jackisa Technologies SMC Limited, a company registered in Uganda ("Jackisa", "we", "us"). These terms are a binding agreement between you and Jackisa Technologies SMC Limited.',
      'If you use Jackisa Office for a company, school, fund, association or other organisation, you confirm that you are authorised to accept these terms for that organisation. In that case, "you" includes the organisation and each person who accesses the workspace.',
    ],
  },
  {
    id: 'the-service',
    title: 'The service',
    body: [
      'Jackisa Office brings finance, people, commerce, education, treasury, capital and control into one connected workspace. Depending on your plan, the service may include a general ledger, invoicing, expenses, VAT and PAYE records, payroll and HR records, attendance, leave, sales and commissions, inventory-aware finance, student and academic records, mobile money and bank reconciliation, approvals, role-based access and audit history.',
      'We may improve, replace or retire individual features as the product develops. We will not materially reduce the core functionality of a paid plan during its active term without a reasonable migration path or notice.',
    ],
  },
  {
    id: 'accounts',
    title: 'Accounts and workspaces',
    body: [
      'You must provide accurate account information, keep it current and protect your credentials. You are responsible for activity carried out through your account and for the users you invite to a workspace.',
      'Workspace administrators control membership, roles and permissions. You must remove access promptly when a person no longer needs it. You must tell us immediately if you believe an account, workspace or credential has been compromised.',
      'You must be old enough to enter a binding contract in your jurisdiction. The service is intended for organisations and their authorised users, not for children acting alone.',
    ],
  },
  {
    id: 'trials',
    title: 'Trials and subscriptions',
    body: [
      'New workspaces may start with a 14-day trial. Trial features, limits and duration are shown in the product or at sign-up. We may end or change a trial if it is abused or used for a purpose other than evaluating the service.',
      'Paid subscriptions begin when you choose a plan and continue for the billing period you selected. Monthly plans renew monthly; annual plans renew annually. You can cancel before the next renewal to stop future charges. Cancellation does not create a refund for a period already paid, except where required by law or expressly stated at purchase.',
      'Plan limits, included users and feature entitlements are described on the pricing page and in the product. If you exceed a limit, we may ask you to move to a suitable plan or restrict the excess use.',
    ],
  },
  {
    id: 'fees',
    title: 'Fees, taxes and payment',
    body: [
      'Fees are quoted in Ugandan shillings unless stated otherwise. They are exclusive of VAT, withholding tax and other applicable taxes, which are added where required. You are responsible for taxes associated with your use of the service, other than taxes on our income.',
      'Payments may be collected through mobile money, bank transfer, card or another provider we make available. Payment providers may charge their own fees and apply their own terms. We do not store full card numbers.',
      'If a payment fails, is reversed or is overdue, we may suspend paid features after reasonable notice. We may change prices with at least 30 days’ notice before your next renewal. Price changes do not apply retroactively to a period you have already paid for.',
    ],
  },
  {
    id: 'your-data',
    title: 'Your data',
    body: [
      'You own the business records, files and content you put into Jackisa Office ("customer data"). You grant us the rights needed to host, copy, process, transmit and back up customer data solely to provide, secure and support the service.',
      'You are responsible for the accuracy, quality and legality of customer data and for having the rights needed to upload it. You must keep your own records where the law requires you to do so.',
      'We may create aggregated or de-identified information that does not identify you or any person, and use it to operate, secure and improve the service. We do not sell customer data.',
    ],
  },
  {
    id: 'people-data',
    title: 'Employee, student and third-party data',
    body: [
      'A workspace may contain personal information about employees, students, customers, suppliers or other people. The organisation that controls the workspace is responsible for that information and for giving the required notices and obtaining the required consents.',
      'Where we process personal information on your behalf, we act as a processor and you act as the controller. Our privacy policy explains the categories of information we handle. A data processing addendum is available on request for customers that need one.',
      'You must not use the service to collect sensitive information that you are not authorised to hold, or to make decisions about people in ways that violate applicable law.',
    ],
  },
  {
    id: 'payments',
    title: 'Payments and third-party services',
    body: [
      'Jackisa Office helps you record, reconcile and initiate payments, but it is not a bank, deposit-taking institution, mobile money operator or payment system provider. Payment execution is performed by licensed third parties and is subject to their availability, limits, fees and rules.',
      'A payment instruction may fail, be delayed or be reversed by a provider, network or regulator. We do not guarantee that a payment will be received by a beneficiary. You are responsible for verifying destinations, amounts and approvals before authorising a payment.',
      'The service may connect to third-party products such as hosting, identity, communication, storage and payment providers. Their services are governed by their own terms. We are not responsible for a third party’s acts or omissions beyond our control.',
    ],
  },
  {
    id: 'acceptable-use',
    title: 'Acceptable use',
    body: [
      'You may use Jackisa Office only for lawful business purposes and in line with these terms. You must not:',
    ],
    bullets: [
      'break the law, infringe intellectual property, or violate privacy or data protection rights;',
      'attempt unauthorised access to a workspace, account, network or system;',
      'introduce malware, run denial-of-service attacks, or interfere with the service or other customers;',
      'use the service to launder money, finance unlawful activity, commit fraud or misrepresent a payment;',
      'scrape, reverse engineer, resell or provide the service to third parties except as expressly permitted;',
      'use the service to send unlawful, deceptive or unsolicited bulk communications; or',
      'use the service in a way that creates a security, legal or operational risk for Jackisa or another customer.',
    ],
  },
  {
    id: 'ip',
    title: 'Intellectual property',
    body: [
      'The service, software, design, brand, documentation and all related intellectual property remain ours or our licensors’. These terms grant you a limited, non-exclusive, non-transferable right to use the service during your subscription. They do not transfer ownership of the product.',
      'If you send us feedback or suggestions, you allow us to use them without restriction or payment. You keep ownership of your customer data and any materials you upload.',
    ],
  },
  {
    id: 'confidentiality',
    title: 'Confidentiality',
    body: [
      'Each party may receive confidential information from the other. The receiving party must use it only to perform these terms, protect it with reasonable care and disclose it only to people who need it and are bound by confidentiality obligations. This does not apply to information that is public, independently developed or lawfully received from another source.',
      'We may disclose confidential information where required by law, regulation or a valid court order, and will give notice where we are allowed to do so.',
    ],
  },
  {
    id: 'availability',
    title: 'Availability, support and changes',
    body: [
      'We work to keep the service available, secure and supported. The service is provided on an as-available basis. Maintenance, provider outages, network failures and events outside our reasonable control may interrupt access.',
      'Support is provided through the channels shown in the product or on the contact page. Response times depend on the plan and the severity of the request. A formal service level commitment applies only if we have signed a separate enterprise agreement with you.',
      'We may update the service and these terms from time to time. If a change materially affects your rights or obligations, we will give reasonable notice through the product or by email.',
    ],
  },
  {
    id: 'disclaimers',
    title: 'Professional disclaimers',
    body: [
      'Jackisa Office is software. It is not accounting, tax, legal, payroll, investment or audit advice. Calculations, reports and reminders are tools to support your team, not a substitute for a qualified professional or your own statutory filings.',
      'You are responsible for reviewing records, tax positions, payroll outcomes, financial statements and payment instructions before relying on them or submitting them to a regulator, auditor, bank or counterparty.',
    ],
  },
  {
    id: 'liability',
    title: 'Limitation of liability',
    body: [
      'To the maximum extent permitted by law, neither party is liable for indirect, incidental, special, consequential or punitive loss, or for lost profits, lost revenue, lost goodwill or lost data, even if the loss was foreseeable.',
      'To the maximum extent permitted by law, our aggregate liability arising out of or relating to the service is limited to the fees you paid to us for the service in the 12 months before the event giving rise to the claim. This limit does not apply to fraud, wilful misconduct, death or personal injury caused by negligence, or any liability that cannot lawfully be limited.',
      'You are responsible for maintaining appropriate backups and records where the law or your own risk profile requires them.',
    ],
  },
  {
    id: 'indemnity',
    title: 'Indemnity',
    body: [
      'You will indemnify and hold Jackisa Technologies SMC Limited harmless against third-party claims, losses and reasonable costs arising from customer data, your use of the service in breach of these terms, or your violation of law or the rights of another person.',
      'We will indemnify you against a third-party claim that the service itself infringes that party’s intellectual property, provided you notify us promptly and allow us to control the defence. Our obligation does not apply to claims caused by your data, modifications or use outside these terms.',
    ],
  },
  {
    id: 'termination',
    title: 'Suspension and termination',
    body: [
      'You may stop using the service at any time. We may suspend or terminate access if you materially breach these terms, fail to pay, create a security or legal risk, or use the service in a way that harms another customer or us. Where reasonable, we will give notice and an opportunity to remedy the issue.',
      'On termination, your right to use the service ends. We will make customer data available for export for a reasonable period, normally 30 days after termination, unless the law requires a different period or a legal hold applies. After that period we may delete or anonymise the data in line with our retention policy and backup schedule.',
    ],
  },
  {
    id: 'governing-law',
    title: 'Governing law and disputes',
    body: [
      'These terms are governed by the laws of Uganda. The courts of Uganda have jurisdiction over disputes, unless applicable law requires otherwise.',
      'Before starting formal proceedings, we ask both parties to try to resolve the dispute in good faith through written notice and a discussion between authorised representatives. Nothing in this section prevents either party from seeking urgent injunctive relief.',
    ],
  },
  {
    id: 'general',
    title: 'General',
    body: [
      'If a provision of these terms is found unenforceable, the remaining provisions continue in effect. A failure to enforce a provision is not a waiver. You may not assign these terms without our written consent; we may assign them as part of a merger, acquisition or transfer of the service.',
      'These terms, together with the privacy policy and any order form or enterprise agreement, are the entire agreement between us about the service.',
    ],
  },
  {
    id: 'contact',
    title: 'Contact',
    body: [
      'Questions about these terms can be sent to info@jackisa.com or +256 702 860347. Our registered office is in Kampala, Uganda.',
    ],
  },
]

export default function TermsPage() {
  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Terms of service', url: 'https://office.jackisa.com/legal/terms' }} />
      <LegalPage
        eyebrow="Legal"
        title="Terms of service."
        updated="16 December 2026"
        intro="These terms govern access to and use of Jackisa Office. They explain what you can expect from the service, what we expect from you, and how we handle accounts, payments, data and risk."
        sections={SECTIONS}
      />
    </>
  )
}
