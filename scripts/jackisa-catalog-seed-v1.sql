-- ============================================================================
-- jackisa-catalog-seed-v1.sql
-- ----------------------------------------------------------------------------
-- Jackisa Technologies price book.
--
-- Basis: (supplier USD + ICANN fee where applicable) x 4,600 UGX x 1.02
-- markup x 1.18 VAT, rounded up to the next 1,000 UGX. Every price is
-- VAT inclusive (the invoice form treats it as tax-inclusive).
--   Domains : Spaceship renewal prices. ICANN fee: .com/.net/.org/.info/.biz
--             USD 0.18; new gTLDs USD 0.25; .io/.co are ccTLDs, no ICANN fee.
--   Hosting : Hostinger billing catalog, monthly renewal prices (API).
--   Services: Jackisa rate card; License Fees (Maintenance) is 50,000/month.
--
-- Additive and idempotent. Safe to re-run.
-- ============================================================================

DO $seed$
DECLARE
  v_company uuid;
  v_domain  uuid;
  v_hosting uuid;
BEGIN
  SELECT id INTO v_company FROM companies WHERE name = 'Jackisa Technologies' LIMIT 1;
  IF v_company IS NULL THEN
    RAISE NOTICE 'Jackisa Technologies not found; seed skipped';
    RETURN;
  END IF;

  -- Retire the old plan rows so only the current price book is selectable.
  UPDATE catalog_items
  SET is_active = false, updated_at = now()
  WHERE company_id = v_company AND name = '(Ushindi Plan) Hosting Service';

  UPDATE catalog_items
  SET name = 'Hosting', updated_at = now()
  WHERE company_id = v_company AND name = 'Hostinger Hosting'
    AND NOT EXISTS (
      SELECT 1 FROM catalog_items WHERE company_id = v_company AND name = 'Hosting'
    );

  UPDATE catalog_items
  SET is_active = false, updated_at = now()
  WHERE company_id = v_company AND name = 'Hostinger Hosting';

  -- 1. Domain registration ------------------------------------------------
  INSERT INTO catalog_items (
    company_id, name, description, unit, unit_price, is_service, kind,
    category, tax_inclusive, cost_price, cost_currency, markup_percent, metadata, sort_order
  ) VALUES (
    v_company, 'Domain Registration', 'Domain registration and renewal, VAT inclusive. Price includes the ICANN fee.', 'year',
    62000, true, 'service', 'Domains', true, 50876, 'UGX', 2,
    '{"source":"spaceship.com","price_basis":"renew","fx_rate":4600,"markup_percent":2,"vat_percent":18}'::jsonb, 10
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
  RETURNING id INTO v_domain;

  INSERT INTO catalog_item_variants (
    company_id, item_id, name, unit_price, cost_price, cost_currency,
    markup_percent, duration_months, is_default, sort_order, metadata
  ) VALUES
    (v_company, v_domain, '.com', 62000, 50876, 'UGX', 2, 12, true, 10, '{"cost_usd":11.06,"renew_usd":10.88,"icann_usd":0.18,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2,"vat_percent":18,"price_ex_vat":51894,"price_inc_vat":62000}'::jsonb),    (v_company, v_domain, '.net', 65000, 53268, 'UGX', 2, 12, false, 20, '{"cost_usd":11.58,"renew_usd":11.4,"icann_usd":0.18,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2,"vat_percent":18,"price_ex_vat":54333,"price_inc_vat":65000}'::jsonb),    (v_company, v_domain, '.org', 66000, 54142, 'UGX', 2, 12, false, 30, '{"cost_usd":11.77,"renew_usd":11.59,"icann_usd":0.18,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2,"vat_percent":18,"price_ex_vat":55225,"price_inc_vat":66000}'::jsonb),    (v_company, v_domain, '.io', 287000, 238050, 'UGX', 2, 12, false, 40, '{"cost_usd":51.75,"renew_usd":51.75,"icann_usd":0.0,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2,"vat_percent":18,"price_ex_vat":242811,"price_inc_vat":287000}'::jsonb),    (v_company, v_domain, '.co', 172000, 142830, 'UGX', 2, 12, false, 50, '{"cost_usd":31.05,"renew_usd":31.05,"icann_usd":0.0,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2,"vat_percent":18,"price_ex_vat":145687,"price_inc_vat":172000}'::jsonb),    (v_company, v_domain, '.store', 116000, 96278, 'UGX', 2, 12, false, 60, '{"cost_usd":20.93,"renew_usd":20.68,"icann_usd":0.25,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2,"vat_percent":18,"price_ex_vat":98204,"price_inc_vat":116000}'::jsonb),    (v_company, v_domain, '.online', 86000, 71438, 'UGX', 2, 12, false, 70, '{"cost_usd":15.53,"renew_usd":15.28,"icann_usd":0.25,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2,"vat_percent":18,"price_ex_vat":72867,"price_inc_vat":86000}'::jsonb),    (v_company, v_domain, '.site', 86000, 71438, 'UGX', 2, 12, false, 80, '{"cost_usd":15.53,"renew_usd":15.28,"icann_usd":0.25,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2,"vat_percent":18,"price_ex_vat":72867,"price_inc_vat":86000}'::jsonb),    (v_company, v_domain, '.dev', 72000, 59202, 'UGX', 2, 12, false, 90, '{"cost_usd":12.87,"renew_usd":12.62,"icann_usd":0.25,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2,"vat_percent":18,"price_ex_vat":60386,"price_inc_vat":72000}'::jsonb),    (v_company, v_domain, '.app', 83000, 68724, 'UGX', 2, 12, false, 100, '{"cost_usd":14.94,"renew_usd":14.69,"icann_usd":0.25,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2,"vat_percent":18,"price_ex_vat":70098,"price_inc_vat":83000}'::jsonb),    (v_company, v_domain, '.info', 123000, 101752, 'UGX', 2, 12, false, 110, '{"cost_usd":22.12,"renew_usd":21.94,"icann_usd":0.18,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2,"vat_percent":18,"price_ex_vat":103787,"price_inc_vat":123000}'::jsonb),    (v_company, v_domain, '.biz', 106000, 87446, 'UGX', 2, 12, false, 120, '{"cost_usd":19.01,"renew_usd":18.83,"icann_usd":0.18,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2,"vat_percent":18,"price_ex_vat":89195,"price_inc_vat":106000}'::jsonb),    (v_company, v_domain, '.xyz', 79000, 65412, 'UGX', 2, 12, false, 130, '{"cost_usd":14.22,"renew_usd":13.97,"icann_usd":0.25,"price_basis":"renew","source":"spaceship.com","fx_rate":4600,"markup_percent":2,"vat_percent":18,"price_ex_vat":66720,"price_inc_vat":79000}'::jsonb)
  ON CONFLICT (item_id, lower(name)) DO UPDATE SET
    unit_price = EXCLUDED.unit_price,
    cost_price = EXCLUDED.cost_price,
    markup_percent = EXCLUDED.markup_percent,
    duration_months = EXCLUDED.duration_months,
    is_default = EXCLUDED.is_default,
    sort_order = EXCLUDED.sort_order,
    metadata = EXCLUDED.metadata,
    is_active = true,
    updated_at = now();

  -- 2. Hosting plans -------------------------------------------------------
  INSERT INTO catalog_items (
    company_id, name, description, unit, unit_price, is_service, kind,
    category, tax_inclusive, cost_price, cost_currency, markup_percent, metadata, sort_order
  ) VALUES (
    v_company, 'Hosting', 'Shared and VPS hosting plans from Hostinger, VAT inclusive.', 'month',
    56000, true, 'service', 'Hosting', true, 45954, 'UGX', 2,
    '{"source":"hostinger.com","price_basis":"renew","billing_period":"monthly","fx_rate":4600,"markup_percent":2,"vat_percent":18}'::jsonb, 20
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
  RETURNING id INTO v_hosting;

  DELETE FROM catalog_item_variants WHERE item_id = v_hosting;

  INSERT INTO catalog_item_variants (
    company_id, item_id, name, unit_price, cost_price, cost_currency,
    markup_percent, duration_months, is_default, sort_order, metadata
  ) VALUES
    (v_company, v_hosting, 'Ushindi Hosting Plan', 56000, 45954, 'UGX', 2, 1, true, 10, '{"plan_usd_month":9.99,"cost_usd":9.99,"hostinger_plan_id":"hostingercom-hosting-starter","hostinger_plan":"Single Web Hosting","billing_period":"monthly","source":"hostinger.com","fx_rate":4600,"markup_percent":2,"vat_percent":18,"price_ex_vat":46873,"price_inc_vat":56000}'::jsonb),    (v_company, v_hosting, 'Daniel Hosting Plan', 67000, 55154, 'UGX', 2, 1, false, 20, '{"plan_usd_month":11.99,"cost_usd":11.99,"hostinger_plan_id":"hostingercom-hosting-premium","hostinger_plan":"Premium Web Hosting","billing_period":"monthly","source":"hostinger.com","fx_rate":4600,"markup_percent":2,"vat_percent":18,"price_ex_vat":56257,"price_inc_vat":67000}'::jsonb),    (v_company, v_hosting, 'Abigail Hosting Plan', 106000, 87354, 'UGX', 2, 1, false, 30, '{"plan_usd_month":18.99,"cost_usd":18.99,"hostinger_plan_id":"hostingercom-hosting-unlimited","hostinger_plan":"Unlimited Web Hosting","billing_period":"monthly","source":"hostinger.com","fx_rate":4600,"markup_percent":2,"vat_percent":18,"price_ex_vat":89101,"price_inc_vat":106000}'::jsonb),    (v_company, v_hosting, 'Abigail Pro Hosting Plan', 155000, 128754, 'UGX', 2, 1, false, 40, '{"plan_usd_month":27.99,"cost_usd":27.99,"hostinger_plan_id":"hostingercom-hosting-cloudeconomy","hostinger_plan":"Pro","billing_period":"monthly","source":"hostinger.com","fx_rate":4600,"markup_percent":2,"vat_percent":18,"price_ex_vat":131329,"price_inc_vat":155000}'::jsonb),    (v_company, v_hosting, 'Abigail Pro Plus Hosting Plan', 266000, 220754, 'UGX', 2, 1, false, 50, '{"plan_usd_month":47.99,"cost_usd":47.99,"hostinger_plan_id":"hostingercom-hosting-cloudprofessional","hostinger_plan":"Pro Plus","billing_period":"monthly","source":"hostinger.com","fx_rate":4600,"markup_percent":2,"vat_percent":18,"price_ex_vat":225169,"price_inc_vat":266000}'::jsonb),    (v_company, v_hosting, 'Abigail Pro Max Hosting Plan', 388000, 321954, 'UGX', 2, 1, false, 60, '{"plan_usd_month":69.99,"cost_usd":69.99,"hostinger_plan_id":"hostingercom-hosting-cloudenterprise","hostinger_plan":"Pro Max","billing_period":"monthly","source":"hostinger.com","fx_rate":4600,"markup_percent":2,"vat_percent":18,"price_ex_vat":328393,"price_inc_vat":388000}'::jsonb),    (v_company, v_hosting, 'Earth VPS Plan', 108000, 89654, 'UGX', 2, 1, false, 70, '{"plan_usd_month":19.49,"cost_usd":19.49,"hostinger_plan_id":"hostingercom-vps-kvm1","hostinger_plan":"KVM 1","billing_period":"monthly","source":"hostinger.com","fx_rate":4600,"markup_percent":2,"vat_percent":18,"price_ex_vat":91447,"price_inc_vat":108000}'::jsonb),    (v_company, v_hosting, 'Eden VPS Plan', 136000, 112654, 'UGX', 2, 1, false, 80, '{"plan_usd_month":24.49,"cost_usd":24.49,"hostinger_plan_id":"hostingercom-vps-kvm2","hostinger_plan":"KVM 2","billing_period":"monthly","source":"hostinger.com","fx_rate":4600,"markup_percent":2,"vat_percent":18,"price_ex_vat":114907,"price_inc_vat":136000}'::jsonb),    (v_company, v_hosting, 'Heaven VPS Plan', 239000, 197754, 'UGX', 2, 1, false, 90, '{"plan_usd_month":42.99,"cost_usd":42.99,"hostinger_plan_id":"hostingercom-vps-kvm4","hostinger_plan":"KVM 4","billing_period":"monthly","source":"hostinger.com","fx_rate":4600,"markup_percent":2,"vat_percent":18,"price_ex_vat":201709,"price_inc_vat":239000}'::jsonb),    (v_company, v_hosting, 'Heaven Pro Max VPS Plan', 410000, 340354, 'UGX', 2, 1, false, 100, '{"plan_usd_month":73.99,"cost_usd":73.99,"hostinger_plan_id":"hostingercom-vps-kvm8","hostinger_plan":"KVM 8","billing_period":"monthly","source":"hostinger.com","fx_rate":4600,"markup_percent":2,"vat_percent":18,"price_ex_vat":347161,"price_inc_vat":410000}'::jsonb);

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
