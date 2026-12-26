-- ============================================================================
-- finance-documents-v1.sql
-- ----------------------------------------------------------------------------
-- Financial documents as ledger records: invoices, receipts (credit notes),
-- expenses and debit notes. Adds the contact and item registers the forms read
-- from, the discount codes a workspace issues, and the columns that carry the
-- document totals, its status and the rendered PDF URL.
--
-- Additive and idempotent. The invoice_status enum value 'approved' is added
-- by the apply script before this file runs (ALTER TYPE ... ADD VALUE cannot
-- share a transaction with the statements that use the new value).
-- ============================================================================

-- 1. Status vocabulary -------------------------------------------------------
-- Approved means issued: the document has left draft and was delivered on
-- email and WhatsApp. Draft is the only editable, deletable state.
UPDATE invoices SET status = 'approved' WHERE status = 'sent';
UPDATE expenses SET status = 'draft'     WHERE status = 'pending';
UPDATE expenses SET status = 'cancelled' WHERE status = 'rejected';

-- 2. Contacts (customers and payees) -----------------------------------------
CREATE TABLE IF NOT EXISTS customers (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id          uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name                varchar(200) NOT NULL,
  role                varchar(12) NOT NULL DEFAULT 'customer'
                      CHECK (role IN ('customer', 'vendor', 'both')),
  is_company          boolean NOT NULL DEFAULT false,
  company_name        varchar(200),
  attention           varchar(200),
  email               varchar(200),
  phone               varchar(40),
  address             text,
  city                varchar(120),
  tin                 varchar(60),
  registration_number varchar(60),
  notes               text,
  created_by          uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS customers_company_name_uniq
  ON customers (company_id, lower(name));
CREATE INDEX IF NOT EXISTS customers_company_role_idx
  ON customers (company_id, role);

-- 3. Item register -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS catalog_items (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id  uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name        varchar(200) NOT NULL,
  description text,
  unit        varchar(40) NOT NULL DEFAULT 'unit',
  unit_price  numeric(14,2) NOT NULL DEFAULT 0,
  is_service  boolean NOT NULL DEFAULT true,
  is_active   boolean NOT NULL DEFAULT true,
  created_by  uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS catalog_items_company_name_uniq
  ON catalog_items (company_id, lower(name));

-- 4. Workspace discount codes ------------------------------------------------
CREATE TABLE IF NOT EXISTS finance_discounts (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  code       varchar(40) NOT NULL,
  kind       varchar(10) NOT NULL DEFAULT 'percent'
             CHECK (kind IN ('percent', 'amount')),
  value      numeric(14,2) NOT NULL CHECK (value >= 0),
  max_uses   integer,
  uses       integer NOT NULL DEFAULT 0,
  expires_at date,
  is_active  boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS finance_discounts_company_code_uniq
  ON finance_discounts (company_id, upper(code));

-- 5. Invoices ----------------------------------------------------------------
ALTER TABLE invoices
  ADD COLUMN IF NOT EXISTS customer_id      uuid REFERENCES customers(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS attention        varchar(200),
  ADD COLUMN IF NOT EXISTS tax_mode         varchar(10) NOT NULL DEFAULT 'exclusive'
                                            CHECK (tax_mode IN ('exclusive', 'inclusive')),
  ADD COLUMN IF NOT EXISTS tax_rate         numeric(5,2) NOT NULL DEFAULT 18,
  ADD COLUMN IF NOT EXISTS others           jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS others_total     numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_type    varchar(10) NOT NULL DEFAULT 'none'
                                            CHECK (discount_type IN ('none', 'percent', 'amount', 'code')),
  ADD COLUMN IF NOT EXISTS discount_value   numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_amount  numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_code    varchar(40),
  ADD COLUMN IF NOT EXISTS currency         varchar(8) NOT NULL DEFAULT 'UGX',
  ADD COLUMN IF NOT EXISTS approved_at      timestamptz,
  ADD COLUMN IF NOT EXISTS approved_by      uuid REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS cancelled_at     timestamptz,
  ADD COLUMN IF NOT EXISTS cancel_reason    text,
  ADD COLUMN IF NOT EXISTS document_url     text,
  ADD COLUMN IF NOT EXISTS updated_by       uuid REFERENCES users(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS invoices_company_number_uniq
  ON invoices (company_id, invoice_number);
CREATE INDEX IF NOT EXISTS invoices_company_status_idx
  ON invoices (company_id, status);

ALTER TABLE invoice_items
  ADD COLUMN IF NOT EXISTS item_id  uuid REFERENCES catalog_items(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS name     varchar(200),
  ADD COLUMN IF NOT EXISTS unit     varchar(40),
  ADD COLUMN IF NOT EXISTS position integer NOT NULL DEFAULT 0;

-- 6. Credit notes (payment receipts against an invoice) ----------------------
ALTER TABLE credit_notes
  ADD COLUMN IF NOT EXISTS status          varchar(20) NOT NULL DEFAULT 'approved',
  ADD COLUMN IF NOT EXISTS receipt_number  varchar(40),
  ADD COLUMN IF NOT EXISTS balance_after   numeric(14,2),
  ADD COLUMN IF NOT EXISTS customer_id     uuid REFERENCES customers(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS customer_name   varchar(200),
  ADD COLUMN IF NOT EXISTS invoice_number  varchar(60),
  ADD COLUMN IF NOT EXISTS currency        varchar(8) NOT NULL DEFAULT 'UGX',
  ADD COLUMN IF NOT EXISTS payment_method  varchar(40),
  ADD COLUMN IF NOT EXISTS approved_at     timestamptz,
  ADD COLUMN IF NOT EXISTS approved_by     uuid REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS cancelled_at    timestamptz,
  ADD COLUMN IF NOT EXISTS cancel_reason   text,
  ADD COLUMN IF NOT EXISTS document_url    text;

CREATE UNIQUE INDEX IF NOT EXISTS credit_notes_company_receipt_uniq
  ON credit_notes (company_id, receipt_number)
  WHERE receipt_number IS NOT NULL;
CREATE INDEX IF NOT EXISTS credit_notes_invoice_idx ON credit_notes (invoice_id);

-- 7. Debit notes (payment receipts against an expense) -----------------------
ALTER TABLE debit_notes
  ADD COLUMN IF NOT EXISTS status          varchar(20) NOT NULL DEFAULT 'approved',
  ADD COLUMN IF NOT EXISTS receipt_number  varchar(40),
  ADD COLUMN IF NOT EXISTS balance_after   numeric(14,2),
  ADD COLUMN IF NOT EXISTS vendor_id       uuid REFERENCES customers(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS payee_name      varchar(200),
  ADD COLUMN IF NOT EXISTS payee_email     varchar(200),
  ADD COLUMN IF NOT EXISTS payee_phone     varchar(40),
  ADD COLUMN IF NOT EXISTS expense_number  varchar(60),
  ADD COLUMN IF NOT EXISTS currency        varchar(8) NOT NULL DEFAULT 'UGX',
  ADD COLUMN IF NOT EXISTS payment_method  varchar(40),
  ADD COLUMN IF NOT EXISTS approved_at     timestamptz,
  ADD COLUMN IF NOT EXISTS approved_by     uuid REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS cancelled_at    timestamptz,
  ADD COLUMN IF NOT EXISTS cancel_reason   text,
  ADD COLUMN IF NOT EXISTS document_url    text;

CREATE UNIQUE INDEX IF NOT EXISTS debit_notes_company_receipt_uniq
  ON debit_notes (company_id, receipt_number)
  WHERE receipt_number IS NOT NULL;
CREATE INDEX IF NOT EXISTS debit_notes_expense_idx ON debit_notes (expense_id);

-- 8. Expenses ----------------------------------------------------------------
ALTER TABLE expenses
  ADD COLUMN IF NOT EXISTS expense_number  varchar(40),
  ADD COLUMN IF NOT EXISTS vendor_id       uuid REFERENCES customers(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS payee_name      varchar(200),
  ADD COLUMN IF NOT EXISTS payee_email     varchar(200),
  ADD COLUMN IF NOT EXISTS payee_phone     varchar(40),
  ADD COLUMN IF NOT EXISTS attention       varchar(200),
  ADD COLUMN IF NOT EXISTS subtotal        numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tax_mode        varchar(10) NOT NULL DEFAULT 'exclusive'
                                           CHECK (tax_mode IN ('exclusive', 'inclusive')),
  ADD COLUMN IF NOT EXISTS tax_rate        numeric(5,2) NOT NULL DEFAULT 18,
  ADD COLUMN IF NOT EXISTS tax_amount      numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS items           jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS others          jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS others_total    numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_type   varchar(10) NOT NULL DEFAULT 'none'
                                           CHECK (discount_type IN ('none', 'percent', 'amount', 'code')),
  ADD COLUMN IF NOT EXISTS discount_value  numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_amount numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_code   varchar(40),
  ADD COLUMN IF NOT EXISTS currency        varchar(8) NOT NULL DEFAULT 'UGX',
  ADD COLUMN IF NOT EXISTS approved_at     timestamptz,
  ADD COLUMN IF NOT EXISTS approved_by     uuid REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS cancelled_at    timestamptz,
  ADD COLUMN IF NOT EXISTS cancel_reason   text,
  ADD COLUMN IF NOT EXISTS document_url    text,
  ADD COLUMN IF NOT EXISTS notes           text,
  ADD COLUMN IF NOT EXISTS updated_by      uuid REFERENCES users(id) ON DELETE SET NULL;

-- Link an auto-generated salary expense to the payslip it covers (used by the
-- monthly salary-expense cron and the debit-note voucher flow).
ALTER TABLE expenses
  ADD COLUMN IF NOT EXISTS payroll_record_id uuid REFERENCES public.payroll_records(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS expenses_payroll_record_idx ON expenses (payroll_record_id);

CREATE UNIQUE INDEX IF NOT EXISTS expenses_company_number_uniq
  ON expenses (company_id, expense_number)
  WHERE expense_number IS NOT NULL;
CREATE INDEX IF NOT EXISTS expenses_company_status_idx
  ON expenses (company_id, status);

-- Backfill the document number for rows created before this migration.
UPDATE invoices SET invoice_number = regexp_replace(invoice_number, '^INV-', '')
WHERE invoice_number LIKE 'INV-%';
UPDATE credit_notes SET credit_note_number = regexp_replace(credit_note_number, '^CN-', '')
WHERE credit_note_number LIKE 'CN-%';
UPDATE debit_notes SET debit_note_number = regexp_replace(debit_note_number, '^DN-', '')
WHERE debit_note_number LIKE 'DN-%';
UPDATE expenses SET expense_number = lpad((floor(random() * 900000) + 100000)::int::text, 6, '0')
WHERE expense_number IS NULL;

-- 9. Document numbering ------------------------------------------------------
-- One sequence per company and document kind, rendered without a prefix. The
-- kind is kept in document_sequences.doc_prefix for internal bookkeeping only.
ALTER TABLE document_sequences ALTER COLUMN doc_prefix TYPE varchar(32);
CREATE OR REPLACE FUNCTION public.jo_finance_next_number(p_company_id uuid, p_kind text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_seq integer;
BEGIN
  INSERT INTO document_sequences (company_id, doc_prefix, current_seq, year)
  VALUES (p_company_id, p_kind, 1, EXTRACT(YEAR FROM now())::int)
  ON CONFLICT (company_id, doc_prefix, year)
  DO UPDATE SET current_seq = document_sequences.current_seq + 1
  RETURNING current_seq INTO v_seq;

  RETURN lpad(v_seq::text, 6, '0');
END;
$function$;

GRANT EXECUTE ON FUNCTION public.jo_finance_next_number(uuid, text) TO authenticated, anon;

-- 10. Draft is the only editable state --------------------------------------
CREATE OR REPLACE FUNCTION public.jo_block_draft_revert()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
  IF OLD.status IS DISTINCT FROM 'draft' AND NEW.status = 'draft' THEN
    RAISE EXCEPTION 'Locked: % cannot return to draft once issued', TG_TABLE_NAME
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS invoices_block_draft_revert ON invoices;
CREATE TRIGGER invoices_block_draft_revert
  BEFORE UPDATE ON invoices
  FOR EACH ROW EXECUTE FUNCTION jo_block_draft_revert();

DROP TRIGGER IF EXISTS expenses_block_draft_revert ON expenses;
CREATE TRIGGER expenses_block_draft_revert
  BEFORE UPDATE ON expenses
  FOR EACH ROW EXECUTE FUNCTION jo_block_draft_revert();

DROP TRIGGER IF EXISTS credit_notes_block_draft_revert ON credit_notes;
CREATE TRIGGER credit_notes_block_draft_revert
  BEFORE UPDATE ON credit_notes
  FOR EACH ROW EXECUTE FUNCTION jo_block_draft_revert();

DROP TRIGGER IF EXISTS debit_notes_block_draft_revert ON debit_notes;
CREATE TRIGGER debit_notes_block_draft_revert
  BEFORE UPDATE ON debit_notes
  FOR EACH ROW EXECUTE FUNCTION jo_block_draft_revert();

-- 11. Settled totals ---------------------------------------------------------
-- An issued invoice keeps its approved state until money moves it on.
CREATE OR REPLACE FUNCTION public.sync_invoice_financials(p_invoice_id uuid)
RETURNS void
LANGUAGE plpgsql
AS $function$
DECLARE
  v_invoice invoices%ROWTYPE;
  v_credit_total DECIMAL(15, 2) := 0;
  v_status invoice_status;
BEGIN
  SELECT * INTO v_invoice FROM invoices WHERE id = p_invoice_id;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  SELECT COALESCE(SUM(amount), 0)
    INTO v_credit_total
  FROM credit_notes
  WHERE invoice_id = p_invoice_id AND status = 'approved';

  v_credit_total := LEAST(v_credit_total, COALESCE(v_invoice.total_amount, 0));

  IF v_credit_total >= COALESCE(v_invoice.total_amount, 0) AND COALESCE(v_invoice.total_amount, 0) > 0 THEN
    v_status := 'paid';
  ELSIF v_credit_total > 0 THEN
    v_status := 'partially_paid';
  ELSIF v_invoice.status = 'draft' THEN
    v_status := 'draft';
  ELSIF v_invoice.status = 'cancelled' THEN
    v_status := 'cancelled';
  ELSIF v_invoice.status = 'overdue' THEN
    v_status := 'overdue';
  ELSE
    v_status := 'approved';
  END IF;

  UPDATE invoices
  SET paid_amount = v_credit_total,
      outstanding_amount = GREATEST(COALESCE(total_amount, 0) - v_credit_total, 0),
      status = v_status,
      updated_at = NOW()
  WHERE id = p_invoice_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.sync_expense_financials(p_expense_id uuid)
RETURNS void
LANGUAGE plpgsql
AS $function$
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
  WHERE expense_id = p_expense_id AND status = 'approved';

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
$function$;

-- 12. Payment rail: number the notes it creates and snapshot the parties ------
CREATE OR REPLACE FUNCTION public.create_credit_note_for_invoice_payment()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
DECLARE
  v_account_id UUID;
  v_invoice invoices%ROWTYPE;
BEGIN
  IF NEW.status <> 'success' OR NEW.direction <> 'collection' OR NEW.module_reference_type <> 'invoices' OR NEW.module_reference_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF EXISTS (SELECT 1 FROM credit_notes WHERE payment_id = NEW.id) THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_invoice FROM invoices WHERE id = NEW.module_reference_id;

  v_account_id := resolve_account_id_from_payment_method(NEW.company_id, NEW.payment_method);

  INSERT INTO credit_notes (
    company_id,
    credit_note_number,
    receipt_number,
    invoice_id,
    credit_date,
    reason,
    amount,
    created_by,
    payment_id,
    source_account_id,
    source_account_type,
    metadata,
    status,
    customer_id,
    customer_name,
    invoice_number,
    payment_method,
    approved_at
  ) VALUES (
    NEW.company_id,
    jo_finance_next_number(NEW.company_id, 'credit_note'),
    jo_finance_next_number(NEW.company_id, 'receipt'),
    NEW.module_reference_id,
    CURRENT_DATE,
    COALESCE(NEW.description, 'Invoice settlement'),
    COALESCE(NEW.net_amount, NEW.gross_amount, 0),
    NEW.initiated_by,
    NEW.id,
    v_account_id,
    NULL,
    jsonb_build_object('payment_method', NEW.payment_method, 'module', NEW.module),
    'approved',
    v_invoice.customer_id,
    v_invoice.customer_name,
    v_invoice.invoice_number,
    NEW.payment_method::text,
    NOW()
  );

  INSERT INTO company_account_transactions (
    company_id,
    account_id,
    payment_id,
    invoice_id,
    reference_table,
    reference_id,
    direction,
    amount,
    description,
    created_by,
    metadata
  ) VALUES (
    NEW.company_id,
    v_account_id,
    NEW.id,
    NEW.module_reference_id,
    'payments',
    NEW.id,
    'inflow',
    COALESCE(NEW.net_amount, NEW.gross_amount, 0),
    COALESCE(NEW.description, 'Invoice collection'),
    NEW.initiated_by,
    jsonb_build_object('payment_method', NEW.payment_method, 'module', NEW.module)
  );

  PERFORM update_company_account_balance_with_autoloan(NEW.company_id, v_account_id, 'inflow', COALESCE(NEW.net_amount, NEW.gross_amount, 0));
  PERFORM sync_invoice_financials(NEW.module_reference_id);

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.create_debit_note_for_expense_payment()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
DECLARE
  v_account_id UUID;
  v_expense expenses%ROWTYPE;
BEGIN
  IF NEW.status <> 'success' OR NEW.direction <> 'disbursement' OR NEW.module_reference_type <> 'expenses' OR NEW.module_reference_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF EXISTS (SELECT 1 FROM debit_notes WHERE payment_id = NEW.id) THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_expense FROM expenses WHERE id = NEW.module_reference_id;

  v_account_id := resolve_account_id_from_payment_method(NEW.company_id, NEW.payment_method);

  INSERT INTO debit_notes (
    company_id,
    debit_note_number,
    receipt_number,
    expense_id,
    debit_date,
    reason,
    amount,
    created_by,
    payment_id,
    source_account_id,
    source_account_type,
    metadata,
    status,
    vendor_id,
    payee_name,
    payee_email,
    payee_phone,
    expense_number,
    payment_method,
    approved_at
  ) VALUES (
    NEW.company_id,
    jo_finance_next_number(NEW.company_id, 'debit_note'),
    jo_finance_next_number(NEW.company_id, 'receipt'),
    NEW.module_reference_id,
    CURRENT_DATE,
    COALESCE(NEW.description, 'Expense settlement'),
    COALESCE(NEW.net_amount, NEW.gross_amount, 0),
    NEW.initiated_by,
    NEW.id,
    v_account_id,
    NULL,
    jsonb_build_object('payment_method', NEW.payment_method, 'module', NEW.module),
    'approved',
    v_expense.vendor_id,
    COALESCE(v_expense.payee_name, v_expense.description),
    v_expense.payee_email,
    v_expense.payee_phone,
    v_expense.expense_number,
    NEW.payment_method::text,
    NOW()
  );

  INSERT INTO company_account_transactions (
    company_id,
    account_id,
    payment_id,
    expense_id,
    reference_table,
    reference_id,
    direction,
    amount,
    description,
    created_by,
    metadata
  ) VALUES (
    NEW.company_id,
    v_account_id,
    NEW.id,
    NEW.module_reference_id,
    'payments',
    NEW.id,
    'outflow',
    COALESCE(NEW.net_amount, NEW.gross_amount, 0),
    COALESCE(NEW.description, 'Expense reimbursement'),
    NEW.initiated_by,
    jsonb_build_object('payment_method', NEW.payment_method, 'module', NEW.module)
  );

  PERFORM update_company_account_balance_with_autoloan(NEW.company_id, v_account_id, 'outflow', COALESCE(NEW.net_amount, NEW.gross_amount, 0));
  PERFORM sync_expense_financials(NEW.module_reference_id);

  RETURN NEW;
END;
$function$;

-- 13. Updated-at triggers ----------------------------------------------------
DROP TRIGGER IF EXISTS customers_touch_updated_at ON customers;
CREATE TRIGGER customers_touch_updated_at
  BEFORE UPDATE ON customers
  FOR EACH ROW EXECUTE FUNCTION jo_touch_updated_at();

DROP TRIGGER IF EXISTS catalog_items_touch_updated_at ON catalog_items;
CREATE TRIGGER catalog_items_touch_updated_at
  BEFORE UPDATE ON catalog_items
  FOR EACH ROW EXECUTE FUNCTION jo_touch_updated_at();

DROP TRIGGER IF EXISTS finance_discounts_touch_updated_at ON finance_discounts;
CREATE TRIGGER finance_discounts_touch_updated_at
  BEFORE UPDATE ON finance_discounts
  FOR EACH ROW EXECUTE FUNCTION jo_touch_updated_at();

DROP TRIGGER IF EXISTS invoices_touch_updated_at ON invoices;
CREATE TRIGGER invoices_touch_updated_at
  BEFORE UPDATE ON invoices
  FOR EACH ROW EXECUTE FUNCTION jo_touch_updated_at();

DROP TRIGGER IF EXISTS expenses_touch_updated_at ON expenses;
CREATE TRIGGER expenses_touch_updated_at
  BEFORE UPDATE ON expenses
  FOR EACH ROW EXECUTE FUNCTION jo_touch_updated_at();

-- 14. Row level security -----------------------------------------------------
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalog_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance_discounts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS customers_member_select ON customers;
DROP POLICY IF EXISTS customers_member_insert ON customers;
DROP POLICY IF EXISTS customers_member_update ON customers;
DROP POLICY IF EXISTS customers_member_delete ON customers;
CREATE POLICY customers_member_select ON customers
  FOR SELECT TO authenticated USING (jo_is_company_member(company_id));
CREATE POLICY customers_member_insert ON customers
  FOR INSERT TO authenticated WITH CHECK (jo_is_company_member(company_id));
CREATE POLICY customers_member_update ON customers
  FOR UPDATE TO authenticated USING (jo_is_company_member(company_id))
  WITH CHECK (jo_is_company_member(company_id));
CREATE POLICY customers_member_delete ON customers
  FOR DELETE TO authenticated USING (jo_is_company_member(company_id));

DROP POLICY IF EXISTS catalog_items_member_select ON catalog_items;
DROP POLICY IF EXISTS catalog_items_member_insert ON catalog_items;
DROP POLICY IF EXISTS catalog_items_member_update ON catalog_items;
DROP POLICY IF EXISTS catalog_items_member_delete ON catalog_items;
CREATE POLICY catalog_items_member_select ON catalog_items
  FOR SELECT TO authenticated USING (jo_is_company_member(company_id));
CREATE POLICY catalog_items_member_insert ON catalog_items
  FOR INSERT TO authenticated WITH CHECK (jo_is_company_member(company_id));
CREATE POLICY catalog_items_member_update ON catalog_items
  FOR UPDATE TO authenticated USING (jo_is_company_member(company_id))
  WITH CHECK (jo_is_company_member(company_id));
CREATE POLICY catalog_items_member_delete ON catalog_items
  FOR DELETE TO authenticated USING (jo_is_company_member(company_id));

DROP POLICY IF EXISTS finance_discounts_member_select ON finance_discounts;
DROP POLICY IF EXISTS finance_discounts_member_insert ON finance_discounts;
DROP POLICY IF EXISTS finance_discounts_member_update ON finance_discounts;
DROP POLICY IF EXISTS finance_discounts_member_delete ON finance_discounts;
CREATE POLICY finance_discounts_member_select ON finance_discounts
  FOR SELECT TO authenticated USING (jo_is_company_member(company_id));
CREATE POLICY finance_discounts_member_insert ON finance_discounts
  FOR INSERT TO authenticated WITH CHECK (jo_is_company_member(company_id));
CREATE POLICY finance_discounts_member_update ON finance_discounts
  FOR UPDATE TO authenticated USING (jo_is_company_member(company_id))
  WITH CHECK (jo_is_company_member(company_id));
CREATE POLICY finance_discounts_member_delete ON finance_discounts
  FOR DELETE TO authenticated USING (jo_is_company_member(company_id));
