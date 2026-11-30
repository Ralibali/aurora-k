// Structured shipment data stored on assignments (migration 0002). The
// Lovable-managed Supabase types are regenerated only after the migration has
// been applied, so rows are read defensively and written as plain columns.

export const SHIPMENT_LIMITS = {
  customerReference: 120,
  goodsDescription: 1000,
  dangerousGoodsNote: 500,
  contact: 200,
  packageCount: 100000,
  weightKg: 100000,
  volumeM3: 10000,
  palletPlaces: 1000,
  loadingMeters: 100,
} as const;

/** Column values exactly as stored on public.assignments. */
export type ShipmentDetails = {
  customer_reference: string | null;
  goods_description: string | null;
  package_count: number | null;
  weight_kg: number | null;
  volume_m3: number | null;
  pallet_places: number | null;
  loading_meters: number | null;
  dangerous_goods: boolean;
  dangerous_goods_note: string | null;
  pickup_contact: string | null;
  delivery_contact: string | null;
};

/** Raw form state. Numbers stay strings so Swedish decimal commas survive editing. */
export type ShipmentForm = {
  customerReference: string;
  goodsDescription: string;
  packageCount: string;
  weightKg: string;
  volumeM3: string;
  palletPlaces: string;
  loadingMeters: string;
  dangerousGoods: boolean;
  dangerousGoodsNote: string;
  pickupContact: string;
  deliveryContact: string;
};

export const emptyShipmentForm: ShipmentForm = {
  customerReference: '',
  goodsDescription: '',
  packageCount: '',
  weightKg: '',
  volumeM3: '',
  palletPlaces: '',
  loadingMeters: '',
  dangerousGoods: false,
  dangerousGoodsNote: '',
  pickupContact: '',
  deliveryContact: '',
};

export const emptyShipmentDetails: ShipmentDetails = {
  customer_reference: null,
  goods_description: null,
  package_count: null,
  weight_kg: null,
  volume_m3: null,
  pallet_places: null,
  loading_meters: null,
  dangerous_goods: false,
  dangerous_goods_note: null,
  pickup_contact: null,
  delivery_contact: null,
};

const textValue = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : null);

