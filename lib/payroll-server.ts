/**
 * Payroll settlement (server-only).
 *
 * Turns each employee's salary into an Approved expense document at the start of
 * the month, then settles that expense with a Paid debit-note voucher when the
 * salary is actually paid. Every payment also notifies the employee (WhatsApp +
 * email) with the debit voucher PDF and a full earnings/deductions breakdown.
 *
 * Runs with the service-role client because it is invoked from cron and from
 * authenticated API routes, and because it must raise notifications through the
 * licence hub. Idempotent per payment: a retried callback never double-books.
 */

import { adminClient } from '@/lib/lic/peer'
import { notifyEvent } from '@/lib/notify/events'
import { postEntry } from '@/lib/ledger'
import { calcPAYE, round } from '@/lib/payroll'

type DB = any

interface SalaryContext {
  employeeName: string
  email: string | null
  phone: string | null
  userId: string | null
  hasPayslip: boolean
  payslipId: string | null
  payslipStatus: string | null
  payslipPaymentId: string | null
  hasStructure: boolean
  gross: number
  nssf: number
  paye: number
  net: number
  earnings: Array<{ label: string; amount: number }>
  deductions: Array<{ label: string; amount: number }>
}

function num(v: unknown): number {
  return Number(v || 0)
}

function sumJson(value: unknown): number {
  if (!value || typeof value !== 'object') return 0
  return Object.values(value as Record<string, number>).reduce((s, v) => s + Number(v || 0), 0)
}

function ymd(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Calendar-month bounds for the month `offset` months from now (0 = current). */
export function monthBounds(offset = 0): { start: string; end: string } {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth() + offset, 1)
  const end = new Date(now.getFullYear(), now.getMonth() + offset + 1, 0)
  return { start: ymd(start), end: ymd(end) }
}

async function nextDocNumber(db: DB, companyId: string, kind: 'expense' | 'debit_note' | 'credit_note'): Promise<string> {
  const reg = kind === 'expense'
    ? { table: 'expenses', column: 'expense_number' }
    : kind === 'credit_note'
      ? { table: 'credit_notes', column: 'credit_note_number' }
      : { table: 'debit_notes', column: 'debit_note_number' }
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const candidate = String(100000000 + Math.floor(Math.random() * 900000000))
    const { count } = await db.from(reg.table).select('id', { count: 'exact', head: true })
      .eq('company_id', companyId).eq(reg.column, candidate)
    if (!count) return candidate
  }
  throw new Error('Could not allocate a document number')
}

/**
 * Resolve an employee's salary for a period, preferring the payslip for that
 * period when one exists, and otherwise deriving it from the salary structure.
 */
