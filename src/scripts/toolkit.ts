import { gsap } from 'gsap';

// Toolkit cards: each tool has a short looping scene. A scene only runs while it is on screen,
// and every scene ends on the frame drawn in Kit.astro, which is what paused visitors see.
type Pick = (s: string) => SVGElement[];
const pop = { scale: 0, transformOrigin: '50% 50%', duration: 0.4, ease: 'back.out(2)' };

const scenes: Record<string, (tl: gsap.core.Timeline, $: Pick) => void> = {
  browser(tl, $) {
    const [name, pass] = $('.type');
    tl.from($('.cursor'), { x: -90, y: -100, duration: 0.6, ease: 'power2.inOut' })
      .from(name, { scaleX: 0, transformOrigin: '0 50%', duration: 0.5, ease: 'steps(9)' })
      .from(pass.children, { opacity: 0, duration: 0.01, stagger: 0.07 }, '+=0.15')
      .from($('.locator'), { opacity: 0, scale: 1.12, transformOrigin: '50% 50%', duration: 0.3 }, '+=0.1')
      .to($('.cursor'), { scale: 0.8, duration: 0.1, repeat: 1, yoyo: true }, '+=0.15')
      .to($('.btn-shape'), { scale: 0.95, transformOrigin: '50% 50%', duration: 0.1, repeat: 1, yoyo: true }, '<')
      .from($('.result'), pop, '+=0.15');
  },
  cart(tl, $) {
    const nums = $('.num');
    $('.fly').forEach((dot, i) => {
      const at = 0.3 + i * 0.75;
      tl.from($('.added')[i], { ...pop, duration: 0.3 }, at)
        .set(dot, { opacity: 1 }, at)
        .to(dot, { x: 230 - i * 74, duration: 0.5, ease: 'power1.in' }, at)
        .to(dot, { y: -48, duration: 0.5, ease: 'power2.out' }, at)
        .set(dot, { opacity: 0 }, at + 0.5);
      if (i) tl.set(nums[i - 1], { opacity: 0 }, at + 0.5);
      else tl.from($('.tally'), pop, at + 0.5);
      tl.fromTo(nums[i], { opacity: 0 }, { opacity: 1, duration: 0.01 }, at + 0.5);
      if (i) tl.fromTo($('.tally'), { scale: 1 }, { scale: 1.25, transformOrigin: '50% 50%', duration: 0.1, repeat: 1, yoyo: true, immediateRender: false }, at + 0.5);
    });
  },
  tests(tl, $) {
    tl.from($('.dot'), { scale: 0, transformOrigin: '50% 50%', duration: 0.18, ease: 'back.out(3)', stagger: 0.055 }, 0.3)
      .from($('.done'), { opacity: 0, x: -8, duration: 0.3 }, '+=0.1');
  },
  request(tl, $) {
    tl.set($('.ask'), { opacity: 1 }, 0.3)
      .to($('.ask'), { x: 112, duration: 0.7, ease: 'power2.inOut' }, 0.3)
      .set($('.ask'), { opacity: 0 })
      .to($('.blink'), { opacity: 0.15, duration: 0.09, repeat: 5, yoyo: true })
      .set($('.reply'), { opacity: 1 })
      .to($('.reply'), { x: -112, duration: 0.7, ease: 'power2.inOut' })
      .set($('.reply'), { opacity: 0 })
      .from($('.ok'), pop, '-=0.05');
  },
  board(tl, $) {
    const [ticket] = $('.ticket'), [face] = $('.face');
    tl.fromTo(ticket, { x: -206 }, { x: -103, duration: 0.6, ease: 'power3.inOut' }, 0.6)
      .fromTo(ticket, { rotation: 0 }, { rotation: 5, transformOrigin: '50% 50%', duration: 0.3, repeat: 1, yoyo: true }, 0.6)
      .to(ticket, { x: 0, duration: 0.6, ease: 'power3.inOut' }, 1.8)
      .to(ticket, { rotation: 5, duration: 0.3, repeat: 1, yoyo: true }, 1.8)
      .fromTo(face, { fill: '#ff5a36' }, { fill: '#c6f432', duration: 0.25 }, 2.4)
      .from($('.tick'), { ...pop, duration: 0.35 }, 2.4);
  },
};

export function initToolkit() {
  const root = document.documentElement;
  const moving = () => root.dataset.motion !== 'off';
  const cards = [...document.querySelectorAll<HTMLElement>('.tool')];

  const loops = cards.map((card) => {
    const scene = card.querySelector<HTMLElement>('.scene')!;
    const tl = gsap.timeline({ paused: true, repeat: -1, defaults: { ease: 'power2.out' } });
    scenes[scene.dataset.scene!](tl, (s) => [...scene.querySelectorAll<SVGElement>(s)]);
    tl.to({}, { duration: 2.2 }); // hold the finished frame before looping
    return { card, tl, visible: false };
  });
  const sync = () => loops.forEach(({ tl, visible }) => { if (!moving()) tl.pause(tl.duration() - 0.01); else if (visible) tl.play(); else tl.pause(); });

  // Cards are dealt onto the page the first time they appear.
  if (moving()) gsap.set(cards, { opacity: 0, y: 70, rotation: (i) => (i % 2 ? 4 : -3) });
  const waiting = new Set(cards);
  const deal = (list: HTMLElement[]) => {
    list.forEach((c) => waiting.delete(c));
    gsap.to(list, { opacity: 1, y: 0, rotation: 0, duration: 0.75, ease: 'back.out(1.5)', stagger: 0.1, clearProps: 'opacity,transform' });
  };
  const seen = new IntersectionObserver((entries) => {
    entries.forEach((e) => { loops.find((l) => l.card === e.target)!.visible = e.isIntersecting; });
    const fresh = entries.filter((e) => e.isIntersecting && waiting.has(e.target as HTMLElement)).map((e) => e.target as HTMLElement);
    if (fresh.length && moving()) deal(fresh);
    sync();
  }, { threshold: 0.15 });
  cards.forEach((c) => seen.observe(c));

  new MutationObserver(() => {
    if (!moving()) { waiting.clear(); gsap.killTweensOf(cards); gsap.set(cards, { clearProps: 'opacity,transform' }); }
    sync();
  }).observe(root, { attributeFilter: ['data-motion'] });
  sync();
}
