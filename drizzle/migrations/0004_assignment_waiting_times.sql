-- Waiting time (väntetid) per assignment stop, from the driver app to the invoice.
-- Customers opt in to billing by setting a waiting price; NULL keeps today's
-- behaviour (waiting is recorded and shown, never invoiced).
ALTER TABLE public.customers
  ADD COLUMN waiting_price_per_hour numeric(10,2)
    CONSTRAINT customers_waiting_price_per_hour_range CHECK (waiting_price_per_hour IS NULL OR waiting_price_per_hour BETWEEN 0 AND 100000),
  ADD COLUMN waiting_free_minutes integer NOT NULL DEFAULT 15
    CONSTRAINT customers_waiting_free_minutes_range CHECK (waiting_free_minutes BETWEEN 0 AND 600),
  ADD COLUMN waiting_billing_increment_minutes integer NOT NULL DEFAULT 15
    CONSTRAINT customers_waiting_billing_increment_range CHECK (waiting_billing_increment_minutes BETWEEN 1 AND 60);

CREATE TABLE public.assignment_waiting_times (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES public.companies(id),
  assignment_id uuid NOT NULL REFERENCES public.assignments(id) ON DELETE CASCADE,
  recorded_by uuid NOT NULL REFERENCES public.profiles(id),
  stop_kind text NOT NULL CHECK (stop_kind IN ('pickup','delivery','other')),
  reason text NOT NULL CHECK (reason IN ('queue','goods_not_ready','recipient_absent','slow_handling','documents','other')),
  note text NOT NULL DEFAULT '' CHECK (length(note) <= 1000),
  started_at timestamptz NOT NULL,
  ended_at timestamptz,
  billable boolean NOT NULL DEFAULT true,
  adjusted_by uuid REFERENCES public.profiles(id),
  adjusted_at timestamptz,
  adjustment_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT assignment_waiting_times_order CHECK (ended_at IS NULL OR ended_at > started_at),
  CONSTRAINT assignment_waiting_times_max_duration CHECK (ended_at IS NULL OR ended_at - started_at <= interval '24 hours'),
  CONSTRAINT assignment_waiting_times_adjustment_complete CHECK (
    (adjusted_by IS NULL AND adjusted_at IS NULL AND adjustment_note IS NULL) OR
    (adjusted_by IS NOT NULL AND adjusted_at IS NOT NULL AND length(btrim(adjustment_note)) BETWEEN 1 AND 500)
  )
);
-- At most one running wait per assignment keeps the driver timer and invoicing unambiguous.
CREATE UNIQUE INDEX assignment_waiting_times_one_running ON public.assignment_waiting_times(assignment_id) WHERE ended_at IS NULL;
CREATE INDEX assignment_waiting_times_assignment_idx ON public.assignment_waiting_times(assignment_id, started_at);
CREATE INDEX assignment_waiting_times_company_idx ON public.assignment_waiting_times(company_id, started_at DESC);
CREATE INDEX assignment_waiting_times_recorder_idx ON public.assignment_waiting_times(recorded_by);
CREATE INDEX assignment_waiting_times_adjuster_idx ON public.assignment_waiting_times(adjusted_by) WHERE adjusted_by IS NOT NULL;

ALTER TABLE public.assignment_waiting_times ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.assignment_waiting_times FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.assignment_waiting_times TO authenticated;
GRANT ALL ON TABLE public.assignment_waiting_times TO service_role;
CREATE POLICY assignment_waiting_times_read ON public.assignment_waiting_times FOR SELECT TO authenticated USING (
  company_id = (SELECT public.get_my_company_id()) AND (
    (SELECT public.has_role(auth.uid(), 'admin'::public.app_role)) OR
    EXISTS (
      SELECT 1 FROM public.assignments a
      WHERE a.id = assignment_waiting_times.assignment_id
        AND a.company_id = assignment_waiting_times.company_id
        AND a.assigned_driver_id = (SELECT auth.uid())
    )
  )
);

