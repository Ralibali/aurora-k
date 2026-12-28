import type { Page } from '@playwright/test';
import { test, expect, FIXED_NOW, type DispatchApi } from './dispatch-fixture';

const COMPANY = '10000000-0000-4000-8000-000000000001';
const USER = '10000000-0000-4000-8000-000000000002';
const cid = (n: number) => `50000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
type Row = Record<string, unknown> & { id: string; number: string; status: string };

/** A small stand-in for the database functions. The real ones are tested in supabase/tests/containers.mjs. */
async function installContainers(page: Page, seed = true) {
  const make = (n: number, number: string, patch: Record<string, unknown> = {}): Row => ({
    id: cid(n), company_id: COMPANY, number, kind: 'Öppen', volume_m3: 10, status: 'depot', customer_name: '', project_number: '', address: '', note: '', lat: null, lng: null,
    status_since: '2026-09-01T08:00:00Z', updated_at: '2026-09-01T08:00:00Z', updated_by_name: 'Alex', archived_at: null, ...patch,
  });
  const state = {
    rows: seed ? [
      make(1, 'C-001', { status: 'on_site', customer_name: 'Byggbolaget i Linköping AB', project_number: 'P-2041', address: 'Storgatan 12, Linköping', note: 'Står bakom garaget. Portkod 1234.', status_since: '2026-08-19T08:00:00Z' }),
      make(2, 'C-002', { status: 'on_truck', customer_name: 'Rivteknik', address: 'Hamngatan 3, Norrköping' }),
      make(3, 'C-003', { address: 'Ruta 4' }), make(4, 'C-004', { status: 'out_of_service', note: 'Trasig lucka' }),
    ] : [] as Row[],
    movements: [] as Record<string, unknown>[], calls: [] as Record<string, unknown>[], failNext: false,
  };
  if (seed) state.movements.push({ id: cid(900), container_id: cid(1), action: 'delivered', status: 'on_site', customer_name: 'Byggbolaget i Linköping AB', project_number: 'P-2041', address: 'Storgatan 12, Linköping', note: '', lat: 58.41, lng: 15.62, reporter_name: 'Erik Andersson', created_at: '2026-08-19T08:00:00Z' });
  await page.route('**/rest/v1/containers*', route => {
    const id = new URL(route.request().url()).searchParams.get('id')?.replace('eq.', '');
    return route.fulfill({ json: state.rows.filter(row => id ? row.id === id : !row.archived_at) });
  });
  await page.route('**/rest/v1/container_movements*', route => {
    const id = new URL(route.request().url()).searchParams.get('container_id')?.replace('eq.', '');
    return route.fulfill({ json: state.movements.filter(row => row.container_id === id).reverse() });
  });
  await page.route('**/rest/v1/rpc/register_containers', route => {
    const body = route.request().postDataJSON() as { p_numbers: string[]; p_kind: string; p_volume_m3: number };
    body.p_numbers.forEach(number => state.rows.push(make(state.rows.length + 1, number, { kind: body.p_kind, volume_m3: body.p_volume_m3 })));
    return route.fulfill({ json: body.p_numbers.length });
  });
  await page.route('**/rest/v1/rpc/report_container_movement', route => {
    const body = route.request().postDataJSON() as Record<string, unknown>;
    state.calls.push(body);
    if (state.failNext) { state.failNext = false; return route.abort(); }
    const row = state.rows.find(item => item.id === body.p_container_id)!;
    const status = { delivered: 'on_site', picked_up: 'on_truck', returned: 'depot', out_of_service: 'out_of_service', updated: row.status }[body.p_action as string]!;
    const place = body.p_action === 'picked_up'
      ? { customer_name: row.customer_name, project_number: row.project_number, address: row.address, lat: null, lng: null }
      : { customer_name: body.p_customer_name, project_number: body.p_project_number, address: body.p_address, lat: body.p_lat, lng: body.p_lng };
    Object.assign(row, place, { status, note: body.p_note, updated_at: `${FIXED_NOW}-${state.calls.length}`.slice(0, 24), status_since: FIXED_NOW });
    state.movements.push({ id: body.p_operation_id, container_id: row.id, action: body.p_action, status, ...place, note: body.p_note, reporter_name: 'Erik Andersson', created_at: FIXED_NOW });
    return route.fulfill({ json: row });
  });
  return state;
}

async function asDriver(page: Page) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/rest/v1/user_roles*', route => route.fulfill({ json: [{ role: 'driver', company_id: COMPANY }] }));
  await page.route('**/rest/v1/profiles*', route => route.fulfill({ json: { id: USER, company_id: COMPANY, role: 'driver' } }));
}
const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test('the office adds a hundred containers from a number series', async ({ page }) => {
  await installContainers(page, false);
  await page.goto('/admin/containers');
  await expect(page.getByRole('heading', { name: 'Inga containrar än' })).toBeVisible();
  await page.getByRole('button', { name: 'Lägg till containrar' }).click();
  const dialog = page.getByRole('dialog', { name: 'Lägg till containrar' });
  await dialog.getByLabel('Första numret').fill('C-001');
  await dialog.getByLabel('Antal').fill('100');
  await dialog.getByRole('button', { name: 'Fyll i listan' }).click();
  await expect(dialog.getByText('100 nummer')).toBeVisible();
  await dialog.getByLabel('Volym (m³)').fill('10');
  await dialog.getByRole('button', { name: 'Lägg till', exact: true }).click();
  await expect(page.getByText('Visar 100 av 100')).toBeVisible();
  await expect(page.getByRole('link', { name: /C-100/ })).toBeVisible();
});

test('the office finds a container, sees where it is and prints labels', async ({ page }, testInfo) => {
  await installContainers(page);
  await page.goto('/admin/containers');
  await expect(page.getByText('Visar 4 av 4')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('containrar-kontor.png') });
  await page.getByLabel('Sök container').fill('p-2041');
  await expect(page.getByText('Visar 1 av 4')).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Skriv ut QR-etiketter' }).click();
  await (await download).saveAs(testInfo.outputPath('etiketter.pdf'));
  await page.getByRole('link', { name: /C-001/ }).click();
  await expect(page.getByText('Storgatan 12, Linköping').first()).toBeVisible();
  await expect(page.getByText('20 dagar')).toBeVisible();
  await expect(page.getByText('Lämnad hos kund')).toBeVisible();
  await page.setViewportSize({ width: 320, height: 700 });
  await expect.poll(() => fits(page)).toBe(true);
});

test('a scanned label opens the container for the driver, who picks it up and leaves it by position', async ({ page, context, dispatchApi }, testInfo) => {
  dispatchApi.assignments.length = 0; // No running job, so the app does not share the driver's position.
  await asDriver(page);
  const state = await installContainers(page);
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 58.4108, longitude: 15.6214 });
  await page.goto(`/c/${cid(1)}`);
  await expect(page).toHaveURL(new RegExp(`/driver/containers/${cid(1)}$`));
  await expect(page.getByText('Ute hos kund')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('container-forare.png') });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.evaluate(() => { document.documentElement.classList.remove('light'); document.documentElement.classList.add('dark'); });
  await page.screenshot({ path: testInfo.outputPath('container-morkt.png') });
  await page.evaluate(() => { document.documentElement.classList.remove('dark'); });

  await page.getByRole('button', { name: 'Hämta', exact: true }).click();
  await page.getByRole('button', { name: 'Spara', exact: true }).click();
  await expect(page.getByText('Hämtad från Storgatan 12, Linköping').first()).toBeVisible();
  await page.getByRole('button', { name: 'Lämna hos kund' }).click();
  await page.getByRole('button', { name: 'Spara', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Ange adress');
  await page.getByLabel('Kund', { exact: true }).fill('Nya kunden');
  await page.getByRole('button', { name: 'Använd min position' }).click();
  await expect(page.getByText('Positionen är med')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('container-lamna.png') });
  await page.getByRole('button', { name: 'Spara', exact: true }).click();
  await expect(page.getByText('Position på kartan').first()).toBeVisible();
  expect(state.calls.at(-1)).toMatchObject({ p_action: 'delivered', p_customer_name: 'Nya kunden', p_lat: 58.4108, p_lng: 15.6214 });
  await expect.poll(() => fits(page)).toBe(true);
  await page.setViewportSize({ width: 320, height: 700 });
  await expect.poll(() => fits(page)).toBe(true);
});

test('a lost connection keeps the text and sends the same operation again', async ({ page }) => {
  await asDriver(page);
  const state = await installContainers(page);
  await page.goto(`/driver/containers/${cid(3)}`);
  await page.getByRole('button', { name: 'Lämna hos kund' }).click();
  await page.getByLabel('Adress eller plats').fill('Grustaget, södra infarten');
  state.failNext = true;
  await page.getByRole('button', { name: 'Spara', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Ingen kontakt med servern');
  await expect(page.getByLabel('Adress eller plats')).toHaveValue('Grustaget, södra infarten');
  await page.getByRole('button', { name: 'Spara', exact: true }).click();
  await expect(page.getByText('Ute hos kund')).toBeVisible();
  expect(state.calls).toHaveLength(2);
  expect(state.calls[0].p_operation_id).toBe(state.calls[1].p_operation_id);
});

test('a container job leads the driver to the container with customer and address filled in', async ({ page, dispatchApi }: { page: Page; dispatchApi: DispatchApi }) => {
  await asDriver(page);
  const state = await installContainers(page);
  const job = dispatchApi.assignments[2] as (typeof dispatchApi.assignments)[number] & { instructions: string | null };
  Object.assign(job, { assigned_driver_id: USER, service_type: 'Container – utsättning', instructions: 'Container – utsättning\nContainer-ID: C-003' });
  await page.goto(`/driver/assignments/${job.id}`);
  await page.getByRole('link', { name: /Lämna C-003/ }).click();
  await expect(page.getByLabel('Kund', { exact: true })).toHaveValue('Nordic Distribution');
  await expect(page.getByLabel('Adress eller plats')).toHaveValue('Sveavägen 10, Stockholm');
  await page.getByRole('button', { name: 'Spara', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Hämta', exact: true })).toBeVisible();
  expect(state.calls).toHaveLength(1);
});

test('a driver in a company without containers does not get the menu item', async ({ page }) => {
  await asDriver(page);
  await installContainers(page, false);
  await page.goto('/driver/assignments');
  const nav = page.getByRole('navigation', { name: 'Förarnavigation' });
  await expect(nav.getByRole('link', { name: 'Uppdrag' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Containrar' })).toHaveCount(0);
});
