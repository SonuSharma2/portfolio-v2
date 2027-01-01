import { colours, onTheme } from './theme';

// Page background: a dot grid that breathes, parts around the cursor and ripples on click.
export function startField(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  const mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999 };
  let w = 0, h = 0, gap = 28, on = false, raf = 0;
  let ripples: { x: number; y: number; t: number }[] = [];

  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    gap = Math.max(28, Math.sqrt((w * h) / 1900)); // at most about 1900 dots
    if (!on) draw(0);
  }
  function draw(now: number) {
    ctx.clearRect(0, 0, w, h);
    mouse.x += (mouse.tx - mouse.x) * 0.16; mouse.y += (mouse.ty - mouse.y) * 0.16;
    ripples = ripples.filter((r) => now - r.t < 1500);
    const shift = on ? (scrollY * 0.12) % gap : 0; // slight parallax
    for (let y = gap / 2 - shift; y < h + gap; y += gap) {
      for (let x = gap / 2; x < w; x += gap) {
        let dx = 0, dy = 0, lit = 0;
        const mx = x - mouse.x, my = y - mouse.y, md = Math.hypot(mx, my);
        if (md < 170) { const f = 1 - md / 170; dx += (mx / (md || 1)) * f * 20; dy += (my / (md || 1)) * f * 20; lit = f; }
        for (const r of ripples) {
          const age = (now - r.t) / 1500, rx = x - r.x, ry = y - r.y, d = Math.hypot(rx, ry), band = Math.abs(d - age * 620);
          if (band < 70) { const f = (1 - band / 70) * (1 - age); dx += (rx / (d || 1)) * f * 18; dy += (ry / (d || 1)) * f * 18; lit = Math.max(lit, f); }
        }
        const wave = on ? (Math.sin(x * 0.007 + now / 1500) + Math.sin(y * 0.009 - now / 1900) + 2) / 4 : 0.4;
        const s = 1.3 + wave * 0.8 + lit * 1.9;
        ctx.fillStyle = lit > 0.04 ? `rgba(${colours.field},${0.14 + lit * colours.fieldStrength})` : `rgba(${colours.ink},${0.05 + wave * 0.12})`;
        ctx.fillRect(x + dx - s / 2, y + dy - s / 2, s, s);
      }
    }
  }
  const frame = (now: number) => { draw(now); raf = requestAnimationFrame(frame); };
  const sync = (want: boolean) => { cancelAnimationFrame(raf); if (want) raf = requestAnimationFrame(frame); };

  addEventListener('resize', size);
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    if (mouse.tx < -999) { mouse.x = e.clientX; mouse.y = e.clientY; }
    mouse.tx = e.clientX; mouse.ty = e.clientY;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { mouse.x = mouse.y = mouse.tx = mouse.ty = -9999; });
  addEventListener('pointerdown', (e) => { if (on) ripples = [...ripples.slice(-3), { x: e.clientX, y: e.clientY, t: performance.now() }]; });
  document.addEventListener('visibilitychange', () => sync(on && !document.hidden));
  onTheme(() => { if (!on) draw(0); });
  size();
  return (want: boolean) => { on = want; ripples = []; if (!on) { mouse.x = mouse.y = mouse.tx = mouse.ty = -9999; } sync(on && !document.hidden); if (!on) draw(0); };
}