CREATE FUNCTION public.waiting_time_label(p_stop_kind text, p_reason text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT CASE p_stop_kind WHEN 'pickup' THEN 'Hämtning' WHEN 'delivery' THEN 'Leverans' ELSE 'Annat stopp' END
    || ' · ' ||
    CASE p_reason
      WHEN 'queue' THEN 'Kö eller upptagen lastplats'
      WHEN 'goods_not_ready' THEN 'Godset var inte klart'
      WHEN 'recipient_absent' THEN 'Mottagaren var inte på plats'
      WHEN 'slow_handling' THEN 'Långsam lastning eller lossning'
      WHEN 'documents' THEN 'Väntan på dokument'
      ELSE 'Annan orsak'
    END
$$;

-- Records a running wait (p_ended_at NULL) or a finished wait. The operation id is
-- the row id, so an offline retry with the same key returns the stored row.
CREATE FUNCTION public.record_assignment_waiting(
  p_operation_id uuid, p_assignment_id uuid, p_stop_kind text, p_reason text,
  p_started_at timestamptz, p_ended_at timestamptz DEFAULT NULL, p_note text DEFAULT ''
) RETURNS public.assignment_waiting_times
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_is_admin boolean;
  v_assignment public.assignments;
  v_wait public.assignment_waiting_times;
  v_note text := btrim(coalesce(p_note, ''));
BEGIN
  IF v_uid IS NULL OR p_operation_id IS NULL THEN
    RAISE EXCEPTION 'Logga in och öppna uppdraget igen' USING ERRCODE = '42501';
  END IF;
  IF p_stop_kind IS NULL OR p_stop_kind NOT IN ('pickup','delivery','other')
     OR p_reason IS NULL OR p_reason NOT IN ('queue','goods_not_ready','recipient_absent','slow_handling','documents','other') THEN
    RAISE EXCEPTION 'Välj var och varför du väntar';
  END IF;
  IF length(v_note) > 1000 THEN RAISE EXCEPTION 'Anteckningen får vara högst 1000 tecken'; END IF;
  IF p_started_at IS NULL OR p_started_at > now() + interval '5 minutes' THEN
    RAISE EXCEPTION 'Starttiden är ogiltig. Kontrollera telefonens klocka';
  END IF;
  IF p_ended_at IS NOT NULL AND (p_ended_at <= p_started_at OR p_ended_at > now() + interval '5 minutes') THEN
    RAISE EXCEPTION 'Sluttiden måste vara efter starttiden och inte i framtiden';
  END IF;
  IF p_ended_at IS NOT NULL AND p_ended_at - p_started_at > interval '24 hours' THEN
    RAISE EXCEPTION 'En väntetid får vara högst 24 timmar';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_operation_id::text, 0));
  SELECT * INTO v_wait FROM public.assignment_waiting_times WHERE id = p_operation_id;
  IF FOUND THEN
    IF v_wait.recorded_by = v_uid AND v_wait.assignment_id = p_assignment_id AND v_wait.company_id = public.get_my_company_id()
       AND v_wait.stop_kind = p_stop_kind AND v_wait.reason = p_reason AND v_wait.started_at = p_started_at THEN
      RETURN v_wait;
    END IF;
    RAISE EXCEPTION 'Sparningsnyckeln används redan. Öppna uppdraget igen';
  END IF;

  v_is_admin := public.has_role(v_uid, 'admin'::public.app_role);
  SELECT * INTO v_assignment FROM public.assignments WHERE id = p_assignment_id FOR UPDATE;
  IF NOT FOUND OR v_assignment.company_id IS DISTINCT FROM public.get_my_company_id() OR NOT (
       v_is_admin OR (public.has_role(v_uid, 'driver'::public.app_role) AND v_assignment.assigned_driver_id = v_uid)
     ) THEN
    RAISE EXCEPTION 'Du har inte tillgång till uppdraget' USING ERRCODE = '42501';
  END IF;
  IF v_assignment.invoiced THEN RAISE EXCEPTION 'Uppdraget är fakturerat. Väntetid kan inte läggas till'; END IF;
  IF v_assignment.status NOT IN ('pending','unassigned','active','delayed','completed') THEN
    RAISE EXCEPTION 'Väntetid kan inte registreras på ett avbokat uppdrag';
  END IF;
  IF p_ended_at IS NULL AND v_assignment.status = 'completed' THEN
    RAISE EXCEPTION 'Uppdraget är slutfört. Ange både start- och sluttid';
  END IF;
  IF NOT v_is_admin AND p_started_at < now() - interval '24 hours' THEN
    RAISE EXCEPTION 'Väntetid äldre än ett dygn registreras av administratören';
  END IF;
  IF p_ended_at IS NULL AND EXISTS (
    SELECT 1 FROM public.assignment_waiting_times WHERE assignment_id = p_assignment_id AND ended_at IS NULL
  ) THEN
    RAISE EXCEPTION 'En väntetid pågår redan på uppdraget. Avsluta den först';
  END IF;

  INSERT INTO public.assignment_waiting_times(id, company_id, assignment_id, recorded_by, stop_kind, reason, note, started_at, ended_at)
  VALUES (p_operation_id, v_assignment.company_id, p_assignment_id, v_uid, p_stop_kind, p_reason, v_note, p_started_at, p_ended_at)
  RETURNING * INTO v_wait;
  INSERT INTO public.assignment_logs(assignment_id, company_id, user_id, action, new_value)
  VALUES (p_assignment_id, v_assignment.company_id, v_uid,
          CASE WHEN p_ended_at IS NULL THEN 'waiting_started' ELSE 'waiting_recorded' END,
          public.waiting_time_label(p_stop_kind, p_reason));
  RETURN v_wait;
