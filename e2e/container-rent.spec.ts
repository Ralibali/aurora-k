import type { Page } from '@playwright/test';
import { test, expect, type DispatchApi } from './dispatch-fixture';

// The fixture's day is 2026-09-08. The real rules are tested in supabase/tests/container-rent.mjs.
const COMPANY = '10000000-0000-4000-8000-000000000001';
const cid = (n: number) => `50000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const rid = (n: number) => `60000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

async function installRent(page: Page, api: DispatchApi) {
  const customer = { ...(api.assignments[0] as unknown as { customer: Record<string, unknown> }).customer, id: api.assignments[0].customer_id, name: 'Nordic Distribution', container_day_price: null, container_free_days: 5, payment_terms_days: 30, pricing_type: 'per_delivery' };
  const box = (n: number, number: string, kind = 'Öppen', volume = 10) => ({ id: cid(n), company_id: COMPANY, number, kind, volume_m3: volume, status: 'on_site', customer_name: '', project_number: '', address: '', note: '', lat: null, lng: null, status_since: '2026-08-01T08:00:00Z', updated_at: '2026-08-01T08:00:00Z', updated_by_name: '', archived_at: null });
  const containers = [box(1, 'C-001'), box(2, 'C-002'), box(3, 'C-003', 'Täckt', 8), box(4, 'C-004')];
  const rental = (n: number, patch: Record<string, unknown>) => ({
    id: rid(n), company_id: COMPANY, container_id: cid(n), customer_id: customer.id, customer_name: 'Nordic Distribution', project_number: '', address: 'Storgatan 12, Linköping',
    started_on: '2026-08-19', ended_on: null as string | null, day_price: null, free_days: null as number | null, billable: true, container: containers[n - 1], charges: [] as Record<string, unknown>[], ...patch,
  });
  const state = {
    rates: [{ kind: 'öppen', volume_m3: 10, day_price: 45 }] as { kind: string; volume_m3: number; day_price: number }[],
    rentals: [
      rental(1, { project_number: 'P-2041' }), // 20 nights, 5 free
      rental(2, { started_on: '2026-07-10', ended_on: '2026-09-03', free_days: 5, charges: [{ id: 'x', from_date: '2026-07-10', to_date: '2026-09-01', invoice_id: 'i' }] }), // 2 nights left
      rental(3, {}), // no price for this kind
      rental(4, { customer_id: null, customer_name: 'Nordik' }),
    ],
    adjusted: [] as Record<string, unknown>[], invoices: [] as Record<string, unknown>[],
  };
  await page.route('**/rest/v1/customers*', route => route.fulfill({ json: [customer] }));
  await page.route('**/rest/v1/containers*', route => route.fulfill({ json: containers }));
  await page.route('**/rest/v1/container_rentals*', route => route.fulfill({ json: state.rentals }));
  await page.route('**/rest/v1/container_rates*', route => {
    if (route.request().method() === 'POST') { state.rates.push(route.request().postDataJSON() as never); return route.fulfill({ status: 201, json: null }); }
    return route.fulfill({ json: state.rates });
  });
  await page.route('**/rest/v1/rpc/adjust_container_rental', route => {
    const body = route.request().postDataJSON() as Record<string, unknown>;
    state.adjusted.push(body);
    const row = state.rentals.find(item => item.id === body.p_rental_id)!;
    Object.assign(row, { customer_id: body.p_customer_id, started_on: body.p_started_on, free_days: body.p_free_days, day_price: body.p_day_price, billable: body.p_billable });
    return route.fulfill({ json: row });
  });
  await page.route('**/rest/v1/rpc/create_invoice_with_lines', route => {
    state.invoices.push(route.request().postDataJSON() as Record<string, unknown>);
    return route.fulfill({ json: { id: 'inv' } });
  });
  await page.route('**/rest/v1/settings*', route => route.fulfill({ json: { id: 's', company_id: COMPANY, company_name: 'Nordic Transport', invoice_mode: 'invoice' } }));
  await page.route('**/rest/v1/rpc/next_invoice_number', route => route.fulfill({ json: 1005 }));
  return state;
}

