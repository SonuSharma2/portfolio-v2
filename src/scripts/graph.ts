import { skills } from '../data/site';
import { colours, onTheme } from './theme';

// Hero background: a skill map under continuous test. Probes travel from the
// centre to a skill. Some find a bug (red), which is then retested and closed.

interface Node { label: string; x: number; y: number; hx: number; hy: number; vx: number; vy: number; kind: 0 | 1 | 2; side: number; parent?: Node; bugUntil: number; flash: number }
interface Probe { path: Node[]; t: number; retest: boolean }


export function startGraph(canvas: HTMLCanvasElement, onStats: (checks: number, bugs: number) => void) {
  const ctx = canvas.getContext('2d')!;
  const mk = (label: string, kind: Node['kind'], side: number, parent?: Node): Node =>
    ({ label, kind, side, parent, x: 0, y: 0, hx: 0, hy: 0, vx: 0, vy: 0, bugUntil: 0, flash: 0 });

  const core = mk('sonu', 0, 1);
  // Three hubs on the right, two on the left, so labels never stack.
  const layout = [[1, -1], [1, 0], [1, 1], [-1, -0.55], [-1, 0.55]];
  const hubs = skills.map((g, i) => mk(g.group, 1, layout[i][0], core));
  const leaves = skills.flatMap((g, i) => g.items.map((s) => mk(s.short ?? s.name, 2, layout[i][0], hubs[i])));
  const nodes = [core, ...hubs, ...leaves];

  let w = 0, h = 0, compact = false, placed = false;
  let probes: Probe[] = [];
  let checks = 0, bugs = 0, nextProbe = 0;
  let running = false, visible = true, allowed = true, raf = 0, last = 0;
  let drag: Node | null = null, hover: Node | null = null;
  const mouse = { x: -999, y: -999 };

  function place() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    w = r.width; h = r.height;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    compact = w < 900;
    const cx = compact ? w / 2 : w * 0.735, cy = compact ? canvas.parentElement!.querySelector<HTMLElement>(".hero-foot")!.offsetTop - 185 : h * 0.46;
    const hubX = compact ? Math.min(110, w * 0.145) : Math.min(140, w * 0.095), hubY = compact ? 125 : Math.min(195, h * 0.23);
    const leafX = compact ? Math.min(60, w * 0.11) : Math.min(100, w * 0.068), gap = compact ? 17 : 25;
    core.hx = cx; core.hy = cy;
    hubs.forEach((n, i) => {
      n.hx = cx + n.side * hubX * (layout[i][1] === 0 ? 1.15 : 1);
      n.hy = cy + layout[i][1] * hubY;
      const own = leaves.filter((l) => l.parent === n);
      own.forEach((l, j) => {
        const k = j - (own.length - 1) / 2;
        l.hx = n.hx + n.side * (leafX - k * k * 5);
        l.hy = n.hy + k * gap;
      });
    });
    if (!placed) for (const n of nodes) { n.x = cx; n.y = cy; }
    if (!placed && !allowed) settle();
    placed = true;
    if (!running) draw(performance.now());
  }

  const settle = () => { for (const n of nodes) { n.x = n.hx; n.y = n.hy; n.vx = n.vy = 0; } };

  function bend(a: Node, b: Node) {
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + (b.x - a.x) * 0.08 };
  }

  function step(now: number, dt: number) {
    for (const n of nodes) {
      if (n === drag) { n.x = mouse.x; n.y = mouse.y; n.vx = n.vy = 0; continue; }
      const sway = n.kind === 0 ? 0 : 4;
      const i = nodes.indexOf(n);
      // Children inherit part of their parent's displacement, so dragging a hub pulls its leaves.
      const px = n.parent ? (n.parent.x - n.parent.hx) * 0.6 : 0, py = n.parent ? (n.parent.y - n.parent.hy) * 0.6 : 0;
      let ax = (n.hx + px + Math.sin(now / 1900 + i) * sway - n.x) * 26;
      let ay = (n.hy + py + Math.cos(now / 2300 + i * 1.7) * sway - n.y) * 26;
      const dx = n.x - mouse.x, dy = n.y - mouse.y, d = Math.hypot(dx, dy);
      if (!drag && n !== hover && d < 90 && d > 1) { const f = (90 - d) * 5; ax += (dx / d) * f; ay += (dy / d) * f; }
      n.vx = (n.vx + ax * dt) * Math.exp(-6 * dt);
      n.vy = (n.vy + ay * dt) * Math.exp(-6 * dt);
      n.x += n.vx * dt; n.y += n.vy * dt;
    }
    if (now > nextProbe) {
      const target = leaves[Math.floor(Math.random() * leaves.length)];
      probes.push({ path: [core, target.parent!, target], t: 0, retest: false });
      nextProbe = now + 260 + Math.random() * 320;
    }
    for (const p of probes) {
      p.t += dt * 1.25;
      if (p.t < 2) continue;
      const leaf = p.path[2];
      checks++; leaf.flash = now;
      if (p.retest) leaf.bugUntil = 0;
      else if (!leaf.bugUntil && Math.random() < 0.07) breakNode(leaf);
      onStats(checks, bugs);
    }
    probes = probes.filter((p) => p.t < 2);
    for (const l of leaves) {
      if (l.bugUntil && l.bugUntil !== Infinity && now > l.bugUntil) {
        l.bugUntil = Infinity; // retest already on its way
        probes.push({ path: [core, l.parent!, l], t: 0, retest: true });
      }
    }
  }

  function breakNode(n: Node) { n.bugUntil = performance.now() + 2200; bugs++; onStats(checks, bugs); }

  function draw(now: number) {
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 1;
    for (const n of nodes) {
      if (!n.parent) continue;
      const m = bend(n.parent, n);
      ctx.strokeStyle = n.bugUntil ? `rgba(${colours.red},.55)` : `rgba(${colours.ink},${n.kind === 1 ? 0.24 : 0.15})`;
      ctx.beginPath(); ctx.moveTo(n.parent.x, n.parent.y); ctx.quadraticCurveTo(m.x, m.y, n.x, n.y); ctx.stroke();
    }
    for (const p of probes) {
      const s = Math.min(1, Math.floor(p.t)), a = p.path[s], b = p.path[s + 1], t = p.t - s, m = bend(a, b), u = 1 - t;
      dot(u * u * a.x + 2 * u * t * m.x + t * t * b.x, u * u * a.y + 2 * u * t * m.y + t * t * b.y, 2.2, colours.lime, 1, 10);
    }
    for (const n of nodes) {
      const age = now - n.flash, lit = n.flash && age < 600 ? 1 - age / 600 : 0;
      const bug = n.bugUntil > 0, color = bug ? colours.red : n.kind === 1 || lit ? colours.lime : colours.ink;
      if (bug || lit) { ctx.strokeStyle = `rgba(${color},${bug ? 0.8 : lit * 0.7})`; ctx.beginPath(); ctx.arc(n.x, n.y, bug ? 8 : 4 + (1 - lit) * 10, 0, 7); ctx.stroke(); }
      if (n.kind < 2) { ctx.strokeStyle = `rgba(${color},.3)`; ctx.beginPath(); ctx.arc(n.x, n.y, 10, 0, 7); ctx.stroke(); }
      dot(n.x, n.y, n.kind === 2 ? (n === hover ? 4.5 : 2.8) : 5, color, n.kind === 2 && !bug && !lit ? 0.65 : 1, n.kind === 1 ? 12 : 0);
      const small = n.kind === 2;
      ctx.font = `${small ? 400 : 650} ${compact ? 10 : small ? 11.5 : 12}px "JetBrains Mono Variable", monospace`;
      ctx.fillStyle = `rgba(${bug ? colours.red : colours.ink},${small && !bug && n !== hover ? 0.62 : 1})`;
      if (small) { ctx.textAlign = n.side > 0 ? 'left' : 'right'; ctx.fillText(bug ? `${n.label} ✕` : n.label, n.x + n.side * 12, n.y + 4); }
      else { ctx.textAlign = 'center'; ctx.fillText(n.label, n.x, n.y + (n.kind === 1 && n.hy < core.hy ? -18 : 26)); }
    }
  }

  function dot(x: number, y: number, r: number, c: string, a: number, glow: number) {
    ctx.shadowColor = `rgba(${c},.9)`; ctx.shadowBlur = glow;
    ctx.fillStyle = `rgba(${c},${a})`; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
  }

  function frame(now: number) {
    step(now, Math.max(0, Math.min(0.033, (now - last) / 1000))); last = now;
    draw(now);
    raf = requestAnimationFrame(frame);
  }
  function sync() {
    const want = visible && allowed && !document.hidden;
    if (want === running) return;
    running = want;
    if (want) { last = performance.now(); raf = requestAnimationFrame(frame); } else cancelAnimationFrame(raf);
  }

  const find = () => nodes.find((n) => Math.hypot(n.x - mouse.x, n.y - mouse.y) < 18) ?? null;
  const host = canvas.parentElement!;
  const track = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; };
  const interactive = (e: Event) => (e.target as Element).closest('a,button');
  let moved = 0;
  host.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || !running) return;
    track(e); moved++;
    if (!drag) { hover = interactive(e) ? null : find(); host.style.cursor = hover ? 'grab' : ''; }
  });
  host.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; hover = null; });
  host.addEventListener('pointerdown', (e) => {
    if (interactive(e) || !running) return;
    track(e); const n = find(); if (!n) return;
    moved = 0;
    if (e.pointerType !== 'touch') { drag = n; e.preventDefault(); }
    else { if (n.kind === 2 && !n.bugUntil) breakNode(n); mouse.x = mouse.y = -999; }
  });
  addEventListener('pointerup', () => {
    if (drag && moved < 4 && drag.kind === 2 && !drag.bugUntil) breakNode(drag);
    drag = null;
  });

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(canvas);
  document.addEventListener('visibilitychange', sync);
  new ResizeObserver(place).observe(canvas);
  document.fonts.ready.then(() => { if (!running && placed) draw(performance.now()); });

  onTheme(() => { if (!running) draw(performance.now()); });
  return (on: boolean) => { allowed = on; if (!on && placed) { settle(); probes = []; for (const l of leaves) l.bugUntil = 0; } sync(); if (!on && placed) draw(performance.now()); };
}
