import { test, expect } from './dispatch-fixture';
import type { Locator } from '@playwright/test';

async function expectReadableSurface(locator: Locator, mode: 'light' | 'dark') {
  // The root theme class can change a frame before the surface colors settle.
  await expect(async () => {
    const colors = await locator.evaluate(element => {
      const style = getComputedStyle(element);
      const rgb = (color: string) => (color.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
      const background = rgb(style.backgroundColor);
      const foreground = rgb(style.color);
      const luminance = (channels: number[]) => channels.map(value => {
        const channel = value / 255;
        return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
      }).reduce((total, value, index) => total + value * [.2126, .7152, .0722][index], 0);
      const bg = luminance(background);
      const fg = luminance(foreground);
      return { background: bg, foreground: fg, contrast: (Math.max(bg, fg) + .05) / (Math.min(bg, fg) + .05) };
    });
    expect(colors.contrast).toBeGreaterThanOrEqual(7);
    if (mode === 'dark') {
      expect(colors.background).toBeLessThan(.05);
      expect(colors.foreground).toBeGreaterThan(.7);
    } else {
      expect(colors.background).toBeGreaterThan(.85);
      expect(colors.foreground).toBeLessThan(.05);
    }
  }).toPass({ timeout: 1_000, intervals: [16, 33, 66, 100] });
}

test('function search includes secondary modules and opens the destination', async ({ page, dispatchApi }) => {
  await page.goto('/admin/assignments');
  await page.getByRole('button', { name: 'Sök funktioner', exact: true }).click();
  const search = page.getByRole('dialog', { name: 'Sök funktioner', exact: true });
  await expect(search).toBeVisible();
  await search.getByRole('combobox', { name: 'Sök funktioner', exact: true }).fill('godkännanden');
  await expect(search.getByRole('option', { name: 'Godkännanden', exact: true })).toBeVisible();
  await search.getByRole('option', { name: 'Godkännanden', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/approvals$/);
  await expect(search).toBeHidden();
  const navigation = page.getByRole('navigation', { name: 'Administration', exact: true });
  await expect(navigation.getByRole('link', { name: 'Godkännanden', exact: true })).toHaveAttribute('aria-current', 'page');
  expect(dispatchApi.writes).toHaveLength(0);
});

test('direct links keep a secondary destination visible without expanding the full sidebar', async ({ page }) => {
  await page.goto('/admin/approvals');
  await expect(page.getByRole('heading', { name: 'Attestering', exact: true })).toBeVisible();
  const navigation = page.getByRole('navigation', { name: 'Administration', exact: true });
  await expect(navigation.getByRole('link', { name: 'Godkännanden', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(navigation.getByRole('button', { name: 'Fler funktioner', exact: true })).toHaveAttribute('aria-expanded', 'false');
});

test('a deep-linked secondary filter is visible, survives reload and can be cleared', async ({ page, dispatchApi }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/admin/assignments?date=2026-09-08&filter=proof');
  const activeFilters = page.getByRole('region', { name: 'Aktiva filter', exact: true });
  await expect(activeFilters).toContainText('Saknar leveransbevis');
  await expect(page.getByRole('button', { name: 'Saknar leveransbevis', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Signerad leverans Täby', exact: true })).toBeVisible();
  await page.reload();
  await expect(activeFilters).toContainText('Saknar leveransbevis');
  await activeFilters.getByRole('button', { name: 'Rensa filter', exact: true }).click();
  await expect(activeFilters).toBeHidden();
  await expect(page.getByRole('button', { name: 'Pallgods Solna', exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(dispatchApi.writes).toHaveLength(0);
});

test('the planned KPI opens exactly the assignments counted in the overview', async ({ page }, testInfo) => {
  await page.goto('/admin');
  const planned = page.getByRole('link').filter({ hasText: 'Planerade idag' });
  await expect(planned).toContainText('1');
  const progress = page.getByText('Ej startade', { exact: true });
  await expect(progress).toBeVisible();
  await expect(progress.locator('xpath=following-sibling::dd')).toHaveText('3');
  const greetingDate = page.getByText('Tisdag 8 september', { exact: true });
  await expect(greetingDate).toBeVisible();
  await expect(greetingDate).toHaveCSS('text-transform', 'none');
  await page.screenshot({ path: testInfo.outputPath('workspace-desktop.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('workspace-mobile.png'), fullPage: true });
  await planned.click();
  const assignmentDate = page.getByRole('heading', { name: 'Tisdag 8 september', exact: true });
  await expect(assignmentDate).toHaveCSS('text-transform', 'none');
  await expect(page.getByRole('button', { name: 'Butiksrunda City', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pallgods Solna', exact: true })).toBeHidden();
});

test('calendar date labels keep Swedish sentence case across views', async ({ page }) => {
  await page.goto('/admin/calendar');
  const week = page.getByRole('heading', { name: /^7 sep\.? – 13 sep\.? 2026$/ });
  await expect(week).toBeVisible();
  await expect(week).toHaveCSS('text-transform', 'none');
  await page.getByRole('combobox', { name: 'Kalendervy' }).click();
  await page.getByRole('option', { name: 'Månad', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'September 2026', exact: true })).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('combobox', { name: 'Kalendervy' }).click();
  await page.getByRole('option', { name: 'Vecka', exact: true }).click();
  await expect(page.getByText(/^Tis\.? 8 sep\.? ·/).first()).toBeVisible();
});

test('missing assignment data never makes the driver page claim zero hours or no work', async ({ page }) => {
  await page.route('**/rest/v1/assignments*', route => route.fulfill({ status: 500, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"message":"Query failed"}' }));
  await page.goto('/admin/drivers');
  await expect(page.getByRole('alert')).toContainText('Uppdragsläget och timmarna kunde inte hämtas.');
  await expect(page.getByRole('button', { name: 'Utan uppdrag idag', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Aktiva', exact: true })).toBeDisabled();
  const row = page.getByRole('row').filter({ hasText: 'Erik Andersson' });
  await expect(row).toContainText('Uppdragsläge okänt');
  await expect(row).not.toContainText('0 h');
});

test('appearance changes real workspace and portal surfaces, persists after reload and follows the system', async ({ page, dispatchApi }, testInfo) => {
  await page.goto('/admin/settings');
  await page.getByRole('tab', { name: 'Utseende', exact: true }).click();
  const appearance = page.getByRole('tabpanel', { name: 'Utseende', exact: true });
  const panel = appearance.locator('.bg-card').first();
  await page.getByRole('button', { name: 'Mörkt läge', exact: true }).click();
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);
  await expectReadableSurface(panel, 'dark');

  await page.getByRole('button', { name: 'Sök funktioner', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Sök funktioner', exact: true });
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate(element => element.closest('.admin-geist-shell') === null)).toBe(true);
  await expectReadableSurface(dialog, 'dark');
  await expectReadableSurface(dialog.getByRole('combobox', { name: 'Sök funktioner', exact: true }), 'dark');
  await page.screenshot({ path: testInfo.outputPath('workspace-theme-dark.png'), fullPage: true });
  await page.keyboard.press('Escape');

  await page.reload();
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);
  await page.getByRole('tab', { name: 'Utseende', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Mörkt läge', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expectReadableSurface(panel, 'dark');
  await page.getByRole('button', { name: 'Ljust läge', exact: true }).click();
  await expect(page.locator('html')).toHaveClass(/\blight\b/);
  await expectReadableSurface(panel, 'light');
  await page.getByRole('button', { name: 'Sök funktioner', exact: true }).click();
  await expect(dialog).toBeVisible();
  await expectReadableSurface(dialog, 'light');
  await expectReadableSurface(dialog.getByRole('combobox', { name: 'Sök funktioner', exact: true }), 'light');
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Systemstandard', exact: true }).click();
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);
  await expectReadableSurface(panel, 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).toHaveClass(/\blight\b/);
  await expectReadableSurface(panel, 'light');
  expect(dispatchApi.writes).toHaveLength(0);
  expect(dispatchApi.settingsWrites).toHaveLength(0);
});

test('the office invites, sees and removes a colleague', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const me = '10000000-0000-4000-8000-000000000002';
  const users = [
    { user_id: me, full_name: 'Alex Transportledare', email: 'admin@example.test', removable: false },
    { user_id: '10000000-0000-4000-8000-000000000009', full_name: 'Kim Ägare', email: 'kim@example.test', removable: true },
  ];
  const invites: Record<string, unknown>[] = [];
  const mails: Record<string, unknown>[] = [];
  let refuse = true;
  await page.route('**/rest/v1/settings*', route => route.fulfill({ json: { id: 's', company_id: 'c', company_name: 'Nordic Transport' } }));
  await page.route('**/rest/v1/rpc/list_office_users', route => route.fulfill({ json: users }));
  await page.route('**/rest/v1/invitations*', route => {
    if (route.request().method() === 'DELETE') { invites.length = 0; return route.fulfill({ status: 204 }); }
    return route.fulfill({ json: invites });
  });
  await page.route('**/rest/v1/rpc/invite_office_user', route => {
    if (refuse) { refuse = false; return route.fulfill({ status: 400, json: { code: 'P0001', message: 'Adressen används av en förare. Använd en annan e-postadress för kontoret' } }); }
    const body = route.request().postDataJSON() as { p_email: string; p_name: string };
    invites.push({ id: 'i1', email: body.p_email, name: body.p_name, token: 'a0000000-0000-4000-8000-000000000001', expires_at: '2027-01-01T00:00:00Z' });
    return route.fulfill({ json: 'a0000000-0000-4000-8000-000000000001' });
  });
  await page.route('**/rest/v1/rpc/remove_office_user', route => {
    users.splice(users.findIndex(row => row.user_id === (route.request().postDataJSON() as { p_user_id: string }).p_user_id), 1);
    return route.fulfill({ status: 204 });
  });
  await page.route('**/functions/v1/send-email', route => { mails.push(route.request().postDataJSON()); return route.fulfill({ json: { success: true } }); });

  await page.goto('/admin/settings');
  await page.getByRole('button', { name: /Användare/ }).click();
  await expect(page.getByText('Alex Transportledare (du)')).toBeVisible();
  await page.getByRole('button', { name: 'Bjud in till kontoret' }).click();
  await page.getByLabel('Namn', { exact: true }).fill('Anna Kontor');
  await page.getByLabel('E-post', { exact: true }).fill('anna@example.test');
  await page.getByRole('button', { name: 'Skicka inbjudan' }).click();
  await expect(page.getByRole('alert')).toContainText('används av en förare');
  await page.getByRole('button', { name: 'Skicka inbjudan' }).click();
  await expect(page.getByText('Har inte svarat än')).toBeVisible();
  expect(mails).toHaveLength(1);
  expect(mails[0]).toMatchObject({ to: 'anna@example.test', templateName: 'driver-invite' });
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('kontor.png') });
  await page.getByRole('button', { name: 'Ta bort Kim Ägare' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Ta bort', exact: true }).click();
  await expect(page.getByText('Kim Ägare', { exact: true })).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
