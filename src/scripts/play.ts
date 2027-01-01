import { animate, inView, stagger } from 'motion';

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

// 2. Project maps light up, and the nav shows where you are.
function scrolling() {
  // One test dot per group, both moving at once. Each visits its items in turn and lights them up; when both are done they start over. CSS runs it only while the map is on screen and motion is on.
  const live = new IntersectionObserver((es) => es.forEach((e) => {
    e.target.classList.toggle('on-screen', e.isIntersecting);
    if (e.isIntersecting) e.target.classList.add('seen');
  }), { threshold: 0.25 });
  all<HTMLElement>('.map').forEach((map) => {
    const branches = [...map.querySelectorAll('.branch')];
    const runs = [...map.querySelectorAll('.run')].map((run, i) => ({ routes: [...run.children], leaves: [...branches[i].querySelectorAll('.leaf')], at: 0 }));
    const begin = () => runs.forEach((r) => { r.at = 0; r.leaves.forEach((l) => l.classList.remove('hit')); r.routes[0].classList.add('go'); });
    map.addEventListener('animationend', (e) => {
      const r = runs.find((x) => x.routes[x.at] === e.target);
      if (!r) return;
      r.routes[r.at].classList.remove('go'); r.leaves[r.at].classList.add('hit'); r.at++;
      if (r.at < r.routes.length) r.routes[r.at].classList.add('go');
      else if (runs.every((x) => x.at === x.routes.length)) setTimeout(begin, 2200);
    });
    begin();
    live.observe(map);
  });
  const links = all<HTMLAnchorElement>('.top nav a');
  const here = new IntersectionObserver((es) => es.forEach((e) => {
    const a = links.find((l) => l.hash === `#${e.target.id}`);
    if (e.isIntersecting) a?.setAttribute('aria-current', 'true'); else a?.removeAttribute('aria-current');
  }), { rootMargin: '-45% 0px -54% 0px' });
  all('main section[id]').forEach((s) => here.observe(s));
}

// 3. Section headings spring up letter by letter. Words stay whole so lines wrap normally.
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

// 4. Main buttons lean towards the cursor.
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

// 5. Reading highlight: words light up with scroll, then the marker sweeps key phrases.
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

export function initPlay() { reading(); headings(); magnets(); letters(); scrolling(); }
