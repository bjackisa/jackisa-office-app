# Jackisa Office — Dashboard & Product UI Redesign Plan

**Status:** proposal, ready to execute
**Date:** 16 December 2026
**Scope:** the authenticated product (`app/app/**`), the application shell, every shared component, the auth screens, and the design system that connects them.
**Out of scope:** database schema, accounting/tax business rules, licence enforcement logic, the public marketing site, the Android app.

---

## 1. Executive summary

Jackisa Office has 64 dashboard pages and roughly 19,000 lines of page code. The product works, but it is assembled page by page: each screen re-implements its own header, stat cards, table, filters, dialogs, empty state, and notification. That is why the UI feels busy in some places, thin in others, and inconsistent everywhere.

This is not a repaint. It is a systemisation:

- **one shell** for every authenticated page;
- **one token set** for colour, type, spacing, radius, elevation, and motion;
- **six page templates** (list, detail, overview, settings, wizard, auth);
- **one table, one dialog, one toast, one status vocabulary**;
- **one data-access layer** with cache, retry, error, and loading states.

The design direction is **Quiet Enterprise**: a calm neutral canvas, a deep ink rail, a single cobalt accent, hairline borders, tabular numbers, and copy that stays out of the way. It should feel like a tool a finance team uses all day, not a landing page.

### Target outcomes

| Outcome | Measure |
| --- | --- |
| Every page looks like the same product | 100% of pages use the shared shell, header, table, and state components |
| Faster navigation | Any module reachable in ≤2 clicks; any record in ≤3 |
| Less noise | Zero explanatory subtitles; zero marketing copy inside the product |
| Designed states | Loading, empty, no-results, error, locked, dense, offline all designed once |
| First-class themes | Light and dark audited on every page |
| No logic regressions | `lib/finance`, `lib/lic`, `lib/ura`, `lib/investment-*`, `lib/education` semantics unchanged |

---

## 2. Design north star

> **The interface disappears; the work remains.**

Five tests for every screen:

1. Can a first-time user tell what this page is for within three seconds?
2. Is there exactly one primary action?
3. Is the most important number the largest thing on the screen?
4. Does every element earn its space? If it only explains the page, delete it.
5. Does it look like the page next to it?

---

## 3. What we have today

### 3.1 Footprint

| Area | Pages | Representative routes |
| --- | --- | --- |
| Accounting & finance | 11 | invoices, expenses, credit notes, debit notes, VAT, income tax, URA, bookkeeping, chart of accounts, commission settlements |
| Clients, suppliers & catalogue | 6 | clients, suppliers, catalog, domains, payments, dashboard |
| HR & payroll | 10 | employees, payroll, PAYE, attendance, leave, performance, points, salary structures, interview |
| Education | 7 | modules, students, coursework, exams, grades, schedules, overview |
| Sales & marketing | 4 | orders, commissions, store commissions, overview |
| Investment & wealth | 11 | fund dashboard, portfolio, buy, sell, assets, liabilities, revenue share, beneficiaries, clubs, projections, reports |
| Administration | 4 | package manager, coupons, commissions, settlements |
| Settings | 6 | company, team, roles, subscription, billing, licence |
| Auth | 8 | login, register, join, verify, reset, forgot, find company, callback |

### 3.2 Design debt, measured

| Symptom | Count | Consequence |
| --- | --- | --- |
| Pages with local stat-card markup | 26 | Values, spacing, and type scale drift from page to page |
| Pages using `premium-table` | 38 | Global CSS is doing component work |
| Pages with raw `<table>` | 41 | No shared sorting, selection, pagination, or mobile layout |
| Native `<select>` elements | 75 | Inconsistent height, focus, and dark-mode rendering |
| Raw `<button>` elements | 65 | Mixed hit areas, focus rings, and hover states |
| Uses of global `badge-*` classes | 83 | Status meaning is duplicated in every page |
| `window.prompt` / `window.confirm` | 13 | Browser dialogs break the product feel |
| Gradient stat blocks | 19 | Decoration competes with the data |
| Pages with `stagger-children` animation | 21 | Motion on every navigation feels slow |
| `text-[10px]` / `text-[11px]` uses | 234 | Primary content is too small to scan |
| Toast notifications | 0 | Feedback is inline, easy to miss, and inconsistent |
| Charts | 0 | `recharts` is installed but unused |
| Command palette | 0 | `cmdk` is installed but unused |
| Dark-mode toggle | 0 | Dark tokens exist, `ThemeProvider` is never mounted |

The shadcn layer is present but mostly dormant. `command`, `dropdown-menu`, `progress`, `avatar`, `pagination`, `breadcrumb`, `alert`, `sheet`, `tabs`, `tooltip`, and `skeleton` are installed and barely used. We will activate this layer instead of adding a new UI library.

### 3.3 What already works and should be kept

- The dark ink rail is a strong anchor. Keep the idea; refine the execution.
- Card-based composition and a 1400px content width are sensible.
- Business logic is well separated in `lib/finance`, `lib/lic`, `lib/ura`, `lib/investment-*`, and `lib/education`.
- Industry profiles (`lib/industries.ts`) and licence gating give us personalisation hooks.
- The logo and cobalt brand are recognisable.

---

## 4. Design principles

1. **One shell, one rhythm.** Navigation, page padding, headers, tables, and dialogs are identical everywhere.
2. **Data first.** The most important number is the largest element. Chrome recedes.
3. **One primary action per screen.** Secondary actions are quiet; destructive actions are separated.
4. **Progressive disclosure.** Show the decision, not the implementation. Details live in drawers, tabs, and sheets.
5. **Consistency by construction.** Pages compose templates. A page never defines its own stat card or table.
6. **States are screens.** Loading, empty, no-results, error, locked, and dense states are designed once.
7. **Accessible by default.** Keyboard, focus, contrast, labels, and reduced motion are not a later pass.
8. **Copy is UI.** Labels and values carry the screen. No restating, no marketing, no filler.

---

## 5. Visual language

### 5.1 Colour

One accent. Semantic colour only for state. No decorative gradients.

