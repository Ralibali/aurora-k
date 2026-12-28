-- Several people at the office can have their own login. An invitation now says
-- which role it gives. Existing invitations and the driver flow are unchanged.
ALTER TABLE public.invitations ADD COLUMN role public.app_role NOT NULL DEFAULT 'driver';
--> statement-breakpoint
CREATE FUNCTION public.invite_office_user(p_email text, p_name text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $function$
DECLARE v_company uuid := public.get_my_company_id(); v_email text := lower(btrim(coalesce(p_email, ''))); v_name text := btrim(coalesce(p_name, '')); v_token uuid;
BEGIN
  IF auth.uid() IS NULL OR v_company IS NULL OR NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Bara kontoret kan bjuda in till kontoret' USING ERRCODE = '42501'; END IF;
  IF v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' OR length(v_email) > 254 THEN RAISE EXCEPTION 'Kontrollera e-postadressen'; END IF;
  IF length(v_name) NOT BETWEEN 2 AND 100 THEN RAISE EXCEPTION 'Skriv personens namn'; END IF;
  IF EXISTS (SELECT 1 FROM public.user_roles r JOIN auth.users u ON u.id = r.user_id
             WHERE r.company_id = v_company AND r.role = 'admin' AND lower(u.email) = v_email) THEN
    RAISE EXCEPTION 'Personen har redan en inloggning till kontoret'; END IF;
  IF EXISTS (SELECT 1 FROM public.user_roles r JOIN auth.users u ON u.id = r.user_id
             WHERE r.company_id = v_company AND r.role = 'driver' AND lower(u.email) = v_email) THEN
    RAISE EXCEPTION 'Adressen används av en förare. Använd en annan e-postadress för kontoret'; END IF;
  -- One open invitation per person. A new one replaces the old link.
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('office:' || v_company::text, 0));
  DELETE FROM public.invitations WHERE company_id = v_company AND role = 'admin' AND accepted_at IS NULL AND lower(email) = v_email;
  INSERT INTO public.invitations (company_id, email, name, role) VALUES (v_company, v_email, v_name, 'admin') RETURNING token INTO v_token;
  RETURN v_token;
END $function$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.invite_office_user(text,text) FROM PUBLIC, anon;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.invite_office_user(text,text) TO authenticated, service_role;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.accept_invitation(p_token uuid, p_user_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $function$
DECLARE v_uid uuid := auth.uid(); v_inv public.invitations; v_email text; v_company uuid; v_confirmed timestamptz;
BEGIN
  IF v_uid IS NULL OR p_user_id IS DISTINCT FROM v_uid THEN RAISE EXCEPTION 'Du kan bara acceptera din egen inbjudan' USING ERRCODE = '42501'; END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_uid::text, 0));
  SELECT * INTO v_inv FROM public.invitations WHERE token = p_token FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Inbjudan är ogiltig'; END IF;
  SELECT email, email_confirmed_at INTO v_email, v_confirmed FROM auth.users WHERE id = v_uid;
  IF v_confirmed IS NULL OR lower(v_email) IS DISTINCT FROM lower(v_inv.email) THEN RAISE EXCEPTION 'Inbjudan gäller en annan e-postadress' USING ERRCODE = '42501'; END IF;
  SELECT company_id INTO v_company FROM public.profiles WHERE id = v_uid FOR UPDATE;
  IF v_company IS NOT NULL AND v_company IS DISTINCT FROM v_inv.company_id THEN RAISE EXCEPTION 'Kontot tillhör redan ett annat företag' USING ERRCODE = '42501'; END IF;
  IF v_inv.accepted_at IS NOT NULL THEN
    IF v_inv.accepted_by = v_uid AND v_company = v_inv.company_id THEN RETURN; END IF;
    RAISE EXCEPTION 'Inbjudan har redan använts';
  END IF;
  IF coalesce(v_inv.expires_at, v_inv.created_at + interval '7 days') <= now() THEN RAISE EXCEPTION 'Inbjudan har gått ut'; END IF;
  -- A driver who became an administrator would lose the driver view.
  IF v_inv.role = 'admin' AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = v_uid AND role = 'driver') THEN
    RAISE EXCEPTION 'Kontot tillhör en förare' USING ERRCODE = '42501'; END IF;
  -- Existing same-company admins keep their role; accepting cannot downgrade them.
  INSERT INTO public.profiles (id, email, full_name, role, company_id)
  VALUES (v_uid, v_email, coalesce(nullif(v_inv.name, ''), split_part(v_email, '@', 1)), v_inv.role::text, v_inv.company_id)
  ON CONFLICT (id) DO UPDATE SET company_id = excluded.company_id, full_name = coalesce(nullif(v_inv.name, ''), profiles.full_name),
    role = CASE WHEN v_inv.role = 'admin' THEN 'admin' ELSE profiles.role END;
  INSERT INTO public.user_roles (user_id, role, company_id) VALUES (v_uid, v_inv.role, v_inv.company_id)
  ON CONFLICT (user_id, role) DO UPDATE SET company_id = excluded.company_id;
  UPDATE public.invitations SET accepted_at = now(), accepted_by = v_uid WHERE id = v_inv.id;
