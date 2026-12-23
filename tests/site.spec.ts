import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { features, me, api, projects, skills } from '../src/data/site';
import { suite } from '../src/scripts/api-tests';

test('page loads with no console errors or failed requests', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('response', (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Sonu');
  expect(problems).toEqual([]);
});

test('no accessibility violations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
});

test('nothing scrolls sideways', async ({ page }) => {
  await page.goto('/');
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const over = await page.evaluate(() => {
      document.body.style.overflowX = 'visible';
      return document.documentElement.scrollWidth - innerWidth;
    });
    expect(over, `overflow at ${width}px`).toBeLessThanOrEqual(0);
  }
});

test('every section link has a target', async ({ page }) => {
  await page.goto('/');
  const missing = await page.$$eval('a[href^="#"]', (as) =>
    as.map((a) => a.getAttribute('href')!).filter((h) => !document.querySelector(h)));
  expect(missing).toEqual([]);
});

test('animation runs, pauses and respects reduced motion', async ({ page }) => {
  await page.goto('/');
  const stats = page.locator('#stats');
  await expect(stats).not.toHaveText(/^0 checks/);
  await page.getByRole('button', { name: 'Pause animation' }).click();
  const frozen = await stats.textContent();
  await page.waitForTimeout(1200);
  await expect(stats).toHaveText(frozen!);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(page.getByRole('button', { name: 'Play animation' })).toBeVisible();
  await expect(stats).toHaveText(/^0 checks/);
});

test('bug report tool blocks incomplete reports and builds complete ones', async ({ page }) => {
  test.skip(!features.reportBug, 'feature is switched off');
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t: string) => { (window as any).copied = t; } } });
  });
  await page.goto('/');
  await page.locator('.top').getByRole('button', { name: 'Report a bug' }).click();
  const box = page.getByRole('dialog', { name: 'Report a bug' });
  await expect(box.locator('#report-env')).toContainText('Chrome');

  await box.getByRole('button', { name: 'Copy report' }).click();
  await expect(box.locator('#report-note')).toContainText('Still missing: a specific title');

  await box.getByLabel('Title').fill('Submit button does nothing');
  await box.getByRole('radio', { name: 'Major' }).check();
  await box.getByLabel('Steps to reproduce').fill('1. Open the page\n- Click Submit');
  await box.getByLabel('Expected result').fill('The form is sent');
  await box.getByLabel('Actual result').fill('the form is sent');
  await expect(box.locator('#report-score')).toContainText('4 of 5');
  await box.getByLabel('Actual result').fill('Nothing happens');
  await expect(box.locator('#report-score')).toContainText('Ready to send');

  await box.getByRole('button', { name: 'Copy report' }).click();
  const copied = await page.evaluate(() => (window as any).copied);
  expect(copied).toContain('Severity: Major');
  expect(copied).toContain('1. Open the page\n2. Click Submit');

  const { violations } = await new AxeBuilder({ page }).include('#report').analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(box).toBeHidden();
});

test('API returns the same data the page shows', async ({ request }) => {
  for (const [name, expected] of Object.entries(api)) {
    const res = await request.get(`/api/v1/${name}.json`);
    expect(res.status(), name).toBe(200);
    expect(await res.json(), name).toEqual(expected);
  }
});

test('API testing section passes every check', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Run all tests' }).click();
  const total = Object.values(suite).flat().length;
  await expect(page.locator('#api-status')).toHaveText(`${total} of ${total} checks passed across 6 endpoints.`);
  await expect(page.locator('.ends i.ok')).toHaveCount(6);
});

test('API testing section reports a failure when the API breaks', async ({ page }) => {
  await page.route('**/api/v1/me.json', (r) => r.fulfill({ status: 500, body: 'broken' }));
  await page.goto('/');
  await page.locator('[data-endpoint="me"]').click();
  await expect(page.locator('#api-checks')).toContainText('Fail: Status is 200');
  await expect(page.locator('[data-endpoint="me"]')).toContainText('Fail');
});

