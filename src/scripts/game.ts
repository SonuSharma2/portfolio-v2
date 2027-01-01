import { rounds, tries } from '../data/rounds';

// Find the bug: pick the wrong line in each API response, or say there is none. A wrong pick costs a try.
export function initGame() {
  const game = document.querySelector<HTMLElement>('#game')!;
  const $ = <T extends HTMLElement>(s: string) => game.querySelector<T>(s)!;
  const task = $('.task'), verdict = $('.verdict'), request = $('#game-request'), list = $('#game-lines');
  const pass = $<HTMLButtonElement>('#game-pass'), next = $<HTMLButtonElement>('#game-next'), hire = $('#game-hire'), left = $('#game-tries');
  const dots = [...game.querySelectorAll<HTMLElement>('.stages li')], lives = [...game.querySelectorAll<HTMLElement>('.tries i')];
  let at = 0, lost = 0, solved = 0, over = false;

  const say = (text: string, cls = '') => { verdict.textContent = text; verdict.className = `verdict ${cls}`; };
  const showTries = () => {
    const n = tries - lost;
    left.textContent = `${n} ${n === 1 ? 'try' : 'tries'} left`;
    lives.forEach((l, i) => l.classList.toggle('gone', i >= n));
  };
  const lock = () => { list.querySelectorAll('button').forEach((b) => { b.disabled = true; }); pass.hidden = true; };

  function deal() {
    const r = rounds[at];
    over = false; game.classList.remove('done'); next.hidden = hire.hidden = true; pass.hidden = false; next.textContent = 'Next round';
    task.textContent = r.task; request.textContent = r.request; say('Which line is wrong?');
    dots.forEach((d, i) => d.classList.toggle('now', i === at));
    list.replaceChildren(...r.lines.map(([key, value], i) => {
      const li = document.createElement('li'), b = document.createElement('button'), k = document.createElement('span'), v = document.createElement('b');
      li.style.setProperty('--i', String(i)); b.type = 'button'; k.textContent = key; v.textContent = value;
      b.append(k, v); b.addEventListener('click', () => pick(i, b)); li.append(b);
      return li;
    }));
    showTries();
  }

  function pick(line: number, button?: HTMLButtonElement) {
    const r = rounds[at];
    if (line === r.bug) {
      solved++; dots[at].classList.add('won'); button?.classList.add('caught'); lock();
      say(line < 0 ? r.why : `Caught it. ${r.why}`, 'ok');
      if (at === rounds.length - 1) next.textContent = 'See your score';
      next.hidden = false; next.focus({ preventScroll: true });
      return;
    }
    lost++; showTries();
    if (lost >= tries) {
      dots[at].classList.add('missed'); lock();
      if (r.bug >= 0) list.querySelectorAll('button')[r.bug].classList.add('caught');
      say(`Out of tries. ${r.why}`, 'bad');
      over = true; next.textContent = 'See your score'; next.hidden = false; next.focus({ preventScroll: true });
      return;
    }
    if (button) { button.disabled = true; button.classList.add('wrong'); pass.focus({ preventScroll: true }); }
    say(button ? 'That line is fine. Look again.' : 'There is a bug in there. Look again.', 'bad');
  }

  function score() {
    const all = solved === rounds.length;
    at = rounds.length; game.classList.add('done');
    dots.forEach((d) => d.classList.remove('now'));
    task.textContent = `You got ${solved} of ${rounds.length} right.`;
    say(all ? (lost ? 'Nothing got past you.' : 'A perfect run. Are you a tester too?') : 'Some bugs got through. Catching them is my job.', all ? 'ok' : '');
    request.textContent = 'What to look for';
    list.replaceChildren(...rounds.map((r, i) => {
      const li = document.createElement('li'); li.className = 'note'; li.style.setProperty('--i', String(i)); li.textContent = r.why; return li;
    }));
    next.textContent = 'Play again'; hire.hidden = false;
    task.focus({ preventScroll: true });
  }

  pass.addEventListener('click', () => pick(-1));
  next.addEventListener('click', () => {
    if (at === rounds.length) { at = lost = solved = 0; dots.forEach((d) => d.classList.remove('won', 'missed')); deal(); task.focus({ preventScroll: true }); return; }
    if (over || at === rounds.length - 1) { score(); return; }
    at++; deal(); task.focus({ preventScroll: true });
  });
  deal();
}
