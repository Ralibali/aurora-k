import { describe, expect, it } from 'vitest';
import { addDays, nightsBetween, parseFreeDays, parsePrice, rentDue, rentInvoiceLine, rentProblem, unbilledPeriod, type Rental } from './rent';

const rental = (patch: Partial<Rental> = {}): Rental => ({
  id: 'r1', container_id: 'c1', customer_id: 'k1', customer_name: 'Bygg AB', project_number: 'P-17', address: 'Storgatan 1',
  started_on: '2026-12-01', ended_on: null, day_price: null, free_days: null, billable: true,
  container: { number: 'C-001', kind: 'Öppen ', volume_m3: 10 }, charges: [], ...patch,
});
const charge = (from_date: string, to_date: string) => ({ id: from_date, from_date, to_date, invoice_id: 'i' });
const rates = [{ kind: 'öppen', volume_m3: 10, day_price: 45 }, { kind: 'öppen', volume_m3: 30, day_price: 90 }];

describe('containerhyra', () => {
  it('counts nights: out Monday, home Friday is four', () => {
    expect(rentDue(rental({ started_on: '2026-12-07', ended_on: '2026-12-11' }), {}, rates, '2026-12-29')).toMatchObject({ nights: 4, billableNights: 4, dayPrice: 45, amount: 180 });
    expect(rentDue(rental({ ended_on: '2026-12-01' }), {}, rates, '2026-12-29')).toMatchObject({ nights: 1, amount: 45 });
    expect(rentDue(rental({ started_on: '2026-12-29' }), {}, rates, '2026-12-29')).toBeNull();
    // Across the change to and from summer time.
    expect([nightsBetween('2026-03-28', '2026-03-30'), nightsBetween('2026-10-24', '2026-10-26'), addDays('2026-12-31', 1)]).toEqual([2, 2, '2027-01-01']);
  });

  it('takes the agreed price first, then the customer, then the price list', () => {
    const customer = { container_day_price: 40, container_free_days: 5 };
    expect(rentDue(rental(), customer, rates, '2026-12-11')).toMatchObject({ nights: 10, freeNights: 5, billableNights: 5, dayPrice: 40, amount: 200 });
    expect(rentDue(rental({ day_price: 0, free_days: 0 }), customer, rates, '2026-12-11')).toMatchObject({ billableNights: 10, dayPrice: 0, amount: 0 });
    const unpriced = rental({ container: { number: 'C', kind: 'Täckt', volume_m3: null } });
    expect(rentProblem(unpriced, rentDue(unpriced, {}, rates, '2026-12-11')!)).toBe('Pris saknas');
    expect(rentProblem(rental({ customer_id: null }), rentDue(rental(), {}, rates, '2026-12-11')!)).toBe('Välj kund');
    expect(rentDue(rental({ billable: false }), {}, rates, '2026-12-11')).toBeNull();
  });

  it('invoices month by month without taking a night twice, and gives free days once', () => {
    const terms = { container_free_days: 5 };
    expect(rentDue(rental({ started_on: '2026-11-28' }), terms, rates, '2026-12-01')).toMatchObject({ nights: 3, freeNights: 3, billableNights: 0 });
    const second = rental({ started_on: '2026-11-10', charges: [charge('2026-11-10', '2026-12-01')] });
    expect(rentDue(second, terms, rates, '2027-01-01')).toMatchObject({ from: '2026-12-01', to: '2027-01-01', nights: 31, freeNights: 0, amount: 1395 });
    expect(rentDue(rental({ charges: [charge('2026-12-01', '2026-12-03')] }), terms, rates, '2026-12-11')).toMatchObject({ nights: 8, freeNights: 3, billableNights: 5 });
    expect(unbilledPeriod(rental({ ended_on: '2026-12-10', charges: [charge('2026-12-01', '2026-12-10')] }), '2026-12-29')).toBeNull();
    // An earlier invoice was deleted: its nights come back.
    expect(unbilledPeriod(rental({ charges: [charge('2026-12-10', '2026-12-20')] }), '2026-12-29')).toEqual({ from: '2026-12-01', to: '2026-12-10' });
  });

  it('stops at the chosen day also for a container that has come home', () => {
    expect(rentDue(rental({ started_on: '2026-11-20', ended_on: '2026-12-10' }), {}, rates, '2026-12-01')).toMatchObject({ to: '2026-12-01', nights: 11 });
    // The month before the container went out has no rent.
    expect(rentDue(rental({ started_on: '2026-12-10', ended_on: '2026-12-15' }), {}, rates, '2026-12-01')).toBeNull();
    expect(rentDue(rental({ started_on: '2026-12-10' }), {}, rates, '2026-12-01')).toBeNull();
  });

  it('writes a line that explains the amount and names the nights', () => {
    const row = rental({ started_on: '2026-12-01', ended_on: '2026-12-11' });
    expect(rentInvoiceLine(row, rentDue(row, { container_free_days: 5 }, rates, '2026-12-29')!)).toMatchObject({
      description: 'Hyra container C-001 2026-12-01–2026-12-11 (10 dygn, varav 5 fria) · Storgatan 1, projekt P-17',
      quantity: 5, unitPrice: 45, amount: 225, vatRate: 25, containerRentalId: 'r1', rentalFrom: '2026-12-01', rentalTo: '2026-12-11',
    });
  });

  it('reads Swedish numbers', () => {
    expect([parsePrice('45,50'), parsePrice(''), parsePrice('-1'), parsePrice('fyrtio')]).toEqual([45.5, null, undefined, undefined]);
    expect([parseFreeDays('14'), parseFreeDays(''), parseFreeDays('1,5'), parseFreeDays('400')]).toEqual([14, null, undefined, undefined]);
  });
});