END
$function$;

CREATE FUNCTION public.stop_assignment_waiting(p_waiting_id uuid, p_ended_at timestamptz)
RETURNS public.assignment_waiting_times
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_assignment_id uuid;
  v_assignment public.assignments;
  v_wait public.assignment_waiting_times;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Logga in och öppna uppdraget igen' USING ERRCODE = '42501'; END IF;
  IF p_ended_at IS NULL OR p_ended_at > now() + interval '5 minutes' THEN
    RAISE EXCEPTION 'Sluttiden är ogiltig. Kontrollera telefonens klocka';
  END IF;
  SELECT assignment_id INTO v_assignment_id FROM public.assignment_waiting_times
  WHERE id = p_waiting_id AND company_id = public.get_my_company_id();
  IF NOT FOUND THEN RAISE EXCEPTION 'Väntetiden hittades inte'; END IF;
  -- Same lock order as recording and invoicing: assignment first, then the wait.
  SELECT * INTO v_assignment FROM public.assignments WHERE id = v_assignment_id FOR UPDATE;
  SELECT * INTO v_wait FROM public.assignment_waiting_times WHERE id = p_waiting_id FOR UPDATE;
  IF NOT (
    public.has_role(v_uid, 'admin'::public.app_role) OR
    (public.has_role(v_uid, 'driver'::public.app_role) AND v_assignment.assigned_driver_id = v_uid)
  ) THEN
    RAISE EXCEPTION 'Du har inte tillgång till uppdraget' USING ERRCODE = '42501';
  END IF;
  IF v_wait.ended_at IS NOT NULL THEN
    IF v_wait.ended_at = p_ended_at THEN RETURN v_wait; END IF;
    RAISE EXCEPTION 'Väntetiden är redan avslutad. Uppdatera vyn';
  END IF;
  IF v_assignment.invoiced THEN RAISE EXCEPTION 'Uppdraget är fakturerat. Väntetiden kan inte ändras'; END IF;
  IF p_ended_at <= v_wait.started_at THEN RAISE EXCEPTION 'Sluttiden måste vara efter starttiden'; END IF;
  IF p_ended_at - v_wait.started_at > interval '24 hours' THEN
    RAISE EXCEPTION 'Väntetiden är längre än ett dygn. Be administratören justera tiderna';
  END IF;
  UPDATE public.assignment_waiting_times SET ended_at = p_ended_at WHERE id = p_waiting_id RETURNING * INTO v_wait;
  INSERT INTO public.assignment_logs(assignment_id, company_id, user_id, action, new_value)
  VALUES (v_wait.assignment_id, v_wait.company_id, v_uid, 'waiting_stopped',
          public.waiting_time_label(v_wait.stop_kind, v_wait.reason) || ' · '
          || floor(extract(epoch FROM (v_wait.ended_at - v_wait.started_at)) / 60)::integer || ' min');
  RETURN v_wait;
END
$function$;

CREATE FUNCTION public.adjust_assignment_waiting(
  p_waiting_id uuid, p_started_at timestamptz, p_ended_at timestamptz, p_billable boolean, p_note text
) RETURNS public.assignment_waiting_times
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_assignment_id uuid;
  v_assignment public.assignments;
  v_before public.assignment_waiting_times;
  v_wait public.assignment_waiting_times;
  v_note text := btrim(coalesce(p_note, ''));