test('the office checks the rent, fills the gaps and saves it on an invoice', async ({ page, dispatchApi }, testInfo) => {
  const state = await installRent(page, dispatchApi);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/admin/containers/hyra');
  const customer = page.getByRole('region', { name: 'Nordic Distribution' });
  await expect(customer.getByText('2026-08-19 – 2026-09-08: 20 dygn, varav 5 fria').first()).toBeVisible();
  await expect(customer).toContainText('15 × 45 kr = 675 kr');
  await expect(customer).toContainText('2 × 45 kr = 90 kr');
  await expect(customer).toContainText('765 kr exkl. moms');
  await expect(customer.getByText('Pris saknas')).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await customer.scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('hyra-mobil.png') });

  // A price for the kind that had none.
  await page.getByLabel('Dygnspris för Täckt · 8 m³').fill('50');
  await page.getByRole('button', { name: 'Spara pris för Täckt · 8 m³' }).click();
  await expect(customer).toContainText('15 × 50 kr = 750 kr');
  // The customer that the driver misspelt.
  const missing = page.getByRole('region', { name: 'Kund saknas' });
  await expect(missing).toContainText('Nordik');
  await missing.getByRole('button', { name: 'Ändra hyran för C-004' }).click();
  await page.getByLabel('Kund', { exact: true }).selectOption({ label: 'Nordic Distribution' });
  await page.getByRole('dialog').getByRole('button', { name: 'Spara' }).click();
  await expect(missing).toHaveCount(0);
  expect(state.adjusted[0]).toMatchObject({ p_customer_id: dispatchApi.assignments[0].customer_id, p_day_price: null, p_free_days: null, p_billable: true, p_ended_on: null });

  await customer.getByRole('link', { name: 'Gå till fakturan' }).click();
  await expect(page.getByText('2. Fakturarader och villkor')).toBeVisible();
  await page.getByRole('button', { name: 'Förhandsgranska' }).click();
  await expect(page.getByText('Hyra container C-001 2026-08-19–2026-09-08 (20 dygn, varav 5 fria) · Storgatan 12, Linköping, projekt P-2041')).toBeVisible();
  await page.getByRole('button', { name: 'Spara utkast' }).click();
  await expect.poll(() => state.invoices.length).toBe(1);
  // 675 + 90 + 750 + 675
  expect(state.invoices[0]).toMatchObject({ p_assignment_ids: [], p_total_ex_vat: 2190, p_total_inc_vat: 2737.5 });
  const lines = state.invoices[0].p_lines as Record<string, unknown>[];
  expect(lines).toHaveLength(4);
  expect(lines.find(line => line.containerRentalId === rid(2))).toMatchObject({ rentalFrom: '2026-09-01', rentalTo: '2026-09-03', quantity: 2, amount: 90 });
});

test('rent up to an earlier day, and only that rent on the invoice', async ({ page, dispatchApi }) => {
  const state = await installRent(page, dispatchApi);
  await page.goto('/admin/containers/hyra');
  await page.getByLabel('Räkna dygn fram till').fill('2026-09-01');
  const customer = page.getByRole('region', { name: 'Nordic Distribution' });
  await expect(customer).toContainText('8 × 45 kr = 360 kr');
  await expect(customer.getByText('C-002')).toHaveCount(0);
  await page.getByLabel('Räkna dygn fram till').fill('2026-10-01');
  await expect(page.getByRole('alert')).toContainText('i dag eller ett tidigare datum');
  await page.getByLabel('Räkna dygn fram till').fill('2026-09-01');
  await customer.getByRole('link', { name: 'Gå till fakturan' }).click();
  await page.getByRole('button', { name: 'Förhandsgranska' }).click();
  await page.getByRole('button', { name: 'Spara utkast' }).click();
  await expect.poll(() => state.invoices.length).toBe(1);
  expect((state.invoices[0].p_lines as Record<string, unknown>[]).map(line => [line.containerRentalId, line.rentalTo])).toEqual([[rid(1), '2026-09-01']]);
});

test('an invoice started from the invoice page offers the rent', async ({ page, dispatchApi }) => {
  const state = await installRent(page, dispatchApi);
  await page.goto(`/admin/invoices/new?customer=${dispatchApi.assignments[0].customer_id}`);
  await page.getByLabel('Välj hyra för C-002').click();
  await page.getByRole('button', { name: 'Skapa fakturarader' }).click();
  await expect(page.getByText('Kunden har containerhyra som inte är med på fakturan.')).toBeVisible();
  await page.getByRole('button', { name: 'Välj hyra' }).click();
  await page.getByLabel('Välj hyra för C-001').click();
  await page.getByRole('button', { name: 'Skapa fakturarader' }).click();
  await page.getByRole('button', { name: 'Förhandsgranska' }).click();
  await page.getByRole('button', { name: 'Spara utkast' }).click();
  await expect.poll(() => state.invoices.length).toBe(1);
  expect((state.invoices[0].p_lines as unknown[]).length).toBe(2);
});
