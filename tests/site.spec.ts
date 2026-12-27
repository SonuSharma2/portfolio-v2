import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { me, api, featured, projects, skills } from '../src/data/site';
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

test('search engines get a sitemap and profile details', async ({ page, request }) => {
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('Sitemap: https://sonusharma.com.np/sitemap.xml');
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  await page.goto('/');
  const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
  expect(await sitemap.text()).toContain(`<loc>${canonical}</loc>`);
  const person = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  for (const link of [me.github, me.linkedin, me.instagram]) {
    expect(person.sameAs).toContain(link);
    await expect(page.locator(`#contact a[href="${link}"]`)).toHaveCount(1);
  }
  expect((await request.get(new URL(person.image).pathname)).status()).toBe(200);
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

test('toolkit shows every skill once', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.tool')).toHaveCount(featured.length);
  for (const s of skills.flatMap((g) => g.items)) {
    if (!featured.some((f) => f.skill === s.name)) { await expect(page.locator('.also')).toContainText(s.name); continue; }
    const card = page.locator('.tool', { has: page.getByRole('heading', { name: s.short ?? s.name, exact: true }) });
    await expect(card).toHaveCount(1);
    await expect(card.locator('.place')).toHaveText(s.usedAt!);
  }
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

test('toolkit cards appear on scroll, animate, and stop when paused', async ({ page }) => {
  await page.goto('/');
  const faint = () => page.$$eval('.tool', (els) => els.filter((e) => getComputedStyle(e).opacity !== '1').length);
  const frame = () => page.$$eval('.scene', (els) => els.map((e) => e.innerHTML).join());
  expect(await faint()).toBe(featured.length);
  for (const c of await page.locator('.tool').all()) await c.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior }));
  await expect.poll(faint).toBe(0);
  const first = await frame();
  await expect.poll(async () => (await frame()) !== first).toBe(true);
  await page.locator('#motion').evaluate((b: HTMLElement) => b.click());
  const frozen = await frame();
  await page.waitForTimeout(500);
  expect(await frame()).toBe(frozen);
  await expect(page.locator('.scene .result')).toHaveCSS('opacity', '1');
  const spills = await page.$$eval('.scene text', (els) => els.filter((e) => {
    const t = e.getBoundingClientRect(), box = e.closest('.tool')!.getBoundingClientRect();
    return t.left < box.left || t.right > box.right || t.top < box.top || t.bottom > box.bottom;
  }).map((e) => e.textContent));
  expect(spills).toEqual([]);
});

test('headings and project cards animate in and end up fully visible', async ({ page }) => {
  await page.goto('/');
  const hidden = page.locator('#work h2 .word span').first();
  await expect(hidden).toHaveCSS('opacity', '0');
  for (const el of await page.locator('main h2, .stack .case').all()) {
    await el.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior }));
    await expect(el).toHaveClass(/\bin\b/);
  }
  const faint = () => page.$$eval('main h2 .word span, .stack .case > *', (els) => els.filter((e) => getComputedStyle(e).opacity !== '1').length);
  await expect.poll(faint).toBe(0);
});

test('pausing animation leaves headings and cards visible', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Pause animation' }).click();
  expect(await page.$$eval('main h2 .word span, .stack .case > *', (els) => els.filter((e) => getComputedStyle(e).opacity !== '1').length)).toBe(0);
});

test('project cards tilt with the mouse and settle flat', async ({ page, isMobile }) => {
  test.skip(isMobile, 'needs a mouse');
  await page.goto('/');
  const panel = page.locator('.case .panel').first();
  await panel.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior }));
  await expect(panel).toHaveCSS('opacity', '1');
  await panel.hover({ position: { x: 20, y: 20 } });
  await page.waitForTimeout(700); // still tilted once the spring has settled, even near the edge
  const degrees = await panel.evaluate((e) => Math.abs(Math.asin(new DOMMatrix(getComputedStyle(e).transform).m13)) * 57.3);
  expect(degrees).toBeGreaterThan(3);
  await page.mouse.move(5, 5);
  // Flat means no rotation. Motion keeps the perspective value, which has no effect on a flat card.
  await expect(panel).toHaveCSS('transform', /^(none|matrix3d\(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, [-\d.]+, 0, 0, 0, 1\))$/);
});
