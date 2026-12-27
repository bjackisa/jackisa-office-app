import type { LucideIcon } from 'lucide-react'
import { FileText, BookOpen, Percent, Banknote, Users, Store, GraduationCap, Landmark, Contact, Wallet } from 'lucide-react'

export interface Feature {
  slug: string
  name: string
  icon: LucideIcon
  tagline: string
  description: string
  heroTitle: string
  heroCopy: string
  benefits: string[]
  modules: { title: string; copy: string }[]
  keywords: string[]
  image: string
  related: string[]
}

export const FEATURES: Feature[] = [
  {
    slug: 'invoicing',
    name: 'Invoicing & receipts',
    icon: FileText,
    tagline: 'Bill clients, collect faster, keep every receipt.',
    description:
      'Create branded invoices with VAT, track part payments, send receipts automatically and keep every invoice reconciled to the ledger.',
    heroTitle: 'Invoice in minutes. Get paid in one place.',
    heroCopy:
      'Issue invoices with VAT included or added, take part or full payments, and send receipts automatically. Every invoice lands in the same ledger as the rest of the business.',
    benefits: [
      'Branded invoices with VAT included or added',
      'Part payments and automatic receipts',
      'Payment status and reminders',
      'Reconciled to the double-entry ledger',
    ],
    modules: [
      { title: 'Invoices', copy: 'Create, approve and send branded invoices.' },
      { title: 'Credit notes', copy: 'Record receipts and refunds against an invoice.' },
      { title: 'Debit notes', copy: 'Adjust expenses and payables.' },
      { title: 'Payments', copy: 'Track part and full payments per invoice.' },
    ],
    keywords: ['invoicing software Uganda', 'invoice generator', 'VAT invoice', 'payment receipts'],
    image: '/images/marketing/finance-desk.jpg',
    related: ['accounting', 'vat', 'clients', 'payments'],
  },
  {
    slug: 'accounting',
    name: 'Accounting & ledger',
    icon: BookOpen,
    tagline: 'A real double-entry ledger behind every action.',
    description:
      'Every invoice, expense and payment posts to a balanced double-entry ledger, with a chart of accounts, bookkeeping and financial statements.',
    heroTitle: 'Books that balance themselves.',
    heroCopy:
      'Every invoice, expense and payment posts to a balanced ledger. Month-end becomes a review, not a rescue.',
    benefits: [
      'Double-entry ledger and chart of accounts',
      'Expenses with approvals',
      'Credit and debit notes',
      'Trial balance and statements',
    ],
    modules: [
      { title: 'Expenses', copy: 'Capture and approve spend against accounts.' },
      { title: 'Chart of accounts', copy: 'A standard structure, seeded for you.' },
      { title: 'Bookkeeping', copy: 'Journal entries and reconciliation.' },
      { title: 'Credit & debit notes', copy: 'Adjust invoices and payables cleanly.' },
    ],
    keywords: ['accounting software Uganda', 'double-entry ledger', 'bookkeeping', 'financial statements'],
    image: '/images/marketing/finance-desk.jpg',
    related: ['invoicing', 'vat', 'payments', 'clients'],
  },
  {
    slug: 'vat',
    name: 'VAT & URA e-Filing',
    icon: Percent,
    tagline: 'VAT position and URA returns, ready to file.',
    description:
      'Track output and input VAT automatically, evaluate income tax and generate URA-ready returns and CSV files with validation before you submit.',
    heroTitle: 'VAT and URA filing without the spreadsheet.',
    heroCopy:
      'Track output and input VAT automatically, evaluate income tax and generate URA-ready returns and CSV files — validated before you submit.',
    benefits: [
      'Automatic output and input VAT from sales and purchases',
      'Income tax evaluator',
      'URA e-Filing workbook and CSV',
      'Validation before you submit',
    ],
    modules: [
      { title: 'VAT management', copy: 'Output, input and net VAT by period.' },
      { title: 'Income tax', copy: 'Corporate income tax with presumptive bands.' },
      { title: 'URA e-Filing', copy: 'DT20002 and DT2008 returns, ready to upload.' },
      { title: 'PAYE returns', copy: 'Employee schedule and PAYE totals.' },
    ],
    keywords: ['VAT software Uganda', 'URA e-filing', 'income tax return', 'PAYE return'],
    image: '/images/marketing/finance-desk.jpg',
    related: ['accounting', 'invoicing', 'payroll', 'expenses'],
  },
  {
    slug: 'payroll',
    name: 'Payroll & PAYE',
    icon: Banknote,
    tagline: 'Run payroll with PAYE and NSSF in a click.',
    description:
      'Generate payslips from salary structures, withhold PAYE and NSSF, pay in full or in part, and keep a debit-note voucher for every salary paid.',
    heroTitle: 'Payroll that keeps PAYE and NSSF straight.',
    heroCopy:
      'Generate payslips from salary structures, withhold PAYE and NSSF, pay in full or in part, and keep a debit-note voucher for every salary.',
    benefits: [
      'PAYE and NSSF computed automatically',
      'Salary structures as the source of truth',
      'Part or full salary payments',
      'Debit-note voucher and employee notification',
    ],
    modules: [
      { title: 'Salary structures', copy: 'Basic pay and allowances per employee.' },
      { title: 'Payroll runs', copy: 'Payslips generated for the period.' },
      { title: 'PAYE & NSSF', copy: 'Withheld and reported per employee.' },
      { title: 'Payments', copy: 'Pay salary, with a voucher and notification.' },
    ],
    keywords: ['payroll software Uganda', 'PAYE calculator', 'NSSF', 'payslips'],
    image: '/images/marketing/people-team.jpg',
    related: ['hr', 'accounting', 'payments', 'vat'],
  },
  {
    slug: 'hr',
    name: 'HR & people',
    icon: Users,
    tagline: 'Staff records, attendance, leave and performance.',
    description:
      'Employees, attendance, leave, performance and HR points in one place, connected to payroll and the ledger.',
    heroTitle: 'One record for every person on the team.',
    heroCopy:
      'Employees, attendance, leave, performance and points in one place, connected to payroll so nothing has to be re-entered.',
    benefits: [
      'Employee records and roles',
      'Attendance and leave',
      'Performance and HR points',
      'Connected to payroll',
    ],
    modules: [
      { title: 'Employees', copy: 'Profiles, roles and salary.' },
      { title: 'Attendance', copy: 'Check-in and check-out per day.' },
      { title: 'Leave', copy: 'Requests and approvals.' },
      { title: 'Performance & points', copy: 'Performance reviews and HR points.' },
    ],
    keywords: ['HR software Uganda', 'employee records', 'attendance', 'leave management', 'performance'],
    image: '/images/marketing/people-team.jpg',
    related: ['payroll', 'accounting'],
  },
  {
    slug: 'sales',
    name: 'Sales & commissions',
    icon: Store,
    tagline: 'Orders, commissions and collections in one flow.',
    description:
      'Record sales orders, compute commissions, settle collections against the ledger and connect online marketplaces like Jumia.',
    heroTitle: 'Sell, track commissions, collect.',
    heroCopy:
      'Record orders, compute commissions and settle collections against the ledger — with marketplaces like Jumia connected.',
    benefits: [
      'Sales orders',
      'Commission tracking and settlements',
      'Jumia integration',
      'Collections reconciled to the ledger',
    ],
    modules: [
      { title: 'Orders', copy: 'Capture and fulfil sales orders.' },
      { title: 'Commissions', copy: 'Compute and track commission per sale.' },
      { title: 'Commission settlements', copy: 'Settle commission earned, with documents.' },
      { title: 'Jumia', copy: 'Bring marketplace sales into the books.' },
    ],
    keywords: ['sales software Uganda', 'sales commissions', 'order management', 'Jumia integration'],
    image: '/images/marketing/retail-owner.jpg',
    related: ['invoicing', 'accounting', 'payments', 'clients'],
  },
  {
    slug: 'education',
    name: 'Education management',
    icon: GraduationCap,
    tagline: 'Students, fees, coursework, exams and grades.',
    description:
      'Student and guardian records, fees and collections, coursework, exams and grades — with staff, schedules and payroll connected.',
    heroTitle: 'Run the school from one record.',
    heroCopy:
      'Student records, guardians, fees, coursework, exams and grades — with staff, schedules and payroll connected.',
    benefits: [
      'Student and guardian records',
      'Fees and collections',
      'Coursework, exams and grades',
      'Staff, schedules and payroll',
    ],
    modules: [
      { title: 'Students', copy: 'Profiles, guardians and status.' },
      { title: 'Modules', copy: 'Courses and module enrolment.' },
      { title: 'Coursework & exams', copy: 'Marks and retakes.' },
      { title: 'Grades & schedules', copy: 'Report cards and timetables.' },
    ],
    keywords: ['school management software Uganda', 'student records', 'exams and grades', 'school fees'],
    image: '/images/marketing/education-class.jpg',
    related: ['invoicing', 'payroll', 'hr'],
  },
  {
    slug: 'investment',
    name: 'Investment & treasury',
    icon: Landmark,
    tagline: 'Unit trusts, NAV, dividends and investor reports.',
    description:
      'Track a portfolio, units and NAV, run dividends and revenue share, manage liabilities and produce investor statements.',
    heroTitle: 'Invest and report with confidence.',
    heroCopy:
      'Track a portfolio, units and NAV, run dividends and revenue share, and produce investor statements — all from the same ledger.',
    benefits: [
      'Portfolio and assets',
      'Clubs and beneficiaries',
      'Revenue share and dividends',
      'NAV and investor reports',
    ],
    modules: [
      { title: 'Portfolio', copy: 'Holdings, units and current value.' },
      { title: 'Buy & sell', copy: 'Contributions and redemptions.' },
      { title: 'Revenue share & dividends', copy: 'Allocate profit and pay dividends.' },
      { title: 'Liabilities & reports', copy: 'Loans, projections and statements.' },
    ],
    keywords: ['investment software Uganda', 'unit trust NAV', 'dividends', 'portfolio management'],
    image: '/images/marketing/property-agent.jpg',
    related: ['accounting', 'payments', 'sales'],
  },
  {
    slug: 'clients',
    name: 'Clients, suppliers & catalog',
    icon: Contact,
    tagline: 'Customers, suppliers, products and domains.',
    description:
      'Client and supplier records, products and services, domains and catalog — all linked to invoices, expenses and payments.',
    heroTitle: 'Know every customer and supplier.',
    heroCopy:
      'Client and supplier records, products and services, domains and catalog — all linked to invoices, expenses and payments.',
    benefits: [
      'Customer and supplier records',
      'Products, services and catalog',
      'Domains',
      'Linked to invoices and expenses',
    ],
    modules: [
      { title: 'Clients', copy: 'Customers and their history.' },
      { title: 'Suppliers', copy: 'Vendors, bills and balances.' },
      { title: 'Catalog', copy: 'Products, services and pricing.' },
      { title: 'Domains', copy: 'Track domains and renewals.' },
    ],
    keywords: ['CRM Uganda', 'customer records', 'supplier management', 'product catalog'],
    image: '/images/marketing/retail-owner.jpg',
    related: ['invoicing', 'accounting', 'sales'],
  },
  {
    slug: 'payments',
    name: 'Payments & mobile money',
    icon: Wallet,
    tagline: 'Collections, payouts and reconciliation.',
    description:
      'Collect via mobile money and JPesa, pay out, and reconcile every transaction against the ledger with bank and cash accounts.',
    heroTitle: 'Move money and reconcile it automatically.',
    heroCopy:
      'Collect via mobile money and JPesa, pay out, and reconcile every transaction against the ledger — with bank and cash accounts in one view.',
    benefits: [
      'Mobile money and JPesa collections',
      'Payouts',
      'Bank and cash accounts',
      'Automatic reconciliation',
    ],
    modules: [
      { title: 'Collections', copy: 'Receive money and match it to invoices.' },
      { title: 'Payouts', copy: 'Pay salaries, vendors and refunds.' },
      { title: 'Bank & cash', copy: 'Accounts and balances.' },
      { title: 'Reconciliation', copy: 'Every payment against the ledger.' },
    ],
    keywords: ['mobile money Uganda', 'JPesa payments', 'payouts', 'payment reconciliation'],
    image: '/images/marketing/mobile-payment.jpg',
    related: ['invoicing', 'accounting', 'payroll', 'sales'],
  },
]

export const featureBySlug = (slug: string) => FEATURES.find((f) => f.slug === slug)
