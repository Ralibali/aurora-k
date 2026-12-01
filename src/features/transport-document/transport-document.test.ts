import { describe, expect, it } from 'vitest';
import { buildTransportDocument, documentNumber, formatStockholm, pdfSafe, renderTransportDocuments, type TransportDocumentAssignment } from './transport-document';
import type { WaitingTime } from '@/features/waiting-time/waiting-time';

// 1×1 transparent PNG.
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

const assignment = (patch: Partial<TransportDocumentAssignment> & Record<string, unknown> = {}): TransportDocumentAssignment => ({
  id: 'abcdef12-3456-4789-8abc-def012345678', title: 'Byggleverans', status: 'completed', service_type: 'Budbil',
  pickup_address: 'Byggmax, Linköping', delivery_address: 'Storgatan 1, Motala',
  scheduled_start: '2026-11-30T07:00:00Z', scheduled_end: '2026-11-30T09:00:00Z',
  actual_start: '2026-11-30T07:05:00Z', actual_stop: '2026-11-30T08:40:00Z',
  instructions: 'Portkod 1234', signature_url: null, consignment_photo_url: 'https://example.test/photo.jpg',
  customer: { name: 'Nordic Bygg AB', org_number: '556000-1234' }, driver: { full_name: 'Sara Förare' },
  vehicle: { name: 'Lätt lastbil', registration_number: 'ABC123' },
  customer_reference: 'PO-55812', goods_description: 'Gipsskivor', package_count: 12, pallet_places: 2.5, weight_kg: 840,
  dangerous_goods: true, dangerous_goods_note: 'UN 1203 Bensin, 3, II, 200 l', delivery_contact: 'Lager 0141-12 34 56',
  ...patch,
} as TransportDocumentAssignment);

const wait: WaitingTime = {
  id: 'w1', company_id: 'c1', assignment_id: 'abcdef12-3456-4789-8abc-def012345678', recorded_by: 'd1', stop_kind: 'pickup', reason: 'queue', note: '',
  started_at: '2026-11-30T07:05:00Z', ended_at: '2026-11-30T07:50:00Z', billable: true, adjusted_by: null, adjusted_at: null, adjustment_note: null, created_at: '2026-11-30T07:05:00Z',
};
const company = { company_name: 'Linköpings Åkeri AB', org_number: '559272-0220', address: 'Industrigatan 4', zip_city: '582 73 Linköping', phone: '013-12 34 56', email: 'info@akeri.test' };

describe('transport document', () => {
  it('builds the consignment note from assignment, shipment, waiting time and company data', () => {
    const document = buildTransportDocument(assignment(), { company, waits: [wait, { ...wait, id: 'other', assignment_id: 'x' }], generatedAt: new Date('2026-11-30T10:00:00Z') });
    expect(document).toMatchObject({
      number: 'ABCDEF12', date: '2026-11-30', status: 'Levererad', title: 'Budbil – Byggleverans', reference: 'PO-55812',
      sender: { address: 'Byggmax, Linköping', contact: null }, receiver: { address: 'Storgatan 1, Motala', contact: 'Lager 0141-12 34 56' },
      customer: { name: 'Nordic Bygg AB', orgNumber: '556000-1234' },
      goods: { description: 'Gipsskivor', packages: '12', pallets: '2,5', weight: '840', volume: '–', loadingMeters: '–' },
      dangerousGoods: 'UN 1203 Bensin, 3, II, 200 l',
      times: { plannedStart: '2026-11-30 08:00', plannedEnd: '2026-11-30 10:00', actualStart: '2026-11-30 08:05', actualEnd: '2026-11-30 09:40' },
      driver: 'Sara Förare', vehicle: 'ABC123 · Lätt lastbil', photoRecorded: true,
      signature: { image: null, recorded: false, signedAt: null }, generatedAt: '2026-11-30 11:00',
    });
    expect(document.company.lines).toEqual(['Industrigatan 4', '582 73 Linköping', '013-12 34 56', 'info@akeri.test', 'Org.nr 559272-0220']);
    expect(document.waits).toEqual([{ stop: 'Hämtning', reason: 'Kö eller upptagen lastplats', period: '2026-11-30 08:05–08:50', duration: '45 min' }]);
  });

  it('degrades gracefully for legacy assignments without shipment data or company settings', () => {
    const document = buildTransportDocument(
      { id: '12345678-aaaa', title: 'Gammalt uppdrag', status: 'pending', address: 'Hamngatan 2', scheduled_start: '2026-11-30T07:00:00Z' },
      { company: null },
    );
    expect(document).toMatchObject({
      company: { name: 'Transportör', lines: [] }, reference: null, dangerousGoods: null, driver: null, vehicle: null, status: 'Planerad',
      sender: { address: 'Hamngatan 2' }, receiver: { address: '–' },
      goods: { description: '–', packages: '–' }, times: { actualStart: '–', plannedEnd: '–' }, instructions: null,
    });
  });

  it('keeps text drawable with the built-in PDF fonts', () => {
    expect(pdfSafe('Linköping → Motala – ÅÄÖ åäö é € “ok”')).toBe('Linköping -> Motala – ÅÄÖ åäö é € “ok”');
    expect(pdfSafe(`1${String.fromCharCode(0x202f)}200 kg 🚚`)).toBe('1 200 kg ?');
    expect(documentNumber('abcdef12-3456')).toBe('ABCDEF12');
    expect(formatStockholm(null)).toBe('–');
    expect(formatStockholm('ogiltig')).toBe('–');
  });

  it('renders one page per assignment with the signature image, ADR warning and page numbers', () => {
    const signed = buildTransportDocument(assignment({ signature_url: 'https://example.test/sign.png' }), { company, waits: [wait], signatureImage: PNG });
    const unsigned = buildTransportDocument(assignment({ id: '99999999-0000', dangerous_goods: false, dangerous_goods_note: null, customer_reference: null }), { company });
    const pdf = renderTransportDocuments([signed, unsigned]);
    expect(pdf.getNumberOfPages()).toBe(2);
    const output = pdf.output();
    expect(output).toContain('FRAKTSEDEL');
    expect(output).toContain('PO-55812');
    expect(output).toContain('FARLIGT GODS \\(ADR\\)');
    expect(output).toContain('UN 1203 Bensin, 3, II, 200 l');
    expect(output).toContain('Sida 2 av 2');
    expect(output).toContain('Fraktsedel 99999999');
    expect(output).toContain('/Subtype /Image');
    expect(output).toContain('Namnf'); // blank receipt lines on the unsigned note
  });

  it('notes a digital signature that could not be loaded instead of leaving a blank receipt', () => {
    const document = buildTransportDocument(assignment({ signature_url: 'https://example.test/sign.png' }), { company, signatureImage: null });
    const output = renderTransportDocuments([document]).output();
    expect(output).toContain('Signerat digitalt');
    expect(output).not.toContain('/Subtype /Image');
  });

  it('refuses to render an empty selection', () => {
    expect(() => renderTransportDocuments([])).toThrow('minst ett uppdrag');
  });
});
