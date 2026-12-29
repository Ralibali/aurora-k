import { describe, expect, it } from 'vitest';
import { assignmentInvoiceLines, commonCustomerReference, invoiceLinesError, invoiceSelection, missingInvoiceSources } from './invoice-preparation';

const assignment = { id: 'a1', title: 'Transport', actual_start: '2026-09-08T08:00:00Z', actual_stop: '2026-09-08T10:00:00Z', cost: null };
const customer = { pricing_type: 'per_hour', price_per_hour: 500, price_per_delivery: null };
const article = { id: 'source1', article_id: 'article1', name: 'Pall', quantity: 2, unit: 'st', unit_price: 300, vat_rate: 25 };
const baseLines = () => assignmentInvoiceLines(assignment, customer, [], new Map());

describe('invoice preparation', () => {
  it('supports invoice-basis URL selections and detail-page state, deduplicating IDs', () => {
    expect(invoiceSelection('?customer=c1&assignments=a1,%20a2,a1,', { customerId: 'old', assignmentIds: ['old'] })).toEqual({ customerId: 'c1', assignmentIds: ['a1', 'a2'], rentalIds: [], rentUntil: null });
    expect(invoiceSelection('', { customerId: 'c1', assignmentIds: ['a1'] })).toEqual({ customerId: 'c1', assignmentIds: ['a1'], rentalIds: [], rentUntil: null });
    expect(invoiceSelection('?customer=&assignments=', { customerId: 'old', assignmentIds: ['old'] })).toEqual({ customerId: '', assignmentIds: [], rentalIds: [], rentUntil: null });
    expect(invoiceSelection('?customer=c1&rentals=r1,r2,r1&until=2026-12-01', null)).toEqual({ customerId: 'c1', assignmentIds: [], rentalIds: ['r1', 'r2'], rentUntil: '2026-12-01' });
    expect(invoiceSelection('?customer=c1&rentals=r1&until=igår', null).rentUntil).toBeNull();
  });
  it('preserves the fixed invoice amount over customer tariffs and never fabricates an hour', () => {
    expect(assignmentInvoiceLines({ ...assignment, cost: 750 }, customer, [], new Map())[0]).toMatchObject({ quantity: 1, unitPrice: 750, amount: 750 });
    const missingTime = assignmentInvoiceLines({ ...assignment, actual_stop: null }, customer, [], new Map());
    expect(missingTime[0].quantity).toBe(0);
    expect(invoiceLinesError(missingTime, missingTime, ['a1'], false)).toContain('antal');
  });
  it('keeps every source article even when two rows reference the same catalog article', () => {
    const lines = assignmentInvoiceLines(assignment, customer, [article, { ...article, id: 'source2' }], new Map([['article1', 250]]));
    expect(lines).toHaveLength(3);
    expect(new Set(lines.map(line => line.id)).size).toBe(3);
    expect(lines[1]).toMatchObject({ assignmentId: 'a1', articleId: 'article1', unitPrice: 250, source: 'article' });
    expect(missingInvoiceSources(lines.slice(0, 2), lines)).toEqual([lines[2]]);
    expect(invoiceLinesError(lines.slice(0, 2), lines, ['a1'], false)).toContain('Uppdragsrader saknas');
    expect(assignmentInvoiceLines(assignment, customer, [{ ...article, article_id: null }], new Map())[1].unitPrice).toBe(300);
  });
  it('adds driver extras on top of the transport price instead of replacing it', () => {
    const lines = assignmentInvoiceLines({ ...assignment, cost: 1500 }, customer, [article], new Map());
    expect(lines.map(line => [line.id, line.amount])).toEqual([['assignment-a1', 1500], ['assignment-article-source1', 600]]);
    const hourly = assignmentInvoiceLines(assignment, customer, [article], new Map());
    expect(hourly[0]).toMatchObject({ id: 'assignment-a1', quantity: 2, unitPrice: 500, unit: 'h' });
  });
  it('lets extras carry the whole job only when the assignment has no price of its own', () => {
    const manual = { pricing_type: 'manual', price_per_hour: null, price_per_delivery: null };
    expect(assignmentInvoiceLines(assignment, manual, [article], new Map()).map(line => line.id)).toEqual(['assignment-article-source1']);
    expect(assignmentInvoiceLines(assignment, manual, [], new Map())[0]).toMatchObject({ id: 'assignment-a1', unitPrice: 0 });
  });
  it('prints the customer reference on the first assignment line', () => {
    const [base, extra] = assignmentInvoiceLines({ ...assignment, cost: 900, customer_reference: ' PO-55 ' }, customer, [article], new Map());
    expect(base.description).toBe('Transport · Er ref: PO-55');
    expect(extra.description).toBe('Pall');
    const manual = { pricing_type: 'manual', price_per_hour: null, price_per_delivery: null };
    expect(assignmentInvoiceLines({ ...assignment, customer_reference: 'PO-55' }, manual, [article], new Map())[0].description).toBe('Pall · Er ref: PO-55');
  });
  it('appends billable waiting time for customers with a waiting price', () => {
    const wait = { id: 'w1', company_id: 'c', assignment_id: 'a1', recorded_by: 'd', stop_kind: 'delivery' as const, reason: 'queue' as const, note: '', started_at: '2026-09-08T10:00:00Z', ended_at: '2026-09-08T10:40:00Z', billable: true, adjusted_by: null, adjusted_at: null, adjustment_note: null, created_at: '2026-09-08T10:00:00Z' };
    const priced = { ...customer, waiting_price_per_hour: 480, waiting_free_minutes: 15, waiting_billing_increment_minutes: 15 };
    const lines = assignmentInvoiceLines(assignment, priced, [], new Map(), [wait]);
    expect(lines.map(line => line.id)).toEqual(['assignment-a1', 'waiting-w1']);
    expect(lines[1]).toMatchObject({ quantity: 0.5, unitPrice: 480, amount: 240, assignmentId: 'a1', source: 'assignment' });
    expect(assignmentInvoiceLines(assignment, customer, [], new Map(), [wait]).map(line => line.id)).toEqual(['assignment-a1']);
  });
  it('suggests a reference only when every selected assignment shares it', () => {
    expect(commonCustomerReference(['PO-1', ' PO-1 '])).toBe('PO-1');
    expect(commonCustomerReference(['PO-1', 'PO-2'])).toBeNull();
    expect(commonCustomerReference(['PO-1', null])).toBeNull();
    expect(commonCustomerReference([null, null])).toBeNull();
  });
  it('rejects missing selected sources and source rows from an unselected assignment', () => {
    const lines = baseLines();
    expect(invoiceLinesError(lines, lines, ['a1', 'a2'], false)).toContain('Uppdragsrader saknas');
    expect(invoiceLinesError(lines, [], [], false)).toContain('inte är valt');
  });
  it('requires explicit zero-price review, permits free rows and drafts, but never sends a zero-total invoice', () => {
    const zero = baseLines().map(line => ({ ...line, unitPrice: 0, amount: 0 }));
    expect(invoiceLinesError(zero, zero, ['a1'], false)).toContain('nollpris');
    expect(invoiceLinesError(zero, zero, ['a1'], true, 'draft')).toBeNull();
    expect(invoiceLinesError(zero, zero, ['a1'], true, 'sent')).toContain('över 0');
    const mixed = [...baseLines(), { ...zero[0], id: 'manual', assignmentId: null, source: 'manual' as const }];
    expect(invoiceLinesError(mixed, baseLines(), ['a1'], true, 'sent')).toBeNull();
  });
  it('rejects non-finite prices, quantities and totals rather than persisting a corrupt invoice', () => {
    for (const patch of [{ unitPrice: NaN }, { quantity: Infinity }, { vatRate: NaN }, { unitPrice: -1 }]) {
      expect(invoiceLinesError(baseLines().map(line => ({ ...line, ...patch })), baseLines(), ['a1'], true)).not.toBeNull();
    }
    const huge = baseLines().map(line => ({ ...line, quantity: 1e300, unitPrice: 1e300 }));
    expect(invoiceLinesError(huge, huge, ['a1'], true)).toContain('totalsumma');
  });
});