async function loadSalaryContext(db: DB, companyId: string, employeeId: string, periodStart: string, periodEnd: string): Promise<SalaryContext | null> {
  const { data: emp } = await db
    .from('company_employees')
    .select('id, user_id, salary, phone_number, nssf_exempt, paye_exempt, users(full_name, email, phone)')
    .eq('id', employeeId)
    .eq('company_id', companyId)
    .maybeSingle()
  if (!emp) return null

  const u = (emp as any).users || {}

  const { data: structure } = await db
    .from('salary_structures')
    .select('basic_salary, housing_allowance, transport_allowance, medical_allowance, other_allowances, other_deductions')
    .eq('company_id', companyId)
    .eq('employee_id', employeeId)
    .eq('is_current', true)
    .maybeSingle()

  const { data: slip } = await db
    .from('payroll_records')
    .select('id, gross_salary, nssf_contribution, paye_tax, net_salary, status, payment_id')
    .eq('company_id', companyId)
    .eq('employee_id', employeeId)
    .eq('payroll_period_start', periodStart)
    .eq('payroll_period_end', periodEnd)
    .maybeSingle()

  const s = (structure || {}) as any
  const basic = num(s.basic_salary)
  const housing = num(s.housing_allowance)
  const transport = num(s.transport_allowance)
  const medical = num(s.medical_allowance)
  const otherAllowances = sumJson(s.other_allowances)
  const otherDeductions = sumJson(s.other_deductions)

  let gross = basic + housing + transport + medical + otherAllowances
  if (gross <= 0) gross = num((emp as any).salary)

  const nssfExempt = Boolean((emp as any).nssf_exempt)
  const payeExempt = Boolean((emp as any).paye_exempt)
  const calc = calcPAYE(gross, { nssf: nssfExempt ? 0 : undefined, paye: payeExempt ? 0 : undefined })
  let nssf = calc.nssf
  let paye = calc.paye
  let net = calc.net

  let hasPayslip = false
  let payslipId: string | null = null
  let payslipStatus: string | null = null
  let payslipPaymentId: string | null = null

  if (slip) {
    hasPayslip = true
    payslipId = (slip as any).id
    payslipStatus = (slip as any).status ?? null
    payslipPaymentId = (slip as any).payment_id ?? null
    gross = num((slip as any).gross_salary) || gross
    nssf = num((slip as any).nssf_contribution)
    paye = num((slip as any).paye_tax)
    net = num((slip as any).net_salary) || net
  }

  const earnings: Array<{ label: string; amount: number }> = []
  if (basic > 0) earnings.push({ label: 'Basic Salary', amount: basic })
  if (housing > 0) earnings.push({ label: 'Housing Allowance', amount: housing })
  if (transport > 0) earnings.push({ label: 'Transport Allowance', amount: transport })
  if (medical > 0) earnings.push({ label: 'Medical Allowance', amount: medical })
  if (otherAllowances > 0) earnings.push({ label: 'Other Allowances', amount: otherAllowances })
  if (earnings.length === 0 && gross > 0) earnings.push({ label: 'Basic Salary', amount: gross })

  const deductions: Array<{ label: string; amount: number }> = []
  if (nssf > 0) deductions.push({ label: 'NSSF (Employee 5%)', amount: nssf })
  if (paye > 0) deductions.push({ label: 'PAYE Tax', amount: paye })
  if (otherDeductions > 0) deductions.push({ label: 'Other Deductions', amount: otherDeductions })

  return {
    employeeName: u.full_name || 'Employee',
    email: u.email || null,
    phone: u.phone || (emp as any).phone_number || null,
    userId: (emp as any).user_id || null,
    hasPayslip,
    payslipId,
    payslipStatus,
    payslipPaymentId,
    hasStructure: Boolean(structure),
    gross: round(gross),
    nssf: round(nssf),
    paye: round(paye),
    net: round(net),
    earnings,
    deductions,
  }
}

async function findSalaryExpense(db: DB, companyId: string, employeeId: string, periodStart: string) {
  const { data } = await db
    .from('expenses')
    .select('id, expense_number, amount, paid_amount, outstanding_amount, status, payee_name')
    .eq('company_id', companyId)
    .eq('payroll_employee_id', employeeId)
    .eq('payroll_period_start', periodStart)
    .order('created_at', { ascending: false })
    .limit(1)
  return (data && data[0]) || null
}

function expenseItems(ctx: SalaryContext) {
  return [
    ...ctx.earnings.map((e) => ({ name: e.label, quantity: 1, unit_price: e.amount, amount: e.amount })),
    ...ctx.deductions.map((d) => ({ name: d.label, quantity: 1, unit_price: -d.amount, amount: -d.amount })),
    { name: 'Net Salary', quantity: 1, unit_price: ctx.net, amount: ctx.net },
  ]
}

