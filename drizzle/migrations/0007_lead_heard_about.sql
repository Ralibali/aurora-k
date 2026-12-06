-- Optional, self-reported referral source for public demo leads. Existing rows remain null.
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS heard_about text;
--> statement-breakpoint
DO $lead_referral$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.leads'::regclass AND conname = 'leads_heard_about_check'
  ) THEN
    ALTER TABLE public.leads
      ADD CONSTRAINT leads_heard_about_check
      CHECK (heard_about IN ('google', 'chatgpt_ai', 'tips', 'annat'));
  END IF;
END
$lead_referral$;
--> statement-breakpoint
COMMENT ON COLUMN public.leads.heard_about IS 'Optional self-reported referral source: google, chatgpt_ai, tips or annat.';