| Role | Light | Dark | Used for |
| --- | --- | --- | --- |
| Canvas | `#F5F7FA` | `#0B1018` | Page background |
| Surface | `#FFFFFF` | `#121926` | Cards, tables, panels |
| Surface 2 | `#F8FAFC` | `#171F2D` | Toolbars, inset rows |
| Ink | `#0F172A` | `#E8ECF4` | Primary text |
| Ink 2 | `#334155` | `#C3CBD9` | Secondary text |
| Muted | `#64748B` | `#8A94A6` | Labels, metadata |
| Faint | `#94A3B8` | `#64748B` | Placeholders, disabled |
| Line | `#E2E8F0` | `#1E2633` | Borders, dividers |
| Accent | `#2557D6` | `#6D8DFF` | Primary action, active nav, links, focus |
| Accent soft | `#EEF3FF` | `#17233F` | Active nav background, selected rows |
| Success | `#0B8A5F` | `#34D399` | Paid, active, healthy |
| Warning | `#B45309` | `#FBBF24` | Pending, due soon, attention |
| Danger | `#DC2626` | `#F87171` | Failed, overdue, destructive |
| Info | `#0284C7` | `#38BDF8` | Neutral system information |

**Rules**

- Accent is for action and current location only. Never for decoration.
- Semantic colour appears as text, dot, or soft background. Never as a large gradient panel.
- Charts use the chart palette: cobalt, teal, amber, violet, slate.
- Pages never use `bg-emerald-50`, `bg-red-50`, `bg-blue-50`, etc. They use semantic tokens.

### 5.2 Typography

**Family:** Inter for UI. Tabular numerals for every money value, count, and date.

| Token | Size / line | Weight | Tracking | Use |
| --- | --- | --- | --- | --- |
| `display` | 28 / 34 | 600 | -0.03em | Auth and empty-workspace headlines only |
| `title` | 22 / 28 | 600 | -0.02em | Page title |
| `heading` | 15 / 22 | 600 | -0.01em | Card and section titles |
| `body` | 14 / 20 | 400 | 0 | Default text |
| `body-strong` | 14 / 20 | 500 | 0 | Table primary cell, labels |
| `small` | 13 / 18 | 400 | 0 | Metadata, helper text |
| `caption` | 12 / 16 | 500 | 0 | Timestamps, secondary metadata |
| `micro` | 11 / 14 | 600 | 0.08em | Table headers, nav section labels (uppercase only) |

**Rules**

- Body text is 13–14px. 10–11px is reserved for table headers and timestamps.
- Three weights per screen maximum: 400, 500, 600.
- Money and counts use `font-variant-numeric: tabular-nums`.
- Do not override Tailwind's `text-sm` globally while 64 pages depend on it. Add semantic `type-*` utilities and migrate page by page.

### 5.3 Layout and spacing

- 4px base unit; 8pt rhythm.
- Page padding: 24px mobile, 32px desktop.
- Content max width: 1440px. Form reading width: 720px.
- Card padding: 20px standard, 16px dense.
- Grid gutter: 20px. KPI row: 4-up ≥1024px, 2-up ≥640px, 1-up below.
- Sidebar: 260px expanded, 72px collapsed. Top bar: 56px.
- Table row height: 52px standard, 44px compact. Header: 40px.

### 5.4 Radius, borders, elevation

- Radius: 8px controls, 12px cards, 16px panels, full for pills.
- Borders are 1px `--line`. Cards rest flat; elevation is for overlays and hover only.
- Elevation:
  - `shadow-1`: `0 1px 2px rgba(15,23,42,.04)`
  - `shadow-2`: `0 4px 12px rgba(15,23,42,.06)`
  - `shadow-3`: `0 12px 32px rgba(15,23,42,.10)`
- No coloured glows. No glassmorphism in product surfaces.

### 5.5 Motion

- Micro interactions: 120ms. Standard: 180ms. Overlays: 240ms.
- Ease: `cubic-bezier(.2,.8,.2,1)`.
- Animate opacity and transform only. Do not animate layout except accordions.
- One 150ms page fade. No stagger on data pages.
- Respect `prefers-reduced-motion: reduce`.

### 5.6 Iconography

- Lucide only.
- 16px inside controls, 18px in navigation, 20px in page headers, 24px in empty states.
- Stroke 1.75. No filled icons except status dots.
- Icon-only buttons always have a tooltip and an `aria-label`.

### 5.7 Data visualisation

`recharts` is already installed.

- Four horizontal gridlines; no vertical grid.
- Axis labels 11px muted; no legend unless there are more than two series.
- Area chart for cash flow over time; bar chart for comparisons; donut only for composition with ≤5 slices; sparkline inside KPI cards.
- Tooltip: surface, 1px border, 8px radius, tabular values.
- Empty chart: axes plus one line, “No data in this period”, and the period switch.

### 5.8 Copy and content

**Rules**

- A page title is a noun. No subtitle that restates it.
- A button is a verb and an object: “New invoice”, “Run payroll”, “Invite member”.
- No “Welcome back”, no “Here is what is happening”, no exclamation marks, no emoji.
- Empty state: one sentence and one action.
- Error: what happened and what to do next.
- Helper text only for irreversible actions, tax rules, and KYC.
- Sentence case everywhere except table headers and nav section labels.

**Before / after**

| Before | After |
| --- | --- |
| “Financial overview and management” under “Accounting” | Delete the subtitle |
| “All transactions across every module: Cash & Jackisa Pay” | Delete the subtitle |
| “Activity from your team will appear here” | “No activity yet.” |
| “Welcome back, Joseph” hero banner | “Dashboard” and the date |
| “Search anything…” | “Search” with a `⌘K` hint |
| “No invoices” in a 16px table cell | “No invoices yet.” with a “New invoice” action |
| “Loading” text row | Skeleton rows that match the table |
| “Upgrade your plan to unlock this” tooltip | “Available on Pro” in a lock sheet |

---

## 6. Application shell

### 6.1 Desktop sidebar

```
┌────────────────────┬──────────────────────────────────────────────────┐
│  J  Jackisa Office │  Finance / Invoices            ⌘K   +   ?  ◔  JD │
│  Acme Workspace    ├──────────────────────────────────────────────────┤
│  ⌘K Search         │                                                  │
│                    │  Invoices                            New invoice  │
│  WORKSPACE         │  18 open · 3 overdue                             │
│  ▸ Dashboard       │                                                  │
│  ▸ Payments     3  │  [ Invoiced ] [ Collected ] [ Outstanding ] [ ]  │
│                    │                                                  │
│  FINANCE           │  ┌────────────────────────────────────────────┐  │
│  ▾ Accounting      │  │ Search        Status ▾   Date ▾   Export   │  │
│      Overview      │  ├────────────────────────────────────────────┤  │
│      Invoices  3   │  │ INV-0042  Acme Ltd      UGX 1,240,000  Paid│  │
│      Expenses      │  │ INV-0041  Kigo Co       UGX   860,000  Due │  │
│      VAT           │  │ ...                                        │  │
│  ▸ Clients         │  └────────────────────────────────────────────┘  │
│  ▸ HR & Payroll    │                                                  │
│  ▸ Education       │                                                  │
│  ▸ Sales           │                                                  │
│  ▸ Investment      │                                                  │
│  ▸ Tools           │                                                  │
│  ▸ Admin           │                                                  │
│                    │                                                  │
│  Pro · 42 days     │                                                  │
│  JD Jane Doe       │                                                  │
└────────────────────┴──────────────────────────────────────────────────┘
```