function numberValue(value: unknown) {
  if (value === null || value === undefined || value === '') return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Reads the optional shipment columns from an assignment row of any shape. */
export function shipmentFromRow(row: unknown): ShipmentDetails {
  const source = (row && typeof row === 'object' ? row : {}) as Record<string, unknown>;
  const dangerousGoods = source.dangerous_goods === true;
  return {
    customer_reference: textValue(source.customer_reference),
    goods_description: textValue(source.goods_description),
    package_count: numberValue(source.package_count),
    weight_kg: numberValue(source.weight_kg),
    volume_m3: numberValue(source.volume_m3),
    pallet_places: numberValue(source.pallet_places),
    loading_meters: numberValue(source.loading_meters),
    dangerous_goods: dangerousGoods,
    dangerous_goods_note: dangerousGoods ? textValue(source.dangerous_goods_note) : null,
    pickup_contact: textValue(source.pickup_contact),
    delivery_contact: textValue(source.delivery_contact),
  };
}

const inputNumber = (value: number | null) => (value === null ? '' : String(value).replace('.', ','));

export function shipmentFormFromRow(row: unknown): ShipmentForm {
  const details = shipmentFromRow(row);
  return {
    customerReference: details.customer_reference ?? '',
    goodsDescription: details.goods_description ?? '',
    packageCount: inputNumber(details.package_count),
    weightKg: inputNumber(details.weight_kg),
    volumeM3: inputNumber(details.volume_m3),
    palletPlaces: inputNumber(details.pallet_places),
    loadingMeters: inputNumber(details.loading_meters),
    dangerousGoods: details.dangerous_goods,
    dangerousGoodsNote: details.dangerous_goods_note ?? '',
    pickupContact: details.pickup_contact ?? '',
    deliveryContact: details.delivery_contact ?? '',
  };
}

/** Parses "1 200,5" and "1200.5". Returns null for blank and NaN for anything unparseable. */
export function parseSwedishNumber(raw: string): number | null {
  const compact = raw.replace(/\s/g, '');
  if (!compact) return null;
  if (!/^\d+(?:[.,]\d+)?$/.test(compact)) return Number.NaN;
  return Number(compact.replace(',', '.'));
}

const roundTo = (value: number, decimals: number) => {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
};

type NumericField = { key: keyof ShipmentForm; label: string; max: number; decimals: number; unit: string };
const numericFields: NumericField[] = [
  { key: 'packageCount', label: 'Antal kolli', max: SHIPMENT_LIMITS.packageCount, decimals: 0, unit: '' },
  { key: 'weightKg', label: 'Vikt', max: SHIPMENT_LIMITS.weightKg, decimals: 1, unit: ' kg' },
  { key: 'volumeM3', label: 'Volym', max: SHIPMENT_LIMITS.volumeM3, decimals: 2, unit: ' m³' },
  { key: 'palletPlaces', label: 'Pallplatser', max: SHIPMENT_LIMITS.palletPlaces, decimals: 1, unit: '' },
  { key: 'loadingMeters', label: 'Flakmeter', max: SHIPMENT_LIMITS.loadingMeters, decimals: 1, unit: '' },
];

export type ShipmentParseResult = { value: ShipmentDetails; error: null } | { value: null; error: string };

export function parseShipmentForm(form: ShipmentForm): ShipmentParseResult {
  const numbers: Record<string, number | null> = {};
  for (const field of numericFields) {
    const parsed = parseSwedishNumber(String(form[field.key]));
    if (parsed !== null && (Number.isNaN(parsed) || parsed < 0 || parsed > field.max || (field.decimals === 0 && !Number.isInteger(parsed)))) {
      const kind = field.decimals === 0 ? 'ett heltal' : 'ett tal';
      return { value: null, error: `${field.label} måste vara ${kind} mellan 0 och ${field.max.toLocaleString('sv-SE')}${field.unit}.` };
    }
    numbers[field.key] = parsed === null ? null : roundTo(parsed, field.decimals);
  }
  const reference = form.customerReference.trim();
  if (reference.length > SHIPMENT_LIMITS.customerReference) return { value: null, error: `Kundens referens får vara högst ${SHIPMENT_LIMITS.customerReference} tecken.` };
  const goods = form.goodsDescription.trim();
  if (goods.length > SHIPMENT_LIMITS.goodsDescription) return { value: null, error: 'Godsbeskrivningen får vara högst 1 000 tecken.' };
  const pickupContact = form.pickupContact.trim();
  const deliveryContact = form.deliveryContact.trim();
  if (pickupContact.length > SHIPMENT_LIMITS.contact || deliveryContact.length > SHIPMENT_LIMITS.contact) {
    return { value: null, error: `Kontaktuppgifter får vara högst ${SHIPMENT_LIMITS.contact} tecken.` };
  }
  const dangerousNote = form.dangerousGoods ? form.dangerousGoodsNote.trim() : '';
  if (form.dangerousGoods && !dangerousNote) {
    return { value: null, error: 'Ange UN-nummer, benämning, klass och mängd för det farliga godset.' };
  }
  if (dangerousNote.length > SHIPMENT_LIMITS.dangerousGoodsNote) return { value: null, error: 'Uppgifterna om farligt gods får vara högst 500 tecken.' };
  return {
    error: null,
    value: {
      customer_reference: reference || null,
      goods_description: goods || null,
      package_count: numbers.packageCount,
      weight_kg: numbers.weightKg,
      volume_m3: numbers.volumeM3,
      pallet_places: numbers.palletPlaces,
      loading_meters: numbers.loadingMeters,
      dangerous_goods: form.dangerousGoods,
      dangerous_goods_note: dangerousNote || null,
      pickup_contact: pickupContact || null,
      delivery_contact: deliveryContact || null,
    },
  };
}

/**
 * Columns for a new assignment. Empty values are left out so that creating an
 * ordinary assignment never depends on the shipment migration being deployed.
 */
export function shipmentInsertColumns(details: ShipmentDetails): Partial<ShipmentDetails> {
  return Object.fromEntries(Object.entries(details).filter(([, value]) => value !== null && value !== false)) as Partial<ShipmentDetails>;
}

export function hasShipmentDetails(details: ShipmentDetails) {
  return details.dangerous_goods || Object.entries(details).some(([key, value]) => key !== 'dangerous_goods' && value !== null);
}

const formatNumber = (value: number, maximumFractionDigits = 2) =>
  value.toLocaleString('sv-SE', { maximumFractionDigits });

/** Short quantity summary, e.g. "12 kolli · 2,5 pallplatser · 812,4 kg". */
export function shipmentQuantityParts(details: ShipmentDetails) {
  const parts: string[] = [];
  if (details.package_count !== null) parts.push(`${formatNumber(details.package_count, 0)} kolli`);
  if (details.pallet_places !== null) parts.push(`${formatNumber(details.pallet_places, 1)} ${details.pallet_places === 1 ? 'pallplats' : 'pallplatser'}`);
  if (details.weight_kg !== null) parts.push(`${formatNumber(details.weight_kg, 1)} kg`);
  if (details.volume_m3 !== null) parts.push(`${formatNumber(details.volume_m3, 2)} m³`);
  if (details.loading_meters !== null) parts.push(`${formatNumber(details.loading_meters, 1)} flakmeter`);
  return parts;
}

export function shipmentSummary(details: ShipmentDetails) {
  const parts = shipmentQuantityParts(details);
  if (details.dangerous_goods) parts.push('Farligt gods');
  return parts.join(' · ');
}

/** Pallet places are the most common capacity unit; whole units feed route optimisation. */
export function suggestedRouteDemand(details: Pick<ShipmentDetails, 'pallet_places'>) {
  return details.pallet_places !== null && details.pallet_places > 0 ? Math.ceil(details.pallet_places) : null;
}

export function parseRouteDemand(raw: string): { value: number | null; error: string | null } {
  const parsed = parseSwedishNumber(raw);
  if (parsed === null) return { value: null, error: null };
  if (Number.isNaN(parsed) || !Number.isInteger(parsed) || parsed < 1 || parsed > 100000) {
    return { value: null, error: 'Lastbehovet måste vara ett heltal på minst 1.' };
  }
  return { value: parsed, error: null };
}

/** Finds a dialable phone number in free-text contact details. */
export function contactPhone(contact: string | null) {
  const match = contact?.match(/(?:\+46|0)[\d\s-]{6,16}\d/);
  if (!match) return null;
  const digits = match[0].replace(/[\s-]/g, '');
  return digits.length >= 8 ? digits : null;
}

const NUMBER = '(\\d{1,3}(?:[ \\u00a0]\\d{3})+(?:[.,]\\d+)?|\\d+(?:[.,]\\d+)?)';
const pattern = (suffix: string) => new RegExp(`${NUMBER}\\s*${suffix}`, 'i');

/**
 * Suggests shipment fields from an order text. Only fills what is clearly
 * stated; the admin always reviews the form before saving.
 */
export function extractShipmentFromText(text: string): Partial<ShipmentForm> {
  const found: Partial<ShipmentForm> = {};
  const normalized = text.replace(/\r/g, '');
  const pallets = normalized.match(pattern('(?:st\\.?\\s*)?(?:helpall(?:ar)?|halvpall(?:ar)?|eur-?pall(?:ar)?|pallplatser|pallplats|pallar|pall|ppl)\\b'));
  if (pallets) found.palletPlaces = pallets[1].replace(/\s/g, '');
  const packages = normalized.match(pattern('(?:st\\.?\\s*)?(?:kolli|kollin|paket|kartonger|kartong|lådor|låda)\\b'));
  if (packages) found.packageCount = packages[1].replace(/\s/g, '');
  const tons = normalized.match(pattern('ton\\b'));
  const kilos = normalized.match(pattern('(?:kg|kilo)\\b'));
  if (kilos) found.weightKg = kilos[1].replace(/\s/g, '');
  else if (tons) {
    const value = parseSwedishNumber(tons[1]);
    if (value !== null && !Number.isNaN(value)) found.weightKg = String(roundTo(value * 1000, 1)).replace('.', ',');
  }
  const volume = normalized.match(pattern('(?:m3|m³|kubikmeter|kubik)(?![a-zåäö])'));
  if (volume) found.volumeM3 = volume[1].replace(/\s/g, '');
  const loadingMeters = normalized.match(pattern('(?:flakmeter|lastmeter|ldm)\\b'));
  if (loadingMeters) found.loadingMeters = loadingMeters[1].replace(/\s/g, '');
  // A label needs an explicit separator ("Ref: …", "PO# …") so ordinary words are never read as references;
  // number-style labels may also be followed by a code that contains a digit ("Ordernr 55812").
  const reference = normalized.match(/(?:^|[\s(])(?:er\s+ref(?:erens)?|referens|ref|po(?:-?nr|-?nummer)?|ordernr|ordernummer|beställningsnr|beställningsnummer|bokningsnr|bokningsnummer)(?:\s*[:#]|\.)\s*([A-Za-z0-9ÅÄÖåäö][^\n,;]{0,119})/i)
    ?? normalized.match(/(?:^|[\s(])(?:po-?nr|po-?nummer|ordernr|ordernummer|beställningsnr|beställningsnummer|bokningsnr|bokningsnummer)\s+([A-Za-z0-9][\w\-/]*\d[\w\-/]*)/i);
  if (reference) found.customerReference = reference[1].trim().replace(/[.)]+$/, '').slice(0, SHIPMENT_LIMITS.customerReference);
  // "ADR" is matched in capitals only: "Adr:" is a common abbreviation of "adress".
  const unNumber = normalized.match(/\bUN\s?-?\s?\d{4}\b[^\n]*/i);
  const dangerousLine = normalized.split('\n').find(line => /\bADR\b/.test(line) || /farligt gods/i.test(line));
  if (unNumber || dangerousLine) {
    found.dangerousGoods = true;
    const note = (unNumber?.[0] ?? dangerousLine ?? '').trim();
    if (note) found.dangerousGoodsNote = note.slice(0, SHIPMENT_LIMITS.dangerousGoodsNote);
  }
  return found;
}

/** Applies extracted values without overwriting what the admin already typed. */
export function mergeShipmentSuggestions(current: ShipmentForm, suggestions: Partial<ShipmentForm>) {
  const next = { ...current };
  let changed = 0;
  for (const [key, value] of Object.entries(suggestions) as [keyof ShipmentForm, ShipmentForm[keyof ShipmentForm]][]) {
    if (key === 'dangerousGoods') {
      if (value === true && !next.dangerousGoods) { next.dangerousGoods = true; changed += 1; }
      continue;
    }
    if (typeof value === 'string' && value && !String(next[key]).trim()) {
      (next as Record<string, unknown>)[key] = value;
      changed += 1;
    }
  }
  return { form: next, changed };
}
