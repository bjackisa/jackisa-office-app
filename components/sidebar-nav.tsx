'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  Users,
  Settings,
  LogOut,
  ChevronDown,
  ChevronRight,
  DollarSign,
  BookOpen,
  TrendingUp,
  Briefcase,
  GraduationCap,
  Menu,
  X,
  Bell,
  Search,
  Building2,
  ChevronsUpDown,
  Calculator,
  FileText,
  Receipt,
  Package,
  FileMinus,
  FilePlus,
  Percent,
  Book,
  UserCog,
  Wallet,
  Banknote,
  Clock,
  CalendarOff,
  Star,
  Award,
  ClipboardList,
  FileCheck,
  Calendar,
  ShoppingCart,
  PieChart,
  Share2,
  Scale,
  Layout,
  Headphones,
  Shield,
  CreditCard,
  UserPlus,
  Landmark,
  Heart,
  GitBranch,
  Compass,
  ArrowUpCircle,
  ArrowDownCircle,
  AlertTriangle,
  MessageSquareQuote,
  Lock,
  ShieldCheck,
  Ticket,
} from 'lucide-react'
import { useState, useMemo } from 'react'
import { useLicense } from '@/lib/lic/useLicense'
import type { User, Company, CompanyRole } from '@/types'

/**
 * Maps a route to the feature slug that gates it. Used to hide/lock nav items
 * the current tier or role does not unlock.
 */
