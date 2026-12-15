-- ============================================================================
-- catalog-sku-v1.sql
-- System-generated, non-sequential catalogue SKUs.
-- Format: <COMPANY>-<CATEGORY>-<RANDOM>, for example JAC-DOM-7Q4F2K9M.
-- Existing blank SKUs are backfilled once. New rows are filled by a trigger.
-- Idempotent and safe to re-run.
-- ============================================================================

-- 1. Backfill existing catalogue items ----------------------------------------
UPDATE catalog_items i
SET sku =
  coalesce(
    nullif(upper(left(regexp_replace(coalesce(c.name, ''), '[^a-zA-Z0-9]', '', 'g'), 3)), ''),
    'SKU'
  )
  || '-'
  || coalesce(
    nullif(upper(left(regexp_replace(coalesce(i.category, ''), '[^a-zA-Z0-9]', '', 'g'), 3)), ''),
    CASE WHEN i.kind = 'product' THEN 'PRD' ELSE 'SVC' END
  )
  || '-'
  || translate(upper(substr(md5(random()::text || clock_timestamp()::text || i.id::text), 1, 8)), '01', 'XY')
FROM companies c
WHERE i.company_id = c.id
  AND (i.sku IS NULL OR btrim(i.sku) = '');

-- 2. Enforce uniqueness inside each company ----------------------------------
CREATE UNIQUE INDEX IF NOT EXISTS catalog_items_company_sku_uniq
  ON catalog_items (company_id, upper(sku))
  WHERE sku IS NOT NULL;

-- 3. Fill SKUs on insert when the caller did not supply one ------------------
CREATE OR REPLACE FUNCTION catalog_items_assign_sku()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  company_prefix text;
  category_code text;
BEGIN
  IF NEW.sku IS NOT NULL AND btrim(NEW.sku) <> '' THEN
    RETURN NEW;
  END IF;

  SELECT coalesce(
           nullif(upper(left(regexp_replace(coalesce(name, ''), '[^a-zA-Z0-9]', '', 'g'), 3)), ''),
           'SKU'
         )
    INTO company_prefix
    FROM companies
   WHERE id = NEW.company_id;

  category_code := coalesce(
    nullif(upper(left(regexp_replace(coalesce(NEW.category, ''), '[^a-zA-Z0-9]', '', 'g'), 3)), ''),
    CASE
      WHEN NEW.name ILIKE '%domain%' THEN 'DOM'
      WHEN NEW.name ILIKE '%hosting%' THEN 'HOS'
      WHEN NEW.name ILIKE '%email%' THEN 'EMA'
      WHEN NEW.name ILIKE '%ssl%' OR NEW.name ILIKE '%certificate%' THEN 'SEC'
      WHEN NEW.name ILIKE '%maintenance%' OR NEW.name ILIKE '%license%' THEN 'MAI'
      WHEN NEW.name ILIKE '%support%' THEN 'SUP'
      WHEN NEW.name ILIKE '%backup%' OR NEW.name ILIKE '%monitor%' OR NEW.name ILIKE '%operations%' THEN 'OPE'
      WHEN NEW.name ILIKE '%security%' THEN 'SEC'
      WHEN NEW.name ILIKE '%web%' OR NEW.name ILIKE '%mobile%' OR NEW.name ILIKE '%app%' OR NEW.name ILIKE '%development%' THEN 'DEV'
      WHEN NEW.kind = 'product' THEN 'PRD'
      ELSE 'SVC'
    END
  );

  LOOP
    NEW.sku := company_prefix
      || '-'
      || category_code
      || '-'
      || translate(upper(substr(md5(random()::text || clock_timestamp()::text || NEW.id::text), 1, 8)), '01', 'XY');

    EXIT WHEN NOT EXISTS (
      SELECT 1
        FROM catalog_items
       WHERE company_id = NEW.company_id
         AND upper(sku) = upper(NEW.sku)
    );
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS catalog_items_assign_sku ON catalog_items;

CREATE TRIGGER catalog_items_assign_sku
BEFORE INSERT OR UPDATE OF sku, category, kind, company_id ON catalog_items
FOR EACH ROW EXECUTE FUNCTION catalog_items_assign_sku();
