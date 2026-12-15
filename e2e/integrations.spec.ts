import { test, expect, drivers, FIXED_NOW } from './dispatch-fixture';

test('one admin action after a legacy conflict creates only the missing days once', async ({ page }) => {
  const driver = drivers[0];
  const customer = { id: '40000000-0000-4000-8000-000000000001', company_id: driver.company_id };
  const series = {
    id: '60000000-0000-4000-8000-000000000001', company_id: driver.company_id, title: 'Morgontur',
    customer_id: customer.id, assigned_driver_id: driver.id, vehicle_id: null, address: 'Testgatan 1',
    frequency: 'daily', scheduled_time: '10:30:00', duration_minutes: 45, active: true,
    start_date: '2026-09-08', end_date: '2026-09-10', priority: 'normal', updated_at: FIXED_NOW,
  };
  const saved = ['2026-09-09'];
  let writes = 0;
  await page.route('**/rest/v1/recurring_assignment_series*', route => {
    const url = new URL(route.request().url());
    const joined = url.searchParams.has('updated_at');
    expect(url.searchParams.get('company_id')).toBe('eq.' + driver.company_id);
    return route.fulfill({ json: joined ? [{ ...series, driver, customer, vehicle: null }] : [series] });
  });
  await page.route('**/functions/v1/generate-recurring-assignments', route => route.fulfill({
    status: 500, json: { error: 'there is no unique or exclusion constraint matching the ON CONFLICT specification' },
  }));
  await page.route('**/rest/v1/assignments?*', route => {
    const req = route.request();
    if (req.method() === 'GET' && new URL(req.url()).searchParams.has('series_id')) {
      return route.fulfill({ json: saved.map(series_date => ({ series_date })) });
    }
    if (req.method() !== 'POST') return route.fallback();
    writes++;
    const rows = req.postDataJSON();
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ company_id: driver.company_id, series_id: series.id, scheduled_start: '2026-09-08T08:30:00.000Z' });
    saved.push(rows[0].series_date, rows[1].series_date);
    return route.fulfill({ status: 201, json: [{ id: 'a' }, { id: 'b' }] });
  });
  await page.goto('/admin/recurring-series');
  const create = page.getByRole('button', { name: 'Generera nu: Morgontur' });
  await create.click();
  const manual = page.getByRole('button', { name: /Skapa manuellt/ });
  await expect(manual).toBeVisible();
  expect(writes).toBe(0);
  await manual.click();
  await expect(page.getByText(/2 uppdrag skapades manuellt/)).toBeVisible();
  await create.click();
  await manual.click();
  await expect(page.getByText(/Alla uppdrag för serien finns redan/)).toBeVisible();
  expect(writes).toBe(1);
  expect(saved.sort()).toEqual(['2026-09-08', '2026-09-09', '2026-09-10']);
});

test('integration settings report missing setup on desktop and mobile', async ({ page }) => {
  await page.route('**/functions/v1/maps-config', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ configured: false }) }));
  await page.route('**/functions/v1/fortnox', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ configured: false, organizationValid: false, company: { name: 'Testbolag', organizationNumber: '5591234567' }, connection: null }) }));
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto('/admin/settings?section=integrations');
  await expect(page.getByRole('button', { name: 'Anslut Fortnox', exact: true })).toBeDisabled();
  await expect(page.getByText('Väntar på konfiguration', { exact: true })).toBeVisible();
  await expect(page.getByText('Grundkarta och navigeringslänkar tillgängliga', { exact: true })).toBeVisible();
  await page.screenshot({ path: '../outputs/fortnox-settings-desktop.png' });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('button', { name: 'Anslut Fortnox', exact: true })).toBeDisabled();
  // The disabled button is rendered in both layouts. Wait for the mobile
  // navigation to replace the desktop tabs before measuring the document.
  await expect(page.getByRole('button', { name: 'Anslutningar', exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.locator('main .max-w-3xl > div')).toHaveCSS('opacity', '1');
  await page.screenshot({ path: '../outputs/fortnox-settings-mobile.png' });
  expect(errors).toEqual([]);
});

