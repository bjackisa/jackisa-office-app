-- ============================================================================
-- domains-seed-v1.sql
-- Links the domains already in the Spaceship account to their office records.
-- Idempotent: re-running refreshes dates and links, never duplicates.
-- ============================================================================

DO $$
DECLARE
  v_company   uuid;
  v_customer  uuid;
  v_invoice   uuid;
  v_variant   uuid;
BEGIN
  SELECT id INTO v_company FROM companies WHERE name = 'Jackisa Technologies' LIMIT 1;
  IF v_company IS NULL THEN
    RAISE NOTICE 'Jackisa Technologies not found; seed skipped';
    RETURN;
  END IF;

  SELECT id INTO v_customer
  FROM customers
  WHERE company_id = v_company AND name = 'Wasswa Arnold'
  LIMIT 1;

  SELECT id INTO v_invoice
  FROM invoices
  WHERE company_id = v_company AND invoice_number = '000001'
  LIMIT 1;

  SELECT v.id INTO v_variant
  FROM catalog_item_variants v
  JOIN catalog_items i ON i.id = v.item_id
  WHERE i.company_id = v_company AND i.name = 'Domain Registration' AND v.name = '.com'
  LIMIT 1;

  INSERT INTO company_domains (
    company_id, domain, customer_id, invoice_id, catalog_variant_id,
    status, registered_at, expires_at, auto_renew, price, currency, notes
  ) VALUES
    (v_company, 'jackisa.com', NULL, NULL, v_variant,
     'registered', '2026-06-09', '2027-06-09', true, 51000, 'UGX', 'Company domain'),
    (v_company, 'officeessentialinteriors.com', v_customer, v_invoice, v_variant,
     'registered', '2026-12-10', '2027-12-10', true, 51000, 'UGX', 'Client domain')
  ON CONFLICT (company_id, domain) DO UPDATE SET
    customer_id = EXCLUDED.customer_id,
    invoice_id = EXCLUDED.invoice_id,
    catalog_variant_id = EXCLUDED.catalog_variant_id,
    status = EXCLUDED.status,
    registered_at = EXCLUDED.registered_at,
    expires_at = EXCLUDED.expires_at,
    auto_renew = EXCLUDED.auto_renew,
    price = EXCLUDED.price,
    currency = EXCLUDED.currency,
    notes = EXCLUDED.notes,
    updated_at = now();
END $$;
