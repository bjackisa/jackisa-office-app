-- ============================================================================
-- domains-v1.sql
-- ----------------------------------------------------------------------------
-- Domain register for Jackisa Office: links a registrar domain to the client,
-- the invoice that sold it, and its renewal dates. Registrar state is synced
-- from the Spaceship API; this table holds the office-side record.
--
-- Additive and idempotent. Safe to re-run.
-- ============================================================================

CREATE TABLE IF NOT EXISTS company_domains (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id          uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  domain              varchar(253) NOT NULL,
  customer_id         uuid REFERENCES customers(id) ON DELETE SET NULL,
  invoice_id          uuid REFERENCES invoices(id) ON DELETE SET NULL,
  catalog_variant_id  uuid REFERENCES catalog_item_variants(id) ON DELETE SET NULL,
  status              varchar(24) NOT NULL DEFAULT 'unknown',
  registered_at       date,
  expires_at          date,
  auto_renew          boolean NOT NULL DEFAULT true,
  registrar           varchar(80) NOT NULL DEFAULT 'Spaceship',
  price               numeric(14,2),
  currency            varchar(8) NOT NULL DEFAULT 'UGX',
  nameservers         jsonb NOT NULL DEFAULT '[]'::jsonb,
  notes               text,
  metadata            jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by          uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, domain)
);

CREATE INDEX IF NOT EXISTS company_domains_expiry_idx
  ON company_domains (company_id, expires_at);
CREATE INDEX IF NOT EXISTS company_domains_customer_idx
  ON company_domains (company_id, customer_id);

CREATE OR REPLACE VIEW domain_overview
WITH (security_invoker = true) AS
SELECT
  d.*,
  c.name           AS customer_name,
  c.email          AS customer_email,
  i.invoice_number AS invoice_number
FROM company_domains d
LEFT JOIN customers c ON c.id = d.customer_id
LEFT JOIN invoices i ON i.id = d.invoice_id;

DROP TRIGGER IF EXISTS company_domains_touch_updated_at ON company_domains;
CREATE TRIGGER company_domains_touch_updated_at
  BEFORE UPDATE ON company_domains
  FOR EACH ROW EXECUTE FUNCTION jo_touch_updated_at();

ALTER TABLE company_domains ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS company_domains_member_select ON company_domains;
DROP POLICY IF EXISTS company_domains_member_insert ON company_domains;
DROP POLICY IF EXISTS company_domains_member_update ON company_domains;
DROP POLICY IF EXISTS company_domains_member_delete ON company_domains;
CREATE POLICY company_domains_member_select ON company_domains
  FOR SELECT TO authenticated USING (jo_is_company_member(company_id));
CREATE POLICY company_domains_member_insert ON company_domains
  FOR INSERT TO authenticated WITH CHECK (jo_is_company_member(company_id));
CREATE POLICY company_domains_member_update ON company_domains
  FOR UPDATE TO authenticated USING (jo_is_company_member(company_id))
  WITH CHECK (jo_is_company_member(company_id));
CREATE POLICY company_domains_member_delete ON company_domains
  FOR DELETE TO authenticated USING (jo_is_company_member(company_id));

GRANT SELECT, INSERT, UPDATE, DELETE ON company_domains TO authenticated;
GRANT SELECT ON domain_overview TO authenticated;
