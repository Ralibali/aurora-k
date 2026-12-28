-- Container register. The container row holds where it is now. Every change also
-- adds a movement row, which nobody can edit. All writes go through the functions.
CREATE TABLE public.containers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  number text NOT NULL CHECK (number = btrim(number) AND length(number) BETWEEN 1 AND 40),
  kind text NOT NULL DEFAULT '' CHECK (length(kind) <= 80),
  volume_m3 numeric(6,1) CHECK (volume_m3 > 0),
  status text NOT NULL DEFAULT 'depot' CHECK (status IN ('depot','on_site','on_truck','out_of_service')),
  customer_name text NOT NULL DEFAULT '',
  project_number text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  note text NOT NULL DEFAULT '',
  lat double precision,
  lng double precision,
  status_since timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by_name text NOT NULL DEFAULT '',
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((lat IS NULL) = (lng IS NULL)),
  UNIQUE (id, company_id)
);
--> statement-breakpoint
CREATE UNIQUE INDEX containers_company_number ON public.containers (company_id, lower(number)) WHERE archived_at IS NULL;
--> statement-breakpoint
CREATE TABLE public.container_movements (
  id uuid PRIMARY KEY,
  container_id uuid NOT NULL,
  company_id uuid NOT NULL,
  action text NOT NULL CHECK (action IN ('registered','delivered','picked_up','returned','out_of_service','updated')),
  status text NOT NULL CHECK (status IN ('depot','on_site','on_truck','out_of_service')),
  customer_name text NOT NULL DEFAULT '' CHECK (length(customer_name) <= 200),
  project_number text NOT NULL DEFAULT '' CHECK (length(project_number) <= 100),
  address text NOT NULL DEFAULT '' CHECK (length(address) <= 300),
  note text NOT NULL DEFAULT '' CHECK (length(note) <= 2000),
  lat double precision CHECK (lat BETWEEN -90 AND 90),
  lng double precision CHECK (lng BETWEEN -180 AND 180),
  reported_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reporter_name text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (container_id, company_id) REFERENCES public.containers (id, company_id) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX container_movements_history ON public.container_movements (container_id, created_at DESC);
--> statement-breakpoint
CREATE INDEX container_movements_reporter ON public.container_movements (reported_by);
--> statement-breakpoint
REVOKE ALL ON public.containers, public.container_movements FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT SELECT ON public.containers, public.container_movements TO authenticated;
--> statement-breakpoint
GRANT ALL ON public.containers, public.container_movements TO service_role;
--> statement-breakpoint
ALTER TABLE public.containers ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public.container_movements ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY containers_read ON public.containers FOR SELECT TO authenticated USING (
  company_id = (SELECT public.get_my_company_id())
  AND ((SELECT public.has_role(auth.uid(), 'admin'::public.app_role)) OR (SELECT public.has_role(auth.uid(), 'driver'::public.app_role)))
);
--> statement-breakpoint
CREATE POLICY container_movements_read ON public.container_movements FOR SELECT TO authenticated USING (
  company_id = (SELECT public.get_my_company_id())
  AND ((SELECT public.has_role(auth.uid(), 'admin'::public.app_role)) OR (SELECT public.has_role(auth.uid(), 'driver'::public.app_role)))
);
--> statement-breakpoint
CREATE FUNCTION public.register_containers(p_numbers text[], p_kind text DEFAULT '', p_volume_m3 numeric DEFAULT NULL, p_address text DEFAULT '')
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $function$
DECLARE v_uid uuid := auth.uid(); v_company uuid := public.get_my_company_id(); v_numbers text[]; v_taken text; v_name text; v_count integer;
BEGIN
  IF v_uid IS NULL OR v_company IS NULL OR NOT public.has_role(v_uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Bara kontoret kan lägga till containrar' USING ERRCODE = '42501'; END IF;
  SELECT array_agg(btrim(n)) INTO v_numbers FROM unnest(p_numbers) n WHERE btrim(coalesce(n, '')) <> '';
  IF v_numbers IS NULL THEN RAISE EXCEPTION 'Ange minst ett containernummer'; END IF;
  IF cardinality(v_numbers) > 500 THEN RAISE EXCEPTION 'Lägg till högst 500 containrar åt gången'; END IF;
  IF EXISTS (SELECT 1 FROM unnest(v_numbers) n WHERE length(n) > 40) THEN RAISE EXCEPTION 'Ett containernummer får ha högst 40 tecken'; END IF;
  IF length(coalesce(p_kind, '')) > 80 OR length(coalesce(p_address, '')) > 300 OR p_volume_m3 <= 0 OR p_volume_m3 >= 100000 THEN
    RAISE EXCEPTION 'Kontrollera typ, volym och plats'; END IF;
  -- One registration at a time per company, so that the checks below hold.
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('containers:' || v_company::text, 0));
  SELECT string_agg(DISTINCT n, ', ') INTO v_taken FROM unnest(v_numbers) n
    WHERE EXISTS (SELECT 1 FROM public.containers c WHERE c.company_id = v_company AND c.archived_at IS NULL AND lower(c.number) = lower(n));
  IF v_taken IS NOT NULL THEN RAISE EXCEPTION 'Finns redan: %', left(v_taken, 300) USING ERRCODE = '23505'; END IF;
  IF (SELECT count(DISTINCT lower(n)) FROM unnest(v_numbers) n) <> cardinality(v_numbers) THEN
    RAISE EXCEPTION 'Samma nummer står flera gånger i listan' USING ERRCODE = '23505'; END IF;
  -- The app reads the register in one request, which returns at most 1000 rows.
  IF (SELECT count(*) FROM public.containers WHERE company_id = v_company AND archived_at IS NULL) + cardinality(v_numbers) > 1000 THEN
    RAISE EXCEPTION 'Registret rymmer 1000 containrar. Kontakta supporten om ni behöver fler'; END IF;
  SELECT coalesce(full_name, '') INTO v_name FROM public.profiles WHERE id = v_uid;
  WITH added AS (
    INSERT INTO public.containers (company_id, number, kind, volume_m3, address, updated_by_name)
    SELECT v_company, n, btrim(coalesce(p_kind, '')), p_volume_m3, btrim(coalesce(p_address, '')), v_name FROM unnest(v_numbers) n
    RETURNING id, address
  )
  INSERT INTO public.container_movements (id, container_id, company_id, action, status, address, reported_by, reporter_name)
  SELECT gen_random_uuid(), id, v_company, 'registered', 'depot', address, v_uid, v_name FROM added;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END $function$;
--> statement-breakpoint
CREATE FUNCTION public.edit_container(p_container_id uuid, p_number text, p_kind text, p_volume_m3 numeric, p_archived boolean DEFAULT false)
RETURNS public.containers LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $function$
DECLARE v_row public.containers; v_number text := btrim(coalesce(p_number, ''));
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Bara kontoret kan ändra containern' USING ERRCODE = '42501'; END IF;
  IF length(v_number) NOT BETWEEN 1 AND 40 OR length(coalesce(p_kind, '')) > 80 OR p_volume_m3 <= 0 OR p_volume_m3 >= 100000 THEN
    RAISE EXCEPTION 'Kontrollera nummer, typ och volym'; END IF;
  UPDATE public.containers SET number = v_number, kind = btrim(coalesce(p_kind, '')), volume_m3 = p_volume_m3,
    archived_at = CASE WHEN p_archived THEN coalesce(archived_at, now()) END, updated_at = now()
  WHERE id = p_container_id AND company_id = public.get_my_company_id() RETURNING * INTO v_row;
  IF NOT FOUND THEN RAISE EXCEPTION 'Containern hittades inte' USING ERRCODE = '42501'; END IF;
  RETURN v_row;
EXCEPTION WHEN unique_violation THEN
  RAISE EXCEPTION 'Numret % används redan', v_number USING ERRCODE = '23505';
END $function$;
--> statement-breakpoint
CREATE FUNCTION public.report_container_movement(
  p_operation_id uuid, p_container_id uuid, p_action text, p_customer_name text DEFAULT '', p_project_number text DEFAULT '',
  p_address text DEFAULT '', p_note text DEFAULT '', p_lat double precision DEFAULT NULL, p_lng double precision DEFAULT NULL)
RETURNS public.containers LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $function$
DECLARE
  v_uid uuid := auth.uid(); v_company uuid := public.get_my_company_id(); v_row public.containers; v_done public.container_movements;
  v_status text; v_name text; v_lat double precision := p_lat; v_lng double precision := p_lng;
  v_customer text := btrim(coalesce(p_customer_name, '')); v_project text := btrim(coalesce(p_project_number, ''));
  v_address text := btrim(coalesce(p_address, '')); v_note text := btrim(coalesce(p_note, ''));
BEGIN
  IF v_uid IS NULL OR v_company IS NULL OR p_operation_id IS NULL
    OR NOT (public.has_role(v_uid, 'admin'::public.app_role) OR public.has_role(v_uid, 'driver'::public.app_role)) THEN
    RAISE EXCEPTION 'Logga in och försök igen' USING ERRCODE = '42501'; END IF;
  SELECT * INTO v_row FROM public.containers WHERE id = p_container_id AND company_id = v_company FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Containern hittades inte' USING ERRCODE = '42501'; END IF;
  -- A phone that lost the answer sends the same operation again.
  SELECT * INTO v_done FROM public.container_movements WHERE id = p_operation_id;
  IF FOUND THEN
    IF v_done.container_id = v_row.id AND v_done.reported_by = v_uid AND v_done.action = p_action THEN RETURN v_row; END IF;
    RAISE EXCEPTION 'Öppna containern igen och försök på nytt';
  END IF;
  IF v_row.archived_at IS NOT NULL THEN RAISE EXCEPTION 'Containern är borttagen ur registret'; END IF;
  IF length(v_customer) > 200 OR length(v_project) > 100 OR length(v_address) > 300 OR length(v_note) > 2000 THEN
    RAISE EXCEPTION 'En av texterna är för lång'; END IF;
  IF (p_lat IS NULL) <> (p_lng IS NULL) OR p_lat NOT BETWEEN -90 AND 90 OR p_lng NOT BETWEEN -180 AND 180 THEN
    RAISE EXCEPTION 'Positionen är ogiltig'; END IF;

  CASE p_action
    WHEN 'delivered' THEN
      v_status := 'on_site';
      IF v_address = '' AND v_lat IS NULL THEN RAISE EXCEPTION 'Ange adress eller använd din position'; END IF;
    WHEN 'picked_up' THEN
      v_status := 'on_truck';
      IF v_row.status = 'on_truck' THEN RAISE EXCEPTION 'Containern är redan hämtad'; END IF;
      -- Keep whose container it is and where it came from. It has no fixed place now.
      v_customer := v_row.customer_name; v_project := v_row.project_number; v_address := v_row.address;
      v_lat := NULL; v_lng := NULL;
    WHEN 'returned' THEN
      v_status := 'depot';
      IF v_row.status = 'depot' THEN RAISE EXCEPTION 'Containern står redan på gården'; END IF;
      v_customer := ''; v_project := '';
    WHEN 'out_of_service' THEN
      v_status := 'out_of_service';
      IF v_note = '' THEN RAISE EXCEPTION 'Skriv varför containern tas ur drift'; END IF;
      v_customer := ''; v_project := '';
    WHEN 'updated' THEN
      v_status := v_row.status;
      IF v_status = 'on_site' AND v_address = '' AND v_lat IS NULL THEN RAISE EXCEPTION 'Ange adress eller använd din position'; END IF;
    ELSE RAISE EXCEPTION 'Välj vad som har hänt med containern';
  END CASE;

  SELECT coalesce(full_name, '') INTO v_name FROM public.profiles WHERE id = v_uid;
  INSERT INTO public.container_movements (id, container_id, company_id, action, status, customer_name, project_number, address, note, lat, lng, reported_by, reporter_name)
  VALUES (p_operation_id, v_row.id, v_company, p_action, v_status, v_customer, v_project, v_address, v_note, v_lat, v_lng, v_uid, v_name);
  UPDATE public.containers SET status = v_status, customer_name = v_customer, project_number = v_project, address = v_address, note = v_note,
    lat = v_lat, lng = v_lng, updated_at = now(), updated_by_name = v_name,
    status_since = CASE WHEN p_action = 'updated' THEN status_since ELSE now() END
  WHERE id = v_row.id RETURNING * INTO v_row;
  RETURN v_row;
END $function$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.register_containers(text[],text,numeric,text) FROM PUBLIC, anon;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.edit_container(uuid,text,text,numeric,boolean) FROM PUBLIC, anon;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.report_container_movement(uuid,uuid,text,text,text,text,text,double precision,double precision) FROM PUBLIC, anon;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.register_containers(text[],text,numeric,text) TO authenticated, service_role;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.edit_container(uuid,text,text,numeric,boolean) TO authenticated, service_role;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.report_container_movement(uuid,uuid,text,text,text,text,text,double precision,double precision) TO authenticated, service_role;
