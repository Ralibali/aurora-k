ALTER TABLE public.booking_requests ADD COLUMN upload_secret_hash text, ADD COLUMN upload_paths text[];
--> statement-breakpoint
UPDATE storage.buckets SET public=false, file_size_limit=10485760,
  allowed_mime_types=ARRAY['application/pdf','image/jpeg','image/png','image/webp']
  WHERE id='booking-attachments';
--> statement-breakpoint
DROP POLICY IF EXISTS "Public can upload booking attachments" ON storage.objects;
--> statement-breakpoint
-- Retire only the four shared identities the former demo provisioner created.
-- The synthetic email, company number AND name must all match.
UPDATE auth.users u
SET banned_until = timestamptz '2100-01-01 00:00:00+00'
FROM public.profiles p
JOIN public.companies c ON c.id = p.company_id
JOIN (VALUES
  ('demo-akeri@aurora.test', '556000-0001', 'Demo Åkeri AB'),
  ('karl@aurora.test', '556000-0001', 'Demo Åkeri AB'),
  ('demo-bemanning@aurora.test', '556000-0002', 'Demo Bemanning AB'),
  ('johan@aurora.test', '556000-0002', 'Demo Bemanning AB')
) retired(email, org_nr, company_name) ON c.org_nr = retired.org_nr AND c.name = retired.company_name
WHERE u.id = p.id AND lower(u.email) = retired.email AND lower(p.email) = retired.email;
