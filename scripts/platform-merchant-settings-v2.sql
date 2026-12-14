-- Several selling websites can belong to the same company.
ALTER TABLE public.platform_merchant_settings
  DROP CONSTRAINT IF EXISTS platform_merchant_settings_company_id_key;