async function ensureSalaryExpense(db: DB, companyId: string, employeeId: string, periodStart: string, periodEnd: string, userId: string, ctx: SalaryContext) {
  const existing = await findSalaryExpense(db, companyId, employeeId, periodStart)
  if (existing) return { expense: existing, created: false, error: undefined as string | undefined }
  if (!ctx || ctx.net <= 0 || !userId) return { expense: null, created: false, error: 'no_salary' as string | undefined }

  const expenseNumber = await nextDocNumber(db, companyId, 'expense')
  const { data: expense, error } = await db
    .from('expenses')
    .insert({
      company_id: companyId,
      expense_number: expenseNumber,
      expense_date: periodEnd,
      category: 'salaries',
      description: `Salary expense ${periodStart} to ${periodEnd}`,
      amount: ctx.net,
      items: expenseItems(ctx),
      payee_name: ctx.employeeName,
      payee_email: ctx.email,
      payee_phone: ctx.phone,
      status: 'approved',
      outstanding_amount: ctx.net,
      paid_amount: 0,
      currency: 'UGX',
      submitted_by: userId,
      approved_by: userId,
      approved_at: new Date().toISOString(),
      payroll_record_id: ctx.payslipId || null,
      payroll_employee_id: employeeId,
      payroll_period_start: periodStart,
      payroll_period_end: periodEnd,
      subtotal: ctx.net,
      tax_amount: 0,
      tax_mode: 'exclusive',
      tax_rate: 0,
      others: [],
      others_total: 0,
      discount_type: 'none',
      discount_value: 0,
      discount_amount: 0,
      discount_code: null,
      notes: `Monthly salary expense for ${ctx.employeeName} (${periodStart} to ${periodEnd})`,
    })
    .select('id, expense_number, amount, paid_amount, outstanding_amount, status, payee_name')
    .single()

  if (error || !expense) {
    // A concurrent run created the same (employee, period) expense first.
    if (String((error as any)?.code || '') === '23505') {
      const raced = await findSalaryExpense(db, companyId, employeeId, periodStart)
      if (raced) return { expense: raced, created: false, error: undefined as string | undefined }
    }
    console.error('[payroll] salary expense insert failed', error?.message)
    return { expense: null, created: false, error: error?.message || 'insert_failed' }
  }

  await notifyCompanySalaryExpense(db, companyId, ctx, expense, periodStart, periodEnd)
  return { expense, created: true, error: undefined as string | undefined }
}

async function notifyCompanySalaryExpense(db: DB, companyId: string, ctx: SalaryContext, expense: any, periodStart: string, periodEnd: string) {
  try {
    const period = `${periodStart} to ${periodEnd}`
    const breakdownRows = [
      ...ctx.earnings.map((e) => [e.label, `UGX ${e.amount.toLocaleString()}`]),
      ...ctx.deductions.map((d) => [`- ${d.label}`, `-UGX ${d.amount.toLocaleString()}`]),
    ]
    const html = `
      <p>Hello,</p>
      <p>The salary expense for <strong>${ctx.employeeName}</strong> covering <strong>${period}</strong> is now <strong>Approved</strong> and ready to be settled.</p>
      <table style="width:100%;border-collapse:collapse;margin:12px 0">
        ${ctx.earnings.map((e) => `<tr><td style="padding:4px 0">${e.label}</td><td style="padding:4px 0;text-align:right">UGX ${e.amount.toLocaleString()}</td></tr>`).join('')}
        ${ctx.deductions.map((d) => `<tr><td style="padding:4px 0">${d.label}</td><td style="padding:4px 0;text-align:right">-UGX ${d.amount.toLocaleString()}</td></tr>`).join('')}
        <tr><td style="padding:6px 0"><strong>Net salary</strong></td><td style="padding:6px 0;text-align:right"><strong>UGX ${ctx.net.toLocaleString()}</strong></td></tr>
      </table>
      <p>Expense no. ${expense.expense_number}. Pay the employee to generate the Paid debit-note voucher.</p>
    `
    const outcome = await notifyEvent({
      event: 'payroll.expense',
      companyId,
      dedupeKey: `payroll.expense:${companyId}:${ctx.payslipId || ctx.employeeName}:${periodStart}`,
      subject: `Salary expense approved: ${ctx.employeeName} (${period})`,
      html,
      text: `Salary expense approved for ${ctx.employeeName} (${period}). Net salary: UGX ${ctx.net.toLocaleString()}. Expense no. ${expense.expense_number}.`,
      notifyCompanyAdmins: true,
      subjectType: 'expense',
      subjectId: expense.id,
      document: {
        kind: 'expense',
        eyebrow: 'Payroll',
        title: 'Salary Expense',
        subtitle: `${period} · ${ctx.employeeName}`,
        status: 'Approved',
        status_tone: 'due',
        filename: `salary-expense-${periodStart}.pdf`,
        parties: [{ label: 'Employee', lines: [ctx.employeeName] }],
        meta: [['Expense no.', expense.expense_number || ''], ['Period', period], ['Net salary', `UGX ${ctx.net.toLocaleString()}`]],
        tables: [{ title: 'Salary Breakdown', columns: [{ label: 'Item' }, { label: 'Amount', align: 'right' }], rows: breakdownRows }],
        totals: [{ label: 'Net salary', value: `UGX ${ctx.net.toLocaleString()}`, strong: true }],
        note: 'This expense is ready to be settled by paying the employee (debit-note voucher).',
      },
    })
    // Store the generated PDF URL on the expense, exactly like every other
    // expense/debit note, so the app can link to the document.
    if (outcome.documentUrl) {
      await db.from('expenses').update({ document_url: outcome.documentUrl }).eq('id', expense.id)
    }
  } catch (e) {
    console.error('[payroll] expense notification failed', e)
  }
}

