-- Migration: Add NSSF/PAYE exemption flags to company_employees
-- Run this against the Supabase/PostgreSQL database before deploying code that references these columns.

ALTER TABLE company_employees
  ADD COLUMN IF NOT EXISTS nssf_exempt BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS paye_exempt BOOLEAN NOT NULL DEFAULT false;

-- Optional: backfill any existing salary_structures-based data if needed
-- (exemptions default to false for all existing employees)

CREATE INDEX IF NOT EXISTS idx_company_employees_nssf_exempt ON company_employees(nssf_exempt);
CREATE INDEX IF NOT EXISTS idx_company_employees_paye_exempt ON company_employees(paye_exempt);

-- Verify
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'company_employees'
  AND column_name IN ('nssf_exempt', 'paye_exempt')
ORDER BY column_name;
