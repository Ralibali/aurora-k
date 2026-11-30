import type { PersistedInvoiceLine } from '@/lib/invoice-lines';
import { parseSwedishNumber } from '@/features/shipment/shipment';

// Waiting time (väntetid) recorded per stop, see drizzle migration 0003.

export type WaitingStopKind = 'pickup' | 'delivery' | 'other';
export type WaitingReason = 'queue' | 'goods_not_ready' | 'recipient_absent' | 'slow_handling' | 'documents' | 'other';

export type WaitingTime = {
  id: string;
  company_id: string;
  assignment_id: string;
  recorded_by: string;
  stop_kind: WaitingStopKind;
  reason: WaitingReason;
  note: string;
  started_at: string;
  ended_at: string | null;
  billable: boolean;
  adjusted_by: string | null;
  adjusted_at: string | null;
  adjustment_note: string | null;
  created_at: string;
};

/** Customer terms. A null price means waiting is recorded but never invoiced. */
export type WaitingTerms = { pricePerHour: number | null; freeMinutes: number; incrementMinutes: number };

export const DEFAULT_WAITING_TERMS: WaitingTerms = { pricePerHour: null, freeMinutes: 15, incrementMinutes: 15 };

export const stopKindLabels: Record<WaitingStopKind, string> = {
  pickup: 'Hämtning',
  delivery: 'Leverans',
  other: 'Annat stopp',
};

// Keep in sync with public.waiting_time_label().
export const reasonLabels: Record<WaitingReason, string> = {
  queue: 'Kö eller upptagen lastplats',
  goods_not_ready: 'Godset var inte klart',
  recipient_absent: 'Mottagaren var inte på plats',
  slow_handling: 'Långsam lastning eller lossning',
  documents: 'Väntan på dokument',
  other: 'Annan orsak',
};

export const stopKinds = Object.keys(stopKindLabels) as WaitingStopKind[];
export const waitingReasons = Object.keys(reasonLabels) as WaitingReason[];

