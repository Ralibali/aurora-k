-- Rent for containers. A rental starts when a container is left with a customer
-- and ends when it leaves. A day of rent is one night: out Monday, home Friday
-- is four. Invoiced periods are stored, so no night can be invoiced twice.
ALTER TABLE public.customers
  ADD COLUMN container_day_price numeric(10,2) CONSTRAINT customers_container_day_price_range CHECK (container_day_price BETWEEN 0 AND 100000),
  ADD COLUMN container_free_days integer NOT NULL DEFAULT 0 CONSTRAINT customers_container_free_days_range CHECK (container_free_days BETWEEN 0 AND 365);
--> statement-breakpoint
-- The price list, one price for each kind and size.
CREATE TABLE public.container_rates (
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT '' CHECK (kind = lower(btrim(kind)) AND length(kind) <= 80),
  volume_m3 numeric(6,1) NOT NULL DEFAULT 0 CHECK (volume_m3 >= 0),
  day_price numeric(10,2) NOT NULL CHECK (day_price BETWEEN 0 AND 100000),
  PRIMARY KEY (company_id, kind, volume_m3)
);
--> statement-breakpoint
CREATE TABLE public.container_rentals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL,
  container_id uuid NOT NULL,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  customer_name text NOT NULL DEFAULT '',
  project_number text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  started_on date NOT NULL,
  ended_on date,
  -- Empty means the price list or the customer's terms. A value is an agreed exception.
  day_price numeric(10,2) CHECK (day_price BETWEEN 0 AND 100000),
  free_days integer CHECK (free_days BETWEEN 0 AND 365),
  billable boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ended_on >= started_on),
  FOREIGN KEY (container_id, company_id) REFERENCES public.containers (id, company_id) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE UNIQUE INDEX container_rentals_one_open ON public.container_rentals (container_id) WHERE ended_on IS NULL;
--> statement-breakpoint
CREATE INDEX container_rentals_container ON public.container_rentals (container_id, company_id);
--> statement-breakpoint
CREATE INDEX container_rentals_company ON public.container_rentals (company_id, started_on);
--> statement-breakpoint
CREATE INDEX container_rentals_customer ON public.container_rentals (customer_id);
--> statement-breakpoint
-- The invoiced nights, from from_date up to but not including to_date.
-- They are free again if the invoice is deleted.
CREATE TABLE public.container_rental_charges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rental_id uuid NOT NULL REFERENCES public.container_rentals(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  invoice_id uuid NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  from_date date NOT NULL,
  to_date date NOT NULL,
  CHECK (to_date > from_date)
);
--> statement-breakpoint
CREATE INDEX container_rental_charges_rental ON public.container_rental_charges (rental_id, from_date);
--> statement-breakpoint
CREATE INDEX container_rental_charges_invoice ON public.container_rental_charges (invoice_id);
--> statement-breakpoint
CREATE INDEX container_rental_charges_company ON public.container_rental_charges (company_id);
--> statement-breakpoint
REVOKE ALL ON public.container_rates, public.container_rentals, public.container_rental_charges FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON public.container_rates TO authenticated;
--> statement-breakpoint
GRANT SELECT ON public.container_rentals, public.container_rental_charges TO authenticated;
--> statement-breakpoint
GRANT ALL ON public.container_rates, public.container_rentals, public.container_rental_charges TO service_role;
--> statement-breakpoint
ALTER TABLE public.container_rates ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public.container_rentals ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public.container_rental_charges ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY container_rates_office ON public.container_rates FOR ALL TO authenticated
  USING (company_id = (SELECT public.get_my_company_id()) AND (SELECT public.has_role(auth.uid(), 'admin'::public.app_role)))
  WITH CHECK (company_id = (SELECT public.get_my_company_id()) AND (SELECT public.has_role(auth.uid(), 'admin'::public.app_role)));
--> statement-breakpoint
CREATE POLICY container_rentals_office ON public.container_rentals FOR SELECT TO authenticated
  USING (company_id = (SELECT public.get_my_company_id()) AND (SELECT public.has_role(auth.uid(), 'admin'::public.app_role)));
--> statement-breakpoint
CREATE POLICY container_rental_charges_office ON public.container_rental_charges FOR SELECT TO authenticated
  USING (company_id = (SELECT public.get_my_company_id()) AND (SELECT public.has_role(auth.uid(), 'admin'::public.app_role)));
--> statement-breakpoint
-- The driver writes a name. It belongs to a customer only when exactly one matches.
CREATE FUNCTION public.match_container_customer(p_company_id uuid, p_name text)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $function$
  SELECT CASE WHEN count(*) = 1 THEN (array_agg(id))[1] END FROM public.customers
  WHERE company_id = p_company_id AND btrim(p_name) <> '' AND lower(btrim(name)) = lower(btrim(p_name))
