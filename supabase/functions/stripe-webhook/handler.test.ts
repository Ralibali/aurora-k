import { beforeEach, describe, expect, it, vi } from 'vitest';
import { handleStripeEvent } from './handler';

const COMPANY_ID = '7f1e2d3c-4b5a-4c6d-8e7f-0123456789ab';
type Result = { data: unknown; error: unknown };

function fakeSupabase(results: Record<string, Result[]>) {
  const calls: unknown[][] = [];
  const from = vi.fn((table: string) => {
    const result = results[table]?.shift() ?? { data: null, error: null };
    const chain: Record<string, unknown> = {};
    for (const name of ['select', 'eq', 'is', 'limit', 'update']) {
      chain[name] = (...args: unknown[]) => { calls.push([table, name, ...args]); return chain; };
    }
    chain.maybeSingle = async () => result;
    chain.single = async () => result;
    return chain;
  });
  return { client: { from }, calls };
}

const checkout = (metadata: Record<string, string>, mode = 'subscription') => ({
  id: 'evt_checkout', created: 200, type: 'checkout.session.completed',
  data: { object: { mode, metadata, customer: 'cus_1', subscription: 'sub_1' } },
});

let stripe: { subscriptions: { list: ReturnType<typeof vi.fn> } };
const context = (supabase: ReturnType<typeof fakeSupabase>) => ({
  stripe, supabase: supabase.client, supabaseUrl: 'https://db.test', serviceRoleKey: 'service', siteUrl: 'https://auroratransport.se',
}) as never;

beforeEach(() => {
  stripe = { subscriptions: { list: vi.fn().mockResolvedValue({ data: [{ id: 'sub_1', status: 'active', created: 150 }], has_more: false }) } };
  vi.stubGlobal('Deno', { env: { get: () => undefined } });
});

describe('stripe webhook on a shared Stripe account', () => {
  it('acknowledges other products’ checkouts without touching the database', async () => {
    const supabase = fakeSupabase({});
    await expect(handleStripeEvent(checkout({ company_id: 'agency-42' }) as never, context(supabase))).resolves.toBeUndefined();
    await expect(handleStripeEvent(checkout({ company_id: COMPANY_ID, app: 'honsgarden' }) as never, context(supabase))).resolves.toBeUndefined();
    await expect(handleStripeEvent(checkout({ company_id: COMPANY_ID }, 'payment') as never, context(supabase))).resolves.toBeUndefined();
    expect(supabase.client.from).not.toHaveBeenCalled();
    expect(stripe.subscriptions.list).not.toHaveBeenCalled();
  });

  it('ignores a well-formed company id that does not belong to Aurora Transport', async () => {
    const supabase = fakeSupabase({ companies: [{ data: null, error: null }] });
    await expect(handleStripeEvent(checkout({ company_id: COMPANY_ID }) as never, context(supabase))).resolves.toBeUndefined();
    expect(stripe.subscriptions.list).not.toHaveBeenCalled();
  });

  it('ignores subscription events for customers that are not Aurora companies', async () => {
    const supabase = fakeSupabase({ companies: [{ data: null, error: null }] });
    const event = { id: 'evt_sub', created: 200, type: 'customer.subscription.updated', data: { object: { customer: 'cus_other' } } };
    await expect(handleStripeEvent(event as never, context(supabase))).resolves.toBeUndefined();
    expect(stripe.subscriptions.list).not.toHaveBeenCalled();
  });

  it('activates the Aurora company after a completed checkout', async () => {
    const company = { id: COMPANY_ID, name: 'Pilot', subscription_status: 'trialing', stripe_customer_id: null, stripe_subscription_id: null, stripe_event_created: 100, stripe_last_event_id: null };
    const supabase = fakeSupabase({
      companies: [{ data: company, error: null }, { data: { id: COMPANY_ID }, error: null }],
      profiles: [{ data: null, error: null }],
    });
    await handleStripeEvent(checkout({ company_id: COMPANY_ID, app: 'aurora-transport' }) as never, context(supabase));
    expect(stripe.subscriptions.list).toHaveBeenCalledWith({ customer: 'cus_1', status: 'all', limit: 100 });
    expect(supabase.calls).toContainEqual(['companies', 'update', expect.objectContaining({
      subscription_status: 'active', stripe_customer_id: 'cus_1', stripe_subscription_id: 'sub_1', stripe_event_created: 200, stripe_last_event_id: 'evt_checkout',
    })]);
  });

  it('ignores a foreign subscription and its untagged invoice on a shared customer', async () => {
    const company = { id: COMPANY_ID, stripe_customer_id: 'cus_1', stripe_subscription_id: 'sub_1', stripe_event_created: 0 };
    const supabase = fakeSupabase({ companies: [{ data: company, error: null }] });
    const object = { id: 'sub_foreign', customer: 'cus_1', metadata: { app: 'other' } };
    stripe.subscriptions.list.mockResolvedValue({ data: [
      { ...object, status: 'active', created: 150 }, { id: 'sub_1', status: 'canceled', created: 100 },
    ], has_more: false });
    await handleStripeEvent({ id: 'evt_other', created: 200, type: 'customer.subscription.updated', data: { object } } as never, context(supabase));
    expect(supabase.client.from).not.toHaveBeenCalled();
    await handleStripeEvent({ id: 'evt_invoice', created: 201, type: 'invoice.paid', data: { object: { customer: 'cus_1', subscription: 'sub_foreign' } } } as never, context(supabase));
    expect(supabase.calls.some(call => call[1] === 'update')).toBe(false);
  });

  it('still fails loudly on a database error so Stripe retries a real Aurora payment', async () => {
    const supabase = fakeSupabase({ companies: [{ data: null, error: new Error('database unavailable') }] });
    await expect(handleStripeEvent(checkout({ company_id: COMPANY_ID }) as never, context(supabase))).rejects.toThrow('database unavailable');
  });
});
