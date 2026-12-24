import { describe, expect, it, vi } from 'vitest';
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
import { basisSummary, invoiceBasisStats } from './invoice-basis';
import { assignmentInvoiceLines } from './invoice-preparation';
import { billingFollowUp } from './billing-followup';
import { invoiceLineTotals } from '@/lib/invoice-lines';
import type { WaitingTime } from '@/features/waiting-time/waiting-time';

const assignment = {
  id: 'a1', title: 'Transport', status: 'completed', invoiced: false, cost: 1500,
  actual_start: '2026-11-30T08:00:00Z', actual_stop: '2026-11-30T10:00:00Z',
  customer: { pricing_type: 'per_delivery', price_per_delivery: null, price_per_hour: null, waiting_price_per_hour: 600, waiting_free_minutes: 15, waiting_billing_increment_minutes: 15 },
};
const article = { id: 's1', article_id: null, name: 'Bärhjälp', quantity: 2, unit: 'st', unit_price: 250, vat_rate: 25 };
const wait = (patch: Partial<WaitingTime> = {}): WaitingTime => ({
  id: 'w1', company_id: 'c1', assignment_id: 'a1', recorded_by: 'd1', stop_kind: 'pickup', reason: 'queue', note: '',
  started_at: '2026-11-30T08:05:00Z', ended_at: '2026-11-30T08:50:00Z', billable: true,
  adjusted_by: null, adjusted_at: null, adjustment_note: null, created_at: '2026-11-30T08:05:00Z', ...patch,
});

describe('invoice basis summary', () => {
  it('waits for extras before an assignment counts as ready', () => {
    expect(basisSummary(assignment, null, 0, true)).toMatchObject({ ready: false, issues: ['Tillägg och väntetid kontrolleras'] });
  });

  it('adds unlinked driver extras and billable waiting time to the base price, like the invoice', () => {
    const summary = basisSummary(assignment, { articles: [article], waits: [wait()] }, 0, true);
    expect(summary).toMatchObject({ amount: 2300, extrasAmount: 800, waitingMinutes: 45, ready: true, issues: [] });
  });

  it('rounds two separately billed quarter hours only after calculating the invoice subtotal', () => {
    const job = { ...assignment, cost: 1000, customer: { ...assignment.customer, waiting_price_per_hour: 300.54 } };
    const waits = [
      wait({ ended_at: '2026-11-30T08:35:00Z' }),
      wait({ id: 'w2', started_at: '2026-11-30T09:00:00Z', ended_at: '2026-11-30T09:30:00Z' }),
    ];
    const lines = assignmentInvoiceLines(job, job.customer, [], new Map(), waits);
    const expected = Math.round(invoiceLineTotals(lines).totalExVat * 100) / 100;
    expect(expected).toBe(1150.27);
    const check = () => basisSummary(job, { articles: [], waits }, 0, true);
    expect(check()).toMatchObject({ amount: expected, extrasAmount: 150.27, ready: true });
    expect(billingFollowUp([job], check, Date.parse('2026-12-10T00:00:00Z')).amount).toBe(expected);
  });

  it('blocks a running wait and keeps it out of the amount', () => {
    const summary = basisSummary(assignment, { articles: [], waits: [wait({ ended_at: null })] }, 0, true);
    expect(summary.ready).toBe(false);
    expect(summary.issues).toContain('Väntetid pågår');
    expect(summary.amount).toBe(1500);
  });

  it('lets extras price an assignment that has no price of its own', () => {
    const manual = { ...assignment, cost: null, customer: { ...assignment.customer, pricing_type: 'manual' } };
    expect(basisSummary(manual, { articles: [], waits: [] }, 0, true)).toMatchObject({ amount: null, ready: false, issues: ['Prismodell saknas'] });
    expect(basisSummary(manual, { articles: [article], waits: [] }, 0, true)).toMatchObject({ amount: 500, ready: true, issues: [] });
  });

  it('withholds a stored article price when the current customer tariff is unknown', () => {
    const source = { ...article, article_id: 'art1', quantity: 1, unit_price: 100 };
    const job = { ...assignment, cost: 250 };
    const lines = assignmentInvoiceLines(job, job.customer, [source], new Map([['art1', 200]]));
    expect(lines.reduce((sum, line) => sum + line.amount, 0)).toBe(450);
    const summary = basisSummary(job, { articles: [source], waits: [] }, 0, true);
    expect(summary).toMatchObject({ amount: null, ready: false });
    expect(summary.issues.join(' ')).toContain('artikelpris');
  });

  it.each([null, 250])('blocks a zero-price extra even with a base price of %s', cost => {
    const job = { ...assignment, cost, customer_id: 'our-client' };
    const zero = { ...article, article_id: null, unit_price: 0 };
    const check = () => basisSummary(job, { articles: [zero], waits: [] }, 0, true);
    expect(check().ready).toBe(false);
    expect(check().issues.join(' ')).toContain('nollpris');
    expect(invoiceBasisStats([job], check).readyCount).toBe(0);
    const result = billingFollowUp([job], check, Date.parse('2026-12-10T00:00:00Z'));
    expect(result.review).toEqual([job]);
    expect(result.ready).toEqual([]);
  });

  it('keeps delivery-proof and deviation checks', () => {
    const summary = basisSummary({ ...assignment, require_signature: true, signature_url: null }, { articles: [], waits: [] }, 1, true);
    expect(summary.issues).toEqual(['Underskrift saknas', '1 öppen avvikelse']);
  });
});

describe('invoice basis KPIs', () => {
  it('shows the 1 500 kr requiring review separately from ready and invoiced jobs', () => {
    const job = { ...assignment, customer_id: 'c1' };
    const jobs = [
      { ...job, id: 'missing-proof', require_signature: true },
      { ...job, id: 'missing-price', cost: null },
      { ...job, id: 'ready', cost: 720 },
      { ...job, id: 'already-billed', invoiced: true },
    ];
    const result = invoiceBasisStats(jobs, a => basisSummary(a, { articles: [], waits: [] }, 0, true));
    expect(result).toEqual({ reviewCount: 2, reviewAmount: 1500, missingAmountCount: 1, readyCount: 1, readyAmount: 720, customerCount: 1, invoicedCount: 1 });
  });
});
