import type { Page } from '@playwright/test';
import { test, expect, drivers } from './dispatch-fixture';

const express = 'Expressleverans Södermalm';
const pallet = 'Pallgods Solna';
const city = 'Butiksrunda City';
const active = 'Temperaturtransport Nacka';
const completed = 'Signerad leverans Täby';
const cancelled = 'Avbokad hämtning Bromma';
const tomorrow = 'Morgondagens leverans Uppsala';

async function openDispatch(page: Page) {
  await page.goto('/admin/assignments');
  await expect(page.getByRole('heading', { name: 'Uppdrag', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: express, exact: true })).toBeVisible();
  // Playwright's visible check accepts opacity: 0. Verify the page transition
  // cannot hide the entire board for users who request reduced motion.
  await expect(page.locator('main > div > div')).toHaveCSS('opacity', '1');
}

async function openBulkDialog(page: Page, titles = [express, pallet]) {
  for (const title of titles) await page.getByRole('checkbox', { name: `Markera ${title}`, exact: true }).check();
  await page.getByRole('region', { name: 'Valda uppdrag' }).getByRole('button', { name: 'Tilldela förare', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Tilldela förare' })).toBeVisible();
}

async function chooseDriver(page: Page, name: string) {
  await page.getByRole('dialog').getByLabel('Förare', { exact: true }).click();
  await page.getByRole('option', { name: new RegExp(`^${name}`) }).click();
}

test('dispatch renders with scoped filters, shareable date/search and no runtime errors', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await openDispatch(page);
  await expect(page.getByRole('button', { name: tomorrow, exact: true })).toBeHidden();
  await expect(page.getByRole('checkbox', { name: `Markera ${completed}`, exact: true })).toBeDisabled();
  await page.screenshot({ path: testInfo.outputPath('dispatch-desktop.png'), fullPage: true });

  await page.getByText('Fler filter', {exact:true}).click();
  await page.getByRole('button', { name: 'Brådskande', exact: true }).click();
  await expect(page.getByRole('button', { name: express, exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: cancelled, exact: true })).toBeHidden();
  await expect(page.getByRole('button', { name: pallet, exact: true })).toBeHidden();

  await page.getByRole('button', { name: 'Alla', exact: true }).click();
  await page.getByRole('textbox', { name: 'Sök uppdrag' }).fill('erik city');
  await expect(page.getByRole('button', { name: city, exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: active, exact: true })).toBeHidden();
  await expect(page).toHaveURL(/q=erik\+city/);
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Sök uppdrag' })).toHaveValue('erik city');
  await expect(page.getByRole('button', { name: city, exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Rensa sökning' }).click();
  await page.getByRole('button', { name: 'Imorgon', exact: true }).click();
  await expect(page.getByRole('button', { name: tomorrow, exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: express, exact: true })).toBeHidden();
  await page.getByLabel('Välj datum', { exact: true }).fill('2026-09-08');
  await expect(page.getByRole('button', { name: express, exact: true })).toBeVisible();
  await page.getByText('Fler filter', { exact: true }).click();
  await page.getByRole('button', { name: 'Saknar leveransbevis', exact: true }).click();
  await expect(page.getByRole('button', { name: completed, exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: active, exact: true })).toBeHidden();
  expect(errors).toEqual([]);
});

test('select all includes only planned visible jobs and filter changes clear the selection', async ({ page, dispatchApi }) => {
  await openDispatch(page);
  await page.getByRole('checkbox', { name: 'Markera alla planerade uppdrag', exact: true }).check();
  await expect(page.getByRole('region', { name: 'Valda uppdrag' })).toContainText('3 valda uppdrag');
  for (const title of [express, pallet, city]) await expect(page.getByRole('checkbox', { name: `Markera ${title}`, exact: true })).toBeChecked();
  for (const title of [active, completed, cancelled]) {
    await expect(page.getByRole('checkbox', { name: `Markera ${title}`, exact: true })).not.toBeChecked();
    await expect(page.getByRole('checkbox', { name: `Markera ${title}`, exact: true })).toBeDisabled();
  }
  await page.getByRole('button', { name: 'Ej tilldelade', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Valda uppdrag' })).toBeHidden();
  await page.getByRole('checkbox', { name: 'Markera alla planerade uppdrag', exact: true }).check();
  await expect(page.getByRole('region', { name: 'Valda uppdrag' })).toContainText('2 valda uppdrag');
  await page.getByRole('textbox', { name: 'Sök uppdrag' }).fill('Solna');
  await expect(page.getByRole('region', { name: 'Valda uppdrag' })).toBeHidden();
  expect(dispatchApi.writes).toHaveLength(0);
});

test('driver selection requires review and successful confirmation changes exactly the selected jobs', async ({ page, dispatchApi }) => {
  await openDispatch(page);
  await openBulkDialog(page);
  const dialog = page.getByRole('dialog', { name: 'Tilldela förare' });
  await expect(dialog).toContainText(express);
  await expect(dialog).toContainText(pallet);
  await expect(dialog.getByRole('button', { name: 'Tilldela 2 uppdrag', exact: true })).toBeDisabled();
  await chooseDriver(page, 'Maria Lind');
  expect(dispatchApi.writes).toHaveLength(0);
  expect(dispatchApi.notificationRequests).toBe(0);
  await dialog.getByRole('button', { name: 'Tillbaka', exact: true }).click();
  expect(dispatchApi.writes).toHaveLength(0);

  await page.getByRole('region', { name: 'Valda uppdrag' }).getByRole('button', { name: 'Tilldela förare', exact: true }).click();
  await chooseDriver(page, 'Maria Lind');
  await dialog.getByRole('button', { name: 'Tilldela 2 uppdrag', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('region', { name: 'Valda uppdrag' })).toBeHidden();
  expect(dispatchApi.writes).toHaveLength(1);
  expect(dispatchApi.writes[0].ids).toEqual(dispatchApi.assignments.slice(0, 2).map(item => item.id));
  expect(dispatchApi.writes[0].body).toEqual({ assigned_driver_id: drivers[1].id });
  expect(dispatchApi.writes[0].query.get('status')).toBe('in.(pending,unassigned)');
  expect(dispatchApi.writes[0].query.get('actual_start')).toBe('is.null');
  expect(dispatchApi.writes[0].query.get('company_id')).toBe(`eq.${dispatchApi.assignments[0].company_id}`);
  for (const title of [express, pallet]) await expect(page.getByRole('row').filter({ hasText: title })).toContainText('Maria Lind');
  expect(dispatchApi.assignments[2].assigned_driver_id).toBe(drivers[0].id);
  await expect.poll(() => dispatchApi.notificationRequests).toBe(1);
});

test('a failed assignment keeps the dialog and selection available for a retry', async ({ page, dispatchApi }) => {
  await openDispatch(page);
  await openBulkDialog(page);
  await chooseDriver(page, 'Maria Lind');
  dispatchApi.failNextMutation = true;
  const dialog = page.getByRole('dialog', { name: 'Tilldela förare' });
  await dialog.getByRole('button', { name: 'Tilldela 2 uppdrag', exact: true }).click();
  await expect(dialog).toContainText('Tilldelningen kunde inte bekräftas');
  expect(dispatchApi.assignments[0].assigned_driver_id).toBeNull();
  expect(dispatchApi.assignments[1].assigned_driver_id).toBeNull();
  await expect(dialog.getByRole('button', { name: 'Tilldela 2 uppdrag', exact: true })).toBeEnabled();
  await dialog.getByRole('button', { name: 'Tilldela 2 uppdrag', exact: true }).click();
  await expect(dialog).toBeHidden();
  expect(dispatchApi.writes).toHaveLength(2);
  expect(dispatchApi.assignments[0].assigned_driver_id).toBe(drivers[1].id);
});

test('known schedule conflicts and unavailable drivers require explicit acknowledgement', async ({ page, dispatchApi }) => {
  await openDispatch(page);
  await openBulkDialog(page, [express]);
  await chooseDriver(page, 'Erik Andersson');
  const dialog = page.getByRole('dialog', { name: 'Tilldela förare' });
  const submit = dialog.getByRole('button', { name: 'Tilldela 1 uppdrag', exact: true });
  await expect(dialog).toContainText(`${express} överlappar ${active}`);
  await expect(submit).toBeDisabled();
  await dialog.getByRole('checkbox', { name: 'Jag har kontrollerat planeringen och vill tilldela ändå.' }).check();
  await expect(submit).toBeEnabled();
  await chooseDriver(page, 'Ledig från tjänst');
  await expect(dialog).toContainText('är markerad som ej tillgänglig');
  await expect(submit).toBeDisabled();
  await dialog.getByRole('checkbox', { name: 'Jag har kontrollerat planeringen och vill tilldela ändå.' }).check();
  await expect(submit).toBeEnabled();
  expect(dispatchApi.writes).toHaveLength(0);
});

test('a partial update refreshes the actual data and never reports complete success', async ({ page, dispatchApi }) => {
  await openDispatch(page);
  await openBulkDialog(page);
  await chooseDriver(page, 'Maria Lind');
  dispatchApi.partialNextMutation = true;
  const dialog = page.getByRole('dialog', { name: 'Tilldela förare' });
  await dialog.getByRole('button', { name: 'Tilldela 2 uppdrag', exact: true }).click();
  await expect(dialog).toContainText('Tilldelningen kunde inte bekräftas');
  expect(dispatchApi.assignments[0].assigned_driver_id).toBe(drivers[1].id);
  expect(dispatchApi.assignments[1].assigned_driver_id).toBeNull();
  await expect(page.getByText('2 uppdrag tilldelade Maria Lind', { exact: true })).toBeHidden();
  await dialog.getByRole('button', { name: 'Tillbaka', exact: true }).click();
  await expect(page.getByRole('row').filter({ hasText: express })).toContainText('Maria Lind');
  await expect(page.getByRole('row').filter({ hasText: pallet }).getByRole('button', { name: 'Tilldela', exact: true })).toBeVisible();
});

test('cancellation is confirmed, handles failure, and remains visible in cancelled history', async ({ page, dispatchApi }) => {
  await openDispatch(page);
  await page.getByRole('button', { name: `Åtgärder för ${express}`, exact: true }).click();
  await page.getByRole('menuitem', { name: 'Avboka', exact: true }).click();
  const dialog = page.getByRole('alertdialog', { name: 'Avboka uppdrag?' });
  await expect(dialog).toContainText(express);
  expect(dispatchApi.writes).toHaveLength(0);
  await dialog.getByRole('button', { name: 'Behåll uppdrag', exact: true }).click();
  expect(dispatchApi.writes).toHaveLength(0);

  await page.getByRole('button', { name: `Åtgärder för ${express}`, exact: true }).click();
  await page.getByRole('menuitem', { name: 'Avboka', exact: true }).click();
  dispatchApi.failNextMutation = true;
  await dialog.getByRole('button', { name: 'Avboka uppdrag', exact: true }).click();
  await expect(dialog).toContainText('Uppdraget kunde inte avbokas');
  expect(dispatchApi.assignments[0].status).toBe('pending');
  await dialog.getByRole('button', { name: 'Avboka uppdrag', exact: true }).click();
  await expect(dialog).toBeHidden();
  expect(dispatchApi.assignments[0].status).toBe('cancelled');
  await page.getByText('Fler filter', { exact: true }).click();
  await page.getByRole('button', { name: 'Avbokade', exact: true }).click();
  await expect(page.getByRole('button', { name: express, exact: true })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: `Markera ${express}`, exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Ej tilldelade', exact: true }).click();
  await expect(page.getByRole('button', { name: express, exact: true })).toBeHidden();
  expect(dispatchApi.writes).toHaveLength(2);
});

test('mobile dispatch exposes selection and assignment without horizontal page overflow', async ({ page, dispatchApi }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openDispatch(page);
  await expect(page.getByRole('table')).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('dispatch-mobile.png'), fullPage: true });
  await openBulkDialog(page, [pallet]);
  await chooseDriver(page, 'Maria Lind');
  const dialog = page.getByRole('dialog', { name: 'Tilldela förare' });
  const bounds = await dialog.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(390);
  await dialog.getByRole('button', { name: 'Tilldela 1 uppdrag', exact: true }).click();
  await expect(dialog).toBeHidden();
  expect(dispatchApi.writes).toHaveLength(1);
  await expect(page.getByRole('article').filter({ hasText: pallet })).toContainText('Maria Lind');
});

test('a job completed while cancellation is being reviewed cannot be overwritten', async ({ page, dispatchApi }) => {
  await openDispatch(page);
  await page.getByRole('button', { name: `Åtgärder för ${express}`, exact: true }).click();
  await page.getByRole('menuitem', { name: 'Avboka', exact: true }).click();
  const dialog = page.getByRole('alertdialog', { name: 'Avboka uppdrag?' });
  await expect(dialog).toBeVisible();
  // Another user's completion has reached the backend, but not this browser yet.
  dispatchApi.assignments[0].status = 'completed';
  await dialog.getByRole('button', { name: 'Avboka uppdrag', exact: true }).click();
  await expect(dialog).toContainText('Uppdraget kunde inte avbokas');
  expect(dispatchApi.assignments[0].status).toBe('completed');
  expect(dispatchApi.writes).toHaveLength(1);
  expect(dispatchApi.writes[0].query.get('status')).toBe('in.(pending,unassigned,active,delayed)');
  await expect(page.getByText('Uppdraget avbokat', { exact: true })).toBeHidden();
  await dialog.getByRole('button', { name: 'Behåll uppdrag', exact: true }).click();
  await page.getByRole('button', { name: 'Klara', exact: true }).click();
  await expect(page.getByRole('button', { name: express, exact: true })).toBeVisible();
  // Playwright's visible check accepts opacity: 0. Verify the page transition
  // cannot hide the entire board for users who request reduced motion.
  await expect(page.locator('main > div > div')).toHaveCSS('opacity', '1');
});


test('a mail service failure preserves the saved driver assignment without duplicating the write', async ({ page, dispatchApi }) => {
  dispatchApi.failNotifications = true;
  await openDispatch(page);
  await openBulkDialog(page);
  await chooseDriver(page, 'Maria Lind');
  await page.getByRole('dialog').getByRole('button', { name: 'Tilldela 2 uppdrag', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByText('Uppdraget är sparat. Mejlaviseringen väntar på ett nytt försök.', { exact: true })).toBeVisible();
  expect(dispatchApi.writes).toHaveLength(1);
  expect(dispatchApi.notificationRequests).toBe(1);
  expect(dispatchApi.assignments.slice(0, 2).every(item => item.assigned_driver_id === drivers[1].id)).toBe(true);
});

test('mobile menu exposes every module, supports search and keeps navigation usable', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openDispatch(page);
  await page.getByRole('button', { name: 'Öppna mer-meny' }).click();
  const menu = page.getByRole('dialog', { name: 'Alla funktioner' });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('link', { name: 'Fakturaunderlag', exact: true })).toHaveAttribute('href', '/admin/invoice-basis');
  await expect(menu.getByRole('link', { name: 'Godkännanden', exact: true })).toHaveAttribute('href', '/admin/approvals');
  await menu.getByRole('textbox', { name: 'Sök funktion' }).fill('faktura');
  await expect(menu.getByRole('link', { name: 'Fakturaunderlag', exact: true })).toBeVisible();
  await expect(menu.getByRole('link', { name: 'Godkännanden', exact: true })).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('mobile-menu.png'), fullPage: true });
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(page.getByRole('button', { name: 'Öppna mer-meny' })).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('public hero has usable touch targets and permanent support links', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const hero = page.locator('main section').first();
  const demoButton = hero.getByRole('button', { name: 'Boka en demo på 15 minuter', exact: true });
  await expect(demoButton).toBeVisible();
  expect((await demoButton.boundingBox())?.height).toBeGreaterThanOrEqual(48);
  const footer = page.getByRole('navigation', { name: 'Avtal och integritet' });
  await expect(footer.getByRole('link', { name: 'Integritetspolicy' })).toHaveAttribute('href', '/privacy');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('landing-mobile.png'), fullPage: false });
});

test('rescheduling from a direct mobile link persists Swedish time and notifies the assigned driver', async ({ page, dispatchApi }) => {
  const job = dispatchApi.assignments[2];
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/admin/assignments/${job.id}`);
  await page.getByRole('button', { name: 'Ändra tid' }).click();
  const dialog = page.getByRole('dialog', { name: 'Ändra tid' });
  await expect(dialog.getByLabel('Starttid')).toHaveValue('12:00');
  await dialog.getByLabel('Startdatum').fill('2026-12-15');
  await dialog.getByLabel('Starttid').fill('22:30');
  await expect(dialog.getByLabel('Slutdatum')).toHaveValue('2026-12-16');
  await expect(dialog.getByLabel('Sluttid', { exact: true })).toHaveValue('00:30');
  await dialog.getByLabel('Slutdatum').fill('2026-12-15');
  await expect(dialog.getByRole('button', { name: 'Spara tid' })).toBeDisabled();
  await dialog.getByLabel('Slutdatum').fill('2026-12-16');
  await expect.poll(() => dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await dialog.getByRole('button', { name: 'Spara tid' }).click();
  await expect(dialog).toBeHidden();
  expect(dispatchApi.writes).toHaveLength(1);
  expect(dispatchApi.writes[0].body).toEqual({ scheduled_start: '2026-12-15T21:30:00.000Z', scheduled_end: '2026-12-15T23:30:00.000Z' });
  expect(dispatchApi.writes[0].query.get('company_id')).toBe(`eq.${job.company_id}`);
  expect(dispatchApi.writes[0].query.get('actual_start')).toBe('is.null');
  expect(dispatchApi.writes[0].query.get('invoiced')).toBe('eq.false');
  await expect.poll(() => dispatchApi.pushRequests).toEqual([expect.objectContaining({ userIds: [job.assigned_driver_id], data: { assignmentId: job.id } })]);
  await expect.poll(() => dispatchApi.logWrites).toEqual([expect.objectContaining({ action: 'schedule_changed', assignment_id: job.id })]);
  await page.reload();
  await expect(page.getByText('2026-12-15 22:30 – 2026-12-16 00:30', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Stäng', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/assignments$/);
});

test('rescheduling does not overwrite another dispatcher’s move or notify on failure', async ({ page, dispatchApi }) => {
  const job = dispatchApi.assignments[2];
  await page.goto(`/admin/assignments/${job.id}`);
  await page.getByRole('button', { name: 'Ändra tid' }).click();
  await page.getByLabel('Starttid').fill('14:30');
  job.scheduled_start = '2026-09-08T11:00:00.000Z';
  await page.getByRole('button', { name: 'Spara tid' }).click();
  await expect(page.getByText(/Uppdraget har ändrats eller är inte längre tillgängligt/)).toBeVisible();
  expect(job.scheduled_start).toBe('2026-09-08T11:00:00.000Z');
  expect(dispatchApi.logWrites).toEqual([]);
  expect(dispatchApi.pushRequests).toEqual([]);
});

test('calendar drag previews changes and moves a planned job across days and drivers after confirmation', async ({ page, dispatchApi }) => {
  await page.goto('/admin/calendar');
  const grid = page.getByRole('region', { name: 'Veckoplanering per förare' });
  await expect(grid.getByText(active).locator('..')).toHaveAttribute('draggable', 'false');
  const source = grid.getByRole('button', { name: /Butiksrunda City/ });
  const target = grid.locator(`[data-driver="${drivers[1].id}"][data-date="2026-09-09"]`);
  await source.dragTo(target);
  const dialog = page.getByRole('dialog', { name: 'Ändra tid' });
  await expect(dialog.getByLabel('Startdatum')).toHaveValue('2026-09-09');
  await expect(dialog).toContainText('Erik Andersson till Maria Lind');
  expect(dispatchApi.writes).toEqual([]);
  await dialog.getByRole('button', { name: 'Spara och byt förare' }).click();
  await expect(dialog).toBeHidden();
  await expect(target).toContainText(city);
  expect(dispatchApi.writes[0].body).toEqual({ scheduled_start: '2026-09-09T10:00:00.000Z', scheduled_end: '2026-09-09T12:00:00.000Z', assigned_driver_id: drivers[1].id });
  await expect.poll(() => dispatchApi.notificationRequests).toBe(1);
  await expect.poll(() => dispatchApi.pushRequests).toEqual([expect.objectContaining({ userIds: [drivers[1].id] })]);
  await page.getByRole('combobox', { name: 'Kalendervy' }).click();
  await page.getByRole('option', { name: 'Månad', exact: true }).click();
  const month = page.getByRole('region', { name: /Transportkalender/ });
  await month.getByRole('button', { name: /Butiksrunda City/ }).dragTo(month.locator('[data-date="2026-09-10"]'));
  await dialog.getByRole('button', { name: 'Avbryt' }).click();
  expect(dispatchApi.writes).toHaveLength(1);
});

test('rescheduling from the list requires overlap acknowledgement and unavailable push never retries the write', async ({ page, dispatchApi }) => {
  const job = dispatchApi.assignments[2];
  const other = dispatchApi.assignments[1];
  other.assigned_driver_id = job.assigned_driver_id;
  other.driver = job.driver;
  await page.route('**/functions/v1/send-push', route => route.fulfill({ json: { sent: 0 }, headers: { 'access-control-allow-origin': '*' } }));
  await openDispatch(page);
  await page.getByRole('button', { name: `Åtgärder för ${city}` }).click();
  await page.getByRole('menuitem', { name: 'Ändra tid' }).click();
  const dialog = page.getByRole('dialog', { name: 'Ändra tid' });
  await dialog.getByLabel('Starttid').fill('11:30');
  await expect(dialog).toContainText('Överlappar Pallgods Solna');
  const save = dialog.getByRole('button', { name: 'Spara tid' });
  await expect(save).toBeDisabled();
  await dialog.getByRole('checkbox', { name: /Jag har kontrollerat/ }).check();
  await save.click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText(/Avisera föraren själv/)).toBeVisible();
  expect(dispatchApi.writes).toHaveLength(1);
  expect(job.scheduled_start).toBe('2026-09-08T09:30:00.000Z');
});

test('rescheduling is hidden on started deep links and short references open a scoped search', async ({ page, dispatchApi }) => {
  const started = dispatchApi.assignments[3];
  await page.goto(`/admin/assignment/${started.id}`);
  const sheet = page.getByRole('dialog', { name: started.title });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Ändra tid' })).toHaveCount(0);
  await page.goto(`/admin/uppdrag/${started.id.slice(-6)}`);
  await expect(page.getByRole('textbox', { name: 'Sök uppdrag' })).toHaveValue(started.id.slice(-6));
  await expect(page.getByRole('button', { name: started.title, exact: true })).toBeVisible();
  expect(dispatchApi.writes).toEqual([]);
});

test('a completed job with a missing stop requires explicit review before payroll can use it', async ({ page, dispatchApi: api }) => {
  const job = api.assignments.find(item => item.title === completed)!;
  Object.assign(job, { actual_stop: null, invoiced: false });
  await page.route('**/rest/v1/assignment_logs?*', route => {
    if (route.request().method() !== 'GET') return route.fallback();
    return route.fulfill({ json: [{ id: 'log-1', company_id: job.company_id, assignment_id: job.id,
      action: 'status_changed', new_value: 'completed', created_at: '2026-09-08T07:02:42.000Z' }],
      headers: { 'access-control-allow-origin': '*' } });
  });
  await page.goto('/admin/assignments/' + job.id);
  const field = page.getByLabel('Faktisk stopptid i Sverige');
  await expect(field).toHaveValue('2026-09-08 09:02');
  expect(api.writes).toHaveLength(0);
  const save = page.getByRole('button', { name: 'Bekräfta och spara stopptid' });
  await field.fill('2026-09-08 06:30');
  await expect(save).toBeDisabled();
  await field.fill('2026-09-08 09:00');
  await save.click();
  await expect(field).toHaveCount(0);
  expect(api.writes).toHaveLength(1);
  expect(api.writes[0].body).toEqual({ actual_stop: '2026-09-08T07:00:00.000Z' });
  expect(api.writes[0].query.get('actual_stop')).toBe('is.null');
  expect(api.writes[0].query.get('invoiced')).toBe('eq.false');
  expect(api.logWrites).toContainEqual(expect.objectContaining({ action: 'stop_confirmed' }));
  expect(api.notificationRequests).toBe(0);
});
