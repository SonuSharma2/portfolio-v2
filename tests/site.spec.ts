import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { me, api, featured, moreTools, projects, sideProjects, technical } from '../src/data/site';
import { createHash } from 'node:crypto';
import jsQR from 'jsqr';
import cv from '../src/data/cv.json' with { type: 'json' };
import { answer, followUp, plan, redo } from '../src/scripts/ask';
import { breaks, check, type Reply } from '../src/scripts/checks';

test('page loads with no console errors or failed requests', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('response', (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Sonu');
  expect(problems).toEqual([]);
});

for (const theme of ['dark', 'light']) test(`no accessibility violations in the ${theme} theme`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
  await page.goto('/');
  await page.getByRole('button', { name: 'How can I contact you?' }).click();
  await expect(page.locator('#lab-found')).toContainText(me.phone);
  await page.locator('#lab-json summary').click();
  await page.getByRole('button', { name: 'Missing field' }).click();
  await expect(page.locator('#lab-report')).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
});

test('theme switch works and is remembered', async ({ page }) => {
  await page.goto('/');
  const html = page.locator('html'), dark = 'rgb(10, 10, 9)', light = 'rgb(242, 244, 236)';
  await expect(page.locator('body')).toHaveCSS('background-color', light);
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.locator('body')).toHaveCSS('background-color', dark);
  await page.reload();
  await expect(html).not.toHaveAttribute('data-theme');
  await expect(page.locator('body')).toHaveCSS('background-color', dark);
  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect(page.locator('body')).toHaveCSS('background-color', light);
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

// Each question must find the first text and, when given, leave out the second.
const questions: [string, string, string?][] = [
  ['Where did you use Selenium?', 'Brahmabyte', 'Heal Home Care (Nov'],
  ['Have you worked with Postman?', 'Sterling Wells'],
  ['What is your current job?', 'Sterling Wells Services', 'Brahmabyte'],
  ['How many years of experience do you have?', 'Nov 2023'],
  ["What's your email?", 'sonushar059@gmail.com', 'phone'],
  ['phone number', '+977-986-047-6428', 'email'],
  ['How can I contact you?', 'linkedin'],
  ['Where are you based?', 'Kathmandu'],
  ['Are you available?', 'Open to QA'],
  ['Who are you?', 'Sonu Sharma'],
  ['what did you study', 'Sunway'],
  ['What is your GPA?', '3.46'],
  ['Which languages do you speak?', 'Nepali', 'Python'],
  ['What programming languages do you know?', 'Python', 'Nepali'],
  ['certificates', 'HackerRank'],
  ['show me your projects', 'Blockchain voting system'],
  ['projects with python', 'SauceDemo', 'Blockchain'],
  ['do you know java', 'Bus ticket booking', 'Chatboq'],
  ['what did you do at heal home care', 'verify fixes before release', 'Brahmabyte Lab ('],
  ['automation', 'Selenium'],
  ['kyc', 'KYC/AML'],
  ['tools', 'Azure Boards'],
  ['have you done api testing', 'Postman', 'Heal Home Care ('],
  ['mobile testing', 'mobile app features', '+977'],
  ['do you know sql', 'MySQL'],
  ['do you know C', 'Skill: C"'],
  ['can you write automation tests', 'Selenium'],
  ['bug tracking tools', 'Azure Boards'],
  ['how long have you been testing', 'Nov 2023'],
  ['performance testing', 'JMeter'],
  ['what was your last job', 'Brahmabyte Lab'],
];
const find = (q: string) => {
  let p = plan(q), found = answer(p, api[p.endpoint]);
  if (!found.length && p.terms.length && !p.offCv) { p = { ...p, endpoint: 'cv' }; found = answer(p, api.cv); }
  return { p, found, reply: { endpoint: p.endpoint, status: 200, type: 'application/json', ms: 5, data: api[p.endpoint] } as Reply };
};
test('questions find the right part of the CV', () => {
  for (const [q, want, not] of questions) {
    const text = JSON.stringify(find(q).found);
    expect(text, q).toContain(want);
    if (not) expect(text, q).not.toContain(not);
  }
  // Not in the CV, so no answer rather than a wrong one.
  for (const q of ['What is your expected salary?', 'do you know kubernetes', 'what is your notice period']) expect(find(q).found, q).toEqual([]);
});

test('checks pass on the real data, and every break is caught by exactly one', () => {
  for (const [q] of questions) {
    const { p, found, reply } = find(q), section = String(found[0].ref[0]);
    expect(check(reply, section).filter((c) => c.error), q).toEqual([]);
    const before = JSON.stringify(reply);
    for (const b of breaks(reply, found[0].ref)) {
      const broken = b.apply(reply), failed = check(broken, section).filter((c) => c.error);
      expect(failed.length, `${q}: ${b.label} ${JSON.stringify(failed)}`).toBe(1);
      expect(b.report.expected, `${q}: ${b.label}`).not.toBe(b.report.actual);
      expect(redo(p, found, broken.data).length).toBe(found.length);
    }
    expect(JSON.stringify(reply), 'the real response is never changed').toBe(before);
    expect(find(followUp(found, reply.data, q)).found.length, `follow-up to ${q}`).toBeGreaterThan(0);
  }
});

test('API section answers, breaks, reports and recovers', async ({ page }) => {
  await page.goto('/');
  const answerBox = page.locator('#lab-found'), tally = page.locator('#lab-tally'), report = page.locator('#lab-report');
  await page.locator('#lab').scrollIntoViewIfNeeded();
  await expect(answerBox).toContainText('QA Intern, Brahmabyte Lab'); // it opens with a real answer
  await expect(tally).toHaveText('6 of 6 passed');
  await page.getByRole('button', { name: 'Missing field' }).click();
  await expect(tally).toHaveText('5 of 6 passed');
  await expect(page.locator('#lab-list .fail')).toContainText('Every job has a company');
  await expect(answerBox).toContainText('QA Intern, undefined');
  await expect(page.locator('#lab-call')).toContainText('simulated');
  await expect(report).toContainText('Company is missing');
  await expect(report).toContainText('"Brahmabyte Lab"');
  await page.getByRole('button', { name: 'Fix it' }).click();
  await expect(report).toBeHidden();
  await expect(tally).toHaveText('6 of 6 passed');
  await expect(answerBox).toContainText('QA Intern, Brahmabyte Lab');
  await page.locator('#lab-next button').click();
  await expect(page.locator('#lab-asked')).toHaveText('What did you do at Brahmabyte Lab?');
});

test('the Ask button shows only while a question is being typed', async ({ page }) => {
  await page.goto('/');
  const box = page.getByRole('textbox', { name: 'Your question' }), button = page.getByRole('button', { name: 'Ask', exact: true });
  await expect(button).toBeHidden();
  await box.fill('do you know sql');
  await button.click();
  await expect(page.locator('#lab-found')).toContainText('MySQL');
  await expect(button).toBeHidden();
});

test('API section handles curl, unknown questions and odd input', async ({ page }) => {
  await page.goto('/');
  const box = page.getByRole('textbox', { name: 'Your question' }), found = page.locator('#lab-found'), json = page.locator('#lab-json pre');
  const ask = async (s: string) => { await box.fill(s); await box.press('Enter'); await expect(page.locator('#lab-asked')).toHaveText(s); };
  for (const [name, expected] of Object.entries(api)) {
    await ask(`curl /api/v1/${name}`);
    await expect(page.locator('#lab-call')).toContainText(`/${name}.json  200`);
    expect(JSON.parse((await json.textContent())!), name).toEqual(expected);
  }
  await ask('curl https://sonusharma.com.np/api/v1/experience.json | grep Playwright');
  await expect(json).toContainText('Brahmabyte Lab');
  await expect(json).not.toContainText('Heal Home Care');
  await ask('curl /api/v1/nope');
  await expect(page.locator('#lab-list .fail').first()).toContainText('expected 200, got 404');
  await ask('curl https://example.com/api/v1/me');
  await expect(found).toContainText("Only this site's own API");
  await ask('<img src=x>');
  await expect(found).toContainText('could not find that in my CV');
  await expect(page.locator('#lab img')).toHaveCount(0);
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

test('CV opens as a preview and matches the PDF', async ({ page, request }) => {
  const pdf = await (await request.get(me.resume)).body();
  expect(createHash('sha256').update(pdf).digest('hex'), 'run python scripts/cv-preview.py').toBe(cv.sha256);
  await page.goto('/');
  await page.getByRole('link', { name: 'View CV' }).click();
  const dialog = page.getByRole('dialog', { name: 'CV preview' });
  await expect(dialog).toBeVisible();
  const pages = dialog.getByRole('img');
  await expect(pages).toHaveCount(cv.pages.length);
  for (const p of await pages.all()) {
    await p.scrollIntoViewIfNeeded();
    await expect.poll(() => p.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  }
  const download = page.waitForEvent('download');
  await dialog.getByRole('link', { name: 'Download PDF' }).click();
  expect((await download).suggestedFilename()).toBe('Sonu_Sharma_CV.pdf');
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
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
  for (const p of [...projects, ...sideProjects]) await expect(page.getByRole('heading', { name: p.title, exact: true })).toBeVisible();
  await ctx.close();
});

test('every tool and skill is listed once in its section', async ({ page }) => {
  await page.goto('/');
  for (const t of [...featured, ...moreTools]) await expect(page.locator('#tools li').filter({ hasText: t.name })).toHaveCount(1);
  await expect(page.locator('#skills h3')).toHaveText(technical.map((g) => g.group));
  await expect(page.locator('#skills li')).toHaveText(technical.flatMap((g) => g.items));
});

test('loading screen finishes, and shows once per visit', async ({ page }) => {
  await page.goto('/');
  const loader = page.locator('#loader');
  await expect(loader).toBeVisible();
  await expect(loader.locator('li.pass')).toHaveCount(3);
  await expect(loader).toHaveCount(0, { timeout: 4000 });
  await page.reload();
  await expect(loader).toBeHidden();
});

test('hero intro plays, then leaves everything in place', async ({ page }) => {
  // Watch from the start: on a slow machine the intro can be over before goto returns.
  await page.addInitScript(() => new MutationObserver(() => {
    const first = document.querySelector('.hero h1 .ch');
    if (first && getComputedStyle(first).opacity !== '1') (window as any).introRan = true;
  }).observe(document, { subtree: true, attributes: true }));
  await page.goto('/');
  const parts = page.locator('.hero h1 .ch, .hero .stop, .hero .role, .hero .tag, .hero .actions, .hero-foot');
  const states = () => parts.evaluateAll((els) => els.filter((e) => getComputedStyle(e).opacity !== '1' || (e as HTMLElement).style.transform).length);
  await expect.poll(() => page.evaluate(() => (window as any).introRan)).toBe(true);
  await expect(page.locator('html')).not.toHaveClass(/intro/);
  expect(await states()).toBe(0);
});

test('pausing animation finishes the hero intro', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Pause animation' }).click();
  await expect(page.locator('html')).not.toHaveClass(/intro/, { timeout: 300 });
  await expect(page.locator('.hero h1 .ch').first()).toHaveCSS('opacity', '1');
});

test('text lights up as you scroll', async ({ page }) => {
  await page.goto('/');
  const unlit = page.locator('#about .lead .w:not(.on)');
  expect(await unlit.count()).toBeGreaterThan(20);
  await page.locator('#tools h2').evaluate((e) => e.scrollIntoView({ behavior: 'instant' as ScrollBehavior }));
  await expect(unlit).toHaveCount(0);
});

test('every tool logo loads and fits the screen', async ({ page }) => {
  await page.goto('/');
  const logos = page.locator('#tools img');
  await expect(logos).toHaveCount(featured.length + moreTools.length);
  await expect.poll(() => logos.evaluateAll((els) => els.filter((e) => !(e as HTMLImageElement).naturalWidth).length)).toBe(0);
  const spills = await page.$$eval('#tools li', (els) => els.filter((e) => { const r = e.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth || e.scrollWidth > e.clientWidth + 1; }).map((e) => e.textContent));
  expect(spills).toEqual([]);
});

test('zooming far out leaves no big gaps', async ({ page, isMobile }) => {
  test.skip(isMobile, 'desktop zoom');
  await page.setViewportSize({ width: 6000, height: 3000 });
  await page.goto('/');
  const box = (sel: string) => page.locator(sel).first().evaluate((e) => { const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, right: r.right }; });
  expect((await box('.tools h3')).top - (await box('#tools h2')).bottom).toBeLessThan(400);
  expect((await box('.strip div')).right).toBeGreaterThan(6000);
});

test('headings animate in and end up fully visible', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#work h2 .word span').first()).toHaveCSS('opacity', '0');
  for (const el of await page.locator('main h2').all()) {
    await el.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior }));
    await expect(el).toHaveClass(/\bin\b/);
  }
  const faint = () => page.$$eval('main h2 .word span', (els) => els.filter((e) => getComputedStyle(e).opacity !== '1').length);
  await expect.poll(faint).toBe(0);
});

