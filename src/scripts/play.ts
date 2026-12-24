import { animate, inView, scroll, stagger } from 'motion';

// Small interactions. Everything still works with animation paused.

const root = document.documentElement;
const all = <T extends Element>(s: string) => [...document.querySelectorAll<T>(s)];
const moving = () => root.dataset.motion !== 'off';

// 1. Name: letters lift and turn lime near the cursor.
function letters() {
  const h1 = document.querySelector<HTMLElement>('h1')!;
  const spans: HTMLElement[] = [];
  for (const node of [...h1.childNodes]) {
    if (node.nodeType !== Node.TEXT_NODE || !node.textContent!.trim()) continue;
    node.replaceWith(...[...node.textContent!.trim()].map((c) => {
      const s = document.createElement('span');
      s.className = 'ch'; s.textContent = c; s.style.setProperty('--i', String(spans.length)); spans.push(s); return s;
    }));
  }
  let queued = false, x = 0, y = 0;
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || !moving() || scrollY > innerHeight) return;
    x = e.clientX; y = e.clientY;
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const near = spans.map((s) => {
        const r = s.parentElement!.getBoundingClientRect();
        return Math.max(0, 1 - Math.hypot(r.left + s.offsetLeft - h1.offsetLeft + s.offsetWidth / 2 - x, r.top + s.offsetTop - h1.offsetTop + s.offsetHeight / 2 - y) / 190);
      });
      spans.forEach((s, i) => s.style.setProperty('--p', near[i].toFixed(2)));
    });
  }, { passive: true });
}

// 2. Bug hunt: one bug per section. The counter jumps to the next one.
function bugHunt() {
  const bugs = all<HTMLButtonElement>('.bug'), counter = document.querySelector<HTMLButtonElement>('#hunt')!;
  const toast = document.querySelector<HTMLElement>('#toast')!;
  let timer = 0;
  const left = () => bugs.filter((b) => !b.classList.contains('caught'));
  const update = () => {
    const n = bugs.length - left().length;
    counter.querySelector('b')!.textContent = `${n}/${bugs.length}`;
    counter.setAttribute('aria-label', `Bugs ${n}/${bugs.length} caught. ${left().length ? 'Go to the next bug' : 'Release the bugs again'}`);
  };
  const say = (t: string) => { toast.textContent = t; toast.classList.add('show'); clearTimeout(timer); timer = window.setTimeout(() => toast.classList.remove('show'), 3500); };
  bugs.forEach((b) => b.addEventListener('click', () => {
    if (b.classList.contains('caught')) return;
    b.classList.add('caught'); b.disabled = true; update();
    const n = left().length;
    if (!n) celebrate();
    say(n ? `Bug caught in ${b.dataset.where}. ${n} left.` : `All ${bugs.length} bugs caught. You would make a good tester.`);
  }));
  counter.addEventListener('click', () => {
    const next = left()[0];
    if (!next) { bugs.forEach((b) => { b.classList.remove('caught'); b.disabled = false; }); update(); say('The bugs are back.'); return; }
    next.scrollIntoView({ block: 'center' });
    next.focus({ preventScroll: true });
  });
  update();
}

// 3. Toolkit filter by workplace.
function toolkit() {
  const buttons = all<HTMLButtonElement>('[data-filter]'), items = all<HTMLElement>('.kit li');
  const out = document.querySelector<HTMLElement>('#kit-count')!;
  buttons.forEach((b) => b.addEventListener('click', () => {
    const f = b.dataset.filter!;
    buttons.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    let n = 0;
    items.forEach((li) => { const hit = !f || li.dataset.used!.includes(f); li.classList.toggle('off', !hit); li.classList.toggle('hit', hit && !!f); if (hit) n++; });
    out.textContent = f ? `${n} of ${items.length} skills: ${b.textContent}` : `${items.length} skills`;
  }));
  // One row is lit. The mouse picks it, or scrolling does on touch screens.
  const rows = all<HTMLElement>('.kit .card');
  const light = (row: Element) => rows.forEach((r) => r.classList.toggle('picked', r === row));
  if (matchMedia('(hover: hover)').matches) rows.forEach((r) => { r.addEventListener('pointerenter', () => light(r)); r.addEventListener('focusin', () => light(r)); });
  else { const mid = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && light(e.target)), { rootMargin: '-45% 0px -54% 0px' }); rows.forEach((r) => mid.observe(r)); }

  // Pointing at a skill shows where it was used, under the skills.
  all<HTMLElement>('.kit .card').forEach((card) => {
    const line = card.querySelector<HTMLElement>('.where')!;
    const show = (e: Event) => {
      const b = (e.target as Element).closest<HTMLElement>('button[data-name]');
      line.textContent = b ? `${b.dataset.name}: ${b.parentElement!.dataset.used}` : line.dataset.default!;
      line.classList.toggle('one', !!b);
    };
    ['pointerover', 'focusin', 'click'].forEach((t) => card.addEventListener(t, show));
    ['pointerleave', 'focusout'].forEach((t) => card.addEventListener(t, () => { line.textContent = line.dataset.default!; line.classList.remove('one'); }));
  });
}

// 4. Checklists tick themselves off, and the nav shows where you are.
function scrolling() {
  const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); } }), { threshold: 0.35 });
  all<HTMLElement>('.scope, .checks').forEach((l) => {
    l.querySelectorAll('li').forEach((li, i) => li.style.setProperty('--i', String(i)));
    seen.observe(l);
  });
  const links = all<HTMLAnchorElement>('.top nav a');
  const here = new IntersectionObserver((es) => es.forEach((e) => {
    const a = links.find((l) => l.hash === `#${e.target.id}`);
    if (e.isIntersecting) a?.setAttribute('aria-current', 'true'); else a?.removeAttribute('aria-current');
  }), { rootMargin: '-45% 0px -54% 0px' });
  all('main section[id]').forEach((s) => here.observe(s));
}

