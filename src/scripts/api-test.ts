import { endpoints, me } from '../data/site';
import { answer, followUp, grep, plan, redo, type Answer, type Plan } from './ask';
import { breaks, check, type Break, type Ref, type Reply } from './checks';

// Ask the CV a question: this calls the real API, runs real checks on the response, and lets the visitor break a copy of it.
export function initApiTest() {
  const lab = document.querySelector<HTMLElement>('#lab')!;
  const $ = <T extends HTMLElement>(s: string) => lab.querySelector<T>(s)!;
  const input = $<HTMLInputElement>('#lab-q'), asked = $('#lab-asked'), call = $('#lab-call'), found = $('#lab-found'), next = $('#lab-next');
  const json = $<HTMLDetailsElement>('#lab-json'), tally = $('#lab-tally'), list = $('#lab-list'), breakRow = $('#lab-breaks'), report = $('#lab-report');
  let turn = 0;

  const el = (tag: string, cls = '', text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };

  // Colour JSON without ever treating the response as HTML.
  function drawJson(data: unknown) {
    const text = JSON.stringify(data, null, 2), pre = json.querySelector('pre')!;
    let last = 0;
    pre.replaceChildren();
    for (const m of text.matchAll(/("(?:\\.|[^"\\])*")(\s*:)?|-?\b\d+(?:\.\d+)?\b|\b(?:true|false|null)\b/g)) {
      const token = m[1] ?? m[0];
      pre.append(text.slice(last, m.index), el('span', m[2] ? 'key' : m[1] ? 'str' : 'num', token));
      last = m.index + token.length;
    }
    pre.append(text.slice(last));
  }

  const drawAnswer = (items: Answer[]) => found.replaceChildren(...items.map((a) => { const d = el('div'); d.append(el('h4', '', a.title), ...a.lines.map((l) => el('p', '', l))); return d; }));

  function drawChecks(reply: Reply, section: string) {
    const results = check(reply, section), passed = results.filter((c) => !c.error).length;
    tally.textContent = `${passed} of ${results.length} passed`; tally.classList.toggle('bad', passed < results.length);
    list.replaceChildren(...results.map((c, i) => {
      const li = el('li', c.error ? 'fail' : 'pass'), text = el('span', '', c.name);
      li.style.setProperty('--i', String(i));
      if (c.error) text.append(el('small', 'mono', c.error));
      li.append(el('b', 'mono', c.error ? 'FAIL' : 'PASS'), text);
      return li;
    }));
  }

  function drawReport(b: Break) {
    const r = b.report, dl = el('dl'), steps = el('ol');
    for (const [k, v] of [['Severity', r.severity], ['Expected', r.expected], ['Actual', r.actual]]) dl.append(el('dt', '', k), el('dd', '', v));
    r.steps.forEach((s) => steps.append(el('li', '', s)));
    report.replaceChildren(el('p', 'tag-line', 'Bug report, for a simulated bug'), el('h4', '', r.title), dl, el('p', 'steps', 'Steps to reproduce'), steps);
    report.hidden = false;
  }

  // `render` draws the answer from a response, so a broken one shows what a visitor would really see.
  function offerBreaks(reply: Reply, ref: Ref, render: (data: unknown) => void) {
    const section = String(ref[0]), buttons: HTMLElement[] = [];
    const press = (on?: HTMLElement) => buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === on)));
    const fix = el('button', 'fix', 'Fix it') as HTMLButtonElement;
    fix.type = 'button'; fix.hidden = true;
    fix.addEventListener('click', () => {
      press(); report.hidden = fix.hidden = true;
      call.textContent = callText(reply); call.classList.remove('bad');
      render(reply.data); drawChecks(reply, section); buttons[0].focus({ preventScroll: true });
    });
    for (const b of breaks(reply, ref)) {
      const button = el('button', '', b.label); button.setAttribute('type', 'button');
      button.addEventListener('click', () => {
        const broken = b.apply(reply);
        press(button); fix.hidden = false;
        call.textContent = `GET /api/v1/${reply.endpoint}.json  ${broken.status}, simulated`; call.classList.add('bad');
        render(broken.data); drawChecks(broken, section); drawReport(b);
      });
      buttons.push(button);
    }
    press();
    breakRow.replaceChildren(el('span', '', 'Break it:'), ...buttons, fix); breakRow.hidden = false;
  }

  const callText = (r: Reply) => `GET /api/v1/${r.endpoint}.json  ${r.status}, ${r.ms} ms`;

  async function get(endpoint: string): Promise<Reply> {
    const began = performance.now(), res = await fetch(`/api/v1/${endpoint}.json`);
    const type = res.headers.get('content-type') ?? '', data = res.ok ? await res.json() : undefined;
    return { endpoint, status: res.status, type, ms: Math.max(1, Math.round(performance.now() - began)), data };
  }

  const say = (text: string) => found.replaceChildren(el('p', '', text));

  async function send(raw: string) {
    const text = raw.trim(), mine = ++turn;
    if (!text) return;
    const curl = text.match(/^curl\s+(?:-\S+\s+)*(\S+)((?:\s*\|\s*grep\s+.+)?)$/i);
    let p: Plan = plan(text), endpoint = p.endpoint, word = '';
    if (curl) {
      const path = curl[1].replace(/^(https?:\/\/)?(www\.)?(sonusharma\.com\.np|localhost:\d+)(?=\/)/, '').match(/^(?:\/api\/v1\/)?([\w-]+?)(?:\.json)?\/?$/);
      word = curl[2].replace(/^\s*\|\s*grep\s+(-i\s+)?/, '').replace(/^["']|["']$/g, '').trim();
      endpoint = path?.[1] ?? '';
    }
    asked.textContent = text; call.classList.remove('bad'); found.scrollTop = 0;
    next.hidden = json.hidden = breakRow.hidden = report.hidden = true; tally.textContent = ''; list.replaceChildren();
    if (/^help$/i.test(text) || (curl && !endpoint)) {
      call.textContent = `/api/v1/${endpoints.map(([e]) => e).join(', ')}`;
      say(`Ask in plain English, e.g. have you used Postman? It is a keyword search, so short questions work best. Or type curl /api/v1/experience | grep Playwright. Only this site's own API works here.`);
      return;
    }
    call.textContent = `GET /api/v1/${endpoint}.json`;
    try {
      let reply = await get(endpoint);
      let items = curl || reply.data === undefined ? [] : answer(p, reply.data);
      // Nothing in the part they named: look through the whole CV before giving up.
      if (!curl && !items.length && reply.data !== undefined && !p.offCv && p.terms.length && endpoint !== 'cv') {
        p = { ...p, endpoint: 'cv' }; reply = await get('cv');
        if (reply.data !== undefined) items = answer(p, reply.data);
      }
      if (mine !== turn) return; // a newer question is already on screen
      call.textContent = callText(reply); call.classList.toggle('bad', reply.status !== 200);

      if (reply.data === undefined) { say(`There is no answer at this address. Try ${endpoints.slice(0, 5).map(([e]) => e).join(', ')} or cv.`); drawChecks(reply, ''); return; }
      json.hidden = false;
      if (curl) {
        const section = endpoint === 'cv' ? 'experience' : endpoint;
        const spot: Ref = section === 'skills' ? [0, 'items', 0] : section === 'me' || section === 'contact' ? [] : [0];
        const render = (data: unknown) => { const kept = word ? grep(data, word) : data; say(kept === undefined ? `Nothing in there mentions ${word}.` : word ? `Showing only what mentions ${word}.` : 'Here is the whole response.'); drawJson(kept ?? null); };
        render(reply.data); json.open = true; drawChecks(reply, section); offerBreaks(reply, [section, ...spot], render);
        return;
      }
      json.open = false;
      if (!items.length) { say(`I could not find that in my CV. Try a tool, company or skill, or email me at ${me.email}.`); drawJson(reply.data); drawChecks(reply, reply.endpoint === 'cv' ? '' : reply.endpoint); return; }
      drawAnswer(items); drawJson(reply.data);
      const ref = items[0].ref;
      drawChecks(reply, String(ref[0]));
      offerBreaks(reply, ref, (data) => { drawAnswer(redo(p, items, data)); drawJson(data); });
      const ask = next.querySelector('button')!; ask.textContent = ask.dataset.ask = followUp(items, reply.data, text); next.hidden = false;
    } catch {
      if (mine === turn) { call.textContent = `GET /api/v1/${endpoint}.json  could not connect`; call.classList.add('bad'); say('The API did not answer. Check your connection and try again.'); }
    }
  }

  lab.querySelector('form')!.addEventListener('submit', (e) => { e.preventDefault(); void send(input.value); input.value = ''; });
  lab.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-ask]'); if (b) void send(b.dataset.ask!); });
  // Answer one question when the section comes into view, so it opens with real data.
  new IntersectionObserver((seen, o) => { if (seen.some((s) => s.isIntersecting)) { o.disconnect(); if (!turn) void send('Where did you use Selenium?'); } }, { threshold: 0.2 }).observe(lab);
}