**Specification**

- Width 260px, collapsible to 72px; collapsed state persisted in `localStorage`.
- Section labels: 11px uppercase, 0.08em, muted.
- Group row 36px; child row 32px; indent 12px; 2px active bar.
- Active state: `accent-soft` background, accent text, accent bar. Hover: surface-2.
- Counts only for actionable items: approvals, failed payments, overdue invoices. No decorative counts.
- The search field leaves the sidebar and becomes a palette trigger in the top bar.
- Plan card: tier, renewal or trial days, one line, links to billing.
- User row: avatar, name, role, menu. Sign-out lives in the menu, not as a bare icon.
- Admin items appear only for super admins.
- Mobile uses the same navigation config in a drawer.

### 6.2 Top bar

- 56px, sticky, surface background, 1px bottom border.
- Left: breadcrumb (`Finance / Invoices`) on scroll it becomes the page title.
- Right: search trigger (`⌘K`), Create menu, notifications, help, theme toggle, avatar menu.
- No second search input. No duplicate navigation.

### 6.3 Command palette

`cmdk` is installed.

- Opens with `⌘K` / `Ctrl K`.
- Groups: Navigate, Create, Recent, Help.
- Fuzzy search over routes, clients, invoices, employees, and products.
- Actions respect permissions and licence gates.
- Recent items stored locally.
- Keyboard: arrows, enter, escape; focus returns to the trigger.

### 6.4 Notifications

- Sheet from the right, 380px.
- Groups: Today, Earlier.
- Unread dot, mark all read, deep link to the record.
- Bell badge caps at `9+`.
- Empty state: “No notifications.”

### 6.5 Workspace and user menus

- Workspace switcher: logo or initials, workspace name, role, “Switch workspace”.
- User menu: profile, settings, theme, help, sign out.
- `DropdownMenu` from the existing shadcn layer.

### 6.6 Mobile

- Top bar 56px with menu, title, notifications.
- Drawer for full navigation.
- Bottom bar with five destinations: Home, Inbox, Create, Approvals, More.
- Tables become stacked cards with a primary value, secondary metadata, and an overflow menu.
- Filters open in a sheet; the toolbar keeps search and filter count.
- Touch targets 44px; safe-area insets respected.

### 6.7 Shell states

- Boot: skeleton shell (sidebar + header + content blocks), not a full-screen spinner.
- No workspace: workspace chooser with one clear action.
- Licence locked: inline lock panel inside the page, not a dead end.
- Offline: thin banner with retry.

---

## 7. Dashboard redesign

The current dashboard opens with a marketing hero, a quick-action card grid with descriptions, and side cards that duplicate settings. The redesign turns it into a **command centre**: what happened, what needs attention, what to do next.

### 7.1 Layout

```
Dashboard                                        Tuesday, 16 December   [New ▾]

┌─────────────────┬─────────────────┬─────────────────┬─────────────────┐
│ Collected 30d   │ Outstanding     │ Payroll due     │ Active team     │
│ UGX 12,480,000  │ UGX 4,120,000   │ UGX 3,800,000   │ 24              │
│ ↑ 8.4%  ▁▂▃▅▆   │ 6 invoices      │ 22 Dec         │ 2 on leave      │
└─────────────────┴─────────────────┴─────────────────┴─────────────────┘

┌───────────────────────────────────────────────┬───────────────────────┐
│ Cash flow                        30d 90d 12m  │ Needs attention       │
│                                               │ ● 3 overdue invoices  │
│        ╱╲       ╱╲                            │ ● 2 leave requests    │
│   ╱╲  ╱  ╲  ╱╲╱  ╲                           │ ● 1 failed payment    │
│  ╱  ╲╱    ╲╱      ╲                          │ ○ Storage 72% used    │
│                                               │                       │
│  — Collected   — Spent                        │ [Review all]          │
└───────────────────────────────────────────────┴───────────────────────┘

┌───────────────────────────────────────────────┬───────────────────────┐
│ Recent activity                               │ Workspace health      │
│ You approved INV-0042             12m ago     │ Licence    Pro   ✓    │
│ Maya created a sales order         1h ago     │ Storage    72%   ▓▓▓░ │
│ Amina invited a team member        3h ago     │ KYC        Verified ✓ │
│                                               │ Payments   Connected │
└───────────────────────────────────────────────┴───────────────────────┘
```

### 7.2 Widgets and data contract

| Widget | Source | Fallback | Action |
| --- | --- | --- | --- |
| Collected 30d | `payments` where `direction=collection`, `status=success` | Sum of `invoices.paid_amount` | Payments hub |
| Outstanding | `invoices` status `approved`, `partially_paid`, `overdue` | `0` with “No open invoices” | Invoices |
| Payroll due | Payroll module / `salary_structures` | “Set up payroll” | Payroll |
| Active team | `company_employees` where `status=active` | `0` | Employees |
| Cash flow | `payments` and `expenses` grouped by week | Empty chart with period switch | Accounting |
| Needs attention | Overdue invoices, pending leave, failed payments, storage, licence, KYC | “All clear” | Deep links |
| Recent activity | `activity_logs` | “No activity yet.” | Activity |
| Workspace health | `storage_usage`, `company_subscriptions`, licence, `companies.verified` | Setup prompts | Settings |

All queries must be resilient: if a table or column is missing, the widget shows its empty state, not a broken page.

### 7.3 Industry variants

The shell stays the same. The KPI labels and attention queue change with `profileFor(industry)`.

| Industry | KPI row | Attention queue |
| --- | --- | --- |
| Education | Students, Fees collected, Modules, Pass rate | Ungraded exams, unpaid fees, schedule conflicts |
| Interiors / retail | Orders, Quotes, Deliveries, Revenue | Overdue orders, unpaid invoices, low stock |
| Professional services | Revenue, Utilisation, Outstanding, Team | Overdue invoices, unassigned tickets, leave |
| Generic | Collected, Outstanding, Payroll, Team | Overdue invoices, failed payments, approvals |

### 7.4 Removed from the dashboard

