export type Plan = {
  name: string
  code: string
  annualCode: string
  monthly: number
  annual: number
  copy: string
  featured?: boolean
  features: string[]
}

export const PLANS: Plan[] = [
  {
    name: 'Starter',
    code: 'basic_1m',
    annualCode: 'basic_12m',
    monthly: 25000,
    annual: 264000,
    copy: 'Get organised and in control.',
    features: [
      'Invoicing and expenses',
      'Real ledger bookkeeping',
      'Staff records and attendance',
      'PAYE and VAT tracking',
      'Mobile money collections',
    ],
  },
  {
    name: 'Growth',
    code: 'pro_1m',
    annualCode: 'pro_12m',
    monthly: 75000,
    annual: 792000,
    copy: 'Run the whole business.',
    featured: true,
    features: [
      'Everything in Starter',
      'Payroll paid from your account',
      'Performance and HR points',
      'Sales, commissions and affiliates',
      'School and education module',
    ],
  },
  {
    name: 'Enterprise',
    code: 'platinum_1m',
    annualCode: 'platinum_12m',
    monthly: 150000,
    annual: 1584000,
    copy: 'For funds, groups and scale.',
    features: [
      'Everything in Growth',
      'Unit trusts, NAV and dividends',
      'Income tax evaluator',
      'KYC and gold verification',
      'API access and integrations',
    ],
  },
]

export const PLAN_COMPARISON = [
  { group: 'Finance', feature: 'Invoicing, expenses and ledger', starter: true, growth: true, enterprise: true },
  { group: 'Finance', feature: 'VAT and PAYE tracking', starter: true, growth: true, enterprise: true },
  { group: 'Finance', feature: 'Mobile money collections', starter: true, growth: true, enterprise: true },
  { group: 'People', feature: 'Staff records and attendance', starter: true, growth: true, enterprise: true },
  { group: 'People', feature: 'Payroll paid from your account', starter: false, growth: true, enterprise: true },
  { group: 'People', feature: 'Performance and HR points', starter: false, growth: true, enterprise: true },
  { group: 'Revenue', feature: 'Sales, commissions and affiliates', starter: false, growth: true, enterprise: true },
  { group: 'Revenue', feature: 'School and education module', starter: false, growth: true, enterprise: true },
  { group: 'Capital', feature: 'Unit trusts, NAV and dividends', starter: false, growth: false, enterprise: true },
  { group: 'Capital', feature: 'Income tax evaluator', starter: false, growth: false, enterprise: true },
  { group: 'Control', feature: 'Role-based access and audit trail', starter: true, growth: true, enterprise: true },
  { group: 'Control', feature: 'API access and integrations', starter: false, growth: false, enterprise: true },
]
