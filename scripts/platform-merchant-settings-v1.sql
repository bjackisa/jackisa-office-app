-- ============================================================================
-- Jackisa Office — per-website commission settings
--
-- The Jackisa Technologies super admin manages one row per selling website.
-- Several websites may belong to the same company.
-- The licence hub is the execution authority; this table is the office mirror
-- used by the admin console and by each company's own settlement view.
--
-- 250 bps = 2.5 percent. Mobile money is the default payout rail. Changes apply
-- to new accruals only; an already accrued settlement keeps its rate snapshot.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.platform_merchant_settings (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id        uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  peer              varchar(40) NOT NULL UNIQUE,
  display_name      varchar(120) NOT NULL DEFAULT '',
  site_code         varchar(64) NOT NULL UNIQUE,
  settlement_code   varchar(16) NOT NULL UNIQUE,
  commission_bps    smallint NOT NULL DEFAULT 250
                      CHECK (commission_bps BETWEEN 0 AND 10000),
  payout_rail       varchar(12) NOT NULL DEFAULT 'mm'
                      CHECK (payout_rail IN ('mm', 'gwallet')),
  payout_msisdn     varchar(40),
  payout_wallet_email varchar(190),
  payout_name       varchar(120),
  is_internal       boolean NOT NULL DEFAULT false,
  is_active         boolean NOT NULL DEFAULT true,
  updated_by        uuid REFERENCES public.users(id),
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_platform_merchant_settings_peer
  ON public.platform_merchant_settings(peer);

ALTER TABLE public.platform_merchant_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS platform_merchant_settings_read ON public.platform_merchant_settings;
CREATE POLICY platform_merchant_settings_read ON public.platform_merchant_settings
  FOR SELECT TO authenticated
  USING (
    (company_id IS NOT NULL AND company_id IN (
      SELECT company_id FROM public.company_employees
      WHERE user_id = auth.uid() AND status = 'active'
    ))
    OR EXISTS (
      SELECT 1 FROM public.users
      WHERE id = auth.uid() AND role = 'super_admin'
    )
  );

GRANT SELECT ON public.platform_merchant_settings TO authenticated;

-- Seed the known websites when their office company already exists. A missing
-- company is not an error; the super admin can configure it from the console.
INSERT INTO public.platform_merchant_settings
  (company_id, peer, display_name, site_code, settlement_code, commission_bps, payout_rail, payout_msisdn, payout_name, is_internal)
SELECT id, 'officeessentialinteriors', 'Office Essential Interiors', 'officeessentialinteriors', 'OEI', 250, 'mm', '256784208158', 'Wasswa Arnold', false
FROM public.companies
WHERE lower(name) LIKE '%office essential%'
ON CONFLICT DO NOTHING;

INSERT INTO public.platform_merchant_settings
  (company_id, peer, display_name, site_code, settlement_code, commission_bps, payout_rail, payout_msisdn, payout_name, is_internal)
SELECT id, 'zuli', 'Zuli Perfumes', 'zuli', 'ZULI', 250, 'mm', NULL, NULL, false
FROM public.companies
WHERE lower(name) LIKE '%zuli%'
ON CONFLICT DO NOTHING;

INSERT INTO public.platform_merchant_settings
  (company_id, peer, display_name, site_code, settlement_code, commission_bps, payout_rail, payout_msisdn, payout_name, is_internal)
SELECT id, 'office', 'Jackisa Office', 'jackisa_office', 'JOF', 0, 'mm', NULL, NULL, true
FROM public.companies
WHERE lower(name) LIKE '%jackisa technologies%'
ON CONFLICT DO NOTHING;


-- The selling websites may not be office companies yet. Keep a standalone row
-- so the super admin can still set their rate and payout destination.
INSERT INTO public.platform_merchant_settings
  (company_id, peer, display_name, site_code, settlement_code, commission_bps, payout_rail, payout_msisdn, payout_name, is_internal)
SELECT NULL, 'officeessentialinteriors', 'Office Essential Interiors', 'officeessentialinteriors', 'OEI', 250, 'mm', '256784208158', 'Wasswa Arnold', false
WHERE NOT EXISTS (SELECT 1 FROM public.platform_merchant_settings WHERE peer = 'officeessentialinteriors');

INSERT INTO public.platform_merchant_settings
  (company_id, peer, display_name, site_code, settlement_code, commission_bps, payout_rail, payout_msisdn, payout_name, is_internal)
SELECT NULL, 'zuli', 'Zuli Perfumes', 'zuli', 'ZULI', 250, 'mm', NULL, NULL, false
WHERE NOT EXISTS (SELECT 1 FROM public.platform_merchant_settings WHERE peer = 'zuli');