- The gradient welcome banner and the greeting copy.
- The six quick-action cards with descriptions.
- The duplicate subscription card.
- The investment fund card (it belongs on `/app/investment`).
- The storage card as a standalone panel (it becomes a health row).
- The “events today” badge unless it links to something actionable.

---

## 8. Component system

### 8.1 Layers

| Layer | Contents |
| --- | --- |
| L0 tokens | CSS variables, Tailwind extensions, type utilities |
| L1 primitives | shadcn components already installed: button, input, dialog, sheet, tabs, select, checkbox, dropdown, command, tooltip, skeleton, progress, avatar, pagination, breadcrumb, alert |
| L2 product components | PageHeader, MetricCard, DataTable, FilterBar, StatusBadge, EmptyState, charts, feeds, etc. |
| L3 templates | List, detail, overview, settings, wizard, auth |
| L4 pages | Compose L2/L3 only |

### 8.2 Product component inventory

| Component | Replaces | Notes |
| --- | --- | --- |
| `PageContainer` | `div.p-6 lg:p-8 max-w-[1400px]` | One width and padding rule |
| `PageHeader` | 64 hand-written headers | Title, count/status, meta, actions, tabs |
| `SectionCard` | `Card` + local header markup | Title, description slot, action, body |
| `MetricCard` | 26 local stat-card blocks | Label, value, delta, sparkline, icon, href |
| `DataTable<T>` | 41 raw tables + `premium-table` | Loading, empty, error, sort, select, paginate, mobile cards |
| `FilterBar` | Raw inputs and 75 native selects | Search, selects, date range, reset, view toggle |
| `StatusBadge` | 83 `badge-*` uses | One status map, tone + dot + label |
| `EmptyState` | Ad-hoc empty rows | Icon, one line, action |
| `ErrorState` | None | What happened, retry, code |
| `Skeleton` variants | “Loading” text | Table, card, chart, header |
| `ConfirmDialog` | 13 `window.confirm/prompt` | Title, consequence, confirm label |
| `FormDialog` | Local dialog forms | Scroll body, sticky footer, validation |
| `SheetForm` | Long mobile forms | Side sheet on desktop, bottom sheet on mobile |
| `Toast` | Inline notices | Sonner, success/error/info, action |
| `ChartCard` | None | Title, period control, chart, empty state |
| `ActivityFeed` | Local activity lists | Grouped by day, actor + verb + object |
| `AttentionList` | None | Severity dot, count, label, deep link |
| `HealthList` | None | Status rows with progress |
| `PageTabs` | One-off tabs | Underline tabs, URL-synced |
| `SegmentedControl` | Period switches | 30d / 90d / 12m |
| `UserCell` | Avatar + name markup | Avatar, name, secondary line |
| `MoneyCell` | Local formatting | Currency, tabular, sign tone |
| `DateCell` | Local formatting | Relative or absolute, tooltip with full date |
| `ProgressRing` | None | Small health indicators |
| `Toolbar` | Local toolbars | Left filters, right actions, responsive |
| `BulkActionBar` | None | Selection count, clear, actions |
| `PermissionGate` | Inline licence checks | `Can` component; hide vs disable policy |
| `SearchInput` | Raw inputs | Icon, clear, keyboard hint |
| `SelectField` | Native selects | Radix select with label and error |
| `MoneyInput` | Raw number inputs | Currency prefix, grouping, validation |
| `DateField` | Native date inputs | Calendar popover, ISO value |

### 8.3 Key APIs

```tsx
<PageHeader
  title="Invoices"
  meta="18 open · 3 overdue"
  breadcrumb={[{ label: 'Finance' }, { label: 'Invoices' }]}
  actions={
    <>
      <Button variant="outline" size="sm">Export</Button>
      <Button size="sm"><Plus /> New invoice</Button>
    </>
  }
/>
```

```tsx
<MetricCard
  label="Collected 30d"
  value={formatMoney(12_480_000)}
  delta={{ value: 8.4, direction: 'up', label: 'vs previous 30d' }}
  trend={[4, 6, 5, 8, 7, 9, 12]}
  href="/app/payments"
/>
```

```tsx
type Column<T> = {
  key: string
  header: string
  align?: 'left' | 'right'
  width?: string
  sortable?: boolean
  cell: (row: T) => React.ReactNode
}

<DataTable
  data={rows}
  columns={columns}
  getRowId={(row) => row.id}
  loading={loading}
  error={error}
  empty={{ title: 'No invoices yet.', action: <Button>New invoice</Button> }}
  rowHref={(row) => `/app/accounting/invoices/${row.id}`}
  selectable
  bulkActions={[{ label: 'Send', onClick: sendSelected }]}
  pagination={{ page, pageSize, total, onPageChange }}
  toolbar={<FilterBar search={search} onSearch={setSearch} filters={filters} />}
  density="comfortable"
  mobileCard={(row) => <InvoiceCard row={row} />}
/>
```

```tsx
<StatusBadge status="overdue" />
// one central map: tone, label, dot
```

```tsx
const { data, error, isLoading, mutate } = useCompanyQuery(
  ['invoices', { status }],
  (supabase, companyId) =>
    supabase.from('invoices').select('*').eq('company_id', companyId).eq('status', status)
)
```

### 8.4 Component rules

- A page never defines its own stat card, table, badge, empty state, or confirmation.
- All money goes through `formatMoney`; all dates through `formatDate`.
- All destructive actions go through `ConfirmDialog`; payout and workspace deletion require typed confirmation.
- All async feedback goes through `toast`.
- All icon-only buttons have `aria-label` and a tooltip.
- All list pages own their state in the URL, not only in React state.

---

## 9. Page templates and mapping

### 9.1 List template

```
PageHeader
  title, count/status, breadcrumb, actions
KPI strip (optional, 3–4 MetricCards)
SectionCard
  FilterBar (search, filters, date, view, export)
  BulkActionBar (when selected)
  DataTable
  Pagination
```

Behaviour:

- Search is debounced at 250ms.
- Filters live in the URL (`?q=&status=&page=`).
- Row click opens detail; the overflow menu holds secondary actions.
- Empty state distinguishes “no records” from “no results” with “Clear filters”.
- Loading uses skeleton rows, never a text row.
- Mobile renders cards, not a horizontally scrolled table.

### 9.2 Detail template

```
Breadcrumb / Back
PageHeader: title, status, meta, actions
PageTabs: Overview | Documents | Activity | Settings
Main 2/3                    Side 1/3
  summary card                key facts
  line items                  people
  timeline                    files
```