test('pausing animation leaves everything visible', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Pause animation' }).click();
  expect(await page.$$eval('main h2 .word span', (els) => els.filter((e) => getComputedStyle(e).opacity !== '1').length)).toBe(0);
});

test('a dot in each group of the project maps touches every item', async ({ page }) => {
  await page.goto('/');
  const maps = page.locator('.map');
  for (let n = 0; n < projects.length; n++) {
    const map = maps.nth(n), total = Object.values(projects[n].coverage).flat().length;
    await expect(map.locator('.pulse')).toHaveCount(total);
    await map.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior }));
    await expect(map.locator('.pulse.go')).toHaveCount(Object.keys(projects[n].coverage).length); // both groups at once
    await expect(map.locator('.hit')).toHaveCount(total, { timeout: 20_000 });
    await expect(map).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)'); // no style borrowed from another part of the page
  }
  // Every route ends on its item.
  const off = await page.$$eval('.map', (els) => els.flatMap((m) => [...m.querySelectorAll<SVGPathElement>('.pulse')].map((p, i) => {
    const end = p.getPointAtLength(p.getTotalLength()), c = m.querySelectorAll('.leaf circle')[i];
    return Math.hypot(end.x - Number(c.getAttribute('cx')), end.y - Number(c.getAttribute('cy')));
  })).filter((d) => d > 1));
  expect(off).toEqual([]);
});