$function$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.match_container_customer(uuid,text) FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
CREATE FUNCTION public.sync_container_rental()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $function$
DECLARE v_open public.container_rentals; v_day date := (NEW.created_at AT TIME ZONE 'Europe/Stockholm')::date; v_same boolean;
BEGIN
  IF NEW.action = 'registered' THEN RETURN NEW; END IF;
  SELECT * INTO v_open FROM public.container_rentals WHERE container_id = NEW.container_id AND ended_on IS NULL FOR UPDATE;
  v_same := v_open.id IS NOT NULL AND lower(btrim(v_open.customer_name)) = lower(btrim(NEW.customer_name));
  IF NEW.action = 'updated' THEN
    IF v_open.id IS NULL THEN RETURN NEW; END IF;
    UPDATE public.container_rentals SET address = NEW.address, project_number = NEW.project_number WHERE id = v_open.id;
    -- A corrected name corrects the rental, unless that customer already has an invoice for it.
    IF NOT v_same AND NOT EXISTS (SELECT 1 FROM public.container_rental_charges WHERE rental_id = v_open.id) THEN
      UPDATE public.container_rentals SET customer_name = NEW.customer_name,
        customer_id = public.match_container_customer(NEW.company_id, NEW.customer_name) WHERE id = v_open.id;
    END IF;
    RETURN NEW;
  END IF;
  -- Moved to another address for the same customer: the same rental goes on.
  IF NEW.action = 'delivered' AND v_same THEN
    UPDATE public.container_rentals SET address = NEW.address, project_number = NEW.project_number WHERE id = v_open.id;
    RETURN NEW;
  END IF;
  IF v_open.id IS NOT NULL THEN
    UPDATE public.container_rentals SET ended_on = greatest(started_on, v_day) WHERE id = v_open.id;
  END IF;
  IF NEW.action = 'delivered' THEN
    INSERT INTO public.container_rentals (company_id, container_id, customer_id, customer_name, project_number, address, started_on)
    VALUES (NEW.company_id, NEW.container_id, public.match_container_customer(NEW.company_id, NEW.customer_name), NEW.customer_name, NEW.project_number, NEW.address, v_day);
  END IF;
  RETURN NEW;
END $function$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.sync_container_rental() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
CREATE TRIGGER sync_container_rental AFTER INSERT ON public.container_movements
FOR EACH ROW EXECUTE FUNCTION public.sync_container_rental();
--> statement-breakpoint
-- Containers that already stand with a customer.
INSERT INTO public.container_rentals (company_id, container_id, customer_id, customer_name, project_number, address, started_on)
SELECT company_id, id, public.match_container_customer(company_id, customer_name), customer_name, project_number, address, (status_since AT TIME ZONE 'Europe/Stockholm')::date
FROM public.containers WHERE status = 'on_site';
--> statement-breakpoint
CREATE FUNCTION public.adjust_container_rental(p_rental_id uuid, p_started_on date, p_ended_on date, p_customer_id uuid, p_day_price numeric, p_free_days integer, p_billable boolean)
RETURNS public.container_rentals LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $function$
DECLARE v_row public.container_rentals; v_company uuid := public.get_my_company_id(); v_today date := (now() AT TIME ZONE 'Europe/Stockholm')::date; v_name text; v_charged_to date;
BEGIN
  IF auth.uid() IS NULL OR v_company IS NULL OR NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Bara kontoret kan ändra hyran' USING ERRCODE = '42501'; END IF;
  SELECT * INTO v_row FROM public.container_rentals WHERE id = p_rental_id AND company_id = v_company FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Hyran hittades inte' USING ERRCODE = '42501'; END IF;
  IF p_started_on IS NULL OR p_started_on > v_today OR p_started_on < DATE '2000-01-01' THEN RAISE EXCEPTION 'Kontrollera startdatumet'; END IF;
  IF (v_row.ended_on IS NULL) <> (p_ended_on IS NULL) THEN RAISE EXCEPTION 'Hyran slutar när containern hämtas'; END IF;
  IF p_ended_on < p_started_on OR p_ended_on > v_today THEN RAISE EXCEPTION 'Kontrollera slutdatumet'; END IF;
  IF p_day_price < 0 OR p_day_price > 100000 THEN RAISE EXCEPTION 'Kontrollera dygnspriset'; END IF;
  IF p_free_days < 0 OR p_free_days > 365 THEN RAISE EXCEPTION 'Kontrollera antalet fria dygn'; END IF;
  IF p_customer_id IS NOT NULL THEN
    SELECT name INTO v_name FROM public.customers WHERE id = p_customer_id AND company_id = v_company;
    IF NOT FOUND THEN RAISE EXCEPTION 'Kunden hittades inte' USING ERRCODE = '42501'; END IF;
  END IF;
  SELECT max(to_date) INTO v_charged_to FROM public.container_rental_charges WHERE rental_id = v_row.id;
  IF v_charged_to IS NOT NULL THEN
    IF p_started_on <> v_row.started_on OR p_customer_id IS DISTINCT FROM v_row.customer_id OR p_free_days IS DISTINCT FROM v_row.free_days OR p_billable IS NOT TRUE THEN
      RAISE EXCEPTION 'En del av hyran är fakturerad. Då går bara slutdatum och dygnspris att ändra'; END IF;
    IF p_ended_on IS NOT NULL AND greatest(p_ended_on, p_started_on + 1) < v_charged_to THEN RAISE EXCEPTION 'Hyran är fakturerad till och med %', v_charged_to - 1; END IF;
  END IF;
  UPDATE public.container_rentals SET started_on = p_started_on, ended_on = p_ended_on, customer_id = p_customer_id,
    customer_name = coalesce(v_name, customer_name), day_price = p_day_price, free_days = p_free_days, billable = coalesce(p_billable, true)
  WHERE id = v_row.id RETURNING * INTO v_row;
  RETURN v_row;
