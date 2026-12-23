// Loading screen, shown once per visit. Each line is a real check of this page.
export function runLoader() {
  const root = document.documentElement;
  if (!root.classList.contains('loading')) return;
  const el = document.querySelector<HTMLElement>('#loader')!;
  const count = el.querySelector<HTMLElement>('b')!, bar = el.querySelector<HTMLElement>('.track i')!;
  const lines = [...el.querySelectorAll<HTMLElement>('li')];
  const MIN = 1700, start = performance.now();
  let closed = false;

  const checks: (() => Promise<boolean> | boolean)[] = [
    () => document.fonts.ready.then(() => true),
    () => [...document.querySelectorAll('a[href^="#"]')].every((a) => document.querySelector(a.getAttribute('href')!)),
    () => fetch('/api/v1/me.json').then((r) => r.ok, () => false),
    () => document.querySelectorAll('.bug').length === 5,
  ];
  const wait = (ms: number) => new Promise((r) => setTimeout(r, Math.max(0, ms - (performance.now() - start))));
  checks.forEach(async (check, i) => {
    const pass = await check();
    await wait(250 + i * 340); // staggered so each line can be read
    lines[i].classList.add(pass ? 'pass' : 'fail');
  });

  const close = () => {
    if (closed) return;
    closed = true;
    try { sessionStorage.setItem('loaded', '1'); } catch { /* storage blocked: it will just show again */ }
    root.classList.remove('loading'); root.classList.add('revealed');
    setTimeout(() => el.remove(), 900);
    removeEventListener('keydown', close); removeEventListener('pointerdown', close); removeEventListener('wheel', close);
  };
  addEventListener('keydown', close); addEventListener('pointerdown', close); addEventListener('wheel', close, { passive: true });

  const tick = (now: number) => {
    if (closed) return;
    const t = Math.min(1, Math.max(0, now - start) / MIN), p = 1 - (1 - t) ** 2.2;
    count.textContent = String(Math.round(p * 100)); bar.style.transform = `scaleX(${p})`;
    if (t < 1) requestAnimationFrame(tick); else setTimeout(close, 220);
  };
  requestAnimationFrame(tick);
}