test('project maps show everything that was tested', async ({ page }) => {
  await page.goto('/');
  for (const p of projects) {
    const project = page.locator('.case', { has: page.getByRole('heading', { name: p.title, exact: true }) });
    for (const item of Object.values(p.coverage).flat()) await expect(project.getByText(item, { exact: true })).toBeVisible();
  }
  const clipped = await page.$$eval('.map text', (els) => els.filter((e) => { const r = e.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth; }).map((e) => e.textContent));
  expect(clipped).toEqual([]);
});

test('the ID card flips to QR codes that scan to the right profiles', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const card = page.locator('#badge'), back = card.locator('.back');
  await expect(back).toHaveAttribute('inert', '');
  await card.locator('img').click();
  await expect(card).toHaveClass(/flipped/);
  for (const [name, url] of [['LinkedIn', me.linkedin], ['GitHub', me.github], ['Instagram', me.instagram]]) {
    await back.getByRole('button', { name, exact: true }).click();
    const code = back.locator('.code:visible');
    await expect(code).toHaveCount(1);
    await expect(code).toHaveAttribute('href', url);
    // Scan what is on screen, as a phone would.
    const png = (await code.locator('svg').screenshot()).toString('base64');
    const shot = await page.evaluate(async (src) => {
      const img = new Image(); img.src = `data:image/png;base64,${src}`; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const ctx = c.getContext('2d')!; ctx.drawImage(img, 0, 0);
      return { data: [...ctx.getImageData(0, 0, c.width, c.height).data], width: c.width, height: c.height };
    }, png);
    expect(jsQR(Uint8ClampedArray.from(shot.data), shot.width, shot.height)?.data, name).toBe(url);
  }
  const spill = await back.evaluate((b) => b.scrollHeight - b.clientHeight);
  expect(spill, 'everything fits on the back').toBeLessThanOrEqual(0);
  const { violations } = await new AxeBuilder({ page }).include('#badge').analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await back.getByRole('button', { name: 'Back to photo' }).click();
  await expect(card).not.toHaveClass(/flipped/);
  await page.keyboard.press('Enter'); // focus moved to Connect, so the keyboard can turn it over again
  await expect(card).toHaveClass(/flipped/);
});

