import {
  LayoutDashboard,
  CreditCard,
  DollarSign,
  Calculator,
  FileText,
  Receipt,
  FileMinus,
  FilePlus,
  BookOpen,
  Percent,
  Landmark,
  FileCheck,
  Book,
  Banknote,
  Users,
  Truck,
  Package,
  Globe,
  UserCog,
  MessageSquareQuote,
  Wallet,
  Clock,
  CalendarOff,
  Star,
  Award,
  GraduationCap,
  ClipboardList,
  Calendar,
  TrendingUp,
  ShoppingCart,
  PieChart,
  ArrowUpCircle,
  ArrowDownCircle,
  AlertTriangle,
  GitBranch,
  Heart,
  Compass,
  Briefcase,
  Share2,
  Scale,
  Layout,
  Headphones,
  Settings,
  Building2,
  UserPlus,
  Shield,
  Ticket,
  Store,
  Percent as PercentIcon,
  type LucideIcon,
} from 'lucide-react'

/** Maps a route to the feature slug that gates it. */
export const ROUTE_FEATURE: Record<string, string> = {
  '/app/payments': 'payments_hub',
  '/app/accounting': 'accounting',
  '/app/accounting/invoices': 'invoicing',
  '/app/accounting/expenses': 'expenses',
  '/app/accounting/vat': 'vat',
  '/app/accounting/income-tax': 'income_tax',
  '/app/accounting/ura': 'ura_efiling',
  '/app/accounting/bookkeeping': 'bookkeeping',
  '/app/clients': 'invoicing',
  '/app/suppliers': 'invoicing',
  '/app/catalog': 'invoicing',
  '/app/domains': 'invoicing',
  '/app/hr': 'hr',
  '/app/hr/payroll': 'payroll',
  '/app/hr/paye': 'paye',
  '/app/hr/attendance': 'attendance',
  '/app/hr/leave': 'leave',
  '/app/hr/performance': 'performance',
  '/app/hr/points': 'hr_points',
  '/app/education': 'education',
  '/app/education/students': 'students',
  '/app/education/coursework': 'coursework',
  '/app/sales': 'sales',
  '/app/sales/commissions': 'commissions',
  '/app/sales/jumia': 'sales',
  '/app/affiliate': 'affiliate',
  '/app/investment': 'investment',
  '/app/investment/my-portfolio': 'unit_trust',
  '/app/dividends': 'dividends',
  '/app/legal': 'legal',
  '/app/cms': 'cms',
  '/app/helpdesk': 'helpdesk',
}

export function featureForRoute(href: string): string | undefined {
  if (ROUTE_FEATURE[href]) return ROUTE_FEATURE[href]
  const match = Object.keys(ROUTE_FEATURE)
    .filter((route) => href.startsWith(route + '/'))
    .sort((a, b) => b.length - a.length)[0]
  return match ? ROUTE_FEATURE[match] : undefined
}

export interface NavItem {
  label: string
  href: string
  icon: LucideIcon
  feature?: string
  superAdminOnly?: boolean
  countKey?: 'notifications' | 'approvals'
}

export interface NavGroup {
  label: string
  icon: LucideIcon
  items: NavItem[]
  defaultOpen?: boolean
}

export interface NavSection {
  label: string
  items: Array<NavItem | NavGroup>
}

export function isNavGroup(entry: NavItem | NavGroup): entry is NavGroup {
  return 'items' in entry
}

