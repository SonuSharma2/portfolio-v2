import { bugs, checks, failed, type Bug, type Reply } from './checks';

// A real request travels from the visitor to the API to the checks. "Break it" puts a bug in a copy of the response and sends it round again.
export function initFlow() {
  const flow = document.querySelector<HTMLElement>('#flow')!;
  const $ = <T extends HTMLElement>(s: string) => flow.querySelector<T>(s)!;
  const stops = [...flow.querySelectorAll<HTMLElement>('.stops li')], api = $('#flow-api'), tally = $('#flow-checks'), says = $('#flow-says'), report = $('#flow-bug'), button = $<HTMLButtonElement>('#flow-btn');
  const facts = [...report.querySelectorAll('dd')];
  let next = 0, broken = false;

  const pause = (ms: number) => new Promise((r) => setTimeout(r, document.documentElement.dataset.motion === 'off' ? 0 : ms));

  async function get(): Promise<Reply> {
    const began = performance.now(), res = await fetch('/api/v1/experience.json');
    return { status: res.status, type: res.headers.get('content-type') ?? '', data: res.ok ? await res.json() : [], ms: Math.max(1, Math.round(performance.now() - began)) };
  }

  async function run(bug?: Bug) {
    button.disabled = true; report.hidden = true;
    stops.forEach((s) => s.classList.remove('on', 'bad'));
    api.textContent = 'waiting'; tally.textContent = `${checks.length} to run`; says.textContent = 'Checking…';
    await pause(150);
    stops[0].classList.add('on');
    try {
      const [real] = await Promise.all([get(), pause(600)]);
      const reply = bug ? bug.apply(real) : real, wrong = failed(reply);
      api.textContent = bug ? `${reply.status}, simulated bug` : `${reply.status}, ${reply.ms} ms`;
      stops[1].classList.add('on'); if (wrong.length) stops[1].classList.add('bad');
      await pause(600);
      tally.textContent = `${checks.length - wrong.length} of ${checks.length} passed`;
      stops[2].classList.add('on'); if (wrong.length) stops[2].classList.add('bad');
      says.textContent = bug ? `Caught it. ${bug.title}` : wrong.length ? `Found a real problem. Failed: ${wrong.join(', ')}.` : 'All good. Now try to break it.';
      if (bug) { [bug.severity, bug.expected, bug.actual].forEach((v, i) => { facts[i].textContent = v; }); report.hidden = false; }
    } catch { api.textContent = 'no answer'; stops[1].classList.add('on', 'bad'); says.textContent = 'The API did not answer. Check your connection.'; bug = undefined; }
    broken = !!bug; button.textContent = broken ? 'Fix it' : 'Break it'; button.disabled = false; button.hidden = false;
  }

  button.addEventListener('click', () => { if (broken) void run(); else void run(bugs[next++ % bugs.length]); });
  new IntersectionObserver((seen, o) => { if (seen.some((s) => s.isIntersecting)) { o.disconnect(); void run(); } }, { threshold: 0.4 }).observe(flow);
}
