-- ============================================================================
-- jackisa-catalog-seed-v1.sql
-- ----------------------------------------------------------------------------
-- Jackisa Technologies price book.
--
-- Basis: USD cost x 4,600 UGX x 1.02 markup, tax inclusive.
--   Domains  : Spaceship list prices (annual, USD).
--   Hosting  : Hostinger promo rates on the longest term (USD/month), annualised.
--   Services : Jackisa rate card; License Fees (Maintenance) is 50,000/month.
-- Every price is editable in Products & Services.
--
-- Additive and idempotent. Safe to re-run.
-- ============================================================================

DO $seed$
DECLARE
  v_company uuid;
  v_item    uuid;
BEGIN
  SELECT id INTO v_company FROM companies WHERE name = 'Jackisa Technologies' LIMIT 1;
  IF v_company IS NULL THEN
    RAISE NOTICE 'Jackisa Technologies not found; seed skipped';
    RETURN;
  END IF;

  -- Existing maintenance item moves to the current fee and name ------------
  UPDATE catalog_items
  SET name = 'License Fees (Maintenance)',
      unit_price = 50000,
      unit = 'month',
      category = 'Maintenance',
      kind = 'service',
      is_service = true,
      tax_inclusive = true,
      updated_at = now()
  WHERE company_id = v_company
    AND name = 'System License & Maintenance'
    AND NOT EXISTS (
      SELECT 1 FROM catalog_items
      WHERE company_id = v_company AND lower(name) = lower('License Fees (Maintenance)')
    );

  UPDATE catalog_items
  SET category = 'Hosting', kind = 'service', is_service = true, tax_inclusive = true, updated_at = now()
  WHERE company_id = v_company AND name = '(Ushindi Plan) Hosting Service';

  -- 1. Domain registration ------------------------------------------------
  INSERT INTO catalog_items (
    company_id, name, description, unit, unit_price, is_service, kind,
    category, tax_inclusive, cost_price, cost_currency, markup_percent, metadata, sort_order
  ) VALUES (
    v_company, 'Domain Registration', 'Domain name registration and renewal', 'year',
    51000, true, 'service', 'Domains', true, 50048, 'UGX', 2,
    jsonb_build_object('source', 'spaceship.com', 'price_basis', 'renew', 'fx_rate', 4600, 'markup_percent', 2), 10
  )
  ON CONFLICT (company_id, lower(name)) DO UPDATE SET
    description = EXCLUDED.description,
    unit = EXCLUDED.unit,
    unit_price = EXCLUDED.unit_price,
    kind = EXCLUDED.kind,
    is_service = EXCLUDED.is_service,
    category = EXCLUDED.category,
    tax_inclusive = EXCLUDED.tax_inclusive,
    cost_price = EXCLUDED.cost_price,
    cost_currency = EXCLUDED.cost_currency,
    markup_percent = EXCLUDED.markup_percent,
    metadata = EXCLUDED.metadata,
    sort_order = EXCLUDED.sort_order,
    updated_at = now()
  RETURNING id INTO v_item;

  INSERT INTO catalog_item_variants (
    company_id, item_id, name, unit_price, cost_price, cost_currency,
    markup_percent, duration_months, is_default, sort_order, metadata
  ) VALUES
    (v_company, v_item, '.com',       51000, 50048, 'UGX', 2, 12, true , 10, '{"cost_usd":10.88,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2}'::jsonb),
    (v_company, v_item, '.net',       53000, 52440, 'UGX', 2, 12, false, 20, '{"cost_usd":11.4,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2}'::jsonb),
    (v_company, v_item, '.org',       54000, 53314, 'UGX', 2, 12, false, 30, '{"cost_usd":11.59,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2}'::jsonb),
    (v_company, v_item, '.io',        243000, 238050, 'UGX', 2, 12, false, 40, '{"cost_usd":51.75,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2}'::jsonb),
    (v_company, v_item, '.co',        146000, 142830, 'UGX', 2, 12, false, 50, '{"cost_usd":31.05,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2}'::jsonb),
    (v_company, v_item, '.store',     97000, 95128, 'UGX', 2, 12, false, 60, '{"cost_usd":20.68,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2}'::jsonb),
    (v_company, v_item, '.online',    72000, 70288, 'UGX', 2, 12, false, 70, '{"cost_usd":15.28,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2}'::jsonb),
    (v_company, v_item, '.site',      72000, 70288, 'UGX', 2, 12, false, 80, '{"cost_usd":15.28,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2}'::jsonb),
    (v_company, v_item, '.dev',       59000, 58052, 'UGX', 2, 12, false, 90, '{"cost_usd":12.62,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2}'::jsonb),
    (v_company, v_item, '.app',       69000, 67574, 'UGX', 2, 12, false, 100, '{"cost_usd":14.69,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2}'::jsonb),
    (v_company, v_item, '.info',      103000, 100924, 'UGX', 2, 12, false, 110, '{"cost_usd":21.94,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2}'::jsonb),
    (v_company, v_item, '.biz',       88000, 86618, 'UGX', 2, 12, false, 120, '{"cost_usd":18.83,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2}'::jsonb),
    (v_company, v_item, '.xyz',       66000, 64262, 'UGX', 2, 12, false, 130, '{"cost_usd":13.97,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2}'::jsonb)
  ON CONFLICT (item_id, lower(name)) DO UPDATE SET
    unit_price = EXCLUDED.unit_price,
    cost_price = EXCLUDED.cost_price,
    markup_percent = EXCLUDED.markup_percent,
    duration_months = EXCLUDED.duration_months,
    metadata = EXCLUDED.metadata,
    updated_at = now();

  -- 2. Hostinger hosting ---------------------------------------------------
  INSERT INTO catalog_items (
    company_id, name, description, unit, unit_price, is_service, kind,
    category, tax_inclusive, cost_price, cost_currency, markup_percent, metadata, sort_order
  ) VALUES (
    v_company, 'Hostinger Hosting', 'Managed Hostinger hosting, billed monthly', 'month',
    52000, true, 'service', 'Hosting', true, 50554, 'UGX', 2,
    jsonb_build_object('source', 'hostinger.com', 'price_basis', 'renew', 'fx_rate', 4600, 'markup_percent', 2), 20
  )
  ON CONFLICT (company_id, lower(name)) DO UPDATE SET
    description = EXCLUDED.description,
    unit = EXCLUDED.unit,
    unit_price = EXCLUDED.unit_price,
    kind = EXCLUDED.kind,
    is_service = EXCLUDED.is_service,
    category = EXCLUDED.category,
    tax_inclusive = EXCLUDED.tax_inclusive,
    cost_price = EXCLUDED.cost_price,
    markup_percent = EXCLUDED.markup_percent,
    metadata = EXCLUDED.metadata,
    sort_order = EXCLUDED.sort_order,
    updated_at = now()
  RETURNING id INTO v_item;

  INSERT INTO catalog_item_variants (
    company_id, item_id, name, unit_price, cost_price, cost_currency,
    markup_percent, duration_months, is_default, sort_order, metadata
  ) VALUES
    (v_company, v_item, 'Premium',            52000,  50554, 'UGX', 2, 1, true,  10, '{"price_basis":"renew","plan_usd_month":2.99,"term_months":48,"renews_usd_month":10.99,"source":"hostinger.com"}'::jsonb),
    (v_company, v_item, 'Unlimited',          80000,  78154, 'UGX', 2, 1, false, 20, '{"price_basis":"renew","plan_usd_month":3.99,"term_months":48,"renews_usd_month":16.99,"source":"hostinger.com"}'::jsonb),
    (v_company, v_item, 'Cloud Startup',      122000,  119554, 'UGX', 2, 1, false, 30, '{"price_basis":"renew","plan_usd_month":7.99,"term_months":48,"renews_usd_month":25.99,"source":"hostinger.com"}'::jsonb),
    (v_company, v_item, 'Cloud Professional', 211000,  206954, 'UGX', 2, 1, false, 40, '{"price_basis":"renew","plan_usd_month":15.99,"term_months":48,"renews_usd_month":44.99,"source":"hostinger.com"}'::jsonb),
    (v_company, v_item, 'Cloud Enterprise',  305000, 298954, 'UGX', 2, 1, false, 50, '{"price_basis":"renew","plan_usd_month":29.99,"term_months":48,"renews_usd_month":64.99,"source":"hostinger.com"}'::jsonb),
    (v_company, v_item, 'VPS KVM 1',          56000,  55154, 'UGX', 2, 1, false, 60, '{"price_basis":"renew","plan_usd_month":6.49,"term_months":24,"renews_usd_month":11.99,"source":"hostinger.com"}'::jsonb),
    (v_company, v_item, 'VPS KVM 2',          70000,  68954, 'UGX', 2, 1, false, 70, '{"price_basis":"renew","plan_usd_month":8.99,"term_months":24,"renews_usd_month":14.99,"source":"hostinger.com"}'::jsonb),
    (v_company, v_item, 'VPS KVM 4',          136000,  133354, 'UGX', 2, 1, false, 80, '{"price_basis":"renew","plan_usd_month":14.49,"term_months":24,"renews_usd_month":28.99,"source":"hostinger.com"}'::jsonb),
    (v_company, v_item, 'VPS KVM 8',         235000, 229954, 'UGX', 2, 1, false, 90, '{"price_basis":"renew","plan_usd_month":28.99,"term_months":24,"renews_usd_month":49.99,"source":"hostinger.com"}'::jsonb)
  ON CONFLICT (item_id, lower(name)) DO UPDATE SET
    unit_price = EXCLUDED.unit_price,
    cost_price = EXCLUDED.cost_price,
    markup_percent = EXCLUDED.markup_percent,
    metadata = EXCLUDED.metadata,
    updated_at = now();

  -- 3. Service rate card ---------------------------------------------------
  INSERT INTO catalog_items (
    company_id, name, description, unit, unit_price, is_service, kind,
    category, tax_inclusive, metadata, sort_order
  ) VALUES
    (v_company, 'Web Development', 'Website design and development', 'project', 1200000, true, 'service', 'Development', true, '{"rate":"from"}'::jsonb, 30),
    (v_company, 'Mobile App Development', 'Android and iOS application development', 'project', 3000000, true, 'service', 'Development', true, '{"rate":"from"}'::jsonb, 40),
    (v_company, 'Systems Administration', 'Server, network and systems administration', 'month', 250000, true, 'service', 'Operations', true, '{"rate":"retainer"}'::jsonb, 50),
    (v_company, 'License Fees (Maintenance)', 'System licence and maintenance', 'month', 50000, true, 'service', 'Maintenance', true, '{"rate":"monthly"}'::jsonb, 60),
    (v_company, 'SSL Certificate', 'TLS certificate and installation', 'year', 120000, true, 'service', 'Security', true, '{}'::jsonb, 70),
    (v_company, 'Business Email', 'Domain mailbox hosting', 'mailbox/year', 15000, true, 'service', 'Email', true, '{}'::jsonb, 80),
    (v_company, 'Website Maintenance', 'Updates, backups and support', 'month', 100000, true, 'service', 'Maintenance', true, '{}'::jsonb, 90),
    (v_company, 'Backup & Monitoring', 'Off-site backups and uptime monitoring', 'month', 50000, true, 'service', 'Operations', true, '{}'::jsonb, 100),
    (v_company, 'IT Support Retainer', 'Priority support and help desk', 'month', 200000, true, 'service', 'Support', true, '{}'::jsonb, 110)
  ON CONFLICT (company_id, lower(name)) DO UPDATE SET
    description = EXCLUDED.description,
    unit = EXCLUDED.unit,
    unit_price = EXCLUDED.unit_price,
    kind = EXCLUDED.kind,
    is_service = EXCLUDED.is_service,
    category = EXCLUDED.category,
    tax_inclusive = EXCLUDED.tax_inclusive,
    metadata = EXCLUDED.metadata,
    sort_order = EXCLUDED.sort_order,
    updated_at = now();

  -- 4. Suppliers and their mini-accounts ----------------------------------
  INSERT INTO customers (company_id, name, role, is_company, supplier_category, city, status, metadata)
  VALUES
    (v_company, 'Spaceship', 'vendor', true, 'Domains', 'California', 'active', '{"source":"spaceship.com"}'::jsonb),
    (v_company, 'Hostinger', 'vendor', true, 'Hosting', NULL, 'active', '{"source":"hostinger.com"}'::jsonb)
  ON CONFLICT (company_id, lower(name)) DO UPDATE SET
    role = CASE WHEN customers.role = 'customer' THEN 'both' ELSE 'vendor' END,
    supplier_category = EXCLUDED.supplier_category,
    metadata = customers.metadata || EXCLUDED.metadata,
    updated_at = now();

  INSERT INTO supplier_accounts (company_id, supplier_id, account_code, status)
  SELECT v_company, c.id, upper(left(regexp_replace(c.name, '[^a-zA-Z0-9]', '', 'g'), 8)), 'active'
  FROM customers c
  WHERE c.company_id = v_company AND c.name IN ('Spaceship', 'Hostinger')
  ON CONFLICT (company_id, supplier_id) DO NOTHING;
END
$seed$;