test('the strap stays joined to the ID card while it is dragged and springs back', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the card is dragged with a mouse');
  await page.goto('/');
  await expect(page.locator('#loader')).toHaveCount(0, { timeout: 4000 }); // it covers the page at first
  const card = page.locator('#badge');
  await card.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  // Distance between the strap's hanging end (130px down the strap) and the middle of the card's top edge.
  const state = () => page.evaluate(() => {
    const card = document.querySelector('#badge')!, at = new DOMMatrix(getComputedStyle(card).transform);
    const strap = new DOMMatrix(getComputedStyle(card.parentElement!, '::before').transform).transformPoint({ x: 0, y: 130 });
    return { moved: at.e, gap: Math.hypot(strap.x - at.e, strap.y - 130 - at.f) };
  });
  const box = (await card.boundingBox())!, x = box.x + box.width / 2, y = box.y + 60;
  await page.mouse.move(x, y); await page.mouse.down();
  for (const [dx, dy] of [[-200, 40], [150, 120], [-120, -150]]) {
    await page.mouse.move(x + dx, y + dy, { steps: 3 });
    const s = await state();
    expect(s.moved).toBeCloseTo(dx * 0.6, 0);
    expect(s.gap).toBeLessThan(1);
  }
  await page.mouse.up();
  await expect(card).not.toHaveClass(/flipped/); // a drag is not a click
  for (let i = 0; i < 5; i++) { expect((await state()).gap).toBeLessThan(1); await page.waitForTimeout(60); }
  await expect.poll(async () => Math.abs((await state()).moved)).toBeLessThan(0.5);
});
