import { me } from '../data/site';

// "Report a bug": a guided bug report with the environment filled in automatically.
function environment() {
  const ua = navigator.userAgent;
  const find = (list: [string, RegExp][]) => { for (const [n, r] of list) { const m = ua.match(r); if (m) return m[1] ? `${n} ${m[1]}` : n; } return 'Unknown'; };
  const section = document.querySelector<HTMLElement>('.top nav a[aria-current]')?.textContent ?? 'Top of page';
  return {
    Browser: find([['Edge', /Edg\/(\d+)/], ['Opera', /OPR\/(\d+)/], ['Samsung Internet', /SamsungBrowser\/(\d+)/], ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/], ['Chrome', /(?:Chrome|CriOS)\/(\d+)/], ['Safari', /Version\/(\d+).*Safari/]]),
    System: find([['Android', /Android/], ['iOS', /iPhone|iPad/], ['Windows', /Windows/], ['macOS', /Mac OS/], ['Linux', /Linux/]]),
    Window: `${innerWidth} × ${innerHeight}`,
    Section: section,
  };
}

export function initReport() {
  const dialog = document.querySelector<HTMLDialogElement>('#report')!;
  const form = dialog.querySelector<HTMLFormElement>('#report-form')!;
  const envList = dialog.querySelector<HTMLElement>('#report-env')!;
  const note = dialog.querySelector<HTMLElement>('#report-note')!;
  const score = dialog.querySelector<HTMLElement>('#report-score')!;
  const rules = [...dialog.querySelectorAll<HTMLElement>('[data-rule]')];
  let env = environment();

  const values = () => Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, String(v).trim()])) as Record<'title' | 'severity' | 'steps' | 'expected' | 'actual', string>;
  const steps = (s: string) => s.split('\n').map((l) => l.replace(/^\s*(?:\d+[.)]|[-*])\s*/, '').trim()).filter(Boolean);
  const tests: Record<string, (v: ReturnType<typeof values>) => boolean> = {
    title: (v) => v.title.split(/\s+/).filter(Boolean).length >= 3,
    steps: (v) => steps(v.steps).length >= 2,
    expected: (v) => !!v.expected,
    actual: (v) => !!v.actual && v.actual.toLowerCase() !== v.expected.toLowerCase(),
  };
  const check = () => {
    const v = values();
    let n = 1; // the environment is always there
    rules.forEach((r) => { const ok = tests[r.dataset.rule!](v); r.classList.toggle('done', ok); if (ok) n++; });
    score.textContent = n === rules.length + 1 ? 'Ready to send: a developer could reproduce this.' : `${n} of ${rules.length + 1} parts complete`;
    score.classList.toggle('ok', n === rules.length + 1);
    return n === rules.length + 1;
  };
  const text = () => {
    const v = values();
    return [
      `Title: ${v.title}`, `Severity: ${v.severity}`, '',
      'Steps to reproduce:', ...steps(v.steps).map((s, i) => `${i + 1}. ${s}`), '',
      `Expected: ${v.expected}`, `Actual: ${v.actual}`, '',
      'Environment:', ...Object.entries(env).map(([k, x]) => `- ${k}: ${x}`),
    ].join('\n');
  };
  const blocked = () => {
    if (check()) return false;
    const missing = rules.find((r) => !r.classList.contains('done'))!;
    note.textContent = `Still missing: ${missing.textContent!.toLowerCase()}.`;
    form.querySelector<HTMLElement>(`[name="${missing.dataset.rule}"]`)!.focus();
    return true;
  };

  document.querySelectorAll('[data-report]').forEach((b) => b.addEventListener('click', () => {
    env = environment();
    envList.replaceChildren(...Object.entries(env).map(([k, v]) => {
      const row = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = k; dd.textContent = v; row.append(dt, dd); return row;
    }));
    note.textContent = ''; check(); dialog.showModal();
  }));
  form.addEventListener('input', () => { note.textContent = ''; check(); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (blocked()) return;
    location.href = `mailto:${me.email}?subject=${encodeURIComponent(`[Bug] ${values().title}`)}&body=${encodeURIComponent(text())}`;
    note.textContent = `Your email app should open with the report. If it does not, copy the report and send it to ${me.email}.`;
  });
  dialog.querySelector('#report-copy')!.addEventListener('click', async () => {
    if (blocked()) return;
    try { await navigator.clipboard.writeText(text()); note.textContent = 'Report copied. Paste it into Jira, Azure Boards or an email.'; }
    catch { note.textContent = 'Your browser blocked copying. Use Send by email instead.'; }
  });
  dialog.querySelector('#report-close')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('pointerdown', (e) => { if (e.target === dialog) dialog.close(); });
}