const ROUTE_FEATURE: Record<string, string> = {
  '/app/payments': 'payments_hub',
  '/app/accounting': 'accounting',
  '/app/accounting/invoices': 'invoicing',
  '/app/accounting/expenses': 'expenses',
  '/app/accounting/vat': 'vat',
  '/app/accounting/income-tax': 'income_tax',
  '/app/accounting/ura': 'ura_efiling',
  '/app/accounting/bookkeeping': 'bookkeeping',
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

interface NavChild {
  label: string
  href: string
  icon: React.ReactNode
}

interface NavGroup {
  label: string
  icon: React.ReactNode
  children: NavChild[]
}

type NavEntry = { label: string; href: string; icon: React.ReactNode } | NavGroup

function isGroup(entry: NavEntry): entry is NavGroup {
  return 'children' in entry
}

const NAV: NavEntry[] = [
  { label: 'Dashboard', href: '/app', icon: <LayoutDashboard className="w-[18px] h-[18px]" /> },
  { label: 'Payments Hub', href: '/app/payments', icon: <CreditCard className="w-[18px] h-[18px]" /> },
  {
    label: 'Accounting & Finance',
    icon: <DollarSign className="w-[18px] h-[18px]" />,
    children: [
      { label: 'Overview', href: '/app/accounting', icon: <Calculator className="w-4 h-4" /> },
      { label: 'Invoices', href: '/app/accounting/invoices', icon: <FileText className="w-4 h-4" /> },
      { label: 'Expenses', href: '/app/accounting/expenses', icon: <Receipt className="w-4 h-4" /> },
      { label: 'Credit Notes', href: '/app/accounting/credit-notes', icon: <FileMinus className="w-4 h-4" /> },
      { label: 'Debit Notes', href: '/app/accounting/debit-notes', icon: <FilePlus className="w-4 h-4" /> },
      { label: 'Chart of Accounts', href: '/app/accounting/chart-of-accounts', icon: <BookOpen className="w-4 h-4" /> },
      { label: 'VAT Management', href: '/app/accounting/vat', icon: <Percent className="w-4 h-4" /> },
      { label: 'Income Tax', href: '/app/accounting/income-tax', icon: <Landmark className="w-4 h-4" /> },
      { label: 'URA e-Filing', href: '/app/accounting/ura', icon: <FileCheck className="w-4 h-4" /> },
      { label: 'Bookkeeping', href: '/app/accounting/bookkeeping', icon: <Book className="w-4 h-4" /> },
    ],
  },
  {
    label: 'HR & Payroll',
    icon: <Users className="w-[18px] h-[18px]" />,
    children: [
      { label: 'Overview', href: '/app/hr', icon: <Users className="w-4 h-4" /> },
      { label: 'Employees', href: '/app/hr/employees', icon: <UserCog className="w-4 h-4" /> },
      { label: 'Interview', href: '/app/hr/interview', icon: <MessageSquareQuote className="w-4 h-4" /> },
      { label: 'Salary Structures', href: '/app/hr/salary-structures', icon: <Wallet className="w-4 h-4" /> },
      { label: 'Payroll', href: '/app/hr/payroll', icon: <Banknote className="w-4 h-4" /> },
      { label: 'PAYE & Tax', href: '/app/hr/paye', icon: <Calculator className="w-4 h-4" /> },
      { label: 'Attendance', href: '/app/hr/attendance', icon: <Clock className="w-4 h-4" /> },
      { label: 'Leave Management', href: '/app/hr/leave', icon: <CalendarOff className="w-4 h-4" /> },
      { label: 'Performance', href: '/app/hr/performance', icon: <Star className="w-4 h-4" /> },
      { label: 'HR Points', href: '/app/hr/points', icon: <Award className="w-4 h-4" /> },
    ],
  },
  {
    label: 'Education',
    icon: <GraduationCap className="w-[18px] h-[18px]" />,
    children: [
      { label: 'Overview', href: '/app/education', icon: <GraduationCap className="w-4 h-4" /> },
      { label: 'Modules', href: '/app/education/modules', icon: <BookOpen className="w-4 h-4" /> },
      { label: 'Students', href: '/app/education/students', icon: <Users className="w-4 h-4" /> },
      { label: 'Coursework', href: '/app/education/coursework', icon: <ClipboardList className="w-4 h-4" /> },
      { label: 'Exams', href: '/app/education/exams', icon: <FileCheck className="w-4 h-4" /> },
      { label: 'Final Grades', href: '/app/education/grades', icon: <Award className="w-4 h-4" /> },
      { label: 'Schedules', href: '/app/education/schedules', icon: <Calendar className="w-4 h-4" /> },
    ],
  },
  {
    label: 'Sales & Marketing',
    icon: <TrendingUp className="w-[18px] h-[18px]" />,
    children: [
      { label: 'Overview', href: '/app/sales', icon: <TrendingUp className="w-4 h-4" /> },
      { label: 'Sales Orders', href: '/app/sales/orders', icon: <ShoppingCart className="w-4 h-4" /> },
      { label: 'Commissions', href: '/app/sales/commissions', icon: <DollarSign className="w-4 h-4" /> },
    ],
  },
  {
    label: 'Investment & Wealth',
    icon: <Landmark className="w-[18px] h-[18px]" />,
    children: [
      { label: 'Fund Dashboard', href: '/app/investment', icon: <TrendingUp className="w-4 h-4" /> },
      { label: 'My Investment', href: '/app/investment/my-portfolio', icon: <Wallet className="w-4 h-4" /> },
      { label: 'Buy Units', href: '/app/investment/buy', icon: <ArrowUpCircle className="w-4 h-4" /> },
      { label: 'Sell Units', href: '/app/investment/sell', icon: <ArrowDownCircle className="w-4 h-4" /> },
      { label: 'Portfolio Manager', href: '/app/investment/assets', icon: <PieChart className="w-4 h-4" /> },
      { label: 'Liabilities', href: '/app/investment/liabilities', icon: <AlertTriangle className="w-4 h-4" /> },
      { label: 'Revenue Share', href: '/app/investment/revenue-share', icon: <GitBranch className="w-4 h-4" /> },
      { label: 'Beneficiaries', href: '/app/investment/beneficiaries', icon: <Heart className="w-4 h-4" /> },
      { label: 'Investment Clubs', href: '/app/investment/clubs', icon: <Users className="w-4 h-4" /> },
      { label: 'Projections', href: '/app/investment/projections', icon: <Compass className="w-4 h-4" /> },
      { label: 'Reports', href: '/app/investment/reports', icon: <FileText className="w-4 h-4" /> },
    ],
  },
  {
    label: 'Business Tools',
    icon: <Briefcase className="w-[18px] h-[18px]" />,
    children: [
      { label: 'Dividends', href: '/app/dividends', icon: <PieChart className="w-4 h-4" /> },
      { label: 'Affiliate Program', href: '/app/affiliate', icon: <Share2 className="w-4 h-4" /> },
      { label: 'Legal Documents', href: '/app/legal', icon: <Scale className="w-4 h-4" /> },
      { label: 'CMS', href: '/app/cms', icon: <Layout className="w-4 h-4" /> },
      { label: 'Help Desk', href: '/app/helpdesk', icon: <Headphones className="w-4 h-4" /> },
    ],
  },
  {
    label: 'Administration',
    icon: <Settings className="w-[18px] h-[18px]" />,
    children: [
      { label: 'Company Settings', href: '/app/settings/company', icon: <Building2 className="w-4 h-4" /> },
      { label: 'Team Management', href: '/app/settings/team', icon: <UserPlus className="w-4 h-4" /> },
      { label: 'Roles & Permissions', href: '/app/settings/roles', icon: <Shield className="w-4 h-4" /> },
      { label: 'Subscription', href: '/app/settings/subscription', icon: <CreditCard className="w-4 h-4" /> },
      { label: 'Billing', href: '/app/settings/billing', icon: <Receipt className="w-4 h-4" /> },
    ],
  },
]

function NavGroupComponent({ group, collapsed }: { group: NavGroup; collapsed: boolean }) {
  const pathname = usePathname()
  const { can, loading } = useLicense()
  const isActive = group.children.some(c => pathname === c.href || pathname.startsWith(c.href + '/'))
  const [open, setOpen] = useState(isActive)

  const visibleChildren = group.children.map((child) => {
    const slug = featureForRoute(child.href)
    const allowed = !slug || loading || can(slug)
    return { ...child, allowed }
  })
  // Hide a group entirely when the whole group is locked out.
  if (!loading && visibleChildren.every((c) => !c.allowed)) {
    return null
  }

  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          'w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-all duration-200',
          isActive
            ? 'text-white bg-white/[0.08]'
            : 'text-white/50 hover:text-white/80 hover:bg-white/[0.04]'
        )}
      >
        <span className="flex-shrink-0 opacity-75">{group.icon}</span>
        {!collapsed && (
          <>
            <span className="flex-1 text-left truncate">{group.label}</span>
            <ChevronDown
              className={cn(
                'w-3.5 h-3.5 opacity-40 transition-transform duration-300 ease-out',
                open && 'rotate-180'
              )}
            />
          </>
        )}
      </button>
      {open && !collapsed && (
        <div className="mt-1 ml-[18px] pl-3 border-l border-white/[0.06] space-y-0.5">
          {visibleChildren.map(child => {
            const active = pathname === child.href
            if (!child.allowed) {
              return (
                <div
                  key={child.href}
                  className="flex items-center gap-2 px-2.5 py-[7px] rounded-lg text-[12.5px] text-white/20 cursor-not-allowed"
                  title="Upgrade your plan to unlock this"
                >
                  <span className="opacity-40">{child.icon}</span>
                  <span className="truncate">{child.label}</span>
                  <Lock className="w-3 h-3 ml-auto opacity-50" />
                </div>
              )
            }
            return (
              <Link
                key={child.href}
                href={child.href}
                className={cn(
                  'flex items-center gap-2 px-2.5 py-[7px] rounded-lg text-[12.5px] transition-all duration-200',
                  active
                    ? 'text-white bg-white/[0.12] font-medium'
                    : 'text-white/40 hover:text-white/70 hover:bg-white/[0.04]'
                )}
              >
                <span className="opacity-60">{child.icon}</span>
                <span className="truncate">{child.label}</span>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

interface SidebarNavProps {
  onLogout?: () => void
  companyName?: string
  userName?: string
  userEmail?: string
  userAvatar?: string | null
  companies?: { id: string; name: string; logo_url: string | null }[]
  onSwitchCompany?: (id: string) => void
  /** Platform owner, unlocks the package manager console. */
  isSuperAdmin?: boolean
}

export function SidebarNav({
  onLogout,
  companyName = 'Jackisa Office',
  userName = 'User',
  userEmail = '',
  userAvatar,
  companies = [],
  onSwitchCompany,
  isSuperAdmin = false,
}: SidebarNavProps) {
  const pathname = usePathname()
  const { can, loading: licenseLoading, tier, trial, badge } = useLicense()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [companySwitcherOpen, setCompanySwitcherOpen] = useState(false)

  const initials = useMemo(() => {
    return userName
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }, [userName])

  const sidebarContent = (
    <aside className="w-[264px] h-full bg-[hsl(224,40%,8%)] flex flex-col">
      {/* Brand Header */}
      <div className="px-5 pt-5 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-white/[0.06] p-1.5 flex items-center justify-center flex-shrink-0 ring-1 ring-white/[0.08]">
            <img
              src="https://res.cloudinary.com/dsijcu1om/image/upload/v1772089694/2_en3tei.png"
              alt="Jackisa Office logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <h1 className="text-white font-semibold text-[14px] tracking-tight leading-tight">Jackisa Office</h1>
            <p className="text-white/25 text-[10px] font-medium uppercase tracking-widest">Enterprise</p>
          </div>
        </div>
      </div>

      {/* Company Switcher */}
      <div className="px-3 mb-2">
        <button
          onClick={() => companies.length > 1 && setCompanySwitcherOpen(!companySwitcherOpen)}
          className={cn(
            'w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.06] transition-all duration-200',
            companies.length > 1 && 'hover:bg-white/[0.07] cursor-pointer'
          )}
        >
          <div className="w-7 h-7 rounded-lg bg-primary/15 flex items-center justify-center flex-shrink-0">
            <Building2 className="w-3.5 h-3.5 text-blue-400" />
          </div>
          <div className="flex-1 min-w-0 text-left">
            <p className="text-white/90 text-xs font-medium truncate">{companyName}</p>
            <p className="text-white/25 text-[10px]">Workspace</p>
          </div>
          {companies.length > 1 && (
            <ChevronsUpDown className="w-3.5 h-3.5 text-white/25 flex-shrink-0" />
          )}
        </button>
        {companySwitcherOpen && companies.length > 1 && (
          <div className="mt-1.5 rounded-xl bg-white/[0.04] border border-white/[0.06] overflow-hidden animate-scale-in">
            {companies.map(c => (
              <button
                key={c.id}
                onClick={() => {
                  onSwitchCompany?.(c.id)
                  setCompanySwitcherOpen(false)
                }}
                className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-white/50 hover:text-white/80 hover:bg-white/[0.04] transition-all duration-200"
              >
                <Building2 className="w-3.5 h-3.5" />
                <span className="truncate">{c.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Search */}
      <div className="px-3 mb-3">
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.05] transition-colors hover:bg-white/[0.05]">
          <Search className="w-3.5 h-3.5 text-white/20" />
          <span className="text-white/20 text-xs">Search...</span>
          <span className="ml-auto text-[10px] text-white/15 bg-white/[0.05] px-1.5 py-0.5 rounded-md font-mono">⌘K</span>
        </div>
      </div>

      {/* Divider */}
      <div className="mx-4 mb-2 h-px bg-white/[0.05]" />

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-1 space-y-0.5">
        {isSuperAdmin && (
          <Link
            href="/app/admin/catalog"
            className={cn(
              'flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-all duration-200',
              pathname === '/app/admin/catalog'
                ? 'text-white bg-primary/20 shadow-sm shadow-primary/10'
                : 'text-amber-300/80 hover:text-amber-200 hover:bg-white/[0.04]'
            )}
          >
            <span className="flex-shrink-0 opacity-80"><Package className="w-[18px] h-[18px]" /></span>
            <span>Package Manager</span>
          </Link>
        )}
        {isSuperAdmin && (
          <Link
            href="/app/admin/coupons"
            className={cn(
              'flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-all duration-200',
              pathname === '/app/admin/coupons'
                ? 'text-white bg-primary/20 shadow-sm shadow-primary/10'
                : 'text-amber-300/80 hover:text-amber-200 hover:bg-white/[0.04]'
            )}
          >
            <span className="flex-shrink-0 opacity-80"><Ticket className="w-[18px] h-[18px]" /></span>
            <span>Coupons</span>
          </Link>
        )}
        {isSuperAdmin && (
          <Link
            href="/app/admin/commissions"
            className={cn(
              'flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-all duration-200',
              pathname === '/app/admin/commissions'
                ? 'text-white bg-primary/20 shadow-sm shadow-primary/10'
                : 'text-amber-300/80 hover:text-amber-200 hover:bg-white/[0.04]'
            )}
          >
            <span className="flex-shrink-0 opacity-80"><Percent className="w-[18px] h-[18px]" /></span>
            <span>Store Commissions</span>
          </Link>
        )}
        {isSuperAdmin && (
          <Link
            href="/app/admin/settlements"
            className={cn(
              'flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-all duration-200',
              pathname === '/app/admin/settlements'
                ? 'text-white bg-primary/20 shadow-sm shadow-primary/10'
                : 'text-amber-300/80 hover:text-amber-200 hover:bg-white/[0.04]'
            )}
          >
            <span className="flex-shrink-0 opacity-80"><Banknote className="w-[18px] h-[18px]" /></span>
            <span>Settlements</span>
          </Link>
        )}
        {NAV.map(entry => {
          if (isGroup(entry)) {
            return <NavGroupComponent key={entry.label} group={entry} collapsed={false} />
          }
          const active = pathname === entry.href
          const slug = featureForRoute(entry.href)
          const allowed = !slug || licenseLoading || can(slug)
          if (!allowed) {
            return (
              <div
                key={entry.href}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium text-white/20 cursor-not-allowed"
                title="Upgrade your plan to unlock this"
              >
                <span className="flex-shrink-0 opacity-40">{entry.icon}</span>
                <span>{entry.label}</span>
                <Lock className="w-3 h-3 ml-auto opacity-50" />
              </div>
            )
          }
          return (
            <Link
              key={entry.href}
              href={entry.href}
              className={cn(
                'flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-all duration-200',
                active
                  ? 'text-white bg-primary/20 shadow-sm shadow-primary/10'
                  : 'text-white/50 hover:text-white/80 hover:bg-white/[0.04]'
              )}
            >
              <span className="flex-shrink-0 opacity-75">{entry.icon}</span>
              <span>{entry.label}</span>
            </Link>
          )
        })}
      </nav>

      {/* Licence status strip */}
      <div className="px-3 pb-1">
        <Link
          href="/app/settings/license"
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06] transition-all duration-200"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-white/70 text-[11px] font-medium truncate">
              {tier ? tier.charAt(0).toUpperCase() + tier.slice(1) : 'Basic'} plan
            </p>
            <p className="text-white/30 text-[10px] truncate">
              {trial?.active ? `Trial · ${trial.daysLeft}d left` : 'Manage licence'}
            </p>
          </div>
          {badge && (
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300">KYC</span>
          )}
        </Link>
      </div>

      {/* User Footer */}
      <div className="p-3 border-t border-white/[0.05]">
        <div className="flex items-center gap-2.5 px-2 py-2 rounded-xl hover:bg-white/[0.03] transition-colors duration-200">
          {userAvatar ? (
            <img src={userAvatar} alt="" className="w-8 h-8 rounded-full object-cover ring-2 ring-white/[0.08]" />
          ) : (
            <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center text-blue-300 text-xs font-semibold ring-2 ring-white/[0.06]">
              {initials}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-white/85 text-xs font-medium truncate">{userName}</p>
            <p className="text-white/25 text-[10px] truncate">{userEmail}</p>
          </div>
          <button
            onClick={onLogout}
            className="p-1.5 rounded-lg text-white/25 hover:text-red-400 hover:bg-white/[0.05] transition-all duration-200"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  )

  return (
    <>
      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-14 bg-[hsl(224,40%,8%)]/95 backdrop-blur-xl flex items-center justify-between px-4 z-50 border-b border-white/[0.06]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-white/[0.06] p-1.5 flex items-center justify-center ring-1 ring-white/[0.08]">
            <img
              src="https://res.cloudinary.com/dsijcu1om/image/upload/v1772089694/2_en3tei.png"
              alt="Jackisa Office logo"
              className="h-full w-full object-contain"
            />
          </div>
          <span className="text-white font-semibold text-sm tracking-tight">Jackisa Office</span>
        </div>
        <div className="flex items-center gap-1">
          <button className="p-2 rounded-lg text-white/40 hover:text-white/70 hover:bg-white/[0.05] transition-all duration-200">
            <Bell className="w-4.5 h-4.5" />
          </button>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-lg text-white/40 hover:text-white/70 hover:bg-white/[0.05] transition-all duration-200"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Desktop Sidebar */}
      <div className="hidden lg:block h-screen flex-shrink-0">
        {sidebarContent}
      </div>

      {/* Mobile Sidebar */}
      <div
        className={cn(
          'lg:hidden fixed left-0 top-0 bottom-0 z-50 transition-transform duration-300',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {sidebarContent}
      </div>

      {/* Mobile Spacer */}
      <div className="lg:hidden h-14" />
    </>
  )
}
