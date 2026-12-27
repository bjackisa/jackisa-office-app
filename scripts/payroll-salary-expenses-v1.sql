-- ============================================================================
-- Jackisa Office — Payroll salary expenses & debit-note vouchers (v1)
-- ----------------------------------------------------------------------------
-- Idempotent migration. Safe to re-run.
--
-- What it adds:
--   * Links an auto-generated salary expense to the employee + period that it
--     covers (so the monthly cron is idempotent and the payment flow can find
--     "this month's salary expense" for an employee).
--   * A unique guard so a single payment can never book two debit notes against
--     the same expense (idempotent settlement).
--   * Replaces post_payment_to_company_account() so a salary disbursement only
--     settles a payslip that is still in draft. That enforces the business rule:
--     the current period is paid once (part or full); any further payment is an
--     advance for the next period.
-- ============================================================================

BEGIN;

-- 1. Salary-expense columns on `expenses`.
ALTER TABLE expenses
  ADD COLUMN IF NOT EXISTS payroll_record_id    uuid REFERENCES payroll_records(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS payroll_employee_id  uuid REFERENCES company_employees(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS payroll_period_start date,
  ADD COLUMN IF NOT EXISTS payroll_period_end   date;

CREATE INDEX IF NOT EXISTS expenses_payroll_record_idx
  ON expenses (payroll_record_id);

CREATE INDEX IF NOT EXISTS expenses_payroll_employee_idx
  ON expenses (company_id, payroll_employee_id, payroll_period_start);

-- One salary expense per employee per period (the cron and the payment flow
-- both key on this, so a retry never creates a duplicate bill).
CREATE UNIQUE INDEX IF NOT EXISTS expenses_payroll_period_uniq
  ON expenses (company_id, payroll_employee_id, payroll_period_start)
  WHERE payroll_employee_id IS NOT NULL AND payroll_period_start IS NOT NULL;

-- 2. One debit note per (payment, expense): makes settlement idempotent even if
--    a webhook and the client both fire for the same payment.
CREATE UNIQUE INDEX IF NOT EXISTS debit_notes_payment_expense_uniq
  ON debit_notes (payment_id, expense_id)
  WHERE payment_id IS NOT NULL AND expense_id IS NOT NULL;

-- 3. Settle payroll on a successful disbursement, but only payslips still in
--    draft (current period paid once; repeat payment = advance for next period).
CREATE OR REPLACE FUNCTION post_payment_to_company_account()
RETURNS TRIGGER AS $$
DECLARE
  v_account_id UUID;
  v_amount     DECIMAL(20,2);
  v_direction  VARCHAR(10);
BEGIN
  -- Only a transition INTO 'success' is posted.
  IF NEW.status <> 'success' OR OLD.status IS NOT DISTINCT FROM 'success' THEN
    RETURN NEW;
  END IF;

  -- Idempotency guard: never double-post the same payment.
  IF EXISTS (SELECT 1 FROM company_account_transactions WHERE payment_id = NEW.id) THEN
    RETURN NEW;
  END IF;

  v_amount := COALESCE(NEW.net_amount, NEW.gross_amount, 0);
  IF v_amount <= 0 THEN
    RETURN NEW;
  END IF;

  v_direction := CASE WHEN NEW.direction = 'disbursement' THEN 'outflow' ELSE 'inflow' END;
  v_account_id := get_or_create_financial_account(NEW.company_id, resolve_account_type_from_payment_method(NEW.payment_method));

  INSERT INTO company_account_transactions (
    company_id, account_id, payment_id, reference_table, reference_id,
    entry_date, direction, amount, description, metadata, created_by
  ) VALUES (
    NEW.company_id, v_account_id, NEW.id,
    NEW.module_reference_type, NEW.module_reference_id,
    COALESCE(NEW.completed_at::DATE, CURRENT_DATE),
    v_direction, v_amount,
    COALESCE(NEW.description, 'Payment ' || NEW.our_reference),
    jsonb_build_object('module', NEW.module, 'method', NEW.payment_method, 'reference', NEW.our_reference),
    NEW.initiated_by
  );

  PERFORM update_company_account_balance(v_account_id, v_direction, v_amount);

  -- Settle payroll: a disbursement tagged to a payslip, a whole run, or an employee.
  IF NEW.module = 'payroll' AND NEW.direction = 'disbursement' THEN
    IF NEW.module_reference_type = 'payroll_run' AND NEW.module_reference_id IS NOT NULL THEN
      UPDATE payroll_records
         SET status = 'paid', payment_id = NEW.id, paid_at = NOW()
       WHERE payroll_run_id = NEW.module_reference_id AND status = 'draft';
    ELSIF NEW.module_reference_type = 'company_employees' AND NEW.module_reference_id IS NOT NULL THEN
      UPDATE payroll_records
         SET status = 'paid', payment_id = NEW.id, paid_at = NOW()
       WHERE id = (
         SELECT id FROM payroll_records
          WHERE company_id = NEW.company_id
            AND employee_id = NEW.module_reference_id
            AND status = 'draft'
          ORDER BY payroll_period_start DESC
          LIMIT 1
       );
    ELSIF NEW.module_reference_id IS NOT NULL THEN
      UPDATE payroll_records
         SET status = 'paid', payment_id = NEW.id, paid_at = NOW()
       WHERE id = NEW.module_reference_id AND status = 'draft';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 4. Reconcile an expense against its debit notes. The payroll flow issues the
--    voucher already Paid (status = 'paid'), whereas the original function only
--    counted debit notes still in 'approved'. Count both Paid and Approved, and
--    ignore drafts/cancelled, so a Paid salary voucher settles the expense.
CREATE OR REPLACE FUNCTION sync_expense_financials(p_expense_id UUID)
RETURNS VOID AS $$
DECLARE
  v_expense expenses%ROWTYPE;
  v_paid_total DECIMAL(15, 2) := 0;
  v_status VARCHAR(20);
BEGIN
  SELECT * INTO v_expense FROM expenses WHERE id = p_expense_id;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  SELECT COALESCE(SUM(amount), 0)
    INTO v_paid_total
  FROM debit_notes
  WHERE expense_id = p_expense_id
    AND status IN ('approved', 'paid');

  v_paid_total := LEAST(v_paid_total, COALESCE(v_expense.amount, 0));

  IF v_paid_total >= COALESCE(v_expense.amount, 0) AND COALESCE(v_expense.amount, 0) > 0 THEN
    v_status := 'paid';
  ELSIF v_paid_total > 0 THEN
    v_status := 'partially_paid';
  ELSE
    v_status := v_expense.status;
  END IF;

  UPDATE expenses
  SET paid_amount = v_paid_total,
      outstanding_amount = GREATEST(COALESCE(amount, 0) - v_paid_total, 0),
      status = v_status,
      updated_at = NOW()
  WHERE id = p_expense_id;
END;
$$ LANGUAGE plpgsql;

COMMIT;