END $function$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.adjust_container_rental(uuid,date,date,uuid,numeric,integer,boolean) FROM PUBLIC, anon;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.adjust_container_rental(uuid,date,date,uuid,numeric,integer,boolean) TO authenticated, service_role;
--> statement-breakpoint
-- An invoice line that names a rental reserves its nights in the same transaction.
CREATE FUNCTION public.charge_container_rentals()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $function$
DECLARE v_line record; v_rental public.container_rentals; v_limit date; v_free integer;
  v_today date := (now() AT TIME ZONE 'Europe/Stockholm')::date;
BEGIN
  IF jsonb_typeof(NEW.lines) IS DISTINCT FROM 'array' THEN RETURN NEW; END IF;
  FOR v_line IN
    SELECT (l->>'containerRentalId')::uuid AS rental_id, (l->>'rentalFrom')::date AS from_date, (l->>'rentalTo')::date AS to_date
    FROM jsonb_array_elements(NEW.lines) l WHERE nullif(l->>'containerRentalId', '') IS NOT NULL ORDER BY 1, 2
  LOOP
    SELECT * INTO v_rental FROM public.container_rentals WHERE id = v_line.rental_id FOR UPDATE;
    IF NOT FOUND OR v_rental.company_id IS DISTINCT FROM NEW.company_id THEN RAISE EXCEPTION 'Containerhyran hittades inte' USING ERRCODE = '42501'; END IF;
    IF v_rental.customer_id IS DISTINCT FROM NEW.customer_id THEN RAISE EXCEPTION 'Containerhyran hör till en annan kund'; END IF;
    IF NOT v_rental.billable THEN RAISE EXCEPTION 'Containerhyran är markerad som gratis'; END IF;
    v_limit := CASE WHEN v_rental.ended_on IS NULL THEN v_today ELSE greatest(v_rental.ended_on, v_rental.started_on + 1) END;
    IF v_line.from_date IS NULL OR v_line.to_date IS NULL OR v_line.to_date <= v_line.from_date
      OR v_line.from_date < v_rental.started_on OR v_line.to_date > v_limit THEN
      RAISE EXCEPTION 'Hyresperioden har ändrats. Skapa fakturaraderna på nytt'; END IF;
    IF EXISTS (SELECT 1 FROM public.container_rental_charges WHERE rental_id = v_rental.id AND from_date < v_line.to_date AND to_date > v_line.from_date) THEN
      RAISE EXCEPTION 'Hyran för de här dygnen är redan fakturerad'; END IF;
    INSERT INTO public.container_rental_charges (rental_id, company_id, invoice_id, from_date, to_date)
    VALUES (v_rental.id, NEW.company_id, NEW.id, v_line.from_date, v_line.to_date);
    -- The free days are used from now on, so new customer terms cannot change them.
    SELECT container_free_days INTO v_free FROM public.customers WHERE id = v_rental.customer_id;
    UPDATE public.container_rentals SET free_days = coalesce(free_days, v_free, 0) WHERE id = v_rental.id;
  END LOOP;
  RETURN NEW;
END $function$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.charge_container_rentals() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
CREATE TRIGGER charge_container_rentals AFTER INSERT ON public.invoices
FOR EACH ROW EXECUTE FUNCTION public.charge_container_rentals();
--> statement-breakpoint
-- The invoiced nights come from the lines, so those lines and the customer stay as saved.
CREATE FUNCTION public.keep_container_rental_lines()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $function$
BEGIN
  IF (EXISTS (SELECT 1 FROM public.container_rental_charges WHERE invoice_id = OLD.id)
      OR jsonb_path_exists(NEW.lines, '$[*].containerRentalId ? (@ != null && @ != "")'))
    AND (NEW.lines IS DISTINCT FROM OLD.lines OR NEW.customer_id IS DISTINCT FROM OLD.customer_id OR NEW.company_id IS DISTINCT FROM OLD.company_id) THEN
    RAISE EXCEPTION 'En faktura med containerhyra kan inte ändras. Skapa en ny'; END IF;
  RETURN NEW;
END $function$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.keep_container_rental_lines() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
CREATE TRIGGER keep_container_rental_lines BEFORE UPDATE OF lines, customer_id, company_id ON public.invoices
FOR EACH ROW EXECUTE FUNCTION public.keep_container_rental_lines();
