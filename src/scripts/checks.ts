// The checks that run on every API response, and the ways a visitor can break one to see them fail.
type Json = any;
export interface Reply { endpoint: string; status: number; type: string; ms: number; data: Json }
export type Ref = (string | number)[]; // the section, then where the entry sits in it
export interface Check { name: string; error?: string } // no error means it passed
export interface Report { title: string; severity: string; expected: string; actual: string; steps: string[] }
export interface Break { label: string; apply: (r: Reply) => Reply; report: Report }

const show = (v: Json) => (v === undefined ? 'undefined' : typeof v === 'string' ? `"${v}"` : JSON.stringify(v));
const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const when = (s: string) => { const [m, y] = String(s).trim().split(' '); return s?.trim() === 'Present' ? Infinity : Number(y) * 12 + months.indexOf(m); };

type Rule = [name: string, test: (d: Json) => string | undefined];
// Every entry must have some text in a field. Names the first one that does not.
const every = (name: string, field: string): Rule => [name, (d) => { const i = d.findIndex((x: Json) => typeof x[field] !== 'string' || !x[field]); return i < 0 ? undefined : `expected text in [${i}].${field}, got ${show(d[i][field])}`; }];
const unique = (name: string, list: (d: Json) => Json[]): Rule => [name, (d) => { const l = list(d), twice = l.find((x, i) => l.indexOf(x) !== i); return twice === undefined ? undefined : `found ${show(twice)} twice`; }];
const notFuture: Rule = ['No year is in the future', (d) => { const now = new Date().getFullYear(), bad = d.find((x: Json) => Number(String(x.year).match(/\d{4}/)?.[0]) > now); return bad && `expected ${now} or earlier, got ${show(bad.year)}`; }];
const email: Rule = ['Email address is valid', (d) => (/^[^@\s]+@[^@\s]+\.[a-z]+$/i.test(d.email) ? undefined : `expected an email address, got ${show(d.email)}`)];
const texts: Rule = ['Every entry is text', (d) => { const i = d.findIndex((x: Json) => typeof x !== 'string'); return i < 0 ? undefined : `expected text in [${i}], got ${show(d[i])}`; }];
const named = (field: string): Rule => [`Has a ${field}`, (d) => (d[field] ? undefined : `expected text in ${field}, got ${show(d[field])}`)];
const skillList = (d: Json) => d.flatMap((g: Json) => g.items);

const rules: Record<string, Rule[]> = {
  me: [named('name'), email],
  contact: [named('phone'), email],
  experience: [every('Every job has a company', 'company'), ['Every job starts before it ends', (d) => { const bad = d.find((j: Json) => { const [a, b] = String(j.period).split(' – '); return !(when(a) < when(b)); }); return bad && `got ${show(bad.period)}`; }], ['Only one job is current', (d) => { const n = d.filter((j: Json) => j.current).length; return n === 1 ? undefined : `expected 1, got ${n}`; }]],
  skills: [['Every skill has a name', (d) => every('', 'name')[1](skillList(d))?.replace(/ in \[\d+\]\.name/, ' in name')], unique('No skill is listed twice', (d) => skillList(d).map((s: Json) => s.name).filter(Boolean))],
  tools: [every('Every tool has a name', 'name'), unique('No tool is listed twice', (d) => d.map((t: Json) => t.name).filter(Boolean))],
  projects: [every('Every project has a title', 'title'), notFuture],
  education: [every('Every degree has a school', 'school'), notFuture],
  certificates: [texts, unique('Nothing is listed twice', (d) => d)],
  languages: [texts, unique('Nothing is listed twice', (d) => d)],
};
const part = (r: Reply, section: string) => (r.endpoint === 'cv' ? r.data?.[section] : r.data);

