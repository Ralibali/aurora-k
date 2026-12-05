CREATE UNIQUE INDEX assignment_logs_confirmed_pickup
  ON public.assignment_logs (assignment_id, new_value)
  WHERE action = 'Hämtning bekräftad';
--> statement-breakpoint
CREATE FUNCTION public.confirm_driver_pickup(p_assignment_id uuid, p_pickup_address text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_assignment public.assignments;
  v_user uuid := auth.uid();
BEGIN
  SELECT * INTO v_assignment FROM public.assignments WHERE id = p_assignment_id FOR UPDATE;
  IF NOT FOUND OR v_user IS NULL OR v_assignment.assigned_driver_id IS DISTINCT FROM v_user
     OR v_assignment.company_id IS NULL OR v_assignment.company_id IS DISTINCT FROM public.get_my_company_id()
     OR NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = v_user AND r.company_id = v_assignment.company_id AND r.role = 'driver')
  THEN RAISE EXCEPTION 'Du har inte tillgång till uppdraget' USING ERRCODE = '42501';
  END IF;
  IF nullif(btrim(v_assignment.pickup_address), '') IS NULL OR nullif(btrim(v_assignment.delivery_address), '') IS NULL
     OR btrim(v_assignment.pickup_address) IS DISTINCT FROM p_pickup_address
  THEN RAISE EXCEPTION 'Hämtningsadressen har ändrats. Öppna körordern igen.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.assignment_logs WHERE assignment_id = p_assignment_id
             AND action = 'Hämtning bekräftad' AND new_value = p_pickup_address) THEN RETURN;
  END IF;
  IF v_assignment.actual_start IS NULL OR v_assignment.status NOT IN ('active','delayed')
  THEN RAISE EXCEPTION 'Hämtning kan bara bekräftas på en pågående körning.';
  END IF;
  INSERT INTO public.assignment_logs(assignment_id, company_id, user_id, action, new_value)
  VALUES (p_assignment_id, v_assignment.company_id, v_user, 'Hämtning bekräftad', p_pickup_address);
END;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.confirm_driver_pickup(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.confirm_driver_pickup(uuid, text) TO authenticated;
