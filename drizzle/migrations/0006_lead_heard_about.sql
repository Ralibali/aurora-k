-- Self-reported lead source from the lead forms ("Hur hittade du oss?").
-- Nullable: existing leads and forms submitted without an answer are unaffected.
-- The existing insert policies on public.leads cover the new column.
ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS heard_about text
    CONSTRAINT leads_heard_about_check
    CHECK (heard_about IS NULL OR heard_about IN ('google', 'chatgpt_ai', 'tips', 'annat'));
--> statement-breakpoint
COMMENT ON COLUMN public.leads.heard_about IS 'Self-reported lead source from the lead forms: google, chatgpt_ai, tips or annat.';