test('contact form blocks bad input', async ({ page }) => {
  await page.goto('/');
  const form = page.locator('#contact-form');
  await form.getByLabel('Your name').fill('Test');
  await form.getByLabel('Your email').fill('not-an-email');
  await form.getByRole('button').click();
  expect(await form.evaluate((f: HTMLFormElement) => f.checkValidity())).toBe(false);
  await expect(page.locator('#form-note')).toBeEmpty();
});

test('CV downloads as a PDF', async ({ request }) => {
  const res = await request.get(me.resume);
  expect(res.status()).toBe(200);
  expect((await res.body()).subarray(0, 5).toString()).toBe('%PDF-');
});

test('page is readable without JavaScript', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('http://localhost:4329/');
  for (const p of projects) await expect(page.getByRole('heading', { name: p.title, exact: true })).toBeVisible();
  await ctx.close();
});

test('every bug on the page can be caught', async ({ page }) => {
  await page.goto('/');
  const counter = page.locator('#hunt');
  for (let i = 1; i <= 5; i++) {
    await counter.click();
    await page.keyboard.press('Enter');
    await expect(counter).toContainText(`${i}/5`);
  }
  await expect(page.locator('#toast')).toContainText('All 5 bugs caught');
});

test('toolkit filter shows the right skills', async ({ page }) => {
  await page.goto('/');
  const expected = skills.flatMap((g) => g.items).filter((s) => s.usedAt?.includes('Sterling Wells')).length;
  await page.getByRole('button', { name: 'Sterling Wells', exact: true }).click();
  await expect(page.locator('.kit li.hit')).toHaveCount(expected);
  await expect(page.locator('#kit-count')).toContainText(`${expected} of`);
  await page.getByRole('button', { name: 'Playwright', exact: true }).focus();
  await expect(page.locator('.k1 .where')).toHaveText('Playwright: Brahmabyte, this site');
});

test('bug demo switches between pass and fail', async ({ page }) => {
  test.skip(!features.sampleReport, 'section is switched off');
  await page.goto('/');
  await page.getByRole('button', { name: 'problem_user' }).click();
  await expect(page.locator('#verdict')).toContainText('Fail');
  await page.getByRole('button', { name: 'standard_user' }).click();
  await expect(page.locator('#verdict')).toContainText('Pass');
});

test('inspect mode reports size and contrast', async ({ page, isMobile }) => {
  test.skip(isMobile, 'needs a mouse');
  await page.goto('/');
  await page.getByRole('button', { name: 'Inspect' }).click();
  await page.getByRole('link', { name: 'See my work' }).hover();
  await expect(page.locator('#probe')).toContainText(/a .* px text|a .*contrast \d+\.\d:1 pass/);
  await page.keyboard.press('Escape');
  await expect(page.locator('#probe')).toBeHidden();
});

test('loading screen finishes, and shows once per visit', async ({ page }) => {
  await page.goto('/');
  const loader = page.locator('#loader');
  await expect(loader).toBeVisible();
  await expect(loader.locator('li.pass')).toHaveCount(4);
  await expect(loader).toHaveCount(0, { timeout: 4000 });
  await page.reload();
  await expect(loader).toBeHidden();
});

test('text lights up as you scroll', async ({ page }) => {
  await page.goto('/');
  const unlit = page.locator('#about .lead .w:not(.on)');
  expect(await unlit.count()).toBeGreaterThan(20);
  await page.locator('#toolkit h2').evaluate((e) => e.scrollIntoView({ behavior: 'instant' as ScrollBehavior }));
  await expect(unlit).toHaveCount(0);
});

test('toolkit rows keep their size when highlighted', async ({ page, isMobile }) => {
  test.skip(isMobile, 'needs a mouse');
  await page.goto('/');
  const heights = () => page.$$eval('.kit .card', (c) => c.map((x) => (x as HTMLElement).offsetHeight));
  const before = await heights();
  for (const name of ['ClickUp', 'Postman', 'Python']) {
    await page.getByRole('button', { name, exact: true }).hover({ timeout: 5000 });
    expect(await heights()).toEqual(before);
  }
});
