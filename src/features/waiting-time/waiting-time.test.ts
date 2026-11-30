import { describe, expect, it } from 'vitest';
import {
  DEFAULT_WAITING_TERMS,
  billableWaitingMinutes,
  formatElapsed,
  formatMinutes,
  formatWaitingPeriod,
  monthRange,
  summarizeWaiting,
  waitingCharge,
  waitingDurationMinutes,
  waitingInvoiceLines,
  waitingIssues,
  waitingPeriodError,
  waitingTermsFromCustomer,
  waitingByCustomer,
  type WaitingTime,
} from './waiting-time';

const wait = (patch: Partial<WaitingTime> = {}): WaitingTime => ({
  id: 'w1', company_id: 'c1', assignment_id: 'a1', recorded_by: 'd1', stop_kind: 'pickup', reason: 'queue', note: '',
  started_at: '2026-11-30T09:05:00Z', ended_at: '2026-11-30T09:50:00Z', billable: true,
  adjusted_by: null, adjusted_at: null, adjustment_note: null, created_at: '2026-11-30T09:05:00Z', ...patch,
});
const priced = { pricePerHour: 600, freeMinutes: 15, incrementMinutes: 15 };

describe('waiting time', () => {
  it('reads customer terms with safe defaults for rows created before the migration', () => {
    expect(waitingTermsFromCustomer({ name: 'Gammal kund' })).toEqual(DEFAULT_WAITING_TERMS);
    expect(waitingTermsFromCustomer({ waiting_price_per_hour: '650.00', waiting_free_minutes: 30, waiting_billing_increment_minutes: 10 }))
      .toEqual({ pricePerHour: 650, freeMinutes: 30, incrementMinutes: 10 });
    expect(waitingTermsFromCustomer({ waiting_price_per_hour: -1, waiting_billing_increment_minutes: 0 })).toEqual(DEFAULT_WAITING_TERMS);
    expect(waitingTermsFromCustomer(null)).toEqual(DEFAULT_WAITING_TERMS);
  });

  it('measures whole minutes and keeps running waits open until now', () => {
    expect(waitingDurationMinutes(wait())).toBe(45);
    expect(waitingDurationMinutes(wait({ ended_at: '2026-11-30T09:05:59Z' }))).toBe(0);
    expect(waitingDurationMinutes(wait({ ended_at: null }), Date.parse('2026-11-30T09:35:30Z'))).toBe(30);
    expect(waitingDurationMinutes(wait({ ended_at: '2026-11-30T09:00:00Z' }))).toBe(0);
  });

  it('deducts free time per stop and bills each started increment', () => {
    expect(billableWaitingMinutes(15, priced)).toBe(0);
    expect(billableWaitingMinutes(16, priced)).toBe(15);
    expect(billableWaitingMinutes(45, priced)).toBe(30);
    expect(billableWaitingMinutes(46, priced)).toBe(45);
    expect(billableWaitingMinutes(25, { freeMinutes: 0, incrementMinutes: 1 })).toBe(25);
    expect(billableWaitingMinutes(Number.NaN, priced)).toBe(0);
  });

  it('prices only finished billable waits', () => {
    expect(waitingCharge(wait(), priced)).toEqual({ durationMinutes: 45, billableMinutes: 30, hours: 0.5, amount: 300, running: false });
    expect(waitingCharge(wait({ billable: false }), priced).amount).toBe(0);
    expect(waitingCharge(wait({ ended_at: null }), priced, Date.parse('2026-11-30T10:05:00Z'))).toMatchObject({ running: true, billableMinutes: 0, durationMinutes: 60 });
    expect(waitingCharge(wait(), DEFAULT_WAITING_TERMS).amount).toBeNull();
  });

  it('summarises a list of waits', () => {
    const summary = summarizeWaiting([wait(), wait({ id: 'w2', started_at: '2026-11-30T12:00:00Z', ended_at: '2026-11-30T12:20:00Z' })], priced);
    expect(summary).toEqual({ count: 2, totalMinutes: 65, billableMinutes: 45, amount: 450, running: false });
  });

  it('creates one source invoice line per billable wait in Stockholm time', () => {
    const lines = waitingInvoiceLines(
      { id: 'a1', driver: { full_name: 'Sara Förare' } },
      [wait({ id: 'w2', stop_kind: 'delivery', started_at: '2026-11-30T13:00:00Z', ended_at: '2026-11-30T13:40:00Z' }), wait(), wait({ id: 'w3', ended_at: '2026-11-30T09:15:00Z' }), wait({ id: 'w4', assignment_id: 'other' })],
      priced,
    );
    expect(lines.map(line => line.id)).toEqual(['waiting-w1', 'waiting-w2']);
    expect(lines[0]).toMatchObject({
      description: 'Väntetid hämtning 2026-11-30 10:05–10:50 (45 min, varav 15 min fritt)',
      quantity: 0.5, unit: 'h', unitPrice: 600, amount: 300, vatRate: 25, assignmentId: 'a1', source: 'assignment', driver: 'Sara Förare',
    });
    expect(lines[1].description).toContain('leverans');
    expect(waitingInvoiceLines({ id: 'a1' }, [wait()], DEFAULT_WAITING_TERMS)).toEqual([]);
    expect(waitingInvoiceLines({ id: 'a1' }, [wait({ ended_at: null })], priced)).toEqual([]);
  });

  it('describes periods that pass midnight with both dates', () => {
    expect(formatWaitingPeriod(wait({ started_at: '2026-11-30T22:40:00Z', ended_at: '2026-11-30T23:20:00Z' }))).toBe('2026-11-30 23:40–2026-12-01 00:20');
    expect(formatWaitingPeriod(wait({ ended_at: null }))).toBe('2026-11-30 10:05–pågår');
  });

  it('blocks invoicing while a wait is running', () => {
    expect(waitingIssues([wait()])).toEqual([]);
    expect(waitingIssues([wait(), wait({ id: 'w2', ended_at: null })])).toEqual(['Väntetid pågår']);
  });

  it('formats minutes and live timers', () => {
    expect(formatMinutes(45)).toBe('45 min');
    expect(formatMinutes(60)).toBe('1 h');
    expect(formatMinutes(125)).toBe('2 h 5 min');
    expect(formatElapsed(65_000)).toBe('1:05');
    expect(formatElapsed(3_725_000)).toBe('1:02:05');
    expect(formatElapsed(-1)).toBe('0:00');
  });

  it('validates admin-entered periods', () => {
    const now = Date.parse('2026-11-30T12:00:00Z');
    expect(waitingPeriodError('2026-11-30T09:00:00Z', '2026-11-30T09:30:00Z', now)).toBeNull();
    expect(waitingPeriodError('', '2026-11-30T09:30:00Z', now)).toContain('både');
    expect(waitingPeriodError('2026-11-30T09:30:00Z', '2026-11-30T09:00:00Z', now)).toContain('efter');
    expect(waitingPeriodError('2026-11-28T09:00:00Z', '2026-11-30T09:30:00Z', now)).toContain('24 timmar');
    expect(waitingPeriodError('2026-11-30T11:00:00Z', '2026-11-30T13:00:00Z', now)).toContain('framtiden');
  });

  it('reports finished waiting time per customer, longest total first', () => {
    const rows = waitingByCustomer(
      [
        wait(), // 45 min, kund A (pris 600)
        wait({ id: 'w2', started_at: '2026-11-30T12:00:00Z', ended_at: '2026-11-30T12:20:00Z' }), // 20 min, kund A
        wait({ id: 'w3', assignment_id: 'a2', started_at: '2026-11-30T08:00:00Z', ended_at: '2026-11-30T09:30:00Z' }), // 90 min, kund B utan pris
        wait({ id: 'w4', ended_at: null }), // pågår: räknas inte
        wait({ id: 'w5', assignment_id: 'unknown' }),
      ],
      [{ id: 'a1', customer_id: 'cA' }, { id: 'a2', customer_id: 'cB' }],
      [{ id: 'cA', name: 'Alfa Bygg', waiting_price_per_hour: 600 }, { id: 'cB', name: 'Beta Logistik' }],
    );
    expect(rows).toEqual([
      { customerId: 'cB', customerName: 'Beta Logistik', stops: 1, totalMinutes: 90, averageMinutes: 90, longStops: 1, billableAmount: null },
      { customerId: 'cA', customerName: 'Alfa Bygg', stops: 2, totalMinutes: 65, averageMinutes: 33, longStops: 1, billableAmount: 450 },
    ]);
  });

  it('turns a month key into local month boundaries', () => {
    expect(monthRange('2026-11')).toEqual({ from: '2026-10-31T23:00:00.000Z', to: '2026-11-30T23:00:00.000Z' });
    expect(monthRange('2026-03')).toEqual({ from: '2026-02-28T23:00:00.000Z', to: '2026-03-31T22:00:00.000Z' });
  });
});
