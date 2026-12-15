import { describe, expect, it } from 'vitest';
import { parseTransportCsv, parseTransportOrder } from '@/lib/order-parser';

describe('parseTransportOrder', () => {
  it('reads labelled Swedish transport orders', () => {
    const order = parseTransportOrder(`
Uppdrag: Expressleverans
Kund: Byggpartner AB
Hämtning: Industrigatan 12, Linköping
Leverans: Storgatan 4, Norrköping
Datum: 2026-07-02 09:30
Telefon: 070-123 45 67
Gods: 4 pallar, ring före ankomst
`);

    expect(order).toMatchObject({
      title: 'Expressleverans',
      customerName: 'Byggpartner AB',
      pickupAddress: 'Industrigatan 12, Linköping',
      deliveryAddress: 'Storgatan 4, Norrköping',
      scheduledStart: '2026-07-02T09:30',
      contactPhone: '070-123 45 67',
    });
    expect(order.confidence).toBe(100);
  });

  it('infers addresses and service type from free text', () => {
    const order = parseTransportOrder(`Budbil behövs imorgon
Hämta på Tornbyvägen 3 Linköping
Lämna på Hospitalsgatan 8 Norrköping
Ring 073-555 44 33`);

    expect(order.serviceType).toBe('Budbil');
    expect(order.pickupAddress).toContain('Tornbyvägen 3');
    expect(order.deliveryAddress).toContain('Hospitalsgatan 8');
    expect(order.contactPhone).toContain('073-555');
  });

  it('imports semicolon separated CSV', () => {
    const orders = parseTransportCsv('uppdrag;kund;hämtning;leverans;datum\nBud;Kund AB;A-gatan 1;B-gatan 2;2026-07-03 08:00');
    expect(orders).toHaveLength(1);
    expect(orders[0].customerName).toBe('Kund AB');
    expect(orders[0].scheduledStart).toBe('2026-07-03T08:00');
  });
});

describe('order text in Swedish', () => {
  it('keeps schedule text out of both addresses in a free-text assignment', () => {
    const order = parseTransportOrder('Hämta 2 pallar hos Byggmax Linköping den 3 december 2026 kl 09:30 och kör till Motala. Ring kunden.');
    expect(order).toMatchObject({
      pickupAddress: 'Byggmax Linköping', deliveryAddress: 'Motala', scheduledStart: '2026-12-03T09:30',
    });
    expect(order.instructions).toContain('den 3 december 2026 kl 09:30');
  });

  it('supports separate date and time labels and a Swedish clock with a dot', () => {
    expect(parseTransportOrder('Datum: 3:e december 2026\nTid: kl. 9.30').scheduledStart).toBe('2026-12-03T09:30');
  });

  it.each([
    ['2027-01-15T10:15', '2027-01-15T10:15'],
    ['den 7 juli 2026 kl. 8', '2026-07-07T08:00'],
    ['3/12/2026 kl 09:30', '2026-12-03T09:30'],
    ['29 februari 2028 kl 23.59', '2028-02-29T23:59'],
    ['31 februari 2026 kl 09:30', ''],
    ['den 3 december 202609 kl 09:30', ''],
    ['202609-12-03 09:30', ''],
    ['3 december 2026 kl 25:00', ''],
    ['kl 09:30', ''],
  ])('reads "%s" without inventing a date on failure', (schedule, expected) => {
    const order = parseTransportOrder('Kör från Linköping till Motala ' + schedule);
    expect(order.scheduledStart).toBe(expected);
    expect(order.deliveryAddress).toBe('Motala');
  });
});
