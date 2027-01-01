import { gsap } from 'gsap';

// Hero intro. The name rises letter by letter, then the full stop drops in and
// knocks it. Build it early: the start state is set at once, behind the loader.
export function createIntro() {
  const root = document.documentElement;
  if (root.dataset.motion === 'off') return { play() {}, finish() {} };

  const letters = gsap.utils.toArray<HTMLElement>('.hero h1 .ch');
  const lines = ['.hero .role', '.hero .tag', '.hero .actions'];
  root.classList.add('intro'); // switches off the letters' own transition meanwhile

  const tl = gsap.timeline({
    paused: true,
    defaults: { ease: 'power3.out' },
    onComplete() {
      // Hand the letters back to the cursor effect. Keep their --i and --p values.
      gsap.set([...letters, '.hero .stop', ...lines, '.hero-foot'], { clearProps: 'transform,transformOrigin,opacity' });
      root.classList.remove('intro');
    },
  });

  tl.from(letters, { yPercent: 70, rotation: 9, opacity: 0, transformOrigin: '0% 100%', duration: 0.75, stagger: 0.045, ease: 'back.out(1.6)' })
    .from(lines, { y: 26, opacity: 0, duration: 0.6, stagger: 0.11 }, 0.5)
    .from('.hero .stop', { yPercent: -130, duration: 0.6, ease: 'bounce.out' }, 0.95)
    .from('.hero .stop', { opacity: 0, duration: 0.12, ease: 'none' }, 0.95)
    // The letters are at rest by 1.16s and the stop lands at 1.17s; the last line hops, nearest letter first.
    .to(letters.slice(-6), { keyframes: [{ yPercent: -5, duration: 0.1, ease: 'power2.out' }, { yPercent: 0, duration: 0.25, ease: 'bounce.out' }], stagger: { each: 0.025, from: 'end' } }, 1.17)
    .from('.hero-foot', { opacity: 0, duration: 0.5 }, 1.1);

  return { play: () => { tl.play(); }, finish: () => { tl.progress(1); } };
}
