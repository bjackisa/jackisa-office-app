-- The platform owner is permanent. Application gates also check the email, but
-- this trigger keeps the database row (and therefore every RLS policy that
-- reads users.role) aligned even if another administrator edits the account.

UPDATE public.users
SET role = 'super_admin'::public.user_role_type,
    is_active = true,
    updated_at = now()
WHERE lower(email) = lower('barackdanieljackisa@gmail.com');

CREATE OR REPLACE FUNCTION public.jo_protect_platform_owner()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF lower(coalesce(NEW.email, '')) = lower('barackdanieljackisa@gmail.com') THEN
    NEW.role := 'super_admin'::public.user_role_type;
    NEW.is_active := true;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS jo_protect_platform_owner ON public.users;
CREATE TRIGGER jo_protect_platform_owner
BEFORE INSERT OR UPDATE ON public.users
FOR EACH ROW
EXECUTE FUNCTION public.jo_protect_platform_owner();

CREATE OR REPLACE FUNCTION public.jo_protect_platform_owner_delete()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF lower(coalesce(OLD.email, '')) = lower('barackdanieljackisa@gmail.com') THEN
    RAISE EXCEPTION 'The platform owner account cannot be deleted';
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS jo_protect_platform_owner_delete ON public.users;
CREATE TRIGGER jo_protect_platform_owner_delete
BEFORE DELETE ON public.users
FOR EACH ROW
EXECUTE FUNCTION public.jo_protect_platform_owner_delete();
