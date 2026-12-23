// API checks run in the visitor's browser against the real JSON files.

export interface Result { status: number; ms: number; body: string; checks: { name: string; pass: boolean }[] }
type Check = [string, (r: { res: Response; ms: number; json: any }) => boolean];

const ok: Check[] = [
  ['Status is 200', ({ res }) => res.status === 200],
  ['Content type is JSON', ({ res }) => !!res.headers.get('content-type')?.includes('json')],
  ['Response is under 2 seconds', ({ ms }) => ms < 2000],
];
const every = (list: any, keys: string[]) => Array.isArray(list) && list.length > 0 && list.every((x) => keys.every((k) => x[k]));

export const suite: Record<string, Check[]> = {
  me: [...ok, ['Email has a valid format', ({ json }) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(json?.email)]],
  skills: [...ok, ['Every group has at least one skill', ({ json }) => Array.isArray(json) && json.length > 0 && json.every((g: any) => every(g.items, ['name']))]],
  experience: [...ok, ['Every job has a role, company and period', ({ json }) => every(json, ['role', 'company', 'period'])], ['Exactly one job is current', ({ json }) => Array.isArray(json) && json.filter((j: any) => j.current).length === 1]],
  projects: [...ok, ['Every project link uses HTTPS', ({ json }) => every(json, ['url']) && json.every((p: any) => p.url.startsWith('https://'))]],
  education: [...ok, ['Every entry has a degree, school and year', ({ json }) => every(json, ['degree', 'school', 'year'])]],
  'salary-history': [
    ['Status is 404', ({ res }) => res.status === 404],
    ['No JSON data is returned', ({ json }) => json === null],
  ],
};

export async function runTest(name: string): Promise<Result> {
  const start = performance.now();
  const res = await fetch(`/api/v1/${name}.json`, { cache: 'no-store' });
  const body = await res.text();
  const ms = Math.round(performance.now() - start);
  let json: any = null;
  try { json = JSON.parse(body); } catch { /* not JSON */ }
  const checks = suite[name].map(([label, test]) => {
    let pass = false;
    try { pass = test({ res, ms, json }); } catch { /* a throwing check is a failed check */ }
    return { name: label, pass };
  });
  return { status: res.status, ms, body: json === null ? '' : body, checks };
}
