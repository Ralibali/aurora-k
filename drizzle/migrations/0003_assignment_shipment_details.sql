-- Structured shipment data and references on assignments. Every column is
-- optional so existing assignments, imports and recurring series keep working.
-- Admins write the columns through the existing assignment policies; drivers
-- can only read them. Public tracking and the customer portal select explicit
-- columns and therefore do not expose these fields.
ALTER TABLE public.assignments
  ADD COLUMN customer_reference text
    CONSTRAINT assignments_customer_reference_length CHECK (customer_reference IS NULL OR length(btrim(customer_reference)) BETWEEN 1 AND 120),
  ADD COLUMN goods_description text
    CONSTRAINT assignments_goods_description_length CHECK (goods_description IS NULL OR length(btrim(goods_description)) BETWEEN 1 AND 1000),
  ADD COLUMN package_count integer
    CONSTRAINT assignments_package_count_range CHECK (package_count IS NULL OR package_count BETWEEN 0 AND 100000),
  ADD COLUMN weight_kg numeric(10,1)
    CONSTRAINT assignments_weight_kg_range CHECK (weight_kg IS NULL OR weight_kg BETWEEN 0 AND 100000),
  ADD COLUMN volume_m3 numeric(9,2)
    CONSTRAINT assignments_volume_m3_range CHECK (volume_m3 IS NULL OR volume_m3 BETWEEN 0 AND 10000),
  ADD COLUMN pallet_places numeric(6,1)
    CONSTRAINT assignments_pallet_places_range CHECK (pallet_places IS NULL OR pallet_places BETWEEN 0 AND 1000),
  ADD COLUMN loading_meters numeric(5,1)
    CONSTRAINT assignments_loading_meters_range CHECK (loading_meters IS NULL OR loading_meters BETWEEN 0 AND 100),
  ADD COLUMN dangerous_goods boolean NOT NULL DEFAULT false,
  ADD COLUMN dangerous_goods_note text
    CONSTRAINT assignments_dangerous_goods_note_length CHECK (dangerous_goods_note IS NULL OR length(btrim(dangerous_goods_note)) BETWEEN 1 AND 500),
  ADD COLUMN pickup_contact text
    CONSTRAINT assignments_pickup_contact_length CHECK (pickup_contact IS NULL OR length(btrim(pickup_contact)) BETWEEN 1 AND 200),
  ADD COLUMN delivery_contact text
    CONSTRAINT assignments_delivery_contact_length CHECK (delivery_contact IS NULL OR length(btrim(delivery_contact)) BETWEEN 1 AND 200);

-- Dangerous goods must always carry the shipper's identification on the
-- assignment, so the driver and the printed consignment note never show a bare flag.
ALTER TABLE public.assignments
  ADD CONSTRAINT assignments_dangerous_goods_note_required CHECK (NOT dangerous_goods OR dangerous_goods_note IS NOT NULL);

CREATE INDEX assignments_customer_reference_idx
  ON public.assignments(company_id, customer_reference)
  WHERE customer_reference IS NOT NULL;

COMMENT ON COLUMN public.assignments.customer_reference IS 'Customer order, PO or booking reference. Printed on consignment notes and invoice lines.';
COMMENT ON COLUMN public.assignments.dangerous_goods_note IS 'Shipper-provided dangerous goods identification (UN number, name, class, packing group, quantity). Informational, not a compliance certificate.';
