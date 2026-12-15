import type { Page } from '@playwright/test';
import { test, expect } from './dispatch-fixture';

async function fillAssignment(page: Page, service: string) {
  await page.goto('/admin/assignments/new');
  await page.getByLabel('Uppdragstyp', { exact: true }).click();
  await page.getByRole('option', { name: service, exact: true }).click();
  await page.getByLabel('Kund', { exact: true }).click();
  await page.getByRole('option', { name: 'Nordic Distribution' }).click();
  await page.getByLabel('Arbetsplats / hämtningsadress', { exact: true }).fill('Industrigatan 10, Linköping');
  await page.getByLabel('Datum och starttid').fill('2026-09-28T08:00');
  await page.getByLabel('Tilldela förare', { exact: true }).click();
  await page.getByRole('option', { name: 'Erik Andersson' }).click();
}

test('creates a container swap when company settings are missing, with a complete driver brief', async ({ page, dispatchApi }, testInfo) => {
  dispatchApi.missingDriverSettings = true;
  await fillAssignment(page, 'Container – byte');
  await expect(page.getByText('Företaget saknar sparade förval.', { exact: false })).toBeVisible();
  await page.getByLabel('Container ut – ID').fill('C-024');
  await page.getByLabel('Container in – ID').fill('C-018');
  await page.getByLabel('Volym (m³)').fill('10');
  await page.getByLabel('Material / avfallsslag').fill('Trä');
  await page.getByLabel('Planerat hämtdatum').fill('2026-10-05');
  await page.getByLabel('Avtalad dygnshyra (kr exkl. moms)').fill('80');
  await page.getByLabel('Kontakt på plats').fill('Platschef, 0700000000');
  await page.screenshot({ path: testInfo.outputPath('container-desktop.png'), fullPage: true });
  await page.getByRole('button', { name: 'Skapa uppdrag', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/assignments$/);
  expect(dispatchApi.assignmentCreates).toHaveLength(1);
  expect(dispatchApi.assignmentCreates[0]).toHaveLength(1);
  expect(dispatchApi.assignmentCreates[0][0]).toMatchObject({
    service_type: 'Container – byte', require_signature: true, require_photo: true,
    company_id: '10000000-0000-4000-8000-000000000001',
    scheduled_start: '2026-09-28T06:00:00.000Z',
  });
  expect(dispatchApi.assignmentCreates[0][0].instructions).toContain('Container in: C-018');
  expect(dispatchApi.assignmentCreates[0][0].instructions).toContain('80 kr/dygn');
});

test('retains crane details after a database error and retries without a saved partial series', async ({ page, dispatchApi }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await fillAssignment(page, 'Kranbil – lyft');
  await page.getByLabel('Gods / lyftobjekt').fill('Maskin');
  await page.getByLabel('Uppgiven vikt (kg)').fill('2500');
  await page.getByLabel('Önskad räckvidd (m)').fill('12');
  await page.screenshot({ path: testInfo.outputPath('crane-mobile.png'), fullPage: true });
  await page.getByRole('switch').last().click();
  await page.getByLabel('Upprepa till och med').fill('2026-10-12');
  dispatchApi.failNextMutation = true;
  await page.getByRole('button', { name: 'Skapa uppdrag', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Kontrollera vald kund' })).toBeVisible();
  await expect(page.getByLabel('Uppgiven vikt (kg)')).toHaveValue('2500');
  expect(dispatchApi.assignmentCreates[0]).toHaveLength(3);
  expect(dispatchApi.assignments).toHaveLength(7);
  await page.getByRole('button', { name: 'Skapa uppdrag', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/assignments$/);
  expect(dispatchApi.assignments).toHaveLength(10);
  expect(dispatchApi.assignmentCreates).toHaveLength(2);
  expect(dispatchApi.assignmentCreates[1].every(row => String(row.instructions).includes('Uppgiven vikt: 2500 kg'))).toBe(true);
});

test('does not silently replace a failed settings request with defaults', async ({ page, dispatchApi }) => {
  dispatchApi.settingsReadError = true;
  await fillAssignment(page, 'Kranbil – lyft');
  await page.getByRole('button', { name: 'Skapa uppdrag', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'standardkrav kunde inte hämtas' })).toBeVisible();
  expect(dispatchApi.assignmentCreates).toHaveLength(0);
});

test('stores shipment details, references and dangerous goods with a capacity demand for route planning', async ({ page, dispatchApi }, testInfo) => {
  await page.goto('/admin/assignments/new');
  await page.getByText('Fyll i från en ordertext').click();
  await page.getByPlaceholder(/Klistra in t.ex./).fill('Hämta 3 pallar hos Byggmax Linköping kl 08:00 och kör till Motala. 12 kolli, totalt 840 kg. Er ref: PO-55812');
  await page.getByRole('button', { name: 'Tolka och fyll i' }).click();
  await expect(page.getByLabel('Kundens referens')).toHaveValue('PO-55812');
  await expect(page.getByLabel('Pallplatser')).toHaveValue('3');
  await expect(page.getByLabel('Vikt, kg')).toHaveValue('840');
  await page.getByLabel('Kund', { exact: true }).click();
  await page.getByRole('option', { name: 'Nordic Distribution' }).click();
  await page.getByLabel('Datum och starttid').fill('2026-09-28T08:00');
  await page.getByLabel('Tilldela förare', { exact: true }).click();
  await page.getByRole('option', { name: 'Erik Andersson' }).click();
  await page.getByLabel('Kontakt vid leverans').fill('Lager Motala 0141-12 34 56');
  await page.getByLabel('Farligt gods (ADR)').click();
  await page.getByRole('button', { name: 'Skapa uppdrag', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'UN-nummer' })).toBeVisible();
  expect(dispatchApi.assignmentCreates).toHaveLength(0);
  await page.getByLabel('Uppgifter från avsändarens transporthandling').fill('UN 1203 Bensin, 3, II, 200 l');
  await page.screenshot({ path: testInfo.outputPath('shipment-desktop.png'), fullPage: true });
  await page.getByRole('button', { name: 'Skapa uppdrag', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/assignments$/);
  expect(dispatchApi.assignmentCreates[0][0]).toMatchObject({
    customer_reference: 'PO-55812', package_count: 12, pallet_places: 3, weight_kg: 840, route_demand: 3,
    dangerous_goods: true, dangerous_goods_note: 'UN 1203 Bensin, 3, II, 200 l', delivery_contact: 'Lager Motala 0141-12 34 56',
  });
  expect(dispatchApi.assignmentCreates[0][0]).not.toHaveProperty('volume_m3');
});

test('keeps an interpreted Swedish order after Escape until the user confirms discarding it', async ({ page, dispatchApi }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/admin/assignments/new');
  await page.getByText('Fyll i från en ordertext').click();
  const text = 'Hämta 2 pallar hos Byggmax Linköping den 3 december 2026 kl 09:30 och kör till Motala.';
  await page.getByPlaceholder(/Klistra in t.ex./).fill(text);
  await page.getByRole('button', { name: 'Tolka och fyll i' }).click();
  await expect(page.getByLabel('Hämtningsadress', { exact: true })).toHaveValue('Byggmax Linköping');
  await expect(page.getByLabel('Leveransadress', { exact: true })).toHaveValue('Motala');
  await expect(page.getByLabel('Datum och starttid')).toHaveValue('2026-12-03 09:30');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.getByRole('button', { name: 'Fortsätt redigera' }).click();
  await expect(page.getByRole('alertdialog')).toBeHidden();
  await expect(page.getByLabel('Anteckning', { exact: true })).toHaveValue(text);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Kasta uppdrag' }).click();
  await expect(page).toHaveURL(/\/admin\/assignments$/);
  expect(dispatchApi.assignmentCreates).toHaveLength(0);
});

test.describe('A dispatcher abroad using an English locale', () => {
  test.use({ locale: 'en-US', timezoneId: 'America/New_York', viewport: { width: 390, height: 844 } });

  test('rejects oversized years and keeps a 24-hour time when selecting another calendar day', async ({ page, dispatchApi }) => {
    await fillAssignment(page, 'Kranbil – lyft');
    const start = page.getByLabel('Datum och starttid');
    await start.fill('202609-12-03 09:30');
    await page.getByRole('button', { name: 'Skapa uppdrag', exact: true }).click();
    await expect(start).toHaveAttribute('aria-invalid', 'true');
    expect(dispatchApi.assignmentCreates).toHaveLength(0);
    await start.fill('2026-12-02 19:45');
    await page.getByRole('button', { name: 'Öppna kalender' }).first().click();
    await expect(page.getByText('december 2026', { exact: true })).toBeVisible();
    const day = page.getByRole('gridcell', { name: '3', exact: true });
    const adjacent = page.getByRole('gridcell', { name: '4', exact: true });
    await expect(day).toBeVisible();
    expect((await day.boundingBox())!.y).toBe((await adjacent.boundingBox())!.y);
    await day.click();
    await expect(start).toHaveValue('2026-12-03 19:45');
    await page.getByRole('button', { name: 'Skapa uppdrag', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/assignments$/);
    expect(dispatchApi.assignmentCreates[0][0].scheduled_start).toBe('2026-12-03T18:45:00.000Z');
  });
});
