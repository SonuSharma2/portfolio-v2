// Inspect mode: hover anything to see its size, text size and contrast ratio.
type RGBA = [number, number, number, number];
const parse = (c: string): RGBA | null => {
  const m = c.match(/^rgba?\(([^)]+)\)$/); if (!m) return null;
  const [r, g, b, a = 1] = m[1].split(/[\s,/]+/).map(Number); return [r, g, b, a];
};
const over = (top: RGBA, under: RGBA): RGBA => [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3])).concat(1) as RGBA;
const light = (c: RGBA) => { const [r, g, b] = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

export function contrast(el: Element): number | null {
  const layers: RGBA[] = [];
  for (let n: Element | null = el; n; n = n.parentElement) {
    const s = getComputedStyle(n), c = parse(s.backgroundColor);
    if (!c) return null;
    if (c[3]) layers.push(c);
    if (c[3] === 1) break;
  }
  const bg = layers.reverse().reduce((u, t) => over(t, u), [10, 10, 9, 1] as RGBA);
  const ink = parse(getComputedStyle(el).color); if (!ink) return null;
  const a = light(over(ink, bg)), b = light(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function initInspect() {
  const button = document.querySelector<HTMLButtonElement>('#inspect')!;
  const box = document.querySelector<HTMLElement>('#probe')!, tag = box.querySelector<HTMLElement>('span')!;
  let on = false, x = 0, y = 0;
  const update = () => {
    const el = on ? document.elementFromPoint(x, y) : null;
    if (!el || el === document.documentElement || el === document.body || el.id === 'main') { box.hidden = true; return; }
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    const hasText = [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim());
    const parts = [el.tagName.toLowerCase(), `${Math.round(r.width)} × ${Math.round(r.height)}`];
    let bad = false;
    if (hasText) {
      const size = parseFloat(s.fontSize), c = contrast(el);
      parts.push(`${Math.round(size)}px text`);
      if (c) {
        const need = size >= 24 || (size >= 18.66 && Number(s.fontWeight) >= 700) ? 3 : 4.5;
        bad = c < need; parts.push(`contrast ${c.toFixed(1)}:1 ${bad ? 'fail' : 'pass'}`);
      }
    }
    box.hidden = false; box.classList.toggle('fail', bad);
    box.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    tag.textContent = parts.join('  ·  ');
    const ty = r.top > 100 ? r.top - 32 : Math.min(r.bottom + 6, innerHeight - 34);
    tag.style.cssText = `top:${ty}px;left:${Math.max(8, Math.min(r.left, innerWidth - tag.offsetWidth - 8))}px`;
  };
  const set = (v: boolean) => { on = v; button.setAttribute('aria-pressed', String(v)); document.documentElement.classList.toggle('inspecting', v); update(); };
  button.addEventListener('click', () => set(!on));
  addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; if (on) update(); }, { passive: true });
  addEventListener('scroll', () => on && update(), { passive: true });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && on) set(false); });
}
