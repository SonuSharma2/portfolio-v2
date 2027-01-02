// The checks that run on the experience endpoint, and the bugs a visitor can put into a copy of its response.
type Json = any;
export interface Reply { status: number; type: string; ms: number; data: Json }
export interface Bug { title: string; severity: string; expected: string; actual: string; apply: (r: Reply) => Reply }

const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const when = (s = '') => { const [m, y] = s.split(' '); return s === 'Present' ? Infinity : Number(y) * 12 + months.indexOf(m); };

export const checks: [name: string, passes: (r: Reply) => boolean][] = [
  ['Status is 200', (r) => r.status === 200],
  ['Content type is JSON', (r) => /\bjson\b/.test(r.type)],
  ['Answers within 2 seconds', (r) => r.ms <= 2000],
  ['Every job has a company', (r) => r.data.every((j: Json) => typeof j.company === 'string' && j.company)],
  ['Every job starts before it ends', (r) => r.data.every((j: Json) => { const [a, b] = j.period.split(' – '); return when(a) < when(b); })],
  ['Only one job is current', (r) => r.data.filter((j: Json) => j.current).length === 1],
];
export const failed = (r: Reply) => checks.filter(([, passes]) => { try { return !passes(r); } catch { return true; } }).map(([name]) => name);

const edit = (r: Reply, change: (jobs: Json) => void): Reply => { const copy = structuredClone(r); change(copy.data); return copy; };
export const bugs: Bug[] = [
  { title: 'A job has lost its company.', severity: 'High', expected: 'Brahmabyte Lab', actual: 'undefined', apply: (r) => edit(r, (jobs) => { delete jobs[1].company; }) },
  { title: 'A job ends before it starts.', severity: 'Medium', expected: 'Nov 2023 – Feb 2025', actual: 'Feb 2025 – Nov 2023', apply: (r) => edit(r, (jobs) => { jobs[2].period = jobs[2].period.split(' – ').reverse().join(' – '); }) },
  { title: 'The API is down.', severity: 'Critical', expected: '200', actual: '500', apply: (r) => ({ ...r, status: 500 }) },
];
