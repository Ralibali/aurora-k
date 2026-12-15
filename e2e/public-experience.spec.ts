import { test, expect } from '@playwright/test';
import { FIXED_NOW, installDispatchFixture } from './dispatch-fixture';

test.use({ viewport: { width: 390, height: 844 } });

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    localStorage.setItem('aurora_ga4_consent_v1', JSON.stringify({ version: 2, analytics: false, timestamp: Date.now() }));
  });
  await context.routeWebSocket('**', socket => {
    if (new URL(socket.url()).hostname === '127.0.0.1') socket.connectToServer();
    else socket.close();
  });
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === 'http://127.0.0.1:4175') return route.continue();
    // Nothing from this public-site check may reach a live API or analytics endpoint.
    return route.abort();
  });
});

test('mobile login recovers from rejected credentials and restores the protected page after reload', async ({ page, context }) => {
  await page.clock.setFixedTime(new Date(FIXED_NOW));
  await installDispatchFixture(context, { signedIn: false });
  let attempts = 0;
  await page.route('**/auth/v1/token?grant_type=password', async route => {
    if (route.request().method() !== 'POST') return route.fallback();
    attempts++;
    const credentials = route.request().postDataJSON();
    expect(credentials.email).toBe('admin@example.test');
    if (credentials.password === 'correct-test-password') return route.fallback();
    return route.fulfill({
      status: 400, json: { code: 'invalid_credentials', message: 'Invalid login credentials' },
      headers: { 'access-control-allow-origin': '*' },
    });
  });

  await page.goto('/admin/approvals');
  await expect(page.getByRole('heading', { name: 'Välkommen tillbaka' })).toBeVisible();
  await page.getByLabel('E-post', { exact: true }).fill('admin@example.test');
  const password = page.getByLabel('Lösenord', { exact: true });
  const submit = page.getByRole('button', { name: 'Logga in', exact: true });
  await password.fill('incorrect-test-password');
  await submit.click();
  await expect(page.locator('form [role="alert"]')).toContainText('Fel e-post eller lösenord');
  await expect(submit).toBeEnabled();
  await password.fill('correct-test-password');
  await submit.click();
  await expect(page).toHaveURL(/\/admin\/approvals$/);
  const heading = page.getByRole('heading', { name: 'Attestering', exact: true });
  await expect(heading).toBeVisible();
  await page.reload();
  await expect(heading).toBeVisible();
  expect(attempts).toBe(2);
});

test('the homepage keeps the hero styling while exposing the topic as its only H1', async ({ page }) => {
  await page.goto('/');
  const title = page.getByRole('heading', { level: 1, name: 'Transportledningssystem för små åkerier', exact: true });
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(title).toHaveClass('hero-eyebrow');
  await expect(title).toHaveCSS('font-size', '11px');
  const slogan = page.locator('p.hero-title');
  await expect(slogan).toHaveText('Allt ditt åkeri behöver, på ett ställe.');
  await expect(slogan).toHaveCSS('font-weight', '500');
  const mobileSize = await slogan.evaluate(el => parseFloat(getComputedStyle(el).fontSize));
  expect(mobileSize).toBeGreaterThan(30);

  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(title).toHaveCSS('font-size', '12px');
  await expect(slogan).toHaveCSS('font-size', '60px');
});

