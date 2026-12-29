import type { PersistedInvoiceLine } from '@/lib/invoice-lines';
import { parseSwedishNumber } from '@/features/shipment/shipment';

export type RentCharge = { id: string; from_date: string; to_date: string; invoice_id: string };
export type RentContainer = { number: string; kind: string; volume_m3: number | null };
export type Rental = {
  id: string; container_id: string; customer_id: string | null; customer_name: string; project_number: string; address: string;
  started_on: string; ended_on: string | null; day_price: number | null; free_days: number | null; billable: boolean;
  container: RentContainer | null; charges: RentCharge[];
};
export type Rate = { kind: string; volume_m3: number; day_price: number };
export type RentTerms = { dayPrice: number | null; freeDays: number };

/** Dates are Swedish calendar days, YYYY-MM-DD. Counting in UTC keeps summer time out of it. */
export const addDays = (day: string, count: number) => new Date(Date.parse(day) + count * 86_400_000).toISOString().slice(0, 10);
export const nightsBetween = (from: string, to: string) => Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000));
const later = (a: string, b: string) => a > b ? a : b;
const earlier = (a: string, b: string) => a < b ? a : b;
const round = (value: number) => Math.round(value * 100) / 100;

export const rateKey = (c: { kind: string; volume_m3: number | null }) => `${c.kind.trim().toLowerCase()}|${Number(c.volume_m3 ?? 0)}`;

export function customerRentTerms(customer: unknown): RentTerms {
  const row = (customer && typeof customer === 'object' ? customer : {}) as Record<string, unknown>;
  const price = row.container_day_price;
  return { dayPrice: price === null || price === undefined ? null : Number(price), freeDays: Number(row.container_free_days ?? 0) };
}

/** An agreed price on the rental goes first, then the customer's price, then the price list. */
export function rentalTerms(rental: Rental, customer: unknown, rates: Rate[]): RentTerms {
  const terms = customerRentTerms(customer);
  const listed = rental.container && rates.find(rate => rateKey(rate) === rateKey(rental.container!));
  return {
    dayPrice: rental.day_price !== null ? Number(rental.day_price) : terms.dayPrice ?? (listed ? Number(listed.day_price) : null),
    freeDays: rental.free_days ?? terms.freeDays,
  };
}

/** The first nights without an invoice, up to `until`. A rental that ended the same day is one night. */
export function unbilledPeriod(rental: Rental, until: string): { from: string; to: string } | null {
  if (until < rental.started_on) return null;
  const end = rental.ended_on === rental.started_on ? addDays(rental.started_on, 1) : rental.ended_on ? earlier(rental.ended_on, until) : until;
  let from = rental.started_on;
  let to = end;
  for (const charge of [...rental.charges].sort((a, b) => a.from_date.localeCompare(b.from_date))) {
    if (charge.from_date > from) { to = earlier(to, charge.from_date); break; }
    from = later(from, charge.to_date);
  }
  return to > from ? { from, to } : null;
}

export type RentDue = { from: string; to: string; nights: number; freeNights: number; billableNights: number; dayPrice: number | null; amount: number | null };

export function rentDue(rental: Rental, customer: unknown, rates: Rate[], until: string): RentDue | null {
  const period = rental.billable ? unbilledPeriod(rental, until) : null;
  if (!period) return null;
  const { dayPrice, freeDays } = rentalTerms(rental, customer, rates);
  const nights = nightsBetween(period.from, period.to);
  const freeUntil = addDays(rental.started_on, freeDays);
  const freeNights = Math.min(nights, nightsBetween(period.from, freeUntil));
  const billableNights = nights - freeNights;
  return { ...period, nights, freeNights, billableNights, dayPrice, amount: dayPrice === null ? null : round(billableNights * dayPrice) };
}

/** What stops the rent from being invoiced, in words the office can act on. */
export function rentProblem(rental: Rental, due: RentDue): string | null {
  if (!rental.customer_id) return 'Välj kund';
  if (due.dayPrice === null) return 'Pris saknas';
  return null;
}

export const nightsText = (count: number) => `${count} dygn`;

export function rentInvoiceLine(rental: Rental, due: RentDue): PersistedInvoiceLine {
  const free = due.freeNights ? `, varav ${due.freeNights} fria` : '';
  const place = [rental.address, rental.project_number && `projekt ${rental.project_number}`].filter(Boolean).join(', ');
  return {
    id: `container-rent-${rental.id}-${due.from}`,
    // The last night is the one before the day the rent stops.
    description: `Hyra container ${rental.container?.number ?? ''} ${due.from}–${due.to} (${nightsText(due.nights)}${free})${place ? ` · ${place}` : ''}`,
    quantity: due.billableNights, unit: 'dygn', unitPrice: due.dayPrice ?? 0, vatRate: 25,
    amount: round(due.billableNights * (due.dayPrice ?? 0)), date: due.from, driver: null, assignmentId: null, articleId: null, source: 'manual',
    containerRentalId: rental.id, rentalFrom: due.from, rentalTo: due.to,
  };
}

/** Returns undefined when the text is not a price. Empty means no price of its own. */
export function parsePrice(text: string): number | null | undefined {
  const value = parseSwedishNumber(text);
  if (value === null) return null;
  return Number.isNaN(value) || value > 100_000 ? undefined : round(value);
}
export function parseFreeDays(text: string): number | null | undefined {
  const value = parseSwedishNumber(text);
  if (value === null) return null;
  return Number.isInteger(value) && value <= 365 ? value : undefined;
}
export const priceText = (value: number | null) => value === null ? '' : String(value).replace('.', ',');
export const money = (value: number) => `${value.toLocaleString('sv-SE', { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 })} kr`;
