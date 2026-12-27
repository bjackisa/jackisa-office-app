-- ============================================================================
-- HR points — monthly settlement into invoices/expenses (v1)
-- ----------------------------------------------------------------------------
-- When a point balance is settled (e.g. at payroll for that month):
--   * a NEGATIVE monetary value (employee owes for refills/penalties) creates an
--     INVOICE the employee has to pay;
--   * a POSITIVE monetary value (merit / company owes) creates an EXPENSE the
--     company has to pay.
-- The balance is then reset: points back to 30, redeemable and monetary value 0.
-- A terminated balance (closing <= 0) is left untouched.
--
-- Idempotent per balance: once settled_at is set the stored result is returned.
-- ============================================================================

BEGIN;

ALTER TABLE point_balances
  ADD COLUMN IF NOT EXISTS settlement_amount_ugx numeric(15,2),
  ADD COLUMN IF NOT EXISTS settlement_invoice_id uuid REFERENCES invoices(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS settlement_expense_id uuid REFERENCES expenses(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS settled_at timestamptz;

ALTER TABLE payroll_records
  ADD COLUMN IF NOT EXISTS points_adjustment_ugx numeric(15,2) NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.settle_point_balance(
  p_company_id uuid,
  p_employee_id uuid,
  p_period_month integer,
  p_period_year integer,
  p_user_id uuid
)
RETURNS TABLE(settlement_amount_ugx numeric, invoice_id uuid, expense_id uuid, already_settled boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_balance point_balances%ROWTYPE;
  v_employee_name TEXT;
  v_employee_email TEXT;
  v_amount DECIMAL;
  v_abs DECIMAL;
  v_number TEXT;
  v_invoice_id UUID;
  v_expense_id UUID;
  v_items jsonb;
BEGIN
  SELECT * INTO v_balance
  FROM point_balances
  WHERE company_id = p_company_id
    AND employee_id = p_employee_id
    AND period_month = p_period_month
    AND period_year = p_period_year
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT 0::numeric, NULL::uuid, NULL::uuid, false;
    RETURN;
  END IF;

  -- Already settled: return the stored result.
  IF v_balance.settled_at IS NOT NULL THEN
    RETURN QUERY SELECT COALESCE(v_balance.settlement_amount_ugx, 0), v_balance.settlement_invoice_id, v_balance.settlement_expense_id, true;
    RETURN;
  END IF;

  -- Fired / negative balance: leave the point account as-is.
  IF COALESCE(v_balance.closing_balance, 0) <= 0 THEN
    RETURN QUERY SELECT 0::numeric, NULL::uuid, NULL::uuid, false;
    RETURN;
  END IF;

  SELECT u.full_name, u.email INTO v_employee_name, v_employee_email
  FROM company_employees ce JOIN users u ON u.id = ce.user_id
  WHERE ce.id = p_employee_id AND ce.company_id = p_company_id;

  v_amount := COALESCE(v_balance.redeemable_amount_ugx, 0);
  v_abs := ABS(v_amount);

  IF v_amount <> 0 THEN
    IF v_amount < 0 THEN
      -- Employee owes the company: raise an invoice.
      LOOP
        v_number := (100000000 + floor(random() * 900000000))::bigint::text;
        EXIT WHEN NOT EXISTS (SELECT 1 FROM invoices WHERE company_id = p_company_id AND invoice_number = v_number);
      END LOOP;

      INSERT INTO invoices (
        company_id, invoice_number, invoice_date, due_date,
        customer_name, customer_email, subtotal, tax_amount, total_amount,
        paid_amount, outstanding_amount, status, notes, created_by,
        tax_mode, tax_rate, others, others_total, discount_type,
        discount_value, discount_amount, currency
      ) VALUES (
        p_company_id, v_number, CURRENT_DATE, CURRENT_DATE + 14,
        COALESCE(v_employee_name, 'Employee'), v_employee_email, v_abs, 0, v_abs,
        0, v_abs, 'approved', 'Points balance settlement', p_user_id,
        'exclusive', 0, '[]'::jsonb, 0, 'none',
        0, 0, 'UGX'
      )
      RETURNING id INTO v_invoice_id;

      INSERT INTO invoice_items (invoice_id, description, quantity, unit_price, amount, name, position)
      VALUES (v_invoice_id, 'Points balance settlement', 1, v_abs, v_abs, 'Points settlement', 0);
    ELSE
      -- Company owes the employee: record an expense.
      LOOP
        v_number := (100000000 + floor(random() * 900000000))::bigint::text;
        EXIT WHEN NOT EXISTS (SELECT 1 FROM expenses WHERE company_id = p_company_id AND expense_number = v_number);
      END LOOP;

      v_items := jsonb_build_array(
        jsonb_build_object('name', 'Points balance settlement', 'quantity', 1, 'unit_price', v_abs, 'amount', v_abs)
      );

      INSERT INTO expenses (
        company_id, expense_number, expense_date, category, description,
        amount, items, payee_name, payee_email, status, outstanding_amount,
        paid_amount, currency, submitted_by, approved_by, approved_at,
        subtotal, tax_amount, tax_mode, tax_rate, others, others_total,
        discount_type, discount_value, discount_amount, discount_code, notes
      ) VALUES (
        p_company_id, v_number, CURRENT_DATE, 'salaries', 'Points balance settlement',
        v_abs, v_items, COALESCE(v_employee_name, 'Employee'), v_employee_email, 'approved', v_abs,
        0, 'UGX', p_user_id, p_user_id, NOW(),
        v_abs, 0, 'exclusive', 0, '[]'::jsonb, 0,
        'none', 0, 0, NULL, 'Points balance settlement'
      )
      RETURNING id INTO v_expense_id;
    END IF;
  END IF;

  -- Reset the point account for the next month.
  UPDATE point_balances
  SET opening_balance = 30,
      points_gained = 0,
      points_lost = 0,
      closing_balance = 30,
      redeemable_points = 0,
      redeemable_amount_ugx = 0,
      is_termination_flagged = false,
      settlement_amount_ugx = v_amount,
      settlement_invoice_id = v_invoice_id,
      settlement_expense_id = v_expense_id,
      settled_at = NOW(),
      updated_at = NOW()
  WHERE id = v_balance.id;

  RETURN QUERY SELECT v_amount, v_invoice_id, v_expense_id, false;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.settle_point_balance(uuid, uuid, integer, integer, uuid) TO authenticated, anon, service_role;

COMMIT;
