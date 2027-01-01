import { me } from '../data/site';
import { initGame } from './game';
import { startField } from './field';
import { createIntro } from './intro';
import { runLoader } from './loader';
import { initPlay } from './play';
import { startGraph } from './graph';

const $ = <T extends Element>(s: string) => document.querySelector<T>(s)!;
const root = document.documentElement;

// Motion: follows the system setting, with a manual switch.
const stats = $('#stats');
const setGraph = startGraph($<HTMLCanvasElement>('#graph'), (c, b) => { stats.textContent = `${c} checks, ${b} ${b === 1 ? "bug" : "bugs"} caught`; });
const setField = startField($<HTMLCanvasElement>('#field'));
root.classList.add('js');
const motionBtn = $<HTMLButtonElement>('#motion');
const setMotion = (on: boolean) => {
  root.dataset.motion = on ? 'on' : 'off';
  motionBtn.textContent = on ? 'Pause animation' : 'Play animation';
  setGraph(on); setField(on);
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
setMotion(!reduced.matches);
reduced.addEventListener('change', () => setMotion(!reduced.matches));
motionBtn.addEventListener('click', () => setMotion(root.dataset.motion === 'off'));

// Theme: light unless the visitor picks dark. The head script applies a saved choice before first paint.
const themeBtn = $<HTMLButtonElement>('#theme');
const nameTheme = () => themeBtn.setAttribute('aria-label', `Switch to ${root.dataset.theme === 'light' ? 'dark' : 'light'} theme`);
themeBtn.addEventListener('click', () => {
  const light = root.dataset.theme !== 'light';
  if (light) root.dataset.theme = 'light'; else delete root.dataset.theme;
  $<HTMLMetaElement>('meta[name="theme-color"]').content = light ? '#f2f4ec' : '#0a0a09';
  try { localStorage.setItem('theme', light ? 'light' : 'dark'); } catch { /* storage blocked: lasts for this visit */ }
  nameTheme();
});
nameTheme();

// ID card: drag it, and it springs back. The styles move the card and its strap together.
const card = $<HTMLElement>('#badge'), lanyard = card.parentElement!;
const pull = (x: number, y: number) => { lanyard.style.setProperty('--dx', String(x)); lanyard.style.setProperty('--dy', String(y)); };
const within = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
let start: [number, number] | null = null;
card.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; start = [e.clientX, e.clientY]; card.setPointerCapture(e.pointerId); lanyard.classList.add('held'); });
card.addEventListener('pointermove', (e) => {
  if (start) pull(within((e.clientX - start[0]) * 0.6, -260, 260), within((e.clientY - start[1]) * 0.35, -70, 160));
});
const drop = () => { start = null; lanyard.classList.remove('held'); pull(0, 0); };
card.addEventListener('pointerup', drop);
card.addEventListener('pointercancel', drop);

// CV: preview it here. Without scripts, or with Ctrl-click, the link opens the PDF itself.
const cv = $<HTMLDialogElement>('#cv');
$<HTMLAnchorElement>('#cv-open').addEventListener('click', (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault(); cv.showModal(); cv.querySelector('.cv-pages')!.scrollTop = 0;
});
$('#cv-close').addEventListener('click', () => cv.close());
cv.addEventListener('click', (e) => { if (e.target === cv) cv.close(); }); // a click on the backdrop

initGame();

// Contact. Without a Web3Forms key this opens the visitor's email app, and says so.
const form = $<HTMLFormElement>('#contact-form'), note = $<HTMLElement>('#form-note');
const key = import.meta.env.PUBLIC_WEB3FORMS_KEY as string | undefined;
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
  if (!key) {
    location.href = `mailto:${me.email}?subject=${encodeURIComponent(data.subject)}&body=${encodeURIComponent(`${data.message}\n\n${data.name}\n${data.email}`)}`;
    note.textContent = `Your email app should open with the message filled in. If it does not, write to ${me.email}.`;
    return;
  }
  note.textContent = 'Sending…';
  try {
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ access_key: key, ...data }),
    });
    if (!res.ok) throw new Error(String(res.status));
    form.reset(); note.textContent = 'Message sent. Thank you.';
  } catch { note.textContent = `The message was not sent. Please write to ${me.email} instead.`; }
});

initPlay();
const intro = createIntro(); // after initPlay, which splits the name into letters
new MutationObserver(() => { if (root.dataset.motion === 'off') intro.finish(); }).observe(root, { attributeFilter: ['data-motion'] });
runLoader(intro.play);