/**
 * Insert a debit-note voucher for an expense. Returns the new id only when the
 * row was actually created; a duplicate (same payment + expense) returns
 * { ok: false } so the caller can avoid double-posting the ledger or re-notifying.
 */
async function insertDebitNote(db: DB, params: {
  companyId: string
  expense: any
  amount: number
  paymentId?: string | null
  userId: string
  employeeId: string
  advance: boolean
  periodStart: string
  periodEnd: string
}): Promise<{ ok: boolean; id: string | null }> {
  const { companyId, expense, paymentId, userId, employeeId, advance, periodStart, periodEnd } = params
  const amount = round(params.amount)
  if (!(amount > 0) || !expense) return { ok: false, id: null }

  // Balance left on the expense after this payment, like every other voucher.
  const balanceAfter = round(Math.max(num(expense.amount) - num(expense.paid_amount) - amount, 0))

  const number = await nextDocNumber(db, companyId, 'debit_note')
  const { data: inserted, error } = await db.from('debit_notes').insert({
    company_id: companyId,
    debit_note_number: number,
    receipt_number: number,
    debit_date: ymd(new Date()),
    amount,
    reason: advance
      ? `Advance salary payment (next period) for ${expense.payee_name || 'employee'}`
      : `Salary settlement for ${periodStart} to ${periodEnd}`,
    created_by: userId,
    // A salary voucher is issued exactly like every other debit note: its
    // document status is 'approved'; the expense it settles is what moves to
    // partially_paid / paid.
    status: 'approved',
    currency: 'UGX',
    payment_method: 'bank_transfer',
    balance_after: balanceAfter,
    expense_id: expense.id,
    expense_number: expense.expense_number || null,
    payee_name: expense.payee_name || 'Payroll',
    payment_id: paymentId || null,
    metadata: {
      source: advance ? 'payroll_advance' : 'payroll_salary',
      employee_id: employeeId,
      expense_id: expense.id,
      period_start: periodStart,
      period_end: periodEnd,
      advance,
      payment_id: paymentId || null,
    },
  }).select('id').single()

  if (error) {
    const code = String((error as any).code || '')
    if (code === '23505' || /duplicate key/i.test(error.message)) return { ok: false, id: null }
    console.error('[payroll] debit note insert failed', error.message)
    return { ok: false, id: null }
  }
  return { ok: true, id: (inserted as any)?.id || null }
}

