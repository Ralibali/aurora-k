-- Rast per förare: klockslag när rasten börjar och slutar.
-- Tiden visas i tidrapporten och påverkar inte lön, faktura eller uppdragets tider.
CREATE TABLE public.driver_breaks (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES public.companies(id),
  driver_id uuid NOT NULL REFERENCES public.profiles(id),
  started_at timestamptz NOT NULL,
  ended_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT driver_breaks_duration CHECK (ended_at IS NULL OR (ended_at > started_at AND ended_at - started_at <= interval '12 hours'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX driver_breaks_one_running ON public.driver_breaks(driver_id) WHERE ended_at IS NULL;
--> statement-breakpoint
CREATE INDEX driver_breaks_driver_idx ON public.driver_breaks(driver_id, started_at);
--> statement-breakpoint
CREATE INDEX driver_breaks_company_idx ON public.driver_breaks(company_id, started_at);
--> statement-breakpoint
ALTER TABLE public.driver_breaks ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL ON TABLE public.driver_breaks FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT SELECT ON TABLE public.driver_breaks TO authenticated;
--> statement-breakpoint
GRANT ALL ON TABLE public.driver_breaks TO service_role;
--> statement-breakpoint
CREATE POLICY driver_breaks_read ON public.driver_breaks FOR SELECT TO authenticated USING (
  company_id = (SELECT public.get_my_company_id()) AND (
    driver_id = (SELECT auth.uid()) OR (SELECT public.has_role(auth.uid(), 'admin'::public.app_role))
  )
);
--> statement-breakpoint
-- The phone creates the id, so a retry with the same values returns the stored row.
-- Without p_ended_at the break is running. The same call with an end time stops it.
CREATE FUNCTION public.save_driver_break(p_id uuid, p_started_at timestamptz, p_ended_at timestamptz DEFAULT NULL)
RETURNS public.driver_breaks
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_break public.driver_breaks;
BEGIN
  IF v_uid IS NULL OR p_id IS NULL OR NOT public.has_role(v_uid, 'driver'::public.app_role) THEN
    RAISE EXCEPTION 'Logga in som förare för att registrera rast' USING ERRCODE = '42501';
  END IF;
  IF p_started_at IS NULL OR p_started_at > now() + interval '5 minutes' OR p_ended_at > now() + interval '5 minutes' THEN
    RAISE EXCEPTION 'Rasten kan inte ligga i framtiden. Kontrollera telefonens klocka';
  END IF;
  IF p_ended_at <= p_started_at THEN RAISE EXCEPTION 'Rasten måste sluta efter att den började'; END IF;
  IF p_ended_at - p_started_at > interval '12 hours' THEN RAISE EXCEPTION 'En rast får vara högst 12 timmar. Ta bort den och lägg till rätt tid'; END IF;

  -- One change at a time per driver keeps the overlap check true.
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('driver_breaks:' || v_uid::text, 0));
  SELECT * INTO v_break FROM public.driver_breaks WHERE id = p_id;
  IF FOUND THEN
    IF v_break.driver_id <> v_uid OR v_break.company_id IS DISTINCT FROM public.get_my_company_id() THEN
      RAISE EXCEPTION 'Rasten hittades inte' USING ERRCODE = '42501';
    END IF;
    IF v_break.started_at = p_started_at AND (v_break.ended_at IS NOT DISTINCT FROM p_ended_at OR p_ended_at IS NULL) THEN RETURN v_break; END IF;
    IF v_break.ended_at IS NOT NULL THEN RAISE EXCEPTION 'Rasten är redan avslutad. Uppdatera sidan'; END IF;
  END IF;
  IF p_started_at < now() - interval '7 days' THEN RAISE EXCEPTION 'Raster äldre än sju dagar går inte att ändra'; END IF;
  IF p_ended_at IS NULL AND EXISTS (SELECT 1 FROM public.driver_breaks WHERE driver_id = v_uid AND ended_at IS NULL AND id <> p_id) THEN
    RAISE EXCEPTION 'En rast pågår redan. Avsluta den först';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.driver_breaks b
    WHERE b.driver_id = v_uid AND b.id <> p_id
      AND pg_catalog.tstzrange(b.started_at, b.ended_at) && pg_catalog.tstzrange(p_started_at, p_ended_at)
  ) THEN
    RAISE EXCEPTION 'Tiden krockar med en annan rast';
  END IF;

  INSERT INTO public.driver_breaks(id, company_id, driver_id, started_at, ended_at)
  VALUES (p_id, public.get_my_company_id(), v_uid, p_started_at, p_ended_at)
  ON CONFLICT (id) DO UPDATE SET started_at = excluded.started_at, ended_at = excluded.ended_at
  RETURNING * INTO v_break;
  RETURN v_break;
END
$function$;
--> statement-breakpoint
CREATE FUNCTION public.delete_driver_break(p_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $function$
BEGIN
  -- A forgotten running break can always be removed; otherwise it would block the next one.
  DELETE FROM public.driver_breaks
  WHERE id = p_id AND driver_id = auth.uid() AND company_id = public.get_my_company_id()
    AND (ended_at IS NULL OR started_at >= now() - interval '7 days');
  IF NOT FOUND THEN RAISE EXCEPTION 'Rasten kan inte tas bort. Den saknas eller är äldre än sju dagar'; END IF;
END
$function$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.save_driver_break(uuid, timestamptz, timestamptz) FROM PUBLIC, anon;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.save_driver_break(uuid, timestamptz, timestamptz) TO authenticated;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.delete_driver_break(uuid) FROM PUBLIC, anon;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.delete_driver_break(uuid) TO authenticated;
--> statement-breakpoint
NOTIFY pgrst, 'reload schema';