// `section` is the part of the CV the answer came from, so a full CV response is checked where it matters.
export function check(r: Reply, section: string): Check[] {
  const out: Check[] = [
    { name: 'Status is 200', error: r.status === 200 ? undefined : `expected 200, got ${r.status}` },
    { name: 'Content type is JSON', error: /\bjson\b/.test(r.type) ? undefined : `got ${r.type || 'nothing'}` },
    { name: 'Answers within 2 seconds', error: r.ms <= 2000 ? undefined : `took ${r.ms} ms` },
  ];
  if (r.data === undefined) return out;
  for (const [name, test] of rules[section] ?? []) {
    let error: string | undefined;
    try { error = test(part(r, section)); } catch (e) { error = String(e); }
    out.push({ name, error });
  }
  return out;
}

// Changes one value in a copy of the response. `undefined` removes it.
function change(r: Reply, path: Ref, value: Json): Reply {
  const copy: Reply = structuredClone(r), last = path[path.length - 1];
  const at = path.slice(0, -1).reduce((o: Json, k) => o[k], copy.data);
  if (value === undefined && !Array.isArray(at)) delete at[last]; else at[last] = value ?? null;
  return copy;
}
const dig = (d: Json, path: Ref) => path.reduce((o: Json, k) => o?.[k], d);
const spell = (path: Ref) => path.map((k, i) => (typeof k === 'number' ? `[${k}]` : i ? `.${k}` : k)).join('');

export function breaks(r: Reply, ref: Ref): Break[] {
  const [section, ...spot] = ref as [string, ...Ref], base: Ref = r.endpoint === 'cv' ? [section] : [];
  const step = `GET /api/v1/${r.endpoint}.json`;
  const make = (label: string, title: string, severity: string, path: Ref, value: Json): Break => {
    const full = [...base, ...path];
    return { label, apply: (x) => change(x, full, value), report: { title, severity, expected: show(dig(r.data, full)), actual: show(value), steps: [step, `Read ${spell(full)}`] } };
  };
  const field = (name: string, what: string) => make('Missing field', `${what} is missing`, 'High', [...spot, name], undefined);
  const entry = dig(part(r, section), spot);
  const twin = (list: string[], own: string) => list.find((x) => x !== own)!;
  const pair: Record<string, () => Break[]> = {
    me: () => [field('name', 'Name'), make('Bad email', 'Email address has no @', 'High', ['email'], entry.email.replace('@', '.'))],
    contact: () => [field('phone', 'Phone number'), make('Bad email', 'Email address has no @', 'High', ['email'], entry.email.replace('@', '.'))],
    experience: () => [field('company', 'Company'), make('Bad date', 'Job ends before it starts', 'Medium', [...spot, 'period'], entry.period.split(' – ').reverse().join(' – '))],
    skills: () => [field('name', 'Skill name'), make('Duplicate', 'Skill is listed twice', 'Low', [...spot, 'name'], twin(skillList(part(r, section)).map((s: Json) => s.name), entry.name))],
    tools: () => [field('name', 'Tool name'), make('Duplicate', 'Tool is listed twice', 'Low', [...spot, 'name'], twin(part(r, section).map((t: Json) => t.name), entry.name))],
    projects: () => [field('title', 'Project title'), make('Bad year', 'Project year is in the future', 'Medium', [...spot, 'year'], '2062')],
    education: () => [field('school', 'School'), make('Bad year', 'Graduation year is in the future', 'Medium', [...spot, 'year'], '2062')],
    certificates: () => [make('Empty entry', 'Certificate is empty', 'High', spot, null), make('Duplicate', 'Certificate is listed twice', 'Low', spot, twin(part(r, section), entry))],
    languages: () => [make('Empty entry', 'Language is empty', 'High', spot, null), make('Duplicate', 'Language is listed twice', 'Low', spot, twin(part(r, section), entry))],
  };
  return [
    { label: 'Wrong status', apply: (x) => ({ ...x, status: 500 }), report: { title: 'API answers with a server error', severity: 'Critical', expected: '200', actual: '500', steps: [step, 'Read the status code'] } },
    ...pair[section](),
  ];
}