Actions are sticky on desktop; on mobile they collapse into a primary button and an overflow menu.

### 9.3 Overview template

KPI row, one primary chart, one attention queue, one activity feed, one health panel. This is the dashboard pattern applied to Accounting, HR, Education, Sales, and Investment.

### 9.4 Settings template

```
Settings sub-nav (left, 200px)     Content (max 720px)
  Company                          Section: Identity
  Team                               fields...
  Roles                              Section: Preferences
  Subscription                       fields...
  Billing                            sticky save bar
  Licence                            Danger zone
```

- One save action per section, sticky at the bottom.
- Dirty-state guard on navigation.
- Destructive actions live in a separate “Danger zone” with typed confirmation.

### 9.5 Wizard template

- Stepper at the top, one decision per step.
- Back / Continue; the primary action is always on the right.
- Summary step before commit.
- Validation on continue, not on every keystroke.
- Used by payroll, buy/sell units, URA filing, invoice creation on mobile.

### 9.6 Auth template

- Split screen: brand panel (logo, one line, no marketing paragraphs) and form.
- One primary action; SSO as a secondary button.
- Inline field errors; form-level error above the button.
- No “Welcome back” headline; use “Sign in”.
- Mobile: brand collapses to a compact header.

### 9.7 Page mapping

| Area | Routes | Template | Specific work |
| --- | --- | --- | --- |
| Accounting overview | `/app/accounting` | Overview | Revenue, expenses, margin, outstanding; cash-flow chart; recent invoices; attention queue |
| Invoices | `/app/accounting/invoices` | List | KPI strip; status filter; DataTable; form dialog; confirm cancel; toast |
| Expenses | `/app/accounting/expenses` | List | Category filter; receipt column; bulk delete |
| Credit / debit notes | `/app/accounting/credit-notes`, `/debit-notes` | List | Link to parent invoice; status; PDF action |
| Chart of accounts | `/app/accounting/chart-of-accounts` | List + detail | Tree table; type badges; side detail |
| VAT | `/app/accounting/vat` | Report | Period picker; output/input/net cards; table; export |
| Income tax | `/app/accounting/income-tax` | Report | Period; computed bands; export |
| URA e-filing | `/app/accounting/ura` | Wizard | Step 1 period, step 2 validate, step 3 file, step 4 receipt |
| Bookkeeping | `/app/accounting/bookkeeping` | List | Account filter; running balance; date range |
| Commission settlements | `/app/accounting/commission-settlements` | Approval queue | Batch summary; maker/checker; audit trail; no raw payout fields |
| Clients | `/app/clients` | List + drawer | Statement, outstanding, invoices; add/edit dialog |
| Suppliers | `/app/suppliers` | List + drawer | Payables, bills; add/edit dialog |
| Products | `/app/catalog` | List/grid | SKU, price, stock; product drawer |
| Domains | `/app/domains` | List + drawer | Expiry, auto-renew, DNS; status badges |
| Payments | `/app/payments` | List | Direction/status filters; KPI; detail drawer; export |
| HR overview | `/app/hr` | Overview | Headcount, payroll cost, attendance, leave |
| Employees | `/app/hr/employees` | List + detail | Status/department filters; invite dialog; profile tabs |
| Interview | `/app/hr/interview` | Split workspace | List + evaluation form; saved interviews |
| Salary structures | `/app/hr/salary-structures` | List | Structure editor; effective dates |
| Payroll | `/app/hr/payroll` | Wizard | Period, review, approve, payslips |
| PAYE | `/app/hr/paye` | Report | Period; bands; export |
| Attendance | `/app/hr/attendance` | Grid | Calendar; exceptions; correction dialog |
| Leave | `/app/hr/leave` | Queue + calendar | Approve/decline; balances; policy |
| Performance | `/app/hr/performance` | List | Review cycles; scorecards |
| HR points | `/app/hr/points` | Ledger | Rules; balances; transactions |
| Education overview | `/app/education` | Overview | Students, modules, exams, pass rate |
| Modules | `/app/education/modules` | List + detail | Credits, schedule, materials |
| Students | `/app/education/students` | List + detail | Status; grades; link user |
| Coursework / exams / grades | `/app/education/coursework`, `/exams`, `/grades` | Gradebook | Class filter; entry sheet; totals |
| Schedules | `/app/education/schedules` | Calendar | Week view; room/lecturer conflicts |
| Sales overview | `/app/sales` | Overview | Orders, revenue, conversion, commissions |
| Sales orders | `/app/sales/orders` | List + detail | Status flow; line items; timeline |
| Commissions | `/app/sales/commissions`, `/commission` | Report | Period; rep; payout status |
| Investment fund | `/app/investment` | Overview | NAV chart; AUM; return; allocation; recent transactions |
| My portfolio | `/app/investment/my-portfolio` | Detail | Units, value, gain, history |
| Buy / sell | `/app/investment/buy`, `/sell` | Wizard | Amount, quote, confirm, receipt |
| Assets / liabilities | `/app/investment/assets`, `/liabilities` | List | Valuation; type; active state |
| Revenue share | `/app/investment/revenue-share` | Report | Period; distribution; export |
| Beneficiaries | `/app/investment/beneficiaries` | List | Allocation percentages; validation |
| Clubs | `/app/investment/clubs` | List + detail | Members; contributions; activity |
| Projections | `/app/investment/projections` | Tool | Scenario inputs; chart; assumptions |
| Reports | `/app/investment/reports` | List | Generate; download; history |
| Admin catalog / coupons / commissions | `/app/admin/*` | List | Super-admin only; dense tables; audit |
| Settings | `/app/settings/*` | Settings | Sub-nav; sections; sticky save; danger zone |
| Auth | `/auth/*` | Auth | Split panel; inline errors; one primary action |

---

## 10. Frontend logic

### 10.1 Data layer

Today, almost every page calls Supabase inside `useEffect` with its own loading and error handling. There is no cache, dedupe, abort, retry, or shared invalidation.

Introduce `lib/data`:

- **SWR** (small, focused) for cache, dedupe, focus revalidation, and retry.
- `useCompanyQuery(key, fetcher)` injects the company id, handles session expiry, normalises errors, and returns `{ data, error, isLoading, isValidating, mutate }`.
- `useCompanyMutation(fn, { invalidate, optimistic })` wraps writes with toast, invalidation, and rollback.
- `queryKeys` factory so invalidation is not string-typed.
- `ApiError` with `code`, `message`, `hint`.
- Keep Supabase and RLS. Do not rewrite the backend for this redesign.