BEGIN
  IF v_uid IS NULL OR NOT public.has_role(v_uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Endast administratörer kan justera väntetid' USING ERRCODE = '42501';
  END IF;
  IF length(v_note) NOT BETWEEN 1 AND 500 THEN RAISE EXCEPTION 'Beskriv varför väntetiden justeras'; END IF;
  IF p_started_at IS NULL OR p_ended_at IS NULL OR p_billable IS NULL OR p_ended_at <= p_started_at THEN
    RAISE EXCEPTION 'Ange en starttid före sluttiden';
  END IF;
  IF p_ended_at > now() + interval '5 minutes' THEN RAISE EXCEPTION 'Sluttiden får inte ligga i framtiden'; END IF;
  IF p_ended_at - p_started_at > interval '24 hours' THEN RAISE EXCEPTION 'En väntetid får vara högst 24 timmar'; END IF;
  SELECT assignment_id INTO v_assignment_id FROM public.assignment_waiting_times
  WHERE id = p_waiting_id AND company_id = public.get_my_company_id();
  IF NOT FOUND THEN RAISE EXCEPTION 'Väntetiden hittades inte'; END IF;
  SELECT * INTO v_assignment FROM public.assignments WHERE id = v_assignment_id FOR UPDATE;
  SELECT * INTO v_before FROM public.assignment_waiting_times WHERE id = p_waiting_id FOR UPDATE;
  IF v_assignment.invoiced THEN RAISE EXCEPTION 'Uppdraget är fakturerat. Väntetiden kan inte ändras'; END IF;
  UPDATE public.assignment_waiting_times
  SET started_at = p_started_at, ended_at = p_ended_at, billable = p_billable,
      adjusted_by = v_uid, adjusted_at = now(), adjustment_note = v_note
  WHERE id = p_waiting_id RETURNING * INTO v_wait;
  INSERT INTO public.assignment_logs(assignment_id, company_id, user_id, action, old_value, new_value)
  VALUES (v_wait.assignment_id, v_wait.company_id, v_uid, 'waiting_adjusted',
          CASE WHEN v_before.ended_at IS NULL THEN 'pågående'
               ELSE floor(extract(epoch FROM (v_before.ended_at - v_before.started_at)) / 60)::integer || ' min' END
            || CASE WHEN v_before.billable THEN ', debiteras' ELSE ', debiteras ej' END,
          floor(extract(epoch FROM (v_wait.ended_at - v_wait.started_at)) / 60)::integer || ' min'
            || CASE WHEN v_wait.billable THEN ', debiteras' ELSE ', debiteras ej' END || ' · ' || v_note);
  RETURN v_wait;
END
$function$;

REVOKE ALL ON FUNCTION public.waiting_time_label(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.waiting_time_label(text, text) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.record_assignment_waiting(uuid, uuid, text, text, timestamptz, timestamptz, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_assignment_waiting(uuid, uuid, text, text, timestamptz, timestamptz, text) TO authenticated;
REVOKE ALL ON FUNCTION public.stop_assignment_waiting(uuid, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.stop_assignment_waiting(uuid, timestamptz) TO authenticated;
REVOKE ALL ON FUNCTION public.adjust_assignment_waiting(uuid, timestamptz, timestamptz, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.adjust_assignment_waiting(uuid, timestamptz, timestamptz, boolean, text) TO authenticated;

-- A running wait has no billable end yet; the invoice must wait until it is
-- stopped or adjusted. The existing readiness trigger (alphabetically earlier)
-- has already locked the assignments, so no wait can start concurrently.
CREATE FUNCTION public.check_invoice_waiting_times()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $function$
BEGIN
  IF coalesce(cardinality(NEW.assignment_ids), 0) = 0 THEN RETURN NEW; END IF;
  IF EXISTS (
    SELECT 1 FROM public.assignment_waiting_times w
    WHERE w.assignment_id = ANY(NEW.assignment_ids) AND w.ended_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Avsluta pågående väntetid innan du skapar fakturan';
  END IF;
  RETURN NEW;
END
$function$;
REVOKE ALL ON FUNCTION public.check_invoice_waiting_times() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER check_invoice_waiting_times BEFORE INSERT OR UPDATE OF assignment_ids ON public.invoices
FOR EACH ROW EXECUTE FUNCTION public.check_invoice_waiting_times();

COMMENT ON TABLE public.assignment_waiting_times IS 'Driver-recorded waiting per stop. Mutations only through record/stop/adjust RPCs; adjustments keep an audit trail in assignment_logs.';
NOTIFY pgrst, 'reload schema';