/** Notify the employee (WhatsApp + email) with the debit voucher PDF and breakdown. */
async function notifyEmployeePaid(db: DB, params: {
  companyId: string
  ctx: SalaryContext
  amountPaid: number
  paymentId?: string | null
  debitNoteId?: string | null
  expenseTotal?: number
  balanceAfter?: number
  periodStart: string
  periodEnd: string
}) {
  const { companyId, ctx, amountPaid, paymentId, debitNoteId, periodStart, periodEnd } = params
  const expenseTotal = round(params.expenseTotal ?? ctx.net)
  const balanceAfter = round(params.balanceAfter ?? Math.max(expenseTotal - amountPaid, 0))
  const period = `${periodStart} to ${periodEnd}`

  const { data: company } = await db.from('companies').select('name').eq('id', companyId).maybeSingle()
  const companyName = (company as any)?.name || 'Jackisa Office'

  try {
    const rows = [
      ...ctx.earnings.map((e) => [e.label, `UGX ${e.amount.toLocaleString()}`]),
      ...ctx.deductions.map((d) => [`- ${d.label}`, `-UGX ${d.amount.toLocaleString()}`]),
    ]
    const html = `
      <p>Hello ${ctx.employeeName},</p>
      <p>Your salary for <strong>${period}</strong> has been paid. The amount paid is <strong>UGX ${amountPaid.toLocaleString()}</strong>.</p>
      <table style="width:100%;border-collapse:collapse;margin:12px 0">
        ${ctx.earnings.map((e) => `<tr><td style="padding:4px 0">${e.label}</td><td style="padding:4px 0;text-align:right">UGX ${e.amount.toLocaleString()}</td></tr>`).join('')}
        ${ctx.deductions.map((d) => `<tr><td style="padding:4px 0">${d.label}</td><td style="padding:4px 0;text-align:right">-UGX ${d.amount.toLocaleString()}</td></tr>`).join('')}
        <tr><td style="padding:6px 0"><strong>Net salary</strong></td><td style="padding:6px 0;text-align:right"><strong>UGX ${ctx.net.toLocaleString()}</strong></td></tr>
        <tr><td style="padding:6px 0"><strong>Amount paid</strong></td><td style="padding:6px 0;text-align:right"><strong>UGX ${amountPaid.toLocaleString()}</strong></td></tr>
      </table>
      <p>The debit-note voucher is attached to this email and WhatsApp message.</p>
    `

    const outcome = await notifyEvent({
      event: 'payroll.paid',
      companyId,
      dedupeKey: `payroll.paid:${companyId}:${ctx.employeeName}:${periodStart}:${paymentId || 'manual'}`,
      subject: `Your salary for ${period} has been paid`,
      html,
      text: `Hello ${ctx.employeeName}, your salary for ${period} has been paid. Amount paid: UGX ${amountPaid.toLocaleString()}. The debit-note voucher is attached.`,
      userIds: ctx.userId ? [ctx.userId] : [],
      emails: ctx.email ? [ctx.email] : [],
      whatsapp: ctx.phone ? [ctx.phone] : [],
      subjectType: 'debit_note',
      subjectId: paymentId || undefined,
      document: {
        kind: 'debit_note',
        eyebrow: 'Payroll',
        title: 'Debit Note Voucher',
        subtitle: `${period} · ${ctx.employeeName}`,
        status: 'Approved',
        status_tone: 'neutral',
        filename: `debit-note-${periodStart}-${(ctx.payslipId || ctx.employeeName).slice(0, 8)}.pdf`,
        parties: [{ label: 'Employer', lines: [companyName] }, { label: 'Employee', lines: [ctx.employeeName] }],
        meta: [['Period', period], ['Amount paid', `UGX ${amountPaid.toLocaleString()}`]],
        tables: [{
          title: 'Salary Breakdown',
          columns: [{ label: 'Item' }, { label: 'Amount', align: 'right' }],
          rows,
        }],
        totals: [
          { label: 'Expense total', value: `UGX ${expenseTotal.toLocaleString()}` },
          { label: 'Amount paid', value: `UGX ${amountPaid.toLocaleString()}`, strong: true },
          { label: 'Balance', value: `UGX ${balanceAfter.toLocaleString()}` },
        ],
        note: 'This debit-note voucher confirms your salary payment.',
      },
    })
    // Store the generated PDF URL on the debit note, like every other voucher.
    if (outcome.documentUrl && debitNoteId) {
      await db.from('debit_notes').update({ document_url: outcome.documentUrl }).eq('id', debitNoteId)
    }
  } catch (e) {
    console.error('[payroll] employee notification failed', e)
  }
}

/**
 * Create (or reuse) the Approved salary expense for one employee and period.
 * Called by the start-of-month cron. Idempotent per (employee, period).
 */
export async function createSalaryExpense(params: {
  companyId: string
  employeeId: string
  periodStart: string
  periodEnd: string
  userId: string
}): Promise<{ expenseId?: string | null; created: boolean; skipped: boolean; error?: string }> {
  const { companyId, employeeId, periodStart, periodEnd, userId } = params
  const db = adminClient()

  const ctx = await loadSalaryContext(db, companyId, employeeId, periodStart, periodEnd)
  if (!ctx || ctx.net <= 0) return { expenseId: null, created: false, skipped: true, error: 'no_salary' }

  const { expense, created, error } = await ensureSalaryExpense(db, companyId, employeeId, periodStart, periodEnd, userId, ctx)
  return { expenseId: expense?.id || null, created, skipped: !created, error }
}