```ts
export const qk = {
  invoices: (companyId: string, filters?: object) => ['invoices', companyId, filters] as const,
  employees: (companyId: string) => ['employees', companyId] as const,
  dashboard: (companyId: string) => ['dashboard', companyId] as const,
}
```

### 10.2 URL state

- `useQueryState` for `q`, `status`, `page`, `tab`, `from`, `to`.
- Filters survive refresh, back/forward, and shared links.
- “Clear filters” resets all query keys at once.

### 10.3 Forms

- React Hook Form + Zod (both installed).
- One schema per form, shared with the submit handler.
- Inline field errors; form-level error above the primary button.
- Disable submit while pending; keep values on error.
- Dirty-state guard for settings and wizards.
- Money input formats on blur, submits a number.

### 10.4 Feedback

- Mount `<Toaster />` from `sonner` in the root layout.
- Success: “Invoice sent.” with a “View” action.
- Error: what failed and what to do next.
- Replace all 13 `window.prompt/confirm` calls with `ConfirmDialog`.
- Typed confirmation for payouts, workspace deletion, and role removal.
- Persistent inline banners only for licence, offline, and maintenance states.

### 10.5 State matrix

| State | Treatment |
| --- | --- |
| Idle | Render cached data if present; otherwise skeleton |
| Loading | Skeleton matching the final layout; no spinner on full pages |
| Empty | One line + one action; illustration optional, not required |
| No results | “No matches” + “Clear filters” |
| Error | ErrorState with retry and support code |
| Locked | Lock panel with plan name and upgrade link |
| Partial | Render available widgets; mark unavailable ones with a quiet note |
| Offline | Banner + retry; keep read-only cache visible |

### 10.6 Permissions and licence gates

- Central `featureForRoute` stays the source of truth.
- `PermissionGate` renders `null`, a disabled control, or a lock panel depending on context.
- Never show an action that will return 403.
- Locked navigation items open a small sheet explaining the plan, not a dead click.

### 10.7 Realtime

- Use realtime only where it changes a decision: payments, notifications, investment fund.
- Otherwise revalidate on window focus.
- Debounce bursts; unsubscribe on unmount; never open one channel per row.

### 10.8 Performance

- Select only needed columns; paginate lists; do not fetch full tables into the client.
- Virtualise tables above 100 rows.
- Dynamic-import charts and heavy dialogs.
- Keep the first-load JS budget under 250KB gzipped for the shell.
- Targets: LCP <2.5s, CLS <0.05, INP <200ms on a mid-tier phone.

### 10.9 Accessibility

- WCAG 2.2 AA.
- Visible focus rings on every interactive element.
- Labels for every input; `aria-label` for icon-only buttons.
- Proper table semantics: `<th scope>`, captions where useful.
- Dialogs trap focus, close on escape, and restore focus.
- Toasts announced through a live region.
- Contrast ≥4.5:1 for body text; do not use `muted/40` for content.
- Respect reduced motion.

### 10.10 Responsive

- Breakpoints: 640, 768, 1024, 1280.
- Sidebar becomes a drawer below 1024.
- KPI row 4 → 2 → 1.
- Tables become cards below 768.
- Toolbars collapse into search + filter button.
- Dialogs become bottom sheets on mobile.

### 10.11 Dark mode

- Mount `ThemeProvider` with `attribute="class"`.
- Add a theme toggle in the top bar and user menu.
- Persist preference; default to system.
- Audit every hardcoded `bg-*-50`, `text-*-600`, and `border-*-200`.
- Charts use the dark chart palette.

---

## 11. Migration plan

Estimated effort: **29–37 developer-days**. One senior frontend developer: 6–8 weeks. Two developers in parallel by area: 3–4 weeks.

| Phase | Duration | Scope | Exit criteria |
| --- | --- | --- | --- |
| 0. Foundation | 2–3 days | Tokens, Tailwind extensions, type utilities, ThemeProvider, Toaster, design lab route, lint rule for hardcoded semantic colours | Tokens compile; light/dark preview; primitives documented |
| 1. Shell | 3–4 days | AppShell, sidebar, top bar, command palette, notifications sheet, user/workspace menus, mobile nav | Every app page renders inside the new shell; no duplicate headers |
| 2. Dashboard | 2–3 days | Metrics hook, KPI cards, cash-flow chart, attention queue, activity, health | Dashboard works with empty data and with real data; industry variants |
| 3. Finance | 5–6 days | Accounting (11), clients, suppliers, catalog, domains, payments | All finance pages use List/Report templates; no native dialogs |
| 4. People | 4–5 days | HR (10), team, roles | HR pages use templates; payroll wizard; settings template |
| 5. Education & sales | 3–4 days | Education (7), sales (4) | Gradebook and order flows complete; mobile tables become cards |
| 6. Capital, tools, admin | 5–6 days | Investment (11), dividends, affiliate, legal, CMS, helpdesk, admin (4) | All remaining pages migrated; charts and wizards complete |
| 7. Auth & landing | 2 days | Login, register, join, verify, reset, forgot, find company, callback | Auth template consistent; no marketing prose inside forms |
| 8. QA & polish | 3–4 days | Accessibility, responsive, dark mode, performance, visual regression, dead-code removal | Definition of Done met; old `sidebar-nav.tsx` removed |

### 11.1 Per-phase Definition of Done

- Every page has one `PageHeader` and one primary action.
- Every list uses `DataTable` with loading, empty, no-results, and error states.
- Every destructive action uses `ConfirmDialog`.
- Every async result uses a toast.
- Every page is keyboard-navigable and passes axe.
- Every page works at 360px, 768px, 1024px, and 1440px.
- Every page works in light and dark mode.
- No hardcoded semantic colour classes remain in the page.
- No `window.prompt`, `window.confirm`, or `window.alert`.
- No page-specific stat-card, table, or badge markup.
- Screenshots captured before and after.

### 11.2 Sequencing rules

- Presentation first, data hooks second, within each area.
- One area per pull request; no cross-area refactors in the same PR.
- Keep `premium-table` and `badge-*` as aliases during the migration; delete them in phase 8.
- Keep `components/sidebar-nav.tsx` until the shell is stable; then remove it and the unused `components/ui/sidebar.tsx` (or adopt one, not both).
- Freeze tokens after phase 0. Changes after that require a review.
- No database or business-rule changes in this project.

### 11.3 Rollback

- Ship the shell behind a short-lived `ui_v2` cookie if needed; remove it at phase 8.
- Each area is an independent PR and can be reverted without touching the others.
- Keep the old page in git history; no parallel page files.

