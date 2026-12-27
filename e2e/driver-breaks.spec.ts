import { test, expect } from './dispatch-fixture';

const json = (body: unknown) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body), headers: { 'access-control-allow-origin': '*' } });

test('föraren registrerar rast i mobilen och kontoret ser den i tidrapporten', async ({ page, context, dispatchApi }) => {
  const driver = dispatchApi.assignments[4].driver!;
  const breaks: { id: string; driver_id: string; started_at: string; ended_at: string | null }[] = [];
  let role = 'driver';
  await context.route('**/rest/v1/user_roles*', route => route.fulfill(json([{ role, company_id: driver.company_id }])));
  await context.route('**/rest/v1/driver_breaks*', route => route.fulfill(json(breaks)));
  await context.route('**/rest/v1/rpc/save_driver_break', route => {
    if (route.request().method() === 'OPTIONS') return route.fallback();
    const { p_id, p_started_at, p_ended_at } = route.request().postDataJSON();
    const saved = breaks.find(rest => rest.id === p_id);
    if (saved) saved.ended_at = p_ended_at;
    else breaks.push({ id: p_id, driver_id: signedIn, started_at: p_started_at, ended_at: p_ended_at });
    return route.fulfill(json(breaks[0]));
  });
  let signedIn = '';

  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(new Date('2026-09-08T05:45:00Z'));
  await page.goto('/driver/time-report');
  signedIn = await page.evaluate(() => JSON.parse(localStorage.getItem('sb-dispatch-fixture-auth-token')!).user.id);
  await page.getByRole('button', { name: 'Börja rast' }).click();
  await expect(page.getByText('kl. 07:45')).toBeVisible();
  await page.clock.setFixedTime(new Date('2026-09-08T06:15:00Z'));
  await page.screenshot({ path: 'test-results/dispatch/rast-pagar-390.png' });
  await page.getByRole('button', { name: 'Avsluta rast' }).click();
  await expect(page.getByText('07:45–08:15')).toBeVisible();
  await expect(page.getByText('30 min')).toBeVisible();

  await page.getByText('Lägg till en rast i efterhand').click();
  await page.getByLabel('Började').fill('06:00');
  await page.getByLabel('Slutade').fill('06:10');
  await page.getByRole('button', { name: 'Spara rasten' }).click();
  await expect(page.getByText('06:00–06:10')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: 'test-results/dispatch/rast-klar-390.png', fullPage: true });

  // The office sees the same break on the shift it was taken in.
  role = 'admin';
  breaks.forEach(rest => { rest.driver_id = driver.id; });
  breaks.splice(1);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.clock.setFixedTime(new Date('2026-09-08T08:30:00Z'));
  await page.goto('/admin/reports');
  const row = page.getByRole('row', { name: new RegExp(driver.full_name) }).first();
  await expect(row).toContainText('30 min');
  await expect(row).toContainText('07:45–08:15');
  await page.screenshot({ path: 'test-results/dispatch/rast-kontor.png' });
});
