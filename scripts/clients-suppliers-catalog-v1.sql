-- ============================================================================
-- clients-suppliers-catalog-v1.sql
-- ----------------------------------------------------------------------------
-- Client and supplier registers, supplier mini-accounts, and a product/service
-- catalogue with priced variants and reusable industry presets.
--
-- Additive and idempotent. Safe to re-run.
-- ============================================================================

-- 1. Client / supplier register ----------------------------------------------
ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS code                varchar(40),
  ADD COLUMN IF NOT EXISTS status              varchar(16) NOT NULL DEFAULT 'active'
                                               CHECK (status IN ('active', 'inactive', 'blocked')),
  ADD COLUMN IF NOT EXISTS currency            varchar(8) NOT NULL DEFAULT 'UGX',
  ADD COLUMN IF NOT EXISTS payment_terms_days  integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS credit_limit        numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tax_exempt          boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS supplier_category   varchar(80),
  ADD COLUMN IF NOT EXISTS metadata            jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE UNIQUE INDEX IF NOT EXISTS customers_company_code_uniq
  ON customers (company_id, upper(code))
  WHERE code IS NOT NULL;
CREATE INDEX IF NOT EXISTS customers_company_status_idx
  ON customers (company_id, status);

-- 2. Catalogue ---------------------------------------------------------------
ALTER TABLE catalog_items
  ADD COLUMN IF NOT EXISTS category        varchar(80),
  ADD COLUMN IF NOT EXISTS kind            varchar(16) NOT NULL DEFAULT 'service'
                                           CHECK (kind IN ('product', 'service')),
  ADD COLUMN IF NOT EXISTS tax_inclusive   boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS cost_price      numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS cost_currency   varchar(8) NOT NULL DEFAULT 'UGX',
  ADD COLUMN IF NOT EXISTS markup_percent  numeric(6,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS sku             varchar(80),
  ADD COLUMN IF NOT EXISTS sort_order      integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS metadata        jsonb NOT NULL DEFAULT '{}'::jsonb;

UPDATE catalog_items
SET kind = CASE WHEN is_service THEN 'service' ELSE 'product' END
WHERE kind = 'service' AND is_service = false;

CREATE TABLE IF NOT EXISTS catalog_item_variants (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id      uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  item_id         uuid NOT NULL REFERENCES catalog_items(id) ON DELETE CASCADE,
  name            varchar(120) NOT NULL,
  sku             varchar(80),
  unit_price      numeric(14,2) NOT NULL DEFAULT 0,
  cost_price      numeric(14,2) NOT NULL DEFAULT 0,
  cost_currency   varchar(8) NOT NULL DEFAULT 'UGX',
  markup_percent  numeric(6,2) NOT NULL DEFAULT 0,
  duration_months integer,
  is_default      boolean NOT NULL DEFAULT false,
  is_active       boolean NOT NULL DEFAULT true,
  sort_order      integer NOT NULL DEFAULT 0,
  metadata        jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS catalog_item_variants_item_name_uniq
  ON catalog_item_variants (item_id, lower(name));
CREATE INDEX IF NOT EXISTS catalog_item_variants_company_idx
  ON catalog_item_variants (company_id, item_id);

ALTER TABLE invoice_items
  ADD COLUMN IF NOT EXISTS variant_id   uuid REFERENCES catalog_item_variants(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS variant_name varchar(120);

CREATE TABLE IF NOT EXISTS catalog_presets (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key         varchar(80) NOT NULL UNIQUE,
  name        varchar(120) NOT NULL,
  industry    varchar(80),
  icon        varchar(40),
  description text,
  items       jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_system   boolean NOT NULL DEFAULT true,
  sort_order  integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- 3. Supplier mini-accounts --------------------------------------------------
CREATE TABLE IF NOT EXISTS supplier_accounts (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id       uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  supplier_id      uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  account_code     varchar(40),
  opening_balance  numeric(14,2) NOT NULL DEFAULT 0,
  credit_limit     numeric(14,2) NOT NULL DEFAULT 0,
  payment_terms_days integer NOT NULL DEFAULT 0,
  status           varchar(16) NOT NULL DEFAULT 'active'
                   CHECK (status IN ('active', 'on_hold', 'closed')),
  notes            text,
  created_by       uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, supplier_id)
);

CREATE TABLE IF NOT EXISTS supplier_account_entries (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id      uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  supplier_id     uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  entry_date      date NOT NULL DEFAULT CURRENT_DATE,
  entry_type      varchar(16) NOT NULL DEFAULT 'adjustment'
                  CHECK (entry_type IN ('opening', 'credit', 'adjustment', 'payment', 'bill')),
  amount          numeric(14,2) NOT NULL,
  description     text,
  reference_table varchar(60),
  reference_id    uuid,
  created_by      uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS supplier_account_entries_supplier_idx
  ON supplier_account_entries (company_id, supplier_id, entry_date DESC);

-- 4. Supplier account statement ---------------------------------------------
CREATE OR REPLACE VIEW supplier_account_summary
WITH (security_invoker = true) AS
SELECT
  c.company_id,
  c.id                                                            AS supplier_id,
  c.name                                                          AS supplier_name,
  c.supplier_category,
  c.email,
  c.phone,
  c.city,
  c.status,
  COALESCE(sa.opening_balance, 0)                                 AS opening_balance,
  COALESCE(b.total_billed, 0)                                     AS total_billed,
  COALESCE(p.total_paid, 0)                                       AS total_paid,
  COALESCE(e.total_adjustments, 0)                                AS total_adjustments,
  COALESCE(sa.opening_balance, 0)
    + COALESCE(b.total_billed, 0)
    + COALESCE(e.total_adjustments, 0)
    - COALESCE(p.total_paid, 0)                                   AS balance,
  COALESCE(b.bill_count, 0)                                       AS bill_count,
  GREATEST(b.last_bill, p.last_payment, sa.updated_at)            AS last_activity
FROM customers c
LEFT JOIN supplier_accounts sa
  ON sa.supplier_id = c.id AND sa.company_id = c.company_id
LEFT JOIN (
  SELECT vendor_id, company_id, SUM(amount) AS total_billed,
         COUNT(*) AS bill_count, MAX(expense_date) AS last_bill
  FROM expenses
  WHERE vendor_id IS NOT NULL AND status <> 'cancelled'
  GROUP BY vendor_id, company_id
) b ON b.vendor_id = c.id AND b.company_id = c.company_id
LEFT JOIN (
  SELECT vendor_id, company_id, SUM(amount) AS total_paid,
         MAX(debit_date) AS last_payment
  FROM debit_notes
  WHERE vendor_id IS NOT NULL AND status = 'approved'
  GROUP BY vendor_id, company_id
) p ON p.vendor_id = c.id AND p.company_id = c.company_id
LEFT JOIN (
  SELECT supplier_id, company_id, SUM(amount) AS total_adjustments
  FROM supplier_account_entries
  WHERE entry_type IN ('opening', 'credit', 'adjustment')
  GROUP BY supplier_id, company_id
) e ON e.supplier_id = c.id AND e.company_id = c.company_id
WHERE c.role IN ('vendor', 'both');

-- 5. Apply a preset to a company ---------------------------------------------
CREATE OR REPLACE FUNCTION public.jo_apply_catalog_preset(
  p_company_id uuid,
  p_preset_key text,
  p_user_id uuid DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_items   jsonb;
  v_item    jsonb;
  v_variant jsonb;
  v_item_id uuid;
  v_count   integer := 0;
BEGIN
  IF NOT jo_is_company_member(p_company_id) THEN
    RAISE EXCEPTION 'Not a member of this company' USING ERRCODE = '42501';
  END IF;

  SELECT items INTO v_items FROM catalog_presets WHERE key = p_preset_key AND is_system;
  IF v_items IS NULL THEN
    RAISE EXCEPTION 'Preset not found: %', p_preset_key;
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(v_items) LOOP
    INSERT INTO catalog_items (
      company_id, name, description, unit, unit_price, is_service, kind,
      category, tax_inclusive, cost_price, markup_percent, created_by
    ) VALUES (
      p_company_id,
      v_item->>'name',
      v_item->>'description',
      COALESCE(v_item->>'unit', 'unit'),
      COALESCE((v_item->>'unit_price')::numeric, 0),
      COALESCE((v_item->>'kind') = 'service', true),
      COALESCE(v_item->>'kind', 'service'),
      v_item->>'category',
      COALESCE((v_item->>'tax_inclusive')::boolean, true),
      COALESCE((v_item->>'cost_price')::numeric, 0),
      COALESCE((v_item->>'markup_percent')::numeric, 0),
      p_user_id
    )
    ON CONFLICT (company_id, lower(name))
    DO UPDATE SET updated_at = now()
    RETURNING id INTO v_item_id;

    FOR v_variant IN SELECT * FROM jsonb_array_elements(COALESCE(v_item->'variants', '[]'::jsonb)) LOOP
      INSERT INTO catalog_item_variants (
        company_id, item_id, name, unit_price, cost_price, markup_percent,
        duration_months, metadata
      ) VALUES (
        p_company_id,
        v_item_id,
        v_variant->>'name',
        COALESCE((v_variant->>'unit_price')::numeric, 0),
        COALESCE((v_variant->>'cost_price')::numeric, 0),
        COALESCE((v_variant->>'markup_percent')::numeric, 0),
        (v_variant->>'duration_months')::integer,
        COALESCE(v_variant->'metadata', '{}'::jsonb)
      )
      ON CONFLICT (item_id, lower(name))
      DO UPDATE SET
        unit_price = EXCLUDED.unit_price,
        cost_price = EXCLUDED.cost_price,
        markup_percent = EXCLUDED.markup_percent,
        metadata = EXCLUDED.metadata,
        updated_at = now();
    END LOOP;

    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.jo_apply_catalog_preset(uuid, text, uuid) TO authenticated;

-- 6. Updated-at triggers -----------------------------------------------------
DROP TRIGGER IF EXISTS catalog_item_variants_touch_updated_at ON catalog_item_variants;
CREATE TRIGGER catalog_item_variants_touch_updated_at
  BEFORE UPDATE ON catalog_item_variants
  FOR EACH ROW EXECUTE FUNCTION jo_touch_updated_at();

DROP TRIGGER IF EXISTS catalog_presets_touch_updated_at ON catalog_presets;
CREATE TRIGGER catalog_presets_touch_updated_at
  BEFORE UPDATE ON catalog_presets
  FOR EACH ROW EXECUTE FUNCTION jo_touch_updated_at();

DROP TRIGGER IF EXISTS supplier_accounts_touch_updated_at ON supplier_accounts;
CREATE TRIGGER supplier_accounts_touch_updated_at
  BEFORE UPDATE ON supplier_accounts
  FOR EACH ROW EXECUTE FUNCTION jo_touch_updated_at();

-- 7. Row level security ------------------------------------------------------
ALTER TABLE catalog_item_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalog_presets ENABLE ROW LEVEL SECURITY;
ALTER TABLE supplier_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE supplier_account_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS catalog_item_variants_member_select ON catalog_item_variants;
DROP POLICY IF EXISTS catalog_item_variants_member_insert ON catalog_item_variants;
DROP POLICY IF EXISTS catalog_item_variants_member_update ON catalog_item_variants;
DROP POLICY IF EXISTS catalog_item_variants_member_delete ON catalog_item_variants;
CREATE POLICY catalog_item_variants_member_select ON catalog_item_variants
  FOR SELECT TO authenticated USING (jo_is_company_member(company_id));
CREATE POLICY catalog_item_variants_member_insert ON catalog_item_variants
  FOR INSERT TO authenticated WITH CHECK (jo_is_company_member(company_id));
CREATE POLICY catalog_item_variants_member_update ON catalog_item_variants
  FOR UPDATE TO authenticated USING (jo_is_company_member(company_id))
  WITH CHECK (jo_is_company_member(company_id));
CREATE POLICY catalog_item_variants_member_delete ON catalog_item_variants
  FOR DELETE TO authenticated USING (jo_is_company_member(company_id));

DROP POLICY IF EXISTS catalog_presets_read ON catalog_presets;
CREATE POLICY catalog_presets_read ON catalog_presets
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS supplier_accounts_member_select ON supplier_accounts;
DROP POLICY IF EXISTS supplier_accounts_member_insert ON supplier_accounts;
DROP POLICY IF EXISTS supplier_accounts_member_update ON supplier_accounts;
DROP POLICY IF EXISTS supplier_accounts_member_delete ON supplier_accounts;
CREATE POLICY supplier_accounts_member_select ON supplier_accounts
  FOR SELECT TO authenticated USING (jo_is_company_member(company_id));
CREATE POLICY supplier_accounts_member_insert ON supplier_accounts
  FOR INSERT TO authenticated WITH CHECK (jo_is_company_member(company_id));
CREATE POLICY supplier_accounts_member_update ON supplier_accounts
  FOR UPDATE TO authenticated USING (jo_is_company_member(company_id))
  WITH CHECK (jo_is_company_member(company_id));
CREATE POLICY supplier_accounts_member_delete ON supplier_accounts
  FOR DELETE TO authenticated USING (jo_is_company_member(company_id));

DROP POLICY IF EXISTS supplier_account_entries_member_select ON supplier_account_entries;
DROP POLICY IF EXISTS supplier_account_entries_member_insert ON supplier_account_entries;
DROP POLICY IF EXISTS supplier_account_entries_member_update ON supplier_account_entries;
DROP POLICY IF EXISTS supplier_account_entries_member_delete ON supplier_account_entries;
CREATE POLICY supplier_account_entries_member_select ON supplier_account_entries
  FOR SELECT TO authenticated USING (jo_is_company_member(company_id));
CREATE POLICY supplier_account_entries_member_insert ON supplier_account_entries
  FOR INSERT TO authenticated WITH CHECK (jo_is_company_member(company_id));
CREATE POLICY supplier_account_entries_member_update ON supplier_account_entries
  FOR UPDATE TO authenticated USING (jo_is_company_member(company_id))
  WITH CHECK (jo_is_company_member(company_id));
CREATE POLICY supplier_account_entries_member_delete ON supplier_account_entries
  FOR DELETE TO authenticated USING (jo_is_company_member(company_id));

GRANT SELECT, INSERT, UPDATE, DELETE ON catalog_item_variants TO authenticated;
GRANT SELECT ON catalog_presets TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON supplier_accounts TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON supplier_account_entries TO authenticated;
GRANT SELECT ON supplier_account_summary TO authenticated;

-- 8. Industry presets --------------------------------------------------------
INSERT INTO catalog_presets (key, name, industry, icon, description, items, sort_order) VALUES
('web-studio', 'Web Studio', 'technology', 'Globe',
 'Domains, hosting and web projects',
 $$[
   {"name":"Domain Registration","category":"Domains","kind":"service","unit":"year","unit_price":50000,"cost_price":49496,"markup_percent":2,"tax_inclusive":true,
    "variants":[{"name":".com","unit_price":50000},{"name":".net","unit_price":60000},{"name":".org","unit_price":60000},{"name":".io","unit_price":165000},{"name":".co","unit_price":132000}]},
   {"name":"Web Hosting","category":"Hosting","kind":"service","unit":"month","unit_price":35000,"cost_price":18354,"markup_percent":2,"tax_inclusive":true,
    "variants":[{"name":"Premium","unit_price":15000},{"name":"Unlimited","unit_price":19000},{"name":"Cloud Startup","unit_price":38000},{"name":"Cloud Professional","unit_price":76000}]},
   {"name":"SSL Certificate","category":"Security","kind":"service","unit":"year","unit_price":120000,"tax_inclusive":true},
   {"name":"Web Development","category":"Development","kind":"service","unit":"project","unit_price":1200000,"tax_inclusive":true},
   {"name":"Website Maintenance","category":"Maintenance","kind":"service","unit":"month","unit_price":100000,"tax_inclusive":true},
   {"name":"Business Email","category":"Email","kind":"service","unit":"mailbox/year","unit_price":15000,"tax_inclusive":true}
 ]$$::jsonb, 10),
('mobile-studio', 'Mobile Studio', 'technology', 'Smartphone',
 'Apps, backend hosting and releases',
 $$[
   {"name":"Mobile App Development","category":"Development","kind":"service","unit":"project","unit_price":3000000,"tax_inclusive":true,
    "variants":[{"name":"Android","unit_price":3000000},{"name":"iOS","unit_price":3500000},{"name":"Android + iOS","unit_price":5500000}]},
   {"name":"Backend Hosting","category":"Hosting","kind":"service","unit":"month","unit_price":38000,"tax_inclusive":true},
   {"name":"API Maintenance","category":"Maintenance","kind":"service","unit":"month","unit_price":150000,"tax_inclusive":true},
   {"name":"App Store Publishing","category":"Release","kind":"service","unit":"release","unit_price":250000,"tax_inclusive":true},
   {"name":"Push Notifications","category":"Messaging","kind":"service","unit":"month","unit_price":50000,"tax_inclusive":true}
 ]$$::jsonb, 20),
('interior-design', 'Interior Studio', 'interior', 'Sofa',
 'Design, furniture and installation',
 $$[
   {"name":"Design Consultation","category":"Design","kind":"service","unit":"session","unit_price":150000,"tax_inclusive":true},
   {"name":"Space Planning","category":"Design","kind":"service","unit":"project","unit_price":800000,"tax_inclusive":true},
   {"name":"Furniture Supply","category":"Furniture","kind":"product","unit":"item","unit_price":0,"tax_inclusive":true},
   {"name":"Delivery & Installation","category":"Logistics","kind":"service","unit":"job","unit_price":200000,"tax_inclusive":true},
   {"name":"Project Management","category":"Management","kind":"service","unit":"month","unit_price":500000,"tax_inclusive":true}
 ]$$::jsonb, 30),
('education', 'School', 'education', 'GraduationCap',
 'Fees, exams and transport',
 $$[
   {"name":"Tuition Fee","category":"Fees","kind":"service","unit":"term","unit_price":0,"tax_inclusive":true},
   {"name":"Registration Fee","category":"Fees","kind":"service","unit":"student","unit_price":0,"tax_inclusive":true},
   {"name":"Examination Fee","category":"Fees","kind":"service","unit":"term","unit_price":0,"tax_inclusive":true},
   {"name":"Transport","category":"Logistics","kind":"service","unit":"term","unit_price":0,"tax_inclusive":true},
   {"name":"Boarding","category":"Fees","kind":"service","unit":"term","unit_price":0,"tax_inclusive":true}
 ]$$::jsonb, 40),
('retail', 'Retail Shop', 'retail', 'ShoppingBag',
 'Products, delivery and installation',
 $$[
   {"name":"Product Sale","category":"Merchandise","kind":"product","unit":"item","unit_price":0,"tax_inclusive":true},
   {"name":"Delivery","category":"Logistics","kind":"service","unit":"order","unit_price":0,"tax_inclusive":true},
   {"name":"Installation","category":"Service","kind":"service","unit":"job","unit_price":0,"tax_inclusive":true},
   {"name":"Warranty","category":"Service","kind":"service","unit":"item","unit_price":0,"tax_inclusive":true}
 ]$$::jsonb, 50),
('professional-services', 'Professional Services', 'services', 'Briefcase',
 'Retainers, projects and advisory',
 $$[
   {"name":"Consultancy Retainer","category":"Advisory","kind":"service","unit":"month","unit_price":0,"tax_inclusive":true},
   {"name":"Project Fee","category":"Projects","kind":"service","unit":"project","unit_price":0,"tax_inclusive":true},
   {"name":"Advisory Session","category":"Advisory","kind":"service","unit":"session","unit_price":0,"tax_inclusive":true},
   {"name":"Support Retainer","category":"Support","kind":"service","unit":"month","unit_price":0,"tax_inclusive":true}
 ]$$::jsonb, 60)
ON CONFLICT (key) DO UPDATE SET
  name = EXCLUDED.name,
  industry = EXCLUDED.industry,
  icon = EXCLUDED.icon,
  description = EXCLUDED.description,
  items = EXCLUDED.items,
  sort_order = EXCLUDED.sort_order,
  updated_at = now();