export const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Workspace',
    items: [
      { label: 'Dashboard', href: '/app', icon: LayoutDashboard },
      { label: 'Payments', href: '/app/payments', icon: CreditCard, feature: 'payments_hub' },
    ],
  },
  {
    label: 'Finance',
    items: [
      {
        label: 'Accounting',
        icon: DollarSign,
        items: [
          { label: 'Overview', href: '/app/accounting', icon: Calculator, feature: 'accounting' },
          { label: 'Invoices', href: '/app/accounting/invoices', icon: FileText, feature: 'invoicing' },
          { label: 'Expenses', href: '/app/accounting/expenses', icon: Receipt, feature: 'expenses' },
          { label: 'Credit notes', href: '/app/accounting/credit-notes', icon: FileMinus, feature: 'invoicing' },
          { label: 'Debit notes', href: '/app/accounting/debit-notes', icon: FilePlus, feature: 'invoicing' },
          { label: 'Chart of accounts', href: '/app/accounting/chart-of-accounts', icon: BookOpen, feature: 'accounting' },
          { label: 'VAT', href: '/app/accounting/vat', icon: Percent, feature: 'vat' },
          { label: 'Income tax', href: '/app/accounting/income-tax', icon: Landmark, feature: 'income_tax' },
          { label: 'URA e-filing', href: '/app/accounting/ura', icon: FileCheck, feature: 'ura_efiling' },
          { label: 'Bookkeeping', href: '/app/accounting/bookkeeping', icon: Book, feature: 'bookkeeping' },
          { label: 'Commission settlements', href: '/app/accounting/commission-settlements', icon: Banknote, superAdminOnly: true },
        ],
      },
      {
        label: 'Clients & catalogue',
        icon: Users,
        items: [
          { label: 'Clients', href: '/app/clients', icon: Users, feature: 'invoicing' },
          { label: 'Suppliers', href: '/app/suppliers', icon: Truck, feature: 'invoicing' },
          { label: 'Products & services', href: '/app/catalog', icon: Package, feature: 'invoicing' },
          { label: 'Domains', href: '/app/domains', icon: Globe, feature: 'invoicing' },
        ],
      },
    ],
  },
  {
    label: 'People',
    items: [
      {
        label: 'HR & payroll',
        icon: UserCog,
        items: [
          { label: 'Overview', href: '/app/hr', icon: Users, feature: 'hr' },
          { label: 'Employees', href: '/app/hr/employees', icon: UserCog, feature: 'hr' },
          { label: 'Interview', href: '/app/hr/interview', icon: MessageSquareQuote, feature: 'hr' },
          { label: 'Salary structures', href: '/app/hr/salary-structures', icon: Wallet, feature: 'payroll' },
          { label: 'Payroll', href: '/app/hr/payroll', icon: Banknote, feature: 'payroll' },
          { label: 'PAYE & tax', href: '/app/hr/paye', icon: Calculator, feature: 'paye' },
          { label: 'Attendance', href: '/app/hr/attendance', icon: Clock, feature: 'attendance' },
          { label: 'Leave', href: '/app/hr/leave', icon: CalendarOff, feature: 'leave' },
          { label: 'Performance', href: '/app/hr/performance', icon: Star, feature: 'performance' },
          { label: 'HR points', href: '/app/hr/points', icon: Award, feature: 'hr_points' },
        ],
      },
      {
        label: 'Education',
        icon: GraduationCap,
        items: [
          { label: 'Overview', href: '/app/education', icon: GraduationCap, feature: 'education' },
          { label: 'Modules', href: '/app/education/modules', icon: BookOpen, feature: 'education' },
          { label: 'Students', href: '/app/education/students', icon: Users, feature: 'students' },
          { label: 'Coursework', href: '/app/education/coursework', icon: ClipboardList, feature: 'coursework' },
          { label: 'Exams', href: '/app/education/exams', icon: FileCheck, feature: 'education' },
          { label: 'Final grades', href: '/app/education/grades', icon: Award, feature: 'education' },
          { label: 'Schedules', href: '/app/education/schedules', icon: Calendar, feature: 'education' },
        ],
      },
    ],
  },
  {
    label: 'Revenue',
    items: [
      {
        label: 'Sales & marketing',
        icon: TrendingUp,
        items: [
          { label: 'Overview', href: '/app/sales', icon: TrendingUp, feature: 'sales' },
          { label: 'Sales orders', href: '/app/sales/orders', icon: ShoppingCart, feature: 'sales' },
          { label: 'Jumia orders', href: '/app/sales/jumia', icon: Package, feature: 'sales' },
          { label: 'Commissions', href: '/app/sales/commissions', icon: DollarSign, feature: 'commissions' },
          { label: 'Store commissions', href: '/app/sales/commission', icon: PercentIcon, superAdminOnly: true },
        ],
      },
    ],
  },
  {
    label: 'Capital',
    items: [
      {
        label: 'Investment & wealth',
        icon: Landmark,
        items: [
          { label: 'Fund dashboard', href: '/app/investment', icon: TrendingUp, feature: 'investment' },
          { label: 'My investment', href: '/app/investment/my-portfolio', icon: Wallet, feature: 'unit_trust' },
          { label: 'Buy units', href: '/app/investment/buy', icon: ArrowUpCircle, feature: 'investment' },
          { label: 'Sell units', href: '/app/investment/sell', icon: ArrowDownCircle, feature: 'investment' },
          { label: 'Assets', href: '/app/investment/assets', icon: PieChart, feature: 'investment' },
          { label: 'Liabilities', href: '/app/investment/liabilities', icon: AlertTriangle, feature: 'investment' },
          { label: 'Revenue share', href: '/app/investment/revenue-share', icon: GitBranch, feature: 'investment' },
          { label: 'Beneficiaries', href: '/app/investment/beneficiaries', icon: Heart, feature: 'investment' },
          { label: 'Clubs', href: '/app/investment/clubs', icon: Users, feature: 'investment' },
          { label: 'Projections', href: '/app/investment/projections', icon: Compass, feature: 'investment' },
          { label: 'Reports', href: '/app/investment/reports', icon: FileText, feature: 'investment' },
        ],
      },
    ],
  },
  {
    label: 'Tools',
    items: [
      {
        label: 'Business tools',
        icon: Briefcase,
        items: [
          { label: 'Dividends', href: '/app/dividends', icon: PieChart, feature: 'dividends' },
          { label: 'Affiliate program', href: '/app/affiliate', icon: Share2, feature: 'affiliate' },
          { label: 'Legal documents', href: '/app/legal', icon: Scale, feature: 'legal' },
          { label: 'CMS', href: '/app/cms', icon: Layout, feature: 'cms' },
          { label: 'Help desk', href: '/app/helpdesk', icon: Headphones, feature: 'helpdesk' },
        ],
      },
    ],
  },
  {
    label: 'Admin',
    items: [
      {
        label: 'Administration',
        icon: Settings,
        items: [
          { label: 'Company settings', href: '/app/settings/company', icon: Building2 },
          { label: 'Team', href: '/app/settings/team', icon: UserPlus },
          { label: 'Roles & permissions', href: '/app/settings/roles', icon: Shield },
          { label: 'Subscription', href: '/app/settings/subscription', icon: CreditCard },
          { label: 'Billing', href: '/app/settings/billing', icon: Receipt },
          { label: 'Licence', href: '/app/settings/license', icon: Shield },
        ],
      },
      {
        label: 'Platform',
        icon: Store,
        items: [
          { label: 'Package manager', href: '/app/admin/catalog', icon: Package, superAdminOnly: true },
          { label: 'Coupons', href: '/app/admin/coupons', icon: Ticket, superAdminOnly: true },
          { label: 'Platform commissions', href: '/app/admin/commissions', icon: PercentIcon, superAdminOnly: true },
        ],
      },
    ],
  },
]