// 5. Project cards: spring in, sink back when the next card covers them, and tilt towards the cursor.
function cards() {
  const list = all<HTMLElement>('.stack .case');
  inView(list, (card) => {
    card.classList.add('in');
    if (moving()) animate([...card.children], { opacity: [0, 1], y: [70, 0], scale: [0.94, 1] }, { type: 'spring', stiffness: 170, damping: 19, delay: stagger(0.12) });
  }, { amount: 0.15 });

  const stacked = matchMedia('(min-width: 900px) and (min-height: 680px)');
  scroll(() => list.slice(0, -1).forEach((card, i) => {
    const covered = Math.min(1, Math.max(0, 1 - (list[i + 1].getBoundingClientRect().top - 104) / (innerHeight - 104)));
    card.style.scale = moving() && stacked.matches ? String(1 - covered * 0.06) : '';
  }));

  // Measured against the panel's flat position: the tilting edge would slip out from under the mouse.
  list.forEach((card) => {
    const p = card.querySelector<HTMLElement>('.panel')!;
    let tilted = false;
    const flatten = () => { if (tilted) { tilted = false; animate(p, { rotateX: 0, rotateY: 0 }, moving() ? { type: 'spring', stiffness: 260, damping: 11 } : { duration: 0 }); } };
    card.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || !moving()) return;
      const r = card.getBoundingClientRect(), k = r.width / card.offsetWidth;
      const x = (e.clientX - r.left) / k - p.offsetLeft, y = (e.clientY - r.top) / k - p.offsetTop;
      if (x < 0 || y < 0 || x > p.offsetWidth || y > p.offsetHeight) return flatten();
      tilted = true;
      animate(p, { transformPerspective: 900, rotateX: (y / p.offsetHeight - 0.5) * -9, rotateY: (x / p.offsetWidth - 0.5) * 11 }, { type: 'spring', stiffness: 220, damping: 22 });
    });
    card.addEventListener('pointerleave', flatten);
  });
}

// 6. Section headings spring up letter by letter. Words stay whole so lines wrap normally.
function headings() {
  all<HTMLElement>('main h2').forEach((h) => {
    const words = h.textContent!.trim().split(/\s+/).map((word) => {
      const w = document.createElement('span'); w.className = 'word';
      w.append(...[...word].map((c) => { const s = document.createElement('span'); s.textContent = c; return s; }));
      return w;
    });
    h.replaceChildren(...words.flatMap((w, n) => (n ? [' ', w] : [w])));
    h.classList.add('split');
    inView(h, () => {
      h.classList.add('in');
      if (moving()) animate(h.querySelectorAll('.word span'), { opacity: [0, 1], y: ['0.9em', '0em'], rotate: [16, 0] }, { type: 'spring', stiffness: 320, damping: 15, delay: stagger(0.03) });
    }, { amount: 0.4 });
  });
}

// 7. Main buttons lean towards the cursor.
function magnets() {
  all<HTMLElement>('.btn').forEach((b) => {
    b.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || !moving()) return;
      const r = b.getBoundingClientRect();
      b.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.18}px ${(e.clientY - r.top - r.height / 2) * 0.3}px`;
    });
    b.addEventListener('pointerleave', () => { b.style.translate = ''; });
  });
}

// 8. Confetti of passed checks when every bug is caught.
function celebrate() {
  if (!moving()) return;
  for (let i = 0; i < 44; i++) {
    const s = document.createElement('i');
    s.className = 'confetti'; s.setAttribute('aria-hidden', 'true'); s.textContent = i % 3 ? '✓' : '●';
    s.style.color = i % 4 ? 'var(--lime)' : 'var(--red)';
    document.body.append(s);
    const a = Math.random() * Math.PI * 2, d = 160 + Math.random() * 420;
    s.animate([
      { transform: 'translate(0,0) scale(.4)', opacity: 1 },
      { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 140}px) rotate(${Math.random() * 500}deg) scale(1.3)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${Math.cos(a) * d * 1.2}px,${Math.sin(a) * d + 360}px) rotate(${Math.random() * 900}deg) scale(.8)`, opacity: 0 },
    ], { duration: 1700 + Math.random() * 900, easing: 'cubic-bezier(.15,.7,.4,1)' }).onfinish = () => s.remove();
  }
}

// 9. Reading highlight: words light up with scroll, then the marker sweeps key phrases.
function reading() {
  const blocks = all<HTMLElement>('.lit').map((el) => ({ el, words: [...el.querySelectorAll<HTMLElement>('.w')], marks: [...el.querySelectorAll<HTMLElement>('mark')] }));
  let queued = false;
  const update = () => {
    queued = false;
    const vh = innerHeight, end = scrollY + vh >= root.scrollHeight - 4;
    for (const { el, words, marks } of blocks) {
      const r = el.getBoundingClientRect();
      const p = end ? 1 : Math.min(1, Math.max(0, (vh * 0.88 - r.top) / (r.height + vh * 0.26)));
      const n = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < n));
      marks.forEach((m) => m.classList.toggle('on', m.lastElementChild!.classList.contains('on')));
    }
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue);
  update();
}

export function initPlay() { reading(); headings(); magnets(); letters(); bugHunt(); toolkit(); scrolling(); cards(); }
