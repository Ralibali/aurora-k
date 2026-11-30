// Shared Stripe Checkout settings for every path that sells an Aurora Transport
// subscription (self-service checkout and the platform admin onboarding link).

export const APP_METADATA = 'aurora-transport';

type Recurring = { interval: 'day' | 'week' | 'month' | 'year'; interval_count: number };

export type CheckoutPrice = {
  id: string; currency: string; unit_amount: number | null; product: string | { id: string };
  recurring: Recurring | null; tax_behavior: 'exclusive' | 'inclusive' | 'unspecified' | null;
};

export type CheckoutLineItem =
  | { price: string; quantity: number }
  | { price_data: { currency: string; product: string; unit_amount: number; tax_behavior: 'exclusive'; recurring?: Recurring }; quantity: number };

export type CheckoutTaxAndTerms = {
  automatic_tax: { enabled: true };
  billing_address_collection: 'required';
  customer_update: { address: 'auto'; name: 'auto' };
  tax_id_collection: { enabled: true };
  locale: 'sv';
  custom_text: { submit: { message: string } };
};

/**
 * Published prices are excluding VAT: Stripe Tax adds Swedish VAT (or reverse
 * charge for valid EU VAT numbers), and the invoice gets the buyer's name,
 * address and VAT number. Paying also accepts the terms and the DPA.
 */
export function checkoutTaxAndTerms(origin: string): CheckoutTaxAndTerms {
  return {
    automatic_tax: { enabled: true },
    billing_address_collection: 'required',
    customer_update: { address: 'auto', name: 'auto' },
    tax_id_collection: { enabled: true },
    locale: 'sv',
    custom_text: { submit: { message: `Genom att betala godkänner företaget Aurora Transports allmänna villkor och personuppgiftsbiträdesavtal: ${origin}/villkor. Ingen bindningstid.` } },
  };
}

/**
 * A Stripe price without a tax behaviour would be treated as VAT-inclusive for
 * SEK, so it is sent as an equivalent exclusive inline price instead. An
 * inclusive price is a configuration error.
 */
export function taxExclusiveLineItem(price: CheckoutPrice): CheckoutLineItem {
  if (price.tax_behavior === 'exclusive') return { price: price.id, quantity: 1 };
  if (price.tax_behavior === 'inclusive') throw new Error('Priset i Stripe är inklusive moms men ska vara exklusive moms. Kontakta support.');
  if (price.unit_amount === null) throw new Error('Priset i Stripe saknar belopp. Kontakta support.');
  const product = typeof price.product === 'string' ? price.product : price.product.id;
  return {
    price_data: {
      currency: price.currency, product, unit_amount: price.unit_amount, tax_behavior: 'exclusive',
      ...(price.recurring ? { recurring: { interval: price.recurring.interval, interval_count: price.recurring.interval_count } } : {}),
    },
    quantity: 1,
  };
}
