-- =============================================================================
-- One-off repair: recompute receipt balances written before the balance fix.
--
-- A receipt used to read its parent's paid amount before the parent had been
-- re-synced, so the first receipt against an invoice carried the full invoice
-- total as its balance. This script recomputes `balance_after` from the
-- approved receipts and re-syncs the parents. Idempotent.
-- =============================================================================

WITH calc AS (
  SELECT cn.id,
         GREATEST(
           COALESCE(i.total_amount, 0) - (
             COALESCE((
               SELECT SUM(s.amount)
               FROM credit_notes s
               WHERE s.invoice_id = cn.invoice_id
                 AND s.status = 'approved'
                 AND s.id <> cn.id
             ), 0)
             + CASE WHEN cn.status = 'approved' THEN cn.amount ELSE 0 END
           ),
           0
         ) AS balance
  FROM credit_notes cn
  JOIN invoices i ON i.id = cn.invoice_id
  WHERE cn.invoice_id IS NOT NULL
)
UPDATE credit_notes c
SET balance_after = calc.balance
FROM calc
WHERE c.id = calc.id
  AND c.balance_after IS DISTINCT FROM calc.balance;

WITH calc AS (
  SELECT dn.id,
         GREATEST(
           COALESCE(e.amount, 0) - (
             COALESCE((
               SELECT SUM(s.amount)
               FROM debit_notes s
               WHERE s.expense_id = dn.expense_id
                 AND s.status = 'approved'
                 AND s.id <> dn.id
             ), 0)
             + CASE WHEN dn.status = 'approved' THEN dn.amount ELSE 0 END
           ),
           0
         ) AS balance
  FROM debit_notes dn
  JOIN expenses e ON e.id = dn.expense_id
  WHERE dn.expense_id IS NOT NULL
)
UPDATE debit_notes d
SET balance_after = calc.balance
FROM calc
WHERE d.id = calc.id
  AND d.balance_after IS DISTINCT FROM calc.balance;

DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN SELECT DISTINCT invoice_id FROM credit_notes WHERE invoice_id IS NOT NULL LOOP
    PERFORM sync_invoice_financials(r.invoice_id);
  END LOOP;
  FOR r IN SELECT DISTINCT expense_id FROM debit_notes WHERE expense_id IS NOT NULL LOOP
    PERFORM sync_expense_financials(r.expense_id);
  END LOOP;
END $$;