export function allNavItems(): NavItem[] {
  const items: NavItem[] = []
  for (const section of NAV_SECTIONS) {
    for (const entry of section.items) {
      if (isNavGroup(entry)) items.push(...entry.items)
      else items.push(entry)
    }
  }
  return items
}

export function findActiveNavHref(pathname: string): string | undefined {
  let best: string | undefined
  for (const section of NAV_SECTIONS) {
    for (const entry of section.items) {
      const items = isNavGroup(entry) ? entry.items : [entry]
      for (const item of items) {
        if (item.href === '/app' && pathname !== '/app' && pathname !== '/app/') continue
        const matches = pathname === item.href || (item.href !== '/app' && pathname.startsWith(item.href + '/'))
        if (matches && (!best || item.href.length > best.length)) best = item.href
      }
    }
  }
  return best
}

export function isNavItemActive(pathname: string, href: string): boolean {
  return findActiveNavHref(pathname) === href
}

export function findNavTrail(pathname: string): { section?: string; group?: string; item?: string } {
  const activeHref = findActiveNavHref(pathname)
  if (!activeHref) return {}
  for (const section of NAV_SECTIONS) {
    for (const entry of section.items) {
      if (isNavGroup(entry)) {
        const item = entry.items.find((candidate) => candidate.href === activeHref)
        if (item) return { section: section.label, group: entry.label, item: item.label }
      } else if (entry.href === activeHref) {
        return { section: section.label, item: entry.label }
      }
    }
  }
  return {}
}
