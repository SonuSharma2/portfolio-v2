import { me } from '../data/site';
import { runTest, suite } from './api-tests';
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

// Theme: dark unless the visitor picks light. The head script applies a saved choice before first paint.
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

// ID card: drag it, it springs back.
const card = $<HTMLElement>('#badge');
let start: [number, number] | null = null;
card.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; start = [e.clientX, e.clientY]; card.setPointerCapture(e.pointerId); card.classList.add('held'); });
card.addEventListener('pointermove', (e) => {
  if (!start) return;
  const x = (e.clientX - start[0]) * 0.6, y = (e.clientY - start[1]) * 0.35;
  card.style.transform = `translate(${x}px, ${y}px) rotate(${-x * 0.06}deg)`;
});
const drop = () => { start = null; card.classList.remove('held'); card.style.transform = ''; };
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

// API testing: real requests, real checks.
const body = $<HTMLElement>('#api-body'), status = $<HTMLElement>('#api-status'), urlEl = $<HTMLElement>('#api-url'), list = $<HTMLElement>('#api-checks');
const picks = [...document.querySelectorAll<HTMLButtonElement>('[data-endpoint]')];
const runAll = $<HTMLButtonElement>('#api-all');
let current = '';
const colour = (json: string) => {
  const frag = document.createDocumentFragment();
  let i = 0;
  for (const m of json.matchAll(/"(?:\\.|[^"\\])*"(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?/g)) {
    frag.append(json.slice(i, m.index));
    const s = document.createElement('span');
    s.className = m[1] ? 'k' : m[0][0] === '"' ? 's' : 'n';
    s.textContent = m[0]; frag.append(s); i = m.index + m[0].length;
  }
  frag.append(json.slice(i));
  return frag;
};
const select = (name: string) => {
  current = name;
  urlEl.textContent = `/api/v1/${name}.json`;
  picks.forEach((p) => p.setAttribute('aria-pressed', String(p.dataset.endpoint === name)));
};
const say = (text: string, cls = '') => { status.textContent = text; status.className = cls; };

async function runOne(button: HTMLButtonElement) {
  const name = button.dataset.endpoint!, mark = button.querySelector('i')!;
  select(name); say('Running…');
  const wire = document.querySelector<SVGElement>(`.pulse[data-line="${name}"]`)!;
  wire.classList.remove('go'); void wire.getBoundingClientRect(); wire.classList.add('go');
  try {
    const r = await runTest(name);
    const passed = r.checks.filter((c) => c.pass).length, good = passed === r.checks.length;
    mark.textContent = good ? 'Pass' : 'Fail'; mark.className = good ? 'ok' : 'bad';
    if (current === name) {
      say(`${passed} of ${r.checks.length} checks passed. Status ${r.status} in ${r.ms} ms.`, good ? 'ok' : 'bad');
      list.replaceChildren(...r.checks.map((c, i) => {
        const li = document.createElement('li');
        li.style.setProperty('--i', String(i));
        li.className = c.pass ? 'ok' : 'bad';
        li.textContent = `${c.pass ? 'Pass' : 'Fail'}: ${c.name}`;
        return li;
      }));
      body.replaceChildren(r.body ? colour(r.body) : 'No JSON returned.');
    }
    return { passed, total: r.checks.length };
  } catch {
    mark.textContent = 'Error'; mark.className = 'bad';
    if (current === name) { say('Request failed. Check your connection and run it again.', 'bad'); list.replaceChildren(); body.textContent = 'No response.'; }
    return { passed: 0, total: suite[name].length };
  }
}
picks.forEach((b) => b.addEventListener('click', () => runOne(b)));
runAll.addEventListener('click', async () => {
  runAll.disabled = true;
  let passed = 0, total = 0;
  for (const b of picks) { const r = await runOne(b); passed += r.passed; total += r.total; }
  say(`${passed} of ${total} checks passed across ${picks.length} endpoints.`, passed === total ? 'ok' : 'bad');
  runAll.disabled = false;
});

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
