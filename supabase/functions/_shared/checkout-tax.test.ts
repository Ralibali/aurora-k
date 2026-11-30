import { describe, expect, it } from 'vitest';
import { checkoutTaxAndTerms, taxExclusiveLineItem, type CheckoutPrice } from './checkout-tax';

const monthly: CheckoutPrice = {
  id: 'price_monthly', currency: 'sek', unit_amount: 44900, product: { id: 'prod_monthly' },
  recurring: { interval: 'month', interval_count: 1 }, tax_behavior: 'unspecified',
};

describe('shared checkout tax settings', () => {
  it('adds VAT, collects invoice details and links the terms on the payment page', () => {
    const settings = checkoutTaxAndTerms('https://auroratransport.se');
    expect(settings).toMatchObject({
      automatic_tax: { enabled: true },
      billing_address_collection: 'required',
      customer_update: { address: 'auto', name: 'auto' },
      tax_id_collection: { enabled: true },
      locale: 'sv',
    });
    expect(settings.custom_text.submit.message).toContain('https://auroratransport.se/villkor');
  });

  it('keeps tagged exclusive prices and converts untagged ones without changing the amount', () => {
    expect(taxExclusiveLineItem({ ...monthly, tax_behavior: 'exclusive' })).toEqual({ price: 'price_monthly', quantity: 1 });
    expect(taxExclusiveLineItem(monthly)).toEqual({
      price_data: {
        currency: 'sek', product: 'prod_monthly', unit_amount: 44900, tax_behavior: 'exclusive',
        recurring: { interval: 'month', interval_count: 1 },
      },
      quantity: 1,
    });
  });

  it('refuses prices that would charge the wrong amount', () => {
    expect(() => taxExclusiveLineItem({ ...monthly, tax_behavior: 'inclusive' })).toThrow('inklusive moms');
    expect(() => taxExclusiveLineItem({ ...monthly, unit_amount: null })).toThrow('saknar belopp');
  });
});