const finiteNumber = (value: unknown) => {
  if (value === null || value === undefined || value === '') return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

/** Reads the optional customer columns; rows from before the migration get the defaults. */
export function waitingTermsFromCustomer(customer: unknown): WaitingTerms {
  const row = (customer && typeof customer === 'object' ? customer : {}) as Record<string, unknown>;
  const price = finiteNumber(row.waiting_price_per_hour);
  const free = finiteNumber(row.waiting_free_minutes);
  const increment = finiteNumber(row.waiting_billing_increment_minutes);
  return {
    pricePerHour: price !== null && price >= 0 ? price : null,
    freeMinutes: free !== null && free >= 0 ? Math.round(free) : DEFAULT_WAITING_TERMS.freeMinutes,
    incrementMinutes: increment !== null && increment >= 1 ? Math.round(increment) : DEFAULT_WAITING_TERMS.incrementMinutes,
  };
}

/** Whole minutes waited. A running wait is measured until `now`. */
export function waitingDurationMinutes(wait: Pick<WaitingTime, 'started_at' | 'ended_at'>, now = Date.now()) {
  const end = wait.ended_at ? Date.parse(wait.ended_at) : now;
  const start = Date.parse(wait.started_at);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 0;
  return Math.floor((end - start) / 60000);
}

/** Free minutes are deducted per stop; the remainder is charged per started increment. */
export function billableWaitingMinutes(durationMinutes: number, terms: Pick<WaitingTerms, 'freeMinutes' | 'incrementMinutes'>) {
  if (!Number.isFinite(durationMinutes) || durationMinutes <= terms.freeMinutes) return 0;
  const increment = Math.max(1, terms.incrementMinutes);
  return Math.ceil((durationMinutes - terms.freeMinutes) / increment) * increment;
}

export type WaitingCharge = {
  durationMinutes: number;
  billableMinutes: number;
  hours: number;
  amount: number | null;
  running: boolean;
};

export function waitingCharge(wait: WaitingTime, terms: WaitingTerms, now = Date.now()): WaitingCharge {
  const durationMinutes = waitingDurationMinutes(wait, now);
  const running = !wait.ended_at;
  const billableMinutes = wait.billable && !running ? billableWaitingMinutes(durationMinutes, terms) : 0;
  const hours = Math.round((billableMinutes / 60) * 100) / 100;
  const amount = terms.pricePerHour === null ? null : Math.round(hours * terms.pricePerHour * 100) / 100;
  return { durationMinutes, billableMinutes, hours, amount, running };
}

export function summarizeWaiting(waits: WaitingTime[], terms: WaitingTerms, now = Date.now()) {
  return waits.reduce((sum, wait) => {
    const charge = waitingCharge(wait, terms, now);
    return {
      count: sum.count + 1,
      totalMinutes: sum.totalMinutes + charge.durationMinutes,
      billableMinutes: sum.billableMinutes + charge.billableMinutes,
      amount: sum.amount + (charge.amount ?? 0),
      running: sum.running || charge.running,
    };
  }, { count: 0, totalMinutes: 0, billableMinutes: 0, amount: 0, running: false });
}

export function formatMinutes(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

/** Live timer text: m:ss under an hour, otherwise h:mm:ss. */
export function formatElapsed(milliseconds: number) {
  const total = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const pad = (value: number) => String(value).padStart(2, '0');
  return hours ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
}

const stockholmTime = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', hour: '2-digit', minute: '2-digit' });
const stockholmDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit' });

export function formatWaitingPeriod(wait: Pick<WaitingTime, 'started_at' | 'ended_at'>) {
  const start = new Date(wait.started_at);
  const end = wait.ended_at ? new Date(wait.ended_at) : null;
  const sameDay = end && stockholmDate.format(start) === stockholmDate.format(end);
  const endText = end ? (sameDay ? stockholmTime.format(end) : `${stockholmDate.format(end)} ${stockholmTime.format(end)}`) : 'pågår';
  return `${stockholmDate.format(start)} ${stockholmTime.format(start)}–${endText}`;
}

/**
 * One invoice line per billable, finished wait. Customers without a waiting
 * price get no lines: their waiting time stays informational.
 */
export function waitingInvoiceLines(
  assignment: { id: string; driver?: { full_name: string } | null },
  waits: WaitingTime[],
  terms: WaitingTerms,
): PersistedInvoiceLine[] {
  if (terms.pricePerHour === null) return [];
  return waits
    .filter(wait => wait.assignment_id === assignment.id)
    .sort((a, b) => Date.parse(a.started_at) - Date.parse(b.started_at))
    .flatMap(wait => {
      const charge = waitingCharge(wait, terms);
      if (charge.running || charge.billableMinutes <= 0 || charge.hours <= 0) return [];
      const free = Math.min(terms.freeMinutes, charge.durationMinutes);
      const freeText = free > 0 ? `, varav ${free} min fritt` : '';
      return [{
        id: `waiting-${wait.id}`,
        description: `Väntetid ${stopKindLabels[wait.stop_kind].toLowerCase()} ${formatWaitingPeriod(wait)} (${charge.durationMinutes} min${freeText})`,
        quantity: charge.hours,
        unit: 'h',
        unitPrice: terms.pricePerHour as number,
        vatRate: 25,
        amount: Math.round(charge.hours * (terms.pricePerHour as number) * 100) / 100,
        date: wait.started_at,
        driver: assignment.driver?.full_name ?? '',
        assignmentId: assignment.id,
        articleId: null,
        source: 'assignment' as const,
      }];
    });
}

/** Problems that must be solved before the assignment can be invoiced. */
export function waitingIssues(waits: WaitingTime[]) {
  return waits.some(wait => !wait.ended_at) ? ['Väntetid pågår'] : [];
}

/** ISO timestamp to the browser-local value of a datetime-local input. */
export function toLocalInput(iso: string | null | undefined) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Validates admin-entered times from datetime-local inputs. */
export function waitingPeriodError(startedAt: string, endedAt: string, now = Date.now()) {
  const start = Date.parse(startedAt);
  const end = Date.parse(endedAt);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 'Ange både start- och sluttid.';
  if (end <= start) return 'Sluttiden måste vara efter starttiden.';
  if (end - start > 24 * 3600000) return 'En väntetid får vara högst 24 timmar.';
  if (end > now + 5 * 60000) return 'Sluttiden får inte ligga i framtiden.';
  return null;
}

/** Parses the customer terms form. An empty price means waiting is not invoiced. */
export function parseWaitingTerms(price: string, free: string, increment: string) {
  const priceValue = parseSwedishNumber(price);
  if (priceValue !== null && (Number.isNaN(priceValue) || priceValue > 100000)) return { error: 'Ange ett timpris mellan 0 och 100 000 kr, eller lämna fältet tomt.' } as const;
  const freeValue = parseSwedishNumber(free);
  if (freeValue === null || Number.isNaN(freeValue) || !Number.isInteger(freeValue) || freeValue > 600) return { error: 'Fri väntetid anges i hela minuter, 0–600.' } as const;
  const incrementValue = parseSwedishNumber(increment);
  if (incrementValue === null || Number.isNaN(incrementValue) || !Number.isInteger(incrementValue) || incrementValue < 1 || incrementValue > 60) {
    return { error: 'Debiteringsintervallet anges i hela minuter, 1–60.' } as const;
  }
  return {
    error: null,
    value: {
      waiting_price_per_hour: priceValue === null ? null : Math.round(priceValue * 100) / 100,
      waiting_free_minutes: freeValue,
      waiting_billing_increment_minutes: incrementValue,
    },
  } as const;
}

export type CustomerWaitingRow = {
  customerId: string;
  customerName: string;
  stops: number;
  totalMinutes: number;
  averageMinutes: number;
  longStops: number;
  billableAmount: number | null;
};

/**
 * Finished waits per customer for a period, longest total first. Long stops
 * (over 30 minutes) are the usual starting point for a conversation with the customer.
 */
export function waitingByCustomer(
  waits: WaitingTime[],
  assignments: { id: string; customer_id: string | null }[],
  customers: ({ id: string; name: string } & Record<string, unknown>)[],
): CustomerWaitingRow[] {
  const customerOf = new Map(assignments.map(item => [item.id, item.customer_id]));
  const rows = new Map<string, CustomerWaitingRow>();
  for (const wait of waits) {
    if (!wait.ended_at) continue;
    const customerId = customerOf.get(wait.assignment_id);
    const customer = customers.find(item => item.id === customerId);
    if (!customerId || !customer) continue;
    const terms = waitingTermsFromCustomer(customer);
    const charge = waitingCharge(wait, terms);
    const row = rows.get(customerId) ?? { customerId, customerName: customer.name, stops: 0, totalMinutes: 0, averageMinutes: 0, longStops: 0, billableAmount: terms.pricePerHour === null ? null : 0 };
    row.stops += 1;
    row.totalMinutes += charge.durationMinutes;
    if (charge.durationMinutes > 30) row.longStops += 1;
    if (row.billableAmount !== null) row.billableAmount = Math.round((row.billableAmount + (charge.amount ?? 0)) * 100) / 100;
    rows.set(customerId, row);
  }
  return [...rows.values()]
    .map(row => ({ ...row, averageMinutes: Math.round(row.totalMinutes / row.stops) }))
    .sort((a, b) => b.totalMinutes - a.totalMinutes || a.customerName.localeCompare(b.customerName, 'sv'));
}

/** Local month boundaries as ISO timestamps for a YYYY-MM key. */
export function monthRange(month: string) {
  const [year, monthNumber] = month.split('-').map(Number);
  return { from: new Date(year, monthNumber - 1, 1).toISOString(), to: new Date(year, monthNumber, 1).toISOString() };
}
