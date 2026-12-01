import { describe, expect, it } from 'vitest';
import {
  contactPhone,
  emptyShipmentForm,
  extractShipmentFromText,
  hasShipmentDetails,
  mergeShipmentSuggestions,
  parseRouteDemand,
  parseShipmentForm,
  parseSwedishNumber,
  shipmentFormFromRow,
  shipmentFromRow,
  shipmentSummary,
  suggestedRouteDemand,
} from './shipment';

describe('shipment details', () => {
  it('reads optional columns from rows generated before or after the migration', () => {
    expect(hasShipmentDetails(shipmentFromRow({ id: 'a1', title: 'Gammalt uppdrag' }))).toBe(false);
    const details = shipmentFromRow({
      customer_reference: ' PO-77 ', weight_kg: '812.4', pallet_places: 2.5, package_count: 12,
      dangerous_goods: true, dangerous_goods_note: 'UN 1203', pickup_contact: '', volume_m3: 'x',
    });
    expect(details).toMatchObject({ customer_reference: 'PO-77', weight_kg: 812.4, pallet_places: 2.5, package_count: 12, pickup_contact: null, volume_m3: null, dangerous_goods_note: 'UN 1203' });
    expect(shipmentFromRow({ dangerous_goods: false, dangerous_goods_note: 'stale' }).dangerous_goods_note).toBeNull();
  });

  it('round-trips Swedish decimals through the form', () => {
    const form = shipmentFormFromRow({ weight_kg: 812.4, volume_m3: 1.25, package_count: 3 });
    expect(form).toMatchObject({ weightKg: '812,4', volumeM3: '1,25', packageCount: '3' });
    expect(parseShipmentForm(form)).toMatchObject({ error: null, value: { weight_kg: 812.4, volume_m3: 1.25, package_count: 3 } });
  });

  it('parses numbers with spaces, commas and points and rejects anything else', () => {
    expect(parseSwedishNumber('1 200,5')).toBe(1200.5);
    expect(parseSwedishNumber('1200.5')).toBe(1200.5);
    expect(parseSwedishNumber('  ')).toBeNull();
    expect(parseSwedishNumber('12kg')).toBeNaN();
    expect(parseSwedishNumber('-1')).toBeNaN();
  });

  it('validates ranges, integer counts, lengths and dangerous goods identification', () => {
    expect(parseShipmentForm({ ...emptyShipmentForm, packageCount: '2,5' }).error).toContain('heltal');
    expect(parseShipmentForm({ ...emptyShipmentForm, weightKg: '100001' }).error).toContain('Vikt');
    expect(parseShipmentForm({ ...emptyShipmentForm, loadingMeters: 'tre' }).error).toContain('Flakmeter');
    expect(parseShipmentForm({ ...emptyShipmentForm, customerReference: 'x'.repeat(121) }).error).toContain('referens');
    expect(parseShipmentForm({ ...emptyShipmentForm, pickupContact: 'x'.repeat(201) }).error).toContain('Kontakt');
    expect(parseShipmentForm({ ...emptyShipmentForm, dangerousGoods: true, dangerousGoodsNote: '  ' }).error).toContain('UN-nummer');
    const cleared = parseShipmentForm({ ...emptyShipmentForm, dangerousGoods: false, dangerousGoodsNote: 'kvarglömd' });
    expect(cleared.value?.dangerous_goods_note).toBeNull();
  });

  it('rounds to the stored precision and turns blanks into null', () => {
    const parsed = parseShipmentForm({ ...emptyShipmentForm, weightKg: '812,36', volumeM3: '4,567', palletPlaces: '2,54', customerReference: '  ' });
    expect(parsed.value).toMatchObject({ weight_kg: 812.4, volume_m3: 4.57, pallet_places: 2.5, customer_reference: null, goods_description: null });
  });

  it('summarises quantities in Swedish and flags dangerous goods', () => {
    const details = shipmentFromRow({ package_count: 12, pallet_places: 1, weight_kg: 1200.5, volume_m3: 4.5, loading_meters: 2.4, dangerous_goods: true, dangerous_goods_note: 'UN 1203' });
    expect(shipmentSummary(details).replace(/\u00a0/g, ' ')).toBe('12 kolli · 1 pallplats · 1 200,5 kg · 4,5 m³ · 2,4 flakmeter · Farligt gods');
  });

  it('suggests whole capacity units from pallet places and validates manual demand', () => {
    expect(suggestedRouteDemand({ pallet_places: 2.5 })).toBe(3);
    expect(suggestedRouteDemand({ pallet_places: 0 })).toBeNull();
    expect(suggestedRouteDemand({ pallet_places: null })).toBeNull();
    expect(parseRouteDemand('')).toEqual({ value: null, error: null });
    expect(parseRouteDemand('4')).toEqual({ value: 4, error: null });
    expect(parseRouteDemand('0').error).toContain('minst 1');
    expect(parseRouteDemand('1,5').error).toContain('heltal');
  });

  it('finds a dialable phone number in contact text', () => {
    expect(contactPhone('Anna Berg 070-123 45 67')).toBe('0701234567');
    expect(contactPhone('Växel +46 13 12 34 56')).toBe('+4613123456');
    expect(contactPhone('Ring porten')).toBeNull();
    expect(contactPhone(null)).toBeNull();
  });

  it('extracts quantities, references and dangerous goods from order texts', () => {
    expect(extractShipmentFromText('Hämta 2 pallar hos Byggmax Linköping imorgon kl 08:00, totalt 450 kg. Er ref: PO-55812')).toEqual({
      palletPlaces: '2', weightKg: '450', customerReference: 'PO-55812',
    });
    expect(extractShipmentFromText('12 kolli, 1 200 kg, 3,5 m3 och 4,8 flakmeter. Ordernr 77123')).toEqual({
      packageCount: '12', weightKg: '1200', volumeM3: '3,5', loadingMeters: '4,8', customerReference: '77123',
    });
    expect(extractShipmentFromText('Last: 2,5 ton stål')).toEqual({ weightKg: '2500' });
    const dangerous = extractShipmentFromText('Gods: 4 fat\nUN 1263 Färg, 3, III, 800 l');
    expect(dangerous).toMatchObject({ dangerousGoods: true, dangerousGoodsNote: 'UN 1263 Färg, 3, III, 800 l' });
    expect(extractShipmentFromText('Adr: Storgatan 1, Linköping')).toEqual({});
    expect(extractShipmentFromText('Reflexvästar krävs på plats')).toEqual({});
    expect(extractShipmentFromText('Leverans enligt ADR klass 3')).toMatchObject({ dangerousGoods: true, dangerousGoodsNote: 'Leverans enligt ADR klass 3' });
  });

  it('merges suggestions without overwriting typed values', () => {
    const { form, changed } = mergeShipmentSuggestions(
      { ...emptyShipmentForm, weightKg: '500' },
      { weightKg: '450', palletPlaces: '2', dangerousGoods: true },
    );
    expect(form).toMatchObject({ weightKg: '500', palletPlaces: '2', dangerousGoods: true });
    expect(changed).toBe(2);
  });
});