/**
 * Settle a payroll payment: book the Paid debit-note voucher against the
 * current period's salary expense (part or full). A repeat payment for an
 * already-paid current period is booked as an advance for the next period.
 * Idempotent per payment id.
 */
export async function settlePayrollPayment(params: {
  companyId: string
  employeeId: string
  paymentId?: string | null
  amountPaid?: number
  userId: string
}): Promise<{ ok: boolean; paidCurrentPeriod: boolean; isAdvance: boolean; alreadySettled?: boolean; error?: string }> {
  const { companyId, employeeId, paymentId, amountPaid, userId } = params
  const db = adminClient()

  if (paymentId) {
    const { data: prior } = await db
      .from('debit_notes').select('id').eq('company_id', companyId).eq('payment_id', paymentId).limit(1)
    if (prior && prior.length) {
      return { ok: true, paidCurrentPeriod: false, isAdvance: false, alreadySettled: true }
    }
  }

  const cur = monthBounds(0)
  const ctx = await loadSalaryContext(db, companyId, employeeId, cur.start, cur.end)
  if (!ctx) return { ok: false, paidCurrentPeriod: false, isAdvance: false, error: 'employee_not_found' }

  let amount = round(num(amountPaid))
  if (!(amount > 0)) amount = ctx.net
  if (!(amount > 0)) return { ok: false, paidCurrentPeriod: false, isAdvance: false, error: 'zero_amount' }

  const currentExpense = await findSalaryExpense(db, companyId, employeeId, cur.start)

  // A partially paid current period still has a balance to pay off; only once
  // it is fully paid does a further payment become an advance for next period.
  const paidByThisPayment = Boolean(paymentId) && ctx.payslipPaymentId === paymentId
  const currentFullyPaid =
    (currentExpense != null && num(currentExpense.amount) > 0
      && num(currentExpense.paid_amount) >= num(currentExpense.amount) - 0.005) ||
    (ctx.hasPayslip && ctx.payslipStatus === 'paid' && !paidByThisPayment)

  let paidCurrentPeriod = false
  let remaining = amount
  let primaryDebitNoteId: string | null = null
  let settledExpenseTotal = 0
  let settledBalanceAfter = 0

  if (!currentFullyPaid) {
    const expense = currentExpense
      || (await ensureSalaryExpense(db, companyId, employeeId, cur.start, cur.end, userId, ctx)).expense

    if (expense) {
      const outstanding = round(num(expense.amount) - num(expense.paid_amount))
      const applied = Math.min(remaining, Math.max(outstanding, 0))
      const ins = await insertDebitNote(db, {
        companyId, expense, amount: applied, paymentId, userId, employeeId,
        advance: false, periodStart: cur.start, periodEnd: cur.end,
      })
      if (ins.ok) {
        primaryDebitNoteId = ins.id
        settledExpenseTotal = num(expense.amount)
        settledBalanceAfter = round(Math.max(num(expense.amount) - num(expense.paid_amount) - applied, 0))
        paidCurrentPeriod = true
        remaining = round(remaining - applied)
        if (ctx.hasPayslip && ctx.payslipId) {
          const fully = applied + num(expense.paid_amount) >= num(expense.amount) - 0.005
          await db.from('payroll_records')
            .update({ status: fully ? 'paid' : 'partial', payment_id: paymentId || null, paid_at: new Date().toISOString() })
            .eq('id', ctx.payslipId)
          // Clear the net-salaries-payable accrual posted at approval.
          await postEntry({
            companyId,
            memo: `Salary paid (${ctx.employeeName} ${cur.start})`,
            sourceModule: 'payslip',
            sourceId: ctx.payslipId,
            lines: [
              { account_code: '2400', debit: applied, memo: 'Clear net salary payable' },
              { account_code: '1000', credit: applied, memo: 'Cash disbursed' },
            ],
            createdBy: userId,
          })
        }
      }
    }
  }

  // Settle this month's point document: a positive value pays the point expense,
  // a negative value was already withheld from the salary and settles the invoice.
  try {
    const month = Number(cur.start.slice(5, 7))
    const year = Number(cur.start.slice(0, 4))
    const { data: pb } = await db.from('point_balances')
      .select('settlement_amount_ugx, settlement_invoice_id, settlement_expense_id')
      .eq('company_id', companyId).eq('employee_id', employeeId)
      .eq('period_month', month).eq('period_year', year).maybeSingle()
    if (pb) {
      if ((pb as any).settlement_expense_id && remaining > 0.005) {
        const { data: pe } = await db.from('expenses')
          .select('id, expense_number, amount, paid_amount, outstanding_amount, status, payee_name')
          .eq('id', (pb as any).settlement_expense_id).maybeSingle()
        if (pe) {
          const peOut = Math.max(num((pe as any).amount) - num((pe as any).paid_amount), 0)
          const apply = Math.min(remaining, peOut)
          if (apply > 0.005) {
            const ins = await insertDebitNote(db, {
              companyId, expense: pe, amount: apply, paymentId, userId, employeeId,
              advance: false, periodStart: cur.start, periodEnd: cur.end,
            })
            if (ins.ok) remaining = round(remaining - apply)
          }
        }
      } else if ((pb as any).settlement_invoice_id) {
        const { data: inv } = await db.from('invoices')
          .select('id, total_amount, paid_amount, outstanding_amount, customer_name, invoice_number')
          .eq('id', (pb as any).settlement_invoice_id).maybeSingle()
        if (inv) {
          const invOut = Math.max(num((inv as any).outstanding_amount ?? (num((inv as any).total_amount) - num((inv as any).paid_amount))), 0)
          const want = Math.min(invOut, Math.abs(num((pb as any).settlement_amount_ugx)))
          const already = paymentId
            ? (await db.from('credit_notes').select('id').eq('company_id', companyId)
                .eq('invoice_id', (inv as any).id).contains('metadata', { payment_id: paymentId }).limit(1)).data
            : null
          if (want > 0.005 && !(already && already.length)) {
            const cnNumber = await nextDocNumber(db, companyId, 'credit_note')
            await db.from('credit_notes').insert({
              company_id: companyId,
              credit_note_number: cnNumber,
              receipt_number: cnNumber,
              credit_date: ymd(new Date()),
              invoice_id: (inv as any).id,
              amount: want,
              reason: 'Points balance settlement (salary deduction)',
              created_by: userId,
              status: 'approved',
              currency: 'UGX',
              payment_method: 'internal_transfer',
              balance_after: round(invOut - want),
              customer_name: (inv as any).customer_name || null,
              invoice_number: (inv as any).invoice_number || null,
              metadata: { source: 'points_settlement', payment_id: paymentId || null },
            })
          }
        }
      }
    }
  } catch (e) {
    console.error('[payroll] point document settlement failed', e)
  }

  let isAdvance = false
  if (remaining > 0.005) {
    const nxt = monthBounds(1)
    const nextCtx = (await loadSalaryContext(db, companyId, employeeId, nxt.start, nxt.end)) || ctx
    const nextExpense = (await ensureSalaryExpense(db, companyId, employeeId, nxt.start, nxt.end, userId, nextCtx)).expense
    if (nextExpense) {
      const ins = await insertDebitNote(db, {
        companyId, expense: nextExpense, amount: remaining, paymentId, userId, employeeId,
        advance: true, periodStart: nxt.start, periodEnd: nxt.end,
      })
      if (ins.ok) {
        isAdvance = true
        if (!primaryDebitNoteId) {
          primaryDebitNoteId = ins.id
          settledExpenseTotal = num(nextExpense.amount)
          settledBalanceAfter = round(Math.max(num(nextExpense.amount) - num(nextExpense.paid_amount) - remaining, 0))
        }
      }
    }
  }

  if (paidCurrentPeriod || isAdvance) {
    await notifyEmployeePaid(db, {
      companyId, ctx, amountPaid: amount, paymentId, debitNoteId: primaryDebitNoteId,
      expenseTotal: settledExpenseTotal || undefined, balanceAfter: settledBalanceAfter,
      periodStart: cur.start, periodEnd: cur.end,
    })
  }

  return { ok: true, paidCurrentPeriod, isAdvance }
}