---

## 12. QA and definition of done

- `npm run build`, `npm run lint`, and TypeScript pass.
- Every page tested with: real data, empty data, long text, 0 and 1 records, many records, permission denied, licence locked.
- Visual checks at 360, 768, 1024, 1440.
- Light and dark mode.
- Keyboard-only pass on shell, palette, dialogs, tables, and forms.
- axe-core: no serious or critical issues.
- Lighthouse: performance ≥90, accessibility ≥95 on the dashboard and one list page.
- No layout shift when data arrives.
- No console errors.
- No horizontal scroll at 360px.
- All money values use the company currency and tabular numerals.
- All dates use one formatter and one locale.

Optional but recommended: Playwright screenshot tests for the shell, dashboard, invoice list, employee list, and auth screens at three widths.

---

## 13. Success metrics

| Metric | Baseline | Target |
| --- | --- | --- |
| Pages using shared header/table/state components | ~0 | 100% |
| Native `confirm` / `prompt` calls | 13 | 0 |
| Pages with local stat-card markup | 26 | 0 |
| Hardcoded semantic colour classes | 100+ | 0 |
| Time to create an invoice | Measure in phase 3 | <30 seconds |
| Clicks to any module | 2–3 | ≤2 |
| Lighthouse accessibility | Measure in phase 0 | ≥95 |
| First-load JS for the shell | Measure in phase 0 | <250KB gzipped |
| UI-related support tickets | Measure | Down 50% in one quarter |

---

## 14. Risks and mitigations

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| 64 pages is too much to migrate at once | High | High | Templates first; area-by-area PRs; no page-by-page bespoke CSS |
| Data logic regressions | Medium | High | Presentation-only first; do not change `lib/finance`, `lib/lic`, `lib/ura` semantics; add tests around money calculations |
| RLS or permission differences by role | Medium | High | Test every template as super admin, company admin, employee, and locked plan |
| Dark mode reveals hardcoded colours | High | Medium | Semantic tokens; lint rule; page-by-page audit |
| Recharts SSR and bundle size | Medium | Medium | Client components; dynamic import; one chart library only |
| Design churn during migration | Medium | Medium | Freeze tokens after phase 0; one design owner |
| Large tables become slow | Medium | Medium | Pagination, column selection, virtualisation above 100 rows |
| Mobile regressions | High | Medium | Mobile card renderer is part of `DataTable`, not an afterthought |
| Licence gates block demo data | Medium | Low | Seed demo company with all features; test locked state separately |

---

## 15. Non-goals

- No database schema changes.
- No new accounting, tax, payroll, or investment rules.
- No new authentication method.
- No rebrand or logo change.
- No public marketing page redesign.
- No Android app redesign.
- No decorative illustration, 3D, glassmorphism, or gradient hero panels.
- No new UI framework; use the installed shadcn/Radix layer.

---

## Appendix A — Design tokens

```css
@layer base {
  :root {
    /* Surfaces */
    --background: 220 20% 97%;
    --foreground: 222 47% 11%;
    --card: 0 0% 100%;
    --card-foreground: 222 47% 11%;
    --popover: 0 0% 100%;
    --popover-foreground: 222 47% 11%;
    --surface: 0 0% 100%;
    --surface-2: 220 20% 98%;

    /* Text */
    --ink-2: 215 25% 27%;
    --muted: 220 16% 94%;
    --muted-foreground: 215 16% 45%;
    --faint: 215 16% 65%;

    /* Accent */
    --primary: 222 71% 49%;
    --primary-foreground: 0 0% 100%;
    --accent: 222 90% 96%;
    --accent-foreground: 222 71% 40%;
    --ring: 222 71% 49%;

    /* Semantic */
    --success: 160 84% 30%;
    --success-soft: 152 76% 96%;
    --warning: 32 95% 44%;
    --warning-soft: 48 96% 96%;
    --danger: 0 72% 51%;
    --danger-soft: 0 86% 97%;
    --info: 199 89% 48%;
    --info-soft: 199 95% 96%;

    /* Lines and inputs */
    --border: 220 16% 90%;
    --line: 220 16% 90%;
    --line-strong: 220 14% 84%;
    --input: 220 16% 88%;

    /* Charts */
    --chart-1: 222 71% 49%;
    --chart-2: 173 58% 39%;
    --chart-3: 32 95% 44%;
    --chart-4: 262 60% 55%;
    --chart-5: 215 16% 47%;

    /* Rail */
    --sidebar-background: 222 40% 8%;
    --sidebar-foreground: 220 15% 90%;
    --sidebar-primary: 222 71% 55%;
    --sidebar-primary-foreground: 0 0% 100%;
    --sidebar-accent: 222 40% 14%;
    --sidebar-accent-foreground: 220 15% 95%;
    --sidebar-border: 222 30% 16%;
    --sidebar-ring: 222 71% 55%;

    /* Shape */
    --radius: 0.625rem;

    /* Elevation */
    --shadow-1: 0 1px 2px rgba(15, 23, 42, 0.04);
    --shadow-2: 0 4px 12px rgba(15, 23, 42, 0.06);
    --shadow-3: 0 12px 32px rgba(15, 23, 42, 0.10);
  }

  .dark {
    --background: 222 32% 7%;
    --foreground: 220 20% 92%;
    --card: 222 28% 10%;
    --card-foreground: 220 20% 92%;
    --popover: 222 28% 10%;
    --popover-foreground: 220 20% 92%;
    --surface: 222 28% 10%;
    --surface-2: 222 25% 13%;

    --ink-2: 220 15% 78%;
    --muted: 222 22% 16%;
    --muted-foreground: 218 14% 62%;
    --faint: 218 12% 48%;

    --primary: 222 90% 67%;
    --primary-foreground: 222 40% 8%;
    --accent: 222 50% 18%;
    --accent-foreground: 222 90% 80%;
    --ring: 222 90% 67%;

    --success: 158 64% 52%;
    --success-soft: 158 50% 14%;
    --warning: 38 92% 55%;
    --warning-soft: 32 50% 14%;
    --danger: 0 84% 65%;
    --danger-soft: 0 50% 15%;
    --info: 199 89% 60%;
    --info-soft: 199 50% 14%;

    --border: 222 20% 18%;
    --line: 222 20% 18%;
    --line-strong: 222 18% 26%;
    --input: 222 20% 20%;

    --chart-1: 222 90% 67%;
    --chart-2: 168 60% 50%;
    --chart-3: 38 92% 55%;
    --chart-4: 262 70% 70%;
    --chart-5: 218 14% 62%;

    --sidebar-background: 222 40% 5%;
    --sidebar-foreground: 220 15% 88%;
    --sidebar-primary: 222 90% 67%;
    --sidebar-primary-foreground: 222 40% 8%;
    --sidebar-accent: 222 40% 11%;
    --sidebar-accent-foreground: 220 15% 95%;
    --sidebar-border: 222 30% 13%;
    --sidebar-ring: 222 90% 67%;

    --shadow-1: 0 1px 2px rgba(0, 0, 0, 0.30);
    --shadow-2: 0 4px 12px rgba(0, 0, 0, 0.35);
    --shadow-3: 0 12px 32px rgba(0, 0, 0, 0.45);
  }
}
```

