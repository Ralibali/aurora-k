import { currentSubscription, isLiveSubscription, type BillingSubscription } from '../_shared/billing-state.ts';
import {
  APP_METADATA, checkoutTaxAndTerms, taxExclusiveLineItem,
  type CheckoutLineItem, type CheckoutPrice, type CheckoutTaxAndTerms,
} from '../_shared/checkout-tax.ts';

type CheckoutSession = { id: string; subscription?: string | { id: string } | null; mode: string; status: string | null; url?: string | null; created: number; metadata?: Record<string, string> | null };
type CheckoutParams = CheckoutTaxAndTerms & {
  customer: string; line_items: CheckoutLineItem[]; mode: 'subscription';
  metadata: Record<string, string>; subscription_data: { metadata: Record<string, string> }; success_url: string; cancel_url: string;
};
export type CheckoutApi = {
  customers: { create: (params: { name: string; email: string; preferred_locales: string[]; metadata: Record<string, string> }, options: { idempotencyKey: string }) => Promise<{ id: string }> };
  prices: { retrieve: (id: string) => Promise<CheckoutPrice> };
  subscriptions: { list: (params: { customer: string; status: 'all'; limit: number }) => Promise<{ data: BillingSubscription[]; has_more: boolean }> };
  checkout: { sessions: {
    list: (params: { customer: string; limit: number }) => Promise<{ data: CheckoutSession[]; has_more: boolean }>;
    create: (params: CheckoutParams, options: { idempotencyKey: string }) => Promise<{ url: string | null }>;
    expire: (id: string) => Promise<unknown>;
  } };
  invoices: { list: (params: { customer: string; status: 'paid'; limit: number }) => Promise<{ data: unknown[] }> };
  billingPortal: { sessions: { create: (params: { customer: string; return_url: string }) => Promise<{ url: string }> } };
};

type Company = { id: string; name: string; stripe_customer_id: string | null; stripe_subscription_id: string | null };
type Input = {
  stripe: CheckoutApi;
  company: Company;
  email: string;
  userId: string;
  origin: string;
  monthlyPriceId: string;
  setupPriceId?: string;
  saveCustomer: (customerId: string) => Promise<void>;
};

export async function prepareCompanyCheckout(input: Input): Promise<{ url: string; existingSubscription?: boolean }> {
  const { stripe, company, origin } = input;
  let customerId = company.stripe_customer_id;
  if (!customerId) {
    // A stable key prevents concurrent requests from creating separate customers.
    // Stable parameters also allow retry after the company write fails.
    // Name and email appear on receipts and invoices; Checkout adds the billing address.
    const customer = await stripe.customers.create(
      { name: company.name, email: input.email, preferred_locales: ['sv'], metadata: { company_id: company.id, app: APP_METADATA } },
      { idempotencyKey: `aurora-company-customer-v2-${company.id}` },
    );
    customerId = customer.id;
    await input.saveCustomer(customerId);
  }
  const [subscriptionList, sessionList] = await Promise.all([
    stripe.subscriptions.list({ customer: customerId, status: 'all', limit: 100 }),
    stripe.checkout.sessions.list({ customer: customerId, limit: 100 }),
  ]);
  // Fail closed rather than overlooking a live subscription beyond the first page.
  if (subscriptionList.has_more || sessionList.has_more) throw new Error('Kontakta support för att kontrollera företagets befintliga betalning.');
  const subscription = currentSubscription(subscriptionList.data, company.stripe_subscription_id);
  const relevantSessions = sessionList.data.filter(item =>
    item.mode === 'subscription' && item.metadata?.company_id === company.id
      && (!item.metadata.app || item.metadata.app === APP_METADATA));
  const openSessions = relevantSessions.filter(item => item.status === 'open');
  const oldSessions = openSessions.filter(item => !item.metadata?.app);
  // No pre-tax Aurora link may remain payable, including while a subscription is incomplete.
  for (const old of oldSessions) await stripe.checkout.sessions.expire(old.id);
  const openSession = openSessions.find(item => item.metadata?.app === APP_METADATA && item.url);
  if (subscription && isLiveSubscription(subscription)) {
    if (subscription.status === 'incomplete') {
      if (openSession?.url) return { url: openSession.url };
      const taxedSession = relevantSessions.some(item => item.metadata?.app === APP_METADATA &&
        (typeof item.subscription === 'string' ? item.subscription : item.subscription?.id) === subscription.id);
      if (!taxedSession) throw new Error('Den tidigare betalningslänken kan inte användas. Försök igen när Stripe har uppdaterat prenumerationen.');
    }
    const portal = await stripe.billingPortal.sessions.create({ customer: customerId, return_url: `${origin}/admin/settings` });
    return { url: portal.url, existingSubscription: true };
  }
  if (openSession?.url) return { url: openSession.url };

  const paidInvoices = input.setupPriceId ? await stripe.invoices.list({ customer: customerId, status: 'paid', limit: 1 }) : null;
  const priceIds = [input.monthlyPriceId];
  if (input.setupPriceId && !paidInvoices?.data.length) priceIds.unshift(input.setupPriceId);
  const lineItems = await Promise.all(priceIds.map(async id => taxExclusiveLineItem(await stripe.prices.retrieve(id))));
  const latestSession = [...relevantSessions].sort((a, b) => b.created - a.created)[0];
  // Two simultaneous requests see the same predecessor and use the same Stripe
  // key. A later retry sees the open session; expiry yields a new predecessor.
  const session = await stripe.checkout.sessions.create({
    customer: customerId, line_items: lineItems, mode: 'subscription',
    ...checkoutTaxAndTerms(origin),
    metadata: { company_id: company.id, app: APP_METADATA }, subscription_data: { metadata: { company_id: company.id, app: APP_METADATA } },
    success_url: `${origin}/onboarding?checkout=success`, cancel_url: `${origin}/admin/settings?checkout=cancelled`,
  }, { idempotencyKey: `aurora-checkout-v2-${company.id}-${latestSession?.id ?? 'initial'}` });
  if (!session.url) throw new Error('Betalningslänken kunde inte skapas.');
  return { url: session.url };
}