test('a configured Fortnox account can be detected without starting OAuth or exporting an invoice', async ({ page }) => {
  let configured = false;
  const actions: string[] = [];
  await page.route('**/functions/v1/fortnox', async route => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204 });
    actions.push(route.request().postDataJSON().action);
    await route.fulfill({ json: { configured, organizationValid: true, company: { name: 'Testbolag', organizationNumber: '5591234567' }, connection: null } });
  });
  await page.goto('/admin/settings?section=integrations');
  const connect = page.getByRole('button', { name: 'Anslut Fortnox', exact: true });
  await expect(connect).toBeDisabled();
  configured = true;
  await page.getByRole('button', { name: 'Uppdatera status', exact: true }).click();
  await expect(connect).toBeEnabled();
  await expect(page.getByText('Inte anslutet', { exact: true })).toBeVisible();
  expect(actions).toEqual(['status', 'status']);
});

test('callback scrubs code before scripts and waits for explicit confirmation', async ({ page, context }) => {
  const state = 'a'.repeat(72);
  await context.addInitScript(value => sessionStorage.setItem('aurora-fortnox-state', value), state);
  let completed = 0;
  await page.route('**/functions/v1/fortnox', async route => {
    const body = route.request().postDataJSON();
    expect(body).toEqual({ action: 'complete', state, code: 'test-only-authorization-code' });
    completed++;
    await route.fulfill({ contentType: 'application/json', body: '{"connected":true,"name":"Testbolag"}' });
  });
  await page.goto(`/integrations/fortnox/callback?code=test-only-authorization-code&state=${state}`);
  await expect(page.getByRole('button', { name: 'Bekräfta anslutning', exact: true })).toBeEnabled();
  expect(new URL(page.url()).search).toBe('');
  expect(await page.evaluate(() => '__auroraTakeFortnoxCallback' in window)).toBe(false);
  expect(completed).toBe(0);
  await page.getByRole('button', { name: 'Bekräfta anslutning', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Fortnox är anslutet', exact: true })).toBeVisible();
  expect(completed).toBe(1);
  expect(await page.evaluate(() => sessionStorage.getItem('aurora-fortnox-state'))).toBeNull();
});

test('callback rejects an unrelated browser state without contacting Fortnox', async ({ page }) => {
  let requests = 0;
  await page.route('**/functions/v1/fortnox', async route => { requests++; await route.abort(); });
  await page.goto(`/integrations/fortnox/callback?code=test-only&state=${'b'.repeat(72)}`);
  await expect(page.getByRole('button', { name: 'Bekräfta anslutning', exact: true })).toBeDisabled();
  await expect(page.getByRole('alert')).toContainText('Anslutningsförsöket saknas');
  expect(requests).toBe(0);
});

test('invoice export requires checking and confirming the customer before creating a draft', async ({ page }) => {
  await page.route('**/rest/v1/invoices*', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify([{ id: 'invoice-a', status: 'draft', invoice_number: 42, invoice_date: '2026-09-08', due_date: '2026-10-08', total_inc_vat: 250, customer: { name: 'Testkund' } }]) }));
  const actions: string[] = [];
  await page.route('**/functions/v1/fortnox', async route => {
    const body = route.request().postDataJSON(); actions.push(body.action);
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify(body.action === 'customer' ? { customer: { number: '1001', name: 'Testkund Fortnox', organizationNumber: '5592720220' }, total: 250 } : { documentNumber: '123' }) });
  });
  await page.goto('/admin/invoices');
  await page.getByRole('button', { name: 'Fortnox', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Kundnummer i Fortnox').fill('1001');
  expect(actions).toEqual([]);
  await dialog.getByRole('button', { name: 'Kontrollera kund och underlag' }).click();
  await expect(dialog.getByText('Testkund Fortnox', { exact: true })).toBeVisible();
  expect(actions).toEqual(['customer']);
  await dialog.getByRole('button', { name: 'Bekräfta kund och skapa utkast' }).click();
  await expect(dialog.getByRole('status')).toContainText('faktura 123');
  expect(actions).toEqual(['customer', 'export']);
});
