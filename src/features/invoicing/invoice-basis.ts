import { useQuery } from '@tanstack/react-query';
import type { Tables } from '@/integrations/supabase/types';
import { assignmentInvoicePricing, invoiceReadiness, type InvoiceBasisAssignment } from '@/lib/invoice-readiness';
import { invoiceLineTotals } from '@/lib/invoice-lines';
import { shipmentFromRow } from '@/features/shipment/shipment';
import { loadWaitingTimes } from '@/features/waiting-time/use-waiting-times';
import { summarizeWaiting, waitingIssues, waitingTermsFromCustomer, type WaitingTime } from '@/features/waiting-time/waiting-time';
import { assignmentInvoiceLines, invoiceLinesError } from './invoice-preparation';
import { loadAssignmentArticles } from './load-assignment-articles';

type Article = Pick<Tables<'assignment_articles'>, 'id' | 'article_id' | 'name' | 'quantity' | 'unit' | 'unit_price' | 'vat_rate'>;
type BasisAssignment = InvoiceBasisAssignment & { id: string; title: string; driver?: { full_name: string } | null };

// Price issues that disappear when the driver's extras carry the whole job.
const BASE_PRICE_ISSUES = new Set(['Prismodell saknas', 'Pris per leverans saknas', 'Timpris saknas', 'Giltig start- och sluttid saknas']);

/**
 * Invoice basis for one completed assignment, built with the same line logic as
 * the invoice: base price, driver extras and billable waiting time.
 */
export function basisSummary(
  assignment: BasisAssignment,
  extras: { articles: Article[]; waits: WaitingTime[] } | null,
  openDeviations: number,
  deviationsAvailable: boolean,
) {
  const readiness = invoiceReadiness(assignment, openDeviations, deviationsAvailable);
  if (!extras) {
    return { ...readiness, extrasAmount: 0, waitingMinutes: 0, issues: [...readiness.issues, 'Tillägg och väntetid kontrolleras'], ready: false };
  }
  const pricing = assignmentInvoicePricing(assignment);
  const articlesCarryJob = extras.articles.length > 0 && pricing.unitPrice === null;
  const issues = readiness.issues.filter(issue => !(articlesCarryJob && BASE_PRICE_ISSUES.has(issue)));
  issues.push(...waitingIssues(extras.waits));
  const finished = extras.waits.filter(wait => wait.ended_at);
  const lines = assignmentInvoiceLines(
    { ...assignment, customer_reference: shipmentFromRow(assignment).customer_reference },
    assignment.customer, extras.articles, new Map(), finished,
  );
  // Waiting lines display rounded amounts. The invoice rounds the subtotal once.
  const total = Math.round(invoiceLineTotals(lines).totalExVat * 100) / 100;
  const baseAmount = lines.find(line => line.id === `assignment-${assignment.id}`)?.amount ?? 0;
  // Only invoice preparation has current customer and catalogue prices.
  // Never present a stored fallback as authoritative for a linked article.
  const unverifiedPrice = extras.articles.some(article => article.article_id != null);
  const knownBase = readiness.amount !== null || articlesCarryJob;
  const validTotal = Number.isSafeInteger(Math.round(total * 100)) && total >= 0;
  const amount = knownBase && !unverifiedPrice && validTotal ? total : null;
  if (unverifiedPrice) issues.push('Kontrollera aktuellt artikelpris för kunden.');
  if (knownBase) {
    const lineIssue = invoiceLinesError(lines, lines, [assignment.id], false);
    if (lineIssue) issues.push(lineIssue);
    else if (!validTotal || total === 0) issues.push('Kontrollera fakturabeloppet.');
  }
  const waiting = summarizeWaiting(extras.waits, waitingTermsFromCustomer(assignment.customer));
  return {
    hours: readiness.hours,
    amount,
    extrasAmount: amount === null ? 0 : Math.round((total - baseAmount) * 100) / 100,
    waitingMinutes: waiting.totalMinutes,
    issues,
    ready: assignment.invoiced === false && amount !== null && amount > 0 && issues.length === 0,
  };
}

/** Driver extras and waiting time for the given assignments, grouped per assignment. */
export function useInvoiceExtras(assignmentIds: string[]) {
  const ids = [...new Set(assignmentIds)].sort();
  return useQuery({
    queryKey: ['invoice-extras', ids.join(',')],
    enabled: ids.length > 0,
    staleTime: 30_000,
    queryFn: async () => {
      const [articles, waits] = await Promise.all([loadAssignmentArticles(ids), loadWaitingTimes(ids)]);
      const byAssignment = new Map<string, { articles: Article[]; waits: WaitingTime[] }>(ids.map(id => [id, { articles: [], waits: [] }]));
      for (const article of articles) byAssignment.get(article.assignment_id)?.articles.push(article);
      for (const wait of waits) byAssignment.get(wait.assignment_id)?.waits.push(wait);
      return byAssignment;
    },
  });
}

/** Sum only known amounts. A review item is never part of the ready amount. */
export function invoiceBasisStats<T extends { invoiced: boolean; customer_id: string | null }>(
  completed: T[],
  readiness: (assignment: T) => { ready: boolean; amount: number | null },
) {
  const customers = new Set<string>();
  let readyCount = 0, readyAmount = 0, invoicedCount = 0;
  let reviewCount = 0, reviewAmount = 0, missingAmountCount = 0;
  for (const assignment of completed) {
    if (assignment.invoiced) {
      invoicedCount++;
      continue;
    }
    const { ready, amount } = readiness(assignment);
    if (ready) {
      readyCount++;
      readyAmount += amount ?? 0;
      if (assignment.customer_id) customers.add(assignment.customer_id);
    } else {
      reviewCount++;
      if (amount === null) missingAmountCount++;
      else reviewAmount += amount;
    }
  }
  return { readyCount, readyAmount, invoicedCount, reviewCount, reviewAmount, missingAmountCount, customerCount: customers.size };
}
