import type { Metadata } from 'next'
import { LegalPage, type LegalSection } from '@/components/marketing/legal-page'
import { JsonLd } from '@/components/marketing/json-ld'
import { marketingMetadata } from '@/lib/seo'

export const metadata: Metadata = marketingMetadata({
  title: 'Privacy policy',
  description: 'How Jackisa Office collects, uses, stores, shares and protects personal and business information.',
  path: '/legal/privacy',
  keywords: ['Jackisa Office privacy', 'data protection Uganda', 'privacy policy'],
})

const SECTIONS: LegalSection[] = [
  {
    id: 'who-we-are',
    title: 'Who we are',
    body: [
      'Jackisa Office is operated by Jackisa Technologies SMC Limited, a company registered in Uganda. We are the controller of personal information used to run our business and provide the service. For information that a customer puts into a workspace about its employees, students, customers or suppliers, the customer is the controller and we act as a processor on its instructions.',
      'You can contact us about privacy at info@jackisa.com or +256 702 860347. Our registered office is in Kampala, Uganda.',
    ],
  },
  {
    id: 'scope',
    title: 'Scope of this policy',
    body: [
      'This policy explains how we handle personal information when you visit our website, create an account, use Jackisa Office, contact us, or interact with our sales and support teams. It does not cover a third-party website or service that we do not control.',
      'If you are an employee, student, customer or supplier of an organisation that uses Jackisa Office, that organisation decides what information is entered and how it is used. Please contact the organisation first for requests about its workspace records.',
    ],
  },
  {
    id: 'collect',
    title: 'Information we collect',
    body: [
      'We collect information in three broad groups: information you give us, information created when you use the service, and information we receive from other sources.',
    ],
    bullets: [
      'Account and identity information: name, email address, phone number, password hash, profile photo, role, workspace membership, authentication events and, where required, identity verification details.',
      'Organisation information: company or school name, registration and tax identifiers, address, logo, billing contacts, plan and licence details.',
      'Business records: invoices, expenses, receipts, credit notes, ledger entries, bank and mobile money transaction references, sales orders, inventory records, payroll inputs, payslips, attendance, leave, performance notes, student and academic records, fees and approvals.',
      'People information: employee, contractor, student, guardian, customer and supplier details that a workspace administrator chooses to enter, which may include contact details, identifiers, job or class information, payroll and payment details.',
      'Payment information: mobile money numbers, bank account details, payment references and transaction status. Card payments are processed by a payment provider; we do not store full card numbers.',
      'Communications and support: messages, attachments, call notes and the content of support requests.',
      'Technical information: IP address, browser and device type, operating system, session identifiers, approximate location derived from IP, security logs, audit events and cookie or local-storage values.',
    ],
  },
  {
    id: 'sources',
    title: 'Information from other sources',
    body: [
      'We may receive information from your organisation when it creates a workspace or invites you, from authentication and identity providers you choose, from payment providers when a transaction is processed, and from service providers that help us detect fraud, deliver email or messages, or keep the service secure.',
      'We may also receive limited technical information from analytics or security tools, but we do not use advertising trackers on the authenticated product.',
    ],
  },
  {
    id: 'use',
    title: 'How we use information',
    body: [
      'We use personal information to provide and operate Jackisa Office, authenticate users, connect people to the right workspace, process transactions, maintain financial and audit records, provide support, send service messages, prevent fraud and abuse, troubleshoot, and improve the product.',
      'We also use information to meet legal, tax, accounting and regulatory obligations, to enforce our terms, to protect the rights and safety of our customers and users, and to respond to lawful requests from authorities.',
      'We do not sell personal information. We do not use customer business records to train public AI models or to advertise to the people inside a workspace.',
    ],
  },
  {
    id: 'legal-bases',
    title: 'Legal bases for processing',
    body: [
      'Where Ugandan data protection law applies, we rely on one or more of the following bases: performance of a contract with you or your organisation; compliance with a legal obligation; our legitimate interests in running, securing and improving the service; your consent where we ask for it; and the establishment, exercise or defence of legal claims.',
      'Where we rely on consent, you can withdraw it at any time. Withdrawal does not affect processing that happened before the withdrawal or processing that has another lawful basis.',
    ],
  },
  {
    id: 'cookies',
    title: 'Cookies and local storage',
    body: [
      'We use essential cookies and local storage for authentication, session security, theme and interface preferences, and to remember a chosen plan during sign-up. These are needed for the service to work.',
      'The public website uses essential cookies and local storage only. We do not use advertising cookies or sell audience data. If we introduce optional analytics in future, we will describe it here and, where required, ask for consent before it is set.',
    ],
  },
  {
    id: 'sharing',
    title: 'How we share information',
    body: [
      'We share information with service providers that help us run Jackisa Office, including hosting and database providers, payment and mobile money providers, email and message delivery providers, file storage and image delivery providers, identity and security providers, and professional advisers. They receive only what they need and are bound by confidentiality and data protection obligations.',
      'We may share information within the Jackisa group, with authorities where the law requires it, with a buyer or successor in a corporate transaction, and with your organisation’s administrators as part of the workspace. We may also share aggregated or de-identified information that does not identify a person.',
      'We do not share customer business records with advertisers or data brokers.',
    ],
  },
  {
    id: 'transfers',
    title: 'International transfers',
    body: [
      'Some of our service providers may process information outside Uganda. Where that happens, we use contractual, organisational and technical safeguards that are appropriate to the risk and consistent with applicable data protection law. Provider terms and data processing agreements are part of those safeguards.',
      'The location of processing may change as providers change their infrastructure. We review the safeguards we rely on when we select and renew providers.',
    ],
  },
  {
    id: 'security',
    title: 'How we protect information',
    body: [
      'We use role-based access, least privilege, strong authentication, encryption in transit, access logging, audit trails, environment separation and monitoring. Privileged payment credentials are kept outside the public web surface. Access to production systems is limited to people who need it for their role.',
      'No system is perfectly secure. We work to reduce risk, review our controls and respond quickly to incidents. If a security incident affects personal information, we will notify affected customers and authorities where the law requires it.',
    ],
  },
  {
    id: 'retention',
    title: 'How long we keep information',
    body: [
      'We keep account and workspace information while the workspace is active and for a reasonable period afterwards to allow export, resolve disputes and meet legal obligations. Financial, tax and audit records may be kept for at least seven years or the period required by Ugandan law.',
      'Payroll, student and other people records are kept according to the customer’s instructions and the customer’s own retention obligations. Support communications are kept for as long as needed to resolve the request and maintain a record. Security logs are kept for a limited operational period. Backups are aged out on a defined schedule.',
      'We may keep information longer where a legal hold, investigation or dispute requires it. When information is no longer needed, we delete it or anonymise it.',
    ],
  },
  {
    id: 'rights',
    title: 'Your rights',
    body: [
      'Subject to applicable law, you may ask for access to your personal information, correction of inaccurate information, deletion, restriction of processing, objection to processing, portability of information you provided, and withdrawal of consent. You may also ask us not to send you marketing messages.',
      'To make a request, contact info@jackisa.com. We may need to verify your identity and, where the request concerns a workspace, confirm that you are authorised to act for that workspace. We will respond within a reasonable period and explain if we cannot comply with a request and why.',
      'If you believe we have not handled your information lawfully, you can complain to the Personal Data Protection Office of Uganda or another competent authority. We would appreciate the chance to address your concern first.',
    ],
  },
  {
    id: 'employee-data',
    title: 'Employee and payroll information',
    body: [
      'Organisations use Jackisa Office to keep employee records, run payroll, record attendance and leave, and manage performance. The organisation decides what to collect, who can see it and how long to keep it. We process that information to provide the service and follow the organisation’s instructions.',
      'Payroll and identity information can be sensitive. Workspace administrators should limit access to people with a legitimate role, use approvals for changes, and give employees the notices their local law requires.',
    ],
  },
  {
    id: 'student-data',
    title: 'Student and education information',
    body: [
      'Schools and education providers may keep student records, guardian contacts, schedules, coursework, exams, grades and fee information in Jackisa Office. The education provider is responsible for the information and for consent, notices and access rules that apply to students and guardians.',
      'We process student information to provide the education features the organisation has enabled. We do not use student records for advertising or sell them.',
    ],
  },
  {
    id: 'marketing',
    title: 'Marketing communications',
    body: [
      'We may send service messages that are necessary to operate the service, such as security alerts, billing notices and important product changes. These are not marketing and you cannot opt out while you have an active workspace.',
      'We may send occasional product or company updates where the law allows. You can opt out using the unsubscribe link or by contacting us. Opting out of marketing does not stop service messages.',
    ],
  },
  {
    id: 'automated',
    title: 'Automated processing and decisions',
    body: [
      'We use deterministic rules and automated checks for security, fraud prevention, licence enforcement, reconciliation and workflow routing. We do not make solely automated decisions that produce legal or similarly significant effects about an individual without human involvement.',
      'Payment approvals, payroll changes and other sensitive actions are designed to require a person with the right role. If you have a question about an automated check, contact the workspace administrator or us.',
    ],
  },
  {
    id: 'children',
    title: 'Children',
    body: [
      'Jackisa Office is a business product for organisations. It is not directed to children to create their own accounts. A school may hold information about a student, including a child, through its workspace; the school is responsible for the lawful basis and any guardian consent required.',
    ],
  },
  {
    id: 'changes',
    title: 'Changes to this policy',
    body: [
      'We may update this policy as the service, the law or our providers change. If a change materially affects how we use personal information, we will give reasonable notice through the product or by email and update the date at the top of this page.',
    ],
  },
  {
    id: 'contact',
    title: 'Contact and complaints',
    body: [
      'For privacy questions, requests or complaints, contact info@jackisa.com or +256 702 860347. You can also write to Jackisa Technologies SMC Limited, Kampala, Uganda.',
      'If you are not satisfied with our response, you may contact the Personal Data Protection Office of Uganda or another competent supervisory authority.',
    ],
  },
]

export default function PrivacyPage() {
  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Privacy policy', url: 'https://office.jackisa.com/legal/privacy' }} />
      <LegalPage
        eyebrow="Legal"
        title="Privacy policy."
        updated="16 December 2026"
        intro="This policy explains what information Jackisa Office handles, why we handle it, who we share it with, how long we keep it and the choices available to you."
        sections={SECTIONS}
      />
    </>
  )
}
