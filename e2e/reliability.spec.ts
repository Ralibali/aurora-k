import type { Page } from '@playwright/test';
import { test, expect, FIXED_NOW, type DispatchApi } from './dispatch-fixture';
import { readFile } from 'node:fs/promises';
import * as XLSX from 'xlsx';

test('customer notification waits for delivery confirmation and preserves the request for retry', async ({ page, dispatchApi }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`/admin/assignments/${dispatchApi.assignments[0].id}`);
  await page.getByRole('button', { name: 'Avisera', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('customer@example.test');
  dispatchApi.failNextMail = true;
  await page.getByLabel('Meddelande (valfritt)').fill('Vi anländer till lastport 2.');
  await page.getByRole('button', { name: 'Skicka mejl', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('tillfälligt otillgänglig');
  await expect(page.getByLabel('Meddelande (valfritt)')).toHaveValue('Vi anländer till lastport 2.');
  await page.getByRole('button', { name: 'Försök skicka igen' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(1);
  expect(dispatchApi.mailRequests).toHaveLength(2);
  expect(dispatchApi.mailRequests[0]).toEqual(dispatchApi.mailRequests[1]);
  expect(dispatchApi.mailRequests[0].mode).toBe('customer_notification');
  expect(errors).toEqual([]);
});

test('mobile profile preview changes nothing until saved and persists all five preferences', async ({ page, dispatchApi }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/admin/driver-settings');
  await page.getByRole('button', { name: /Bud & distribution/ }).click();
  await expect(page.getByText('Tidrapport: döljs i navigationen')).toBeVisible();
  expect(dispatchApi.settingsWrites).toHaveLength(0);
  await page.screenshot({ path: testInfo.outputPath('driver-profile-mobile.png'), fullPage: true });
  await page.getByRole('button', { name: 'Använd vald mall' }).click();
  await expect(page.getByText('Nuvarande förarinställningar')).toBeVisible();
  expect(dispatchApi.settingsWrites).toHaveLength(1);
  expect(dispatchApi.driverSettings).toMatchObject({ require_signature: true, require_photo: true, show_time_report: false, show_availability_toggle: true, show_total_hours: false });
  await page.reload();
  await expect(page.getByRole('switch', { name: 'Visa tidrapporter', exact: true })).not.toBeChecked();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});

test('saving an unchanged assignment amount cannot erase it', async ({ page, dispatchApi }) => {
  Object.assign(dispatchApi.assignments[0], { cost: 1250 });
  await page.goto(`/admin/assignments/${dispatchApi.assignments[0].id}`);
  await expect(page.getByLabel('Kostnad / fakturabelopp (kr)')).toHaveValue('1250');
  await expect(page.getByRole('button', { name: 'Spara', exact: true })).toBeDisabled();
  expect(dispatchApi.writes).toHaveLength(0);
});

test('new assignments inherit company delivery requirements and allow explicit changes', async ({ page, dispatchApi }) => {
  dispatchApi.driverSettings.require_signature = true;
  dispatchApi.driverSettings.require_photo = false;
  await page.goto('/admin/assignments/new');
  const signature = page.getByRole('switch', { name: 'Kräv mottagarsignatur', exact: true });
  const photo = page.getByRole('switch', { name: 'Kräv fraktsedelsfoto', exact: true });
  await expect(signature).toBeChecked();
  await expect(photo).not.toBeChecked();
  await signature.click();
  await photo.click();
  await expect(signature).not.toBeChecked();
  await expect(photo).toBeChecked();
  expect(dispatchApi.writes).toHaveLength(0);
});

test('Excel export produces a readable workbook with time and salary sheets', async ({ page }) => {
  await page.goto('/admin/reports');
  await page.getByText('Löneunderlag och uppdragsdetaljer', { exact: true }).click();
  await expect(page.getByRole('cell', { name: 'Signerad leverans Täby' })).toBeVisible();
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Excel', exact: true }).click();
  const download = await downloaded;
  expect(download.suggestedFilename()).toMatch(/^rapporter-.*\.xlsx$/);
  const file = await download.path();
  expect(file).toBeTruthy();
  const workbook = XLSX.read(await readFile(file!), { type: 'buffer' });
  expect(workbook.SheetNames).toEqual(['Tidrapport', 'Löneunderlag']);
  expect(XLSX.utils.sheet_to_json(workbook.Sheets.Tidrapport)).toContainEqual(expect.objectContaining({ Uppdrag: 'Signerad leverans Täby', Timmar: 2 }));
});

test('invoice review keeps customer-month selection and excludes incomplete delivery evidence', async ({ page, dispatchApi }) => {
  const completed = dispatchApi.assignments[4];
  const ready = { ...completed, id: '30000000-0000-4000-8000-000000000008', title: 'Klar september', require_signature: false };
  const previous = { ...ready, id: '30000000-0000-4000-8000-000000000009', title: 'Klar augusti', actual_start: '2026-08-20T05:00:00Z', actual_stop: '2026-08-20T07:00:00Z' };
  dispatchApi.assignments.push(ready, previous);
  await page.goto('/admin/invoice-basis');
  await page.getByRole('checkbox', { name: 'Välj Nordic Distribution 2026-09', exact: true }).check();
  await expect(page.getByRole('checkbox', { name: `Markera ${completed.title}`, exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Skapa fakturor (1)', exact: true }).click();
  const panel = page.getByRole('dialog', { name: 'Skapa fakturor (1)' });
  await expect(panel.getByRole('link', { name: 'Granska faktura' })).toHaveCount(1);
  const url = new URL((await panel.getByRole('link', { name: 'Granska faktura' }).getAttribute('href'))!, 'http://localhost');
  expect(url.pathname).toBe('/admin/invoices/new');
  expect(url.searchParams.get('customer')).toBe(ready.customer_id);
  expect(url.searchParams.get('assignments')).toBe(ready.id);
  expect(dispatchApi.writes).toHaveLength(0);
});

test('bulk attestation retries a failed request and only approves pending reports in the visible period', async ({ page, dispatchApi }) => {
  const completed = dispatchApi.assignments[4];
  const older = { ...completed, id: '30000000-0000-4000-8000-000000000010', actual_start: '2026-08-20T05:00:00Z', actual_stop: '2026-08-20T07:00:00Z' };
  dispatchApi.assignments.push(older);
  const approvals = [
    { id: 'approval-current', assignment_id: completed.id, status: 'pending', assignment: completed },
    { id: 'approval-older', assignment_id: older.id, status: 'pending', assignment: older },
  ];
  const writes: Array<{ id: string; status: string }> = [];
  let fail = true;
  await page.route('**/rest/v1/assignment_approvals*', async route => {
    if (route.request().method() === 'PATCH') {
      const id = new URL(route.request().url()).searchParams.get('id')!.slice(3);
      const body = route.request().postDataJSON();
      writes.push({ id, status: body.status });
      if (fail) { fail = false; return route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ message: 'Försök igen' }) }); }
      Object.assign(approvals.find(item => item.id === id)!, body);
      return route.fulfill({ status: 204 });
    }
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify(approvals) });
  });
  await page.goto('/admin/reports');
  await page.getByRole('button', { name: 'Attestera alla (1)', exact: true }).click();
  await expect(page.getByText('Alla rader kunde inte attesteras. Kontrollera status och försök igen.')).toBeVisible();
  expect(approvals[0].status).toBe('pending');
  await page.getByRole('button', { name: 'Attestera alla (1)', exact: true }).click();
  await expect(page.getByRole('cell', { name: 'Attesterad', exact: true })).toBeVisible();
  expect(writes).toEqual([{ id: 'approval-current', status: 'approved' }, { id: 'approval-current', status: 'approved' }]);
  expect(approvals[1].status).toBe('pending');
});

test('invoice review shows the 1 500 kr pending review without making it billable', async ({ page, dispatchApi }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const delivery = dispatchApi.assignments[4];
  Object.assign(delivery, { cost: 1500 });
  await page.goto('/admin/invoice-basis');
  const review = page.locator('.admin-kpi').filter({ hasText: 'Att granska' });
  await expect(review).toContainText('1 uppdrag');
  await expect(review).toContainText('Preliminärt 1 500 kr');
  await expect(page.getByRole('checkbox', { name: `Markera ${delivery.title}` })).toBeDisabled();
  await page.getByRole('combobox', { name: 'Faktureringsstatus' }).click();
  await page.getByRole('option', { name: 'Att granska' }).click();
  await expect(page.getByText('Underskrift saknas')).toBeVisible();
  expect(dispatchApi.writes).toHaveLength(0);
});

test('missing licenses show a warning instead of an all-clear', async ({ page }) => {
  await page.goto('/admin/compliance');
  await expect(page.getByText('3 förare saknar körkortsuppgifter')).toBeVisible();
  await expect(page.getByText('Körkortsuppgifter saknas', { exact: true })).toBeVisible();
  await expect(page.getByText(/Allt giltigt|Inga varningar för registrerade datum/)).toHaveCount(0);
});

test('estimated stop times are separate from regular hours and approvals', async ({ page, dispatchApi }) => {
  const job = dispatchApi.assignments[4];
  job.actual_stop = null;
  await page.route('**/rest/v1/assignment_logs?**', route =>
    route.fulfill({ json: [{ assignment_id: job.id, created_at: '2026-09-08T06:30:00Z' }] }));
  await page.route('**/rest/v1/assignment_approvals?**', route =>
    route.fulfill({ json: [{ id: 'approval', assignment_id: job.id, status: 'pending' }] }));
  await page.goto('/admin/reports');
  await expect(page.getByText('Uppskattad tid från körstart till Klar: 1,5 h')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Attestera alla' })).toBeDisabled();
  await expect(page.getByText('Ingen rapporterad tid under perioden.')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Månad' }).click();
  await expect(page.getByText('September 2026', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Nästa period' }).click();
  await expect(page.getByText('Oktober 2026', { exact: true })).toBeVisible();
  expect(dispatchApi.writes).toHaveLength(0);
});

async function prepareDriver(page: Page, dispatchApi: DispatchApi) {
  const job = dispatchApi.assignments[2];
  const driver = { id: '10000000-0000-4000-8000-000000000002', company_id: job.company_id, role: 'driver' };
  job.assigned_driver_id = driver.id;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/rest/v1/user_roles*', route => route.fulfill({ json: [driver] }));
  await page.route('**/rest/v1/profiles*', route => route.fulfill({ json: driver }));
  return job;
}

test('mobile driver start retries one transient failure automatically and preserves the original operation', async ({ page, dispatchApi }) => {
  const job = await prepareDriver(page, dispatchApi);
  const attempts: Array<{ key: string; assignment: string; metadata: string }> = [];
  await page.route('**/functions/v1/driver-sync', async route => {
    const request = route.request();
    const form = await new Response(request.postDataBuffer(), { headers: { 'content-type': request.headers()['content-type'] } }).formData();
    attempts.push({ key: String(form.get('idempotencyKey')), assignment: String(form.get('assignmentId')), metadata: String(form.get('metadata')) });
    if (attempts.length === 1) return route.fulfill({ status: 503, json: { error: 'Temporary outage' } });
    job.status = 'active';
    job.actual_start = JSON.parse(attempts[0].metadata).changedAt;
    await route.fulfill({ json: { synced: true, result: { status: job.status } } });
  });

  await page.goto(`/driver/assignments/${job.id}`);
  const start = page.getByRole('button', { name: 'Starta körning' });
  await start.click();
  await expect(page.getByText('Kunde inte nå servern.', { exact: false })).toBeVisible();
  expect(attempts).toHaveLength(1);
  expect(attempts[0].assignment).toBe(job.id);
  expect(attempts[0].key).toMatch(/^[a-f0-9-]{36}$/);
  expect(JSON.parse(attempts[0].metadata).status).toBe('active');
  await expect(start).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  // The shared fixture freezes Date.now(). Move the clock past the backoff,
  // leaving browser timers in charge of the retry.
  await page.clock.setFixedTime(new Date(Date.parse(FIXED_NOW) + 8000));
  await expect(page.getByText('Kunde inte nå servern.', { exact: false })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Slutför med leveransbevis' })).toBeEnabled();
  expect(attempts).toEqual([attempts[0], attempts[0]]);
  expect(job.actual_start).toBe(FIXED_NOW);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Slutför med leveransbevis' })).toBeEnabled();
  expect(attempts).toHaveLength(2);
  expect(dispatchApi.writes).toHaveLength(0);
});

test('mobile driver starts offline and syncs once when back online', async ({ context, page, dispatchApi }) => {
  const job = await prepareDriver(page, dispatchApi);
  let count = 0;
  await page.route('**/functions/v1/driver-sync', async route => {
    count++;
    job.status = 'active';
    job.actual_start = FIXED_NOW;
    await route.fulfill({ json: { synced: true, result: { status: job.status } } });
  });

  await page.goto(`/driver/assignments/${job.id}`);
  const start = page.getByRole('button', { name: 'Starta körning' });
  await expect(start).toBeEnabled();
  await context.setOffline(true);
  await expect(page.getByText('Offline – anslut för att hämta aktuella uppdrag')).toBeVisible();
  await start.click();
  await expect(page.getByText('Offline – 1 ändring sparad i mobilen')).toBeVisible();
  await expect(start).toHaveCount(0);
  expect(count).toBe(0);
  await context.setOffline(false);
  await expect.poll(() => count).toBe(1);
  await expect(page.getByRole('button', { name: 'Slutför med leveransbevis' })).toBeEnabled();
  await expect(page.getByText(/Starten är sparad i mobilen och synkas automatiskt/)).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Slutför med leveransbevis' })).toBeEnabled();
  expect(count).toBe(1);
});

test('billing follow-up splits old ready work from incomplete jobs without issuing an invoice', async ({ page, dispatchApi }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const seed = dispatchApi.assignments[4];
  const job = { ...seed, status: 'completed', actual_start: '2026-09-01T07:00:00Z', actual_stop: '2026-09-01T08:30:00Z', invoiced: false, require_signature: false };
  dispatchApi.assignments = [
    { ...job, id: 'ready', title: 'Leverans City', cost: 1625 },
    { ...job, id: 'proof', title: 'Hämtning Centrum', cost: 1400, require_signature: true },
    { ...job, id: 'no-price', title: 'Retur Gods', actual_start: '2026-08-31T07:00:00Z', actual_stop: '2026-08-31T08:00:00Z', customer: { ...job.customer, price_per_delivery: null } },
    { ...job, id: 'fresh', title: 'Ny leverans', actual_stop: '2026-09-01T08:30:00.001Z' },
    { ...job, id: 'billed', title: 'Fakturerad', invoiced: true },
    { ...job, id: 'outside', title: 'Annat företag', company_id: 'another-company' },
  ] as typeof dispatchApi.assignments;
  await page.goto('/admin/invoice-basis');
  const summary = page.getByRole('region', { name: 'Ofakturerat i minst sju dygn' });
  await expect(summary).toContainText('1 625 kr');
  await expect(summary).toContainText('Vid samlingsfakturering kan det skilja några ören.');
  await expect(summary).toContainText('1 saknar belopp');
  await expect(page.getByRole('link', { name: 'Annat företag' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Ny leverans' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  if (process.env.BILLING_CAPTURE) {
    await summary.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await page.screenshot({ path: 'docs/qa/fakturakontroll-390.png' });
  }
  await summary.getByRole('button', { name: 'Granska hinder (2)' }).click();
  await expect(page.locator('tbody a')).toHaveText(['Retur Gods', 'Hämtning Centrum']);
  await expect(page.getByText('Underskrift saknas')).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Markera alla färdiga uppdrag' })).toBeDisabled();
  await summary.getByRole('button', { name: 'Visa klara (1)' }).click();
  await expect(page.locator('tbody a')).toHaveText(['Leverans City']);
  await page.getByRole('textbox', { name: 'Sök uppdrag, kund eller förare' }).fill('Retur');
  await expect(summary).toContainText('1 saknar belopp');
  await expect(summary).not.toContainText('1 625 kr');
  await summary.getByRole('button', { name: 'Granska hinder (1)' }).click();
  await expect(page.locator('tbody a')).toHaveText(['Retur Gods']);
  expect(dispatchApi.writes).toHaveLength(0);
  expect(dispatchApi.mailRequests).toHaveLength(0);
});
