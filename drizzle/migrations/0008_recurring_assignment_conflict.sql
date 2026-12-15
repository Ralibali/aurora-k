-- PostgREST emits ON CONFLICT (series_id, series_date) without a WHERE clause.
-- PostgreSQL cannot infer our original partial index for that statement (42P10).
-- NULLs remain distinct, so ordinary assignments and detached series still coexist.
-- Build the replacement first to keep the duplicate guard throughout the migration.
CREATE UNIQUE INDEX assignments_series_occurrence_unique
  ON public.assignments (series_id, series_date);
--> statement-breakpoint
DROP INDEX IF EXISTS public.idx_assignments_series_date_unique;
--> statement-breakpoint

-- The generator writes with service_role. A series' foreign keys alone do not
-- guarantee that the linked customer, driver and vehicle belong to its company.
CREATE OR REPLACE FUNCTION public.check_generated_assignment_company()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
  IF NEW.series_date IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.recurring_assignment_series s
    JOIN public.customers c ON c.id = s.customer_id AND c.company_id = s.company_id
    JOIN public.profiles d ON d.id = s.assigned_driver_id AND d.company_id = s.company_id
    WHERE s.id = NEW.series_id AND s.active AND s.company_id = NEW.company_id
      AND s.customer_id = NEW.customer_id AND s.assigned_driver_id = NEW.assigned_driver_id
      AND s.vehicle_id IS NOT DISTINCT FROM NEW.vehicle_id
      AND (s.vehicle_id IS NULL OR EXISTS (
        SELECT 1 FROM public.vehicles v WHERE v.id = s.vehicle_id AND v.company_id = s.company_id
      ))
  ) THEN
    RAISE EXCEPTION 'Kontrollera seriens kund, förare och fordon.' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER check_generated_assignment_company
  BEFORE INSERT ON public.assignments
  FOR EACH ROW WHEN (NEW.series_id IS NOT NULL)
  EXECUTE FUNCTION public.check_generated_assignment_company();