Tailwind extension:

```ts
theme: {
  extend: {
    colors: {
      surface: 'hsl(var(--surface))',
      'surface-2': 'hsl(var(--surface-2))',
      ink: 'hsl(var(--foreground))',
      'ink-2': 'hsl(var(--ink-2))',
      faint: 'hsl(var(--faint))',
      line: 'hsl(var(--line))',
      success: { DEFAULT: 'hsl(var(--success))', soft: 'hsl(var(--success-soft))' },
      warning: { DEFAULT: 'hsl(var(--warning))', soft: 'hsl(var(--warning-soft))' },
      danger: { DEFAULT: 'hsl(var(--danger))', soft: 'hsl(var(--danger-soft))' },
      info: { DEFAULT: 'hsl(var(--info))', soft: 'hsl(var(--info-soft))' },
    },
    fontSize: {
      display: ['1.75rem', { lineHeight: '2.125rem', letterSpacing: '-0.03em', fontWeight: '600' }],
      title: ['1.375rem', { lineHeight: '1.75rem', letterSpacing: '-0.02em', fontWeight: '600' }],
      heading: ['0.9375rem', { lineHeight: '1.375rem', letterSpacing: '-0.01em', fontWeight: '600' }],
      body: ['0.875rem', { lineHeight: '1.25rem' }],
      small: ['0.8125rem', { lineHeight: '1.125rem' }],
      caption: ['0.75rem', { lineHeight: '1rem' }],
      micro: ['0.6875rem', { lineHeight: '0.875rem', letterSpacing: '0.08em', fontWeight: '600' }],
    },
    borderRadius: {
      control: '0.5rem',
      card: '0.75rem',
      panel: '1rem',
    },
    boxShadow: {
      1: 'var(--shadow-1)',
      2: 'var(--shadow-2)',
      3: 'var(--shadow-3)',
    },
  },
}
```

---

## Appendix B — File map

```
components/
  shell/
    app-shell.tsx
    sidebar.tsx
    topbar.tsx
    mobile-nav.tsx
    command-palette.tsx
    notifications-sheet.tsx
    user-menu.tsx
    workspace-switcher.tsx
  product/
    page-container.tsx
    page-header.tsx
    section-card.tsx
    metric-card.tsx
    data-table.tsx
    filter-bar.tsx
    status-badge.tsx
    empty-state.tsx
    error-state.tsx
    skeletons.tsx
    confirm-dialog.tsx
    form-dialog.tsx
    sheet-form.tsx
    chart-card.tsx
    activity-feed.tsx
    attention-list.tsx
    health-list.tsx
    page-tabs.tsx
    segmented-control.tsx
    user-cell.tsx
    money-cell.tsx
    date-cell.tsx
    progress-ring.tsx
    toolbar.tsx
    bulk-action-bar.tsx
    permission-gate.tsx
    search-input.tsx
    select-field.tsx
    money-input.tsx
    date-field.tsx
lib/
  data/
    query.tsx
    mutations.ts
    keys.ts
    errors.ts
  hooks/
    use-query-state.ts
  format.ts
  nav.ts
  dashboard/metrics.ts
app/
  app/layout.tsx          (mount ThemeProvider, Toaster, AppShell)
  app/design/page.tsx     (dev-only component gallery)
  globals.css             (tokens, type utilities, remove premium-table after migration)
```

Remove after phase 8:

- `components/sidebar-nav.tsx`
- `components/ui/sidebar.tsx` (or adopt it; do not keep both)
- `premium-table` and `badge-*` global CSS
- Duplicate `formatUGX` helpers in pages

---

## Appendix C — Route inventory

**Accounting (11):** `/app/accounting`, `/bookkeeping`, `/chart-of-accounts`, `/commission-settlements`, `/credit-notes`, `/debit-notes`, `/expenses`, `/income-tax`, `/invoices`, `/ura`, `/vat`

**Clients, suppliers, catalogue (6):** `/app/clients`, `/suppliers`, `/catalog`, `/domains`, `/payments`, `/app` (dashboard)

**HR (10):** `/app/hr`, `/attendance`, `/employees`, `/interview`, `/leave`, `/paye`, `/payroll`, `/performance`, `/points`, `/salary-structures`

**Education (7):** `/app/education`, `/coursework`, `/exams`, `/grades`, `/modules`, `/schedules`, `/students`

**Sales (4):** `/app/sales`, `/commission`, `/commissions`, `/orders`

**Investment (11):** `/app/investment`, `/assets`, `/beneficiaries`, `/buy`, `/clubs`, `/liabilities`, `/my-portfolio`, `/projections`, `/reports`, `/revenue-share`, `/sell`

**Admin (4):** `/app/admin/catalog`, `/commissions`, `/coupons`, `/settlements`

**Settings (6):** `/app/settings/billing`, `/company`, `/license`, `/roles`, `/subscription`, `/team`

**Auth (8):** `/auth/callback`, `/auth/find-company`, `/auth/forgot-password`, `/auth/join`, `/auth/login`, `/auth/register`, `/auth/reset-password`, `/auth/verify`

---

## Appendix D — First ten pull requests

1. `ui: add design tokens, type utilities, and theme provider`
2. `ui: add product primitives (page header, metric card, status badge, empty state, skeleton)`
3. `ui: add data table, filter bar, and URL state hook`
4. `ui: add app shell, sidebar, top bar, and mobile navigation`
5. `ui: add command palette, notifications sheet, and user menu`
6. `ui: rebuild dashboard with metrics hook and cash-flow chart`
7. `ui: migrate accounting list and report pages`
8. `ui: migrate clients, suppliers, catalog, domains, and payments`
9. `ui: migrate HR pages and settings template`
10. `ui: migrate education, sales, investment, tools, admin, and auth`

Each PR includes before/after screenshots, a state checklist, and a note on any business logic touched (expected: none).
