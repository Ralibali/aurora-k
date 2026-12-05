ALTER TABLE public.booking_requests ADD COLUMN upload_secret_hash text, ADD COLUMN upload_paths text[];
--> statement-breakpoint
UPDATE storage.buckets SET public=false, file_size_limit=10485760,
  allowed_mime_types=ARRAY['application/pdf','image/jpeg','image/png','image/webp']
  WHERE id='booking-attachments';
--> statement-breakpoint
DROP POLICY IF EXISTS "Public can upload booking attachments" ON storage.objects;
