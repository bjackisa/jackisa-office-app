-- Rotary Club of Example: 0% commission, commission-only settlement.
-- The hub's merchants.payout_rail already supports 'none'; mirror that in the
-- office console so a commission-only website is not shown as a payout site.

ALTER TABLE public.platform_merchant_settings
  DROP CONSTRAINT IF EXISTS platform_merchant_settings_payout_rail_check;
ALTER TABLE public.platform_merchant_settings
  ADD CONSTRAINT platform_merchant_settings_payout_rail_check
  CHECK (payout_rail IN ('mm', 'gwallet', 'none'));

INSERT INTO public.platform_merchant_settings
  (company_id, peer, display_name, site_code, settlement_code, commission_bps,
   payout_rail, payout_msisdn, payout_wallet_email, payout_name, is_internal, is_active)
SELECT
  (SELECT id FROM public.companies WHERE lower(name) LIKE '%jackisa technologies%' LIMIT 1),
  'rotary', 'Rotary Club of Example', 'rotary', 'ROTARY', 0,
  'none', NULL, NULL, 'Rotary Club of Example', false, true
ON CONFLICT (peer) DO UPDATE SET
  company_id = COALESCE(public.platform_merchant_settings.company_id, EXCLUDED.company_id),
  display_name = EXCLUDED.display_name,
  site_code = EXCLUDED.site_code,
  settlement_code = EXCLUDED.settlement_code,
  commission_bps = EXCLUDED.commission_bps,
  payout_rail = EXCLUDED.payout_rail,
  is_internal = EXCLUDED.is_internal,
  is_active = EXCLUDED.is_active,
  updated_at = now();