test('one mobile menu owns focus and its guide link reaches a searchable page', async ({ page }) => {
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'Öppna meny', exact: true });
  await trigger.click();
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await expect(page.getByRole('navigation', { name: 'Mobilmeny' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.getByRole('dialog').getByRole('button', { name: 'Boka demo', exact: true }).click();
  const demo = page.getByRole('dialog', { name: 'Boka 15 min demo', exact: true });
  await expect(demo).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await demo.getByRole('button', { name: 'Stäng', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await trigger.click();
  await page.getByRole('navigation', { name: 'Mobilmeny' }).getByRole('link', { name: 'Kunskapsbank' }).click();
  await expect(page).toHaveURL(/\/blogg$/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('searchbox', { name: 'Sök bland guider' }).fill('ord-som-inte-finns-98765');
  await expect(page.getByRole('heading', { name: 'Ingen guide matchar just nu.' })).toBeVisible();
  await page.getByRole('button', { name: 'Visa alla guider', exact: true }).click();
  await expect(page.locator('.journal-card').first()).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('the English demo can be closed and reopened from its route without duplicate dialogs', async ({ page }) => {
  await page.goto('/en/book');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toHaveCount(1);
  await expect(dialog.getByRole('heading', { name: 'Book a 15 min demo', exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page).toHaveURL(/\/en$/);
  await expect(dialog).toHaveCount(0);

  await page.getByRole('navigation', { name: 'Learn more', exact: true }).getByRole('link', { name: 'Book a demo', exact: true }).click();
  await expect(page).toHaveURL(/\/en\/book$/);
  await expect(dialog).toHaveCount(1);
  await expect(dialog.getByRole('button', { name: 'Close', exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page).toHaveURL(/\/en$/);
  await expect(dialog).toHaveCount(0);
});

test('a failed demo request preserves the form, retries once and only then confirms', async ({ page }) => {
  let attempts = 0;
  let notifications = 0;
  const answers: string[] = [];
  let notificationMessage = '';
  await page.route('https://dispatch-fixture.supabase.co/**', route => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': '*' };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (url.pathname === '/rest/v1/leads' && request.method() === 'POST') {
      attempts++;
      answers.push(request.postDataJSON().heard_about);
      return route.fulfill({ status: attempts === 1 ? 503 : 201, headers, contentType: 'application/json', body: JSON.stringify(attempts === 1 ? { message: 'Test failure' } : []) });
    }
    if (url.pathname === '/functions/v1/send-email' && request.method() === 'POST') {
      notifications++;
      notificationMessage = request.postDataJSON().templateData.message;
      return route.fulfill({ status: 200, headers, contentType: 'application/json', body: '{}' });
    }
    return route.abort();
  });
  await page.goto('/boka-demo');
  await page.getByLabel('Ditt namn *').fill('Testperson');
  await page.getByLabel('Företag *').fill('Teståkeriet');
  await page.getByLabel('E-post *').fill('test@example.test');
  const referral = page.getByLabel('Hur hittade du oss? (valfritt)', { exact: true });
  await expect(referral).toHaveValue('');
  await referral.selectOption('chatgpt_ai');
  const submit = page.getByRole('button', { name: 'Boka kostnadsfri demo', exact: true });
  await submit.click();
  await expect(page.getByRole('alert')).toContainText('Något gick fel');
  await expect(page.getByLabel('Företag *')).toHaveValue('Teståkeriet');
  await expect(submit).toBeEnabled();
  await expect(referral).toHaveValue('chatgpt_ai');
  expect(notifications).toBe(0);
  await submit.click();
  await expect(page.getByRole('heading', { name: 'Tack! Vi har fått din förfrågan.' })).toBeVisible();
  await expect.poll(() => notifications).toBe(1);
  expect(attempts).toBe(2);
  expect(answers).toEqual(['chatgpt_ai', 'chatgpt_ai']);
  expect(notificationMessage).toContain('Hittade oss via: ChatGPT eller annan AI');
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('a transport request validates accessibly and retries with the same booking reference', async ({ page }) => {
  const submissions: Record<string, unknown>[] = [];
  await page.route('https://dispatch-fixture.supabase.co/functions/v1/public-booking', route => {
    const request = route.request();
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': '*' };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    submissions.push(request.postDataJSON());
    return route.fulfill({
      status: submissions.length === 1 ? 503 : 200,
      headers,
      contentType: 'application/json',
      body: JSON.stringify(submissions.length === 1
        ? { error: 'Bokningen kunde inte verifieras. Försök igen om en stund.' }
        : { order_number: 'AT-TEST123456' }),
    });
  });
  await page.goto('/boka/kranbilsakarna');
  const submit = page.getByRole('button', { name: 'Skicka transportförfrågan', exact: true });
  await submit.click();
  await expect(page.getByRole('alert')).toHaveText('Välj typ av uppdrag.');
  await expect(page.getByRole('button', { name: 'Kranbil', exact: true })).toBeFocused();
  expect(submissions).toHaveLength(0);
  await page.getByRole('button', { name: 'Budbil', exact: true }).click();
  await page.getByLabel('Hämtningsadress *').fill('Testgatan 1, Stockholm');
  await page.getByLabel('Leveransadress', { exact: true }).fill('Testvägen 2, Uppsala');
  await page.getByLabel('Önskat datum *').fill('2027-01-15');
  await page.getByLabel('Önskad tid', { exact: true }).fill('09:30');
  await page.getByLabel('Vad ska transporteras? *').fill('Två pallar testgods');
  await page.getByLabel('Företag', { exact: true }).fill('Teståkeriet');
  await page.getByLabel('Kontaktperson *').fill('Testperson');
  await page.getByLabel('Telefon *').fill('0700000000');
  await page.getByLabel('E-post *').fill('booking@example.test');
  await submit.click();
  await expect(page.getByRole('alert')).toContainText('Bokningen kunde inte verifieras.');
  await expect(page.getByLabel('Hämtningsadress *')).toHaveValue('Testgatan 1, Stockholm');
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(page.getByRole('heading', { name: 'Tack! Vi har tagit emot din förfrågan.' })).toBeVisible();
  await expect(page.getByText('AT-TEST123456', { exact: true })).toBeVisible();
  expect(submissions).toHaveLength(2);
  expect(submissions[1]).toEqual(submissions[0]);
  expect(submissions[0]).toMatchObject({
    request_id: expect.any(String),
    website: '',
    slug: 'kranbilsakarna',
    customer_name: 'Teståkeriet',
    customer_email: 'booking@example.test',
    customer_phone: '0700000000',
    preferred_date: '2027-01-15 09:30',
    title: 'Budbil - Testgatan 1, Stockholm',
    description: expect.stringContaining('Leverans: Testvägen 2, Uppsala'),
    attachment_paths: [],
  });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('the example demo displays fictional orders without asking for a shared login', async ({ page }) => {
  let sharedLogins = 0;
  await page.route('**/functions/v1/demo-login', route => {
    sharedLogins++;
    return route.abort();
  });
  await page.goto('/demo');
  await expect(page.getByRole('heading', { name: 'Åkeridemo', exact: true })).toBeVisible();
  await expect(page.getByText('Alla uppgifter i demon är fiktiva.', { exact: false })).toBeVisible();
  const options = page.getByRole('region', { name: 'Exempeluppdrag' }).getByRole('button');
  await expect(options.first()).toHaveAttribute('aria-pressed', 'true');
  await options.nth(1).click();
  await expect(options.nth(1)).toHaveAttribute('aria-pressed', 'true');
  expect(sharedLogins).toBe(0);
});

for (const signed of [true, false]) {
test(signed ? 'a PDF attachment uploads only after the accepted booking returns a signed grant' :
  'an older booking server gives a receipt and instructions without an unsigned upload', async ({ page }) => {
  const events: string[] = [];
  let attachmentPath: string | undefined;
  const headers = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST, PUT, OPTIONS', 'access-control-allow-headers': '*' };
  await page.route('https://dispatch-fixture.supabase.co/**', route => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const path = new URL(req.url()).pathname;
    if (path === '/functions/v1/public-booking') {
      events.push('booking');
      const body = req.postDataJSON();
      expect(body.upload_nonce).toEqual(expect.any(String));
      expect(body.upload_nonce).not.toBe(body.request_id);
      expect(body.attachment_paths).toEqual([`public/${body.request_id}/0-underlag.pdf`]);
      attachmentPath = body.attachment_paths[0];
      return route.fulfill({ status: 201, headers, json: {
        order_number: 'AT-PDF123456', ...(signed ? { uploads: [{ path: attachmentPath, token: 'test-grant' }] } : {}),
      } });
    }
    if (path.startsWith('/storage/v1/object/')) {
      events.push('upload');
      expect(path).toBe('/storage/v1/object/upload/sign/booking-attachments/' + attachmentPath);
      return route.fulfill({ status: 200, headers, json: { Key: attachmentPath } });
    }
    return route.abort();
  });
  await page.goto('/boka/kranbilsakarna');
  await page.getByRole('button', { name: 'Budbil', exact: true }).click();
  await page.getByLabel('Hämtningsadress *').fill('Testgatan 1, Stockholm');
  await page.getByLabel('Önskat datum *').fill('2027-01-15');
  await page.getByLabel('Vad ska transporteras? *').fill('Testgods');
  await page.getByLabel('Kontaktperson *').fill('Testperson');
  await page.getByLabel('Telefon *').fill('0700000000');
  await page.getByLabel('E-post *').fill('booking@example.test');
  await page.getByLabel('Bilagor', { exact: true }).setInputFiles({
    name: 'underlag.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%%EOF'),
  });
  expect(events).toHaveLength(0);
  await page.getByRole('button', { name: 'Skicka transportförfrågan', exact: true }).click();
  await expect(page.getByText('AT-PDF123456', { exact: true })).toBeVisible();
  if (!signed) await expect(page.getByRole('alert')).toContainText('Bilagorna kunde inte skickas');
  expect(events).toEqual(signed ? ['booking', 'upload'] : ['booking']);
});
}

test('booking requests require a specific transport company link', async ({ page }) => {
  await page.goto('/boka');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Öppna länken från ditt åkeri');
  await expect(page.locator('form')).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await page.goto('/boka/kranbilsakarna');
  await expect(page.getByText('Kranbilsåkarna · Transportförfrågan')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

test('admin shares the signed-in company’s booking link and never defaults to a different recipient', async ({ page, context }) => {
  await page.clock.setFixedTime(new Date(FIXED_NOW));
  await installDispatchFixture(context);
  let slug: string | null = 'akeri-norr';
  await page.route('**/rest/v1/companies?*', async route => {
    const params = new URL(route.request().url()).searchParams;
    if (params.get('select') !== 'public_booking_slug' || route.request().method() !== 'GET') return route.fallback();
    expect(params.get('id')).toBe('eq.10000000-0000-4000-8000-000000000001');
    await route.fulfill({ json: { public_booking_slug: slug }, headers: { 'access-control-allow-origin': '*' } });
  });
  await page.route('**/rest/v1/booking_requests?*', route => route.request().method() === 'GET'
    ? route.fulfill({ json: [], headers: { 'access-control-allow-origin': '*' } }) : route.fallback());
  await page.goto('/admin/booking-requests');
  await expect(page.getByRole('link', { name: 'Öppna publik bokning' })).toHaveAttribute('href', '/boka/akeri-norr');
  await expect(page.getByRole('link', { name: 'Testa bokningssidan' })).toHaveAttribute('href', '/boka/akeri-norr');
  slug = null;
  await page.reload();
  await expect(page.getByText(/Företaget saknar en egen bokningslänk/)).toBeVisible();
  await expect(page.locator('a[href^="/boka"]')).toHaveCount(0);
});

test('English product navigation stays in English and explicitly labels the Swedish documents', async ({ page }) => {
  await page.goto('/en');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Transport management for small Swedish hauliers');
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('navigation', { name: 'Mobile navigation' }).getByText('FAQ').click();
  await expect(page).toHaveURL(/\/en#faq$/);
  await expect(page.getByRole('navigation', { name: 'Product', exact: true }).getByText('Transport planning')).toHaveAttribute('href', /#dispatch$/);
  await expect(page.getByRole('link', { name: 'Terms (Swedish)' })).toBeVisible();
});

test('Fortnox prerequisites, price aliases and missing pages work at 390px', async ({ page }) => {
  await page.goto('/fortnox');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Fortnox');
  await expect(page.getByText(/Kopplingen kräver konfiguration/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  for (const path of ['/pris', '/priser']) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/vad-kostar-transportledningssystem$/);
  }
  for (const path of ['/finnsinte123', '/en/finnsinte', '/blogg/okand-guide']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sidan hittades inte.');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://auroratransport.se' + path);
  }
});