END $function$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.lookup_invitation_by_token(p_token uuid) RETURNS json
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $function$
DECLARE v_result json;
BEGIN
  SELECT json_build_object('id', i.id, 'email', i.email, 'name', i.name, 'company_id', i.company_id, 'company_name', c.name, 'role', i.role)
    INTO v_result FROM public.invitations i JOIN public.companies c ON c.id = i.company_id
    WHERE i.token = p_token AND i.accepted_at IS NULL AND coalesce(i.expires_at, i.created_at + interval '7 days') > now();
  IF v_result IS NULL THEN RAISE EXCEPTION 'Inbjudan har gått ut eller redan använts'; END IF;
  RETURN v_result;
END $function$;
--> statement-breakpoint
CREATE FUNCTION public.list_office_users()
RETURNS TABLE (user_id uuid, full_name text, email text, removable boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $function$
DECLARE v_company uuid := public.get_my_company_id();
BEGIN
  IF auth.uid() IS NULL OR v_company IS NULL OR NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Bara kontoret kan se kontorets inloggningar' USING ERRCODE = '42501'; END IF;
  RETURN QUERY SELECT p.id, p.full_name, p.email,
    p.id <> auth.uid() AND NOT public.is_platform_admin(p.id) AND EXISTS (
      SELECT 1 FROM public.invitations i WHERE i.accepted_by = p.id AND i.company_id = v_company AND i.role = 'admin')
  FROM public.user_roles r JOIN public.profiles p ON p.id = r.user_id AND p.company_id = v_company
  WHERE r.company_id = v_company AND r.role = 'admin' ORDER BY p.full_name;
END $function$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.list_office_users() FROM PUBLIC, anon;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.list_office_users() TO authenticated, service_role;
--> statement-breakpoint
-- Only invited colleagues can be removed. The person who registered the company
-- stays, so nobody can lock the owner out.
CREATE FUNCTION public.remove_office_user(p_user_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $function$
DECLARE v_company uuid := public.get_my_company_id();
BEGIN
  IF auth.uid() IS NULL OR v_company IS NULL THEN RAISE EXCEPTION 'Logga in och försök igen' USING ERRCODE = '42501'; END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('office:' || v_company::text, 0));
  -- list_office_users checks the caller again after the lock.
  IF NOT EXISTS (SELECT 1 FROM public.list_office_users() u WHERE u.user_id = p_user_id AND u.removable) THEN
    RAISE EXCEPTION 'Den här inloggningen kan inte tas bort' USING ERRCODE = '42501'; END IF;
  DELETE FROM public.user_roles WHERE user_id = p_user_id AND company_id = v_company;
  UPDATE public.profiles SET company_id = NULL, role = 'driver' WHERE id = p_user_id AND company_id = v_company;
END $function$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.remove_office_user(uuid) FROM PUBLIC, anon;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.remove_office_user(uuid) TO authenticated, service_role;
--> statement-breakpoint
-- With several administrators, the old rules let one delete another directly.
DROP POLICY "Admins can delete company user roles" ON public.user_roles;
--> statement-breakpoint
CREATE POLICY "Admins can delete company driver roles" ON public.user_roles FOR DELETE TO authenticated
  USING (company_id = public.get_my_company_id() AND public.has_role(auth.uid(), 'admin'::public.app_role) AND role = 'driver'::public.app_role);
--> statement-breakpoint
DROP POLICY "Admins can delete company profiles" ON public.profiles;
--> statement-breakpoint
CREATE POLICY "Admins can delete company driver profiles" ON public.profiles FOR DELETE TO authenticated
  USING (company_id = public.get_my_company_id() AND public.has_role(auth.uid(), 'admin'::public.app_role) AND role = 'driver');
