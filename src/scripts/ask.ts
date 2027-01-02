// Finds answers in the JSON the API returns. It is a keyword search, so it can only repeat what the CV says.
type Json = any;
// `ref` says where it came from: the section, then its place in it. `picked` is which of its lines to show.
export interface Answer { title: string; lines: string[]; ref: (string | number)[]; picked: number[] }
interface Entry { title: string; lines: string[]; raw: Json; ref: (string | number)[] }
export interface Plan { endpoint: string; terms: string[]; fields: string[]; current: boolean; offCv: boolean }

const stop = new Set(('a an and any are as at be been before can could did do does done ever for from give go had has have he her his how i in into is it its know like list many me more most much my need of on or our please say see she show sonu sonus sharma so some someone tell than that the their them they this to too up us use used uses using want was we were what whats when where which who whom whose why will with worked work works working would years year you your yours yourself get find info information details detail cv resume portfolio everything should write create make last latest recent previous list all about good familiar').split(' '));
// Words that say little when there is a better one beside them: "regression testing" is about regression.
const noise = /^(tests?|testing|tested|tester|tracking|track|reporting|reports?|apps?)$/;
const same: Record<string, string[]> = { bug: ['bug', 'defect'], bugs: ['bug', 'defect'], defect: ['bug', 'defect'], defects: ['bug', 'defect'], sql: ['mysql', 'sql'] };
// Words that name a part of the CV.
const sections: [string, RegExp][] = [
  ['contact', /^(e?mails?|phone|number|contact|reach|hire|linkedin|github|instagram|call|socials?)$/],
  ['me', /^(location|located|live|lives|based|address|availability|available|open|looking|summary|title|name)$/],
  ['education', /^(education|degrees?|study|studied|college|university|school|gpa|grades?|qualifications?|graduated?)$/],
  ['certificates', /^(certificates?|certifications?|certified|courses?|workshops?)$/],
  ['languages', /^(languages?|speak|speaks|spoken)$/],
  ['projects', /^(projects?|built|build|made)$/],
  ['experience', /^(experiences?|experienced|jobs?|roles?|company|companies|employers?|career|internships?)$/],
  ['tools', /^tools?$/],
  ['skills', /^(skills?|stack|technology|technologies|tech|programming)$/],
];
const fields: [string, RegExp][] = [
  ['email', /\be?mail\b/], ['phone', /\b(phone|number|call)\b|\bmobile\b(?! (app|test|web))/], ['linkedin', /linkedin/], ['github', /github/], ['instagram', /instagram/],
  ['location', /\b(location|located|live|lives|based|address)\b|\bwhere\b.*\bfrom\b/], ['availability', /\b(available|availability|open to|looking)\b/],
];
// Things people ask that a CV does not answer, so no guessing from a stray matching word.
const offCv = /\b(salary|ctc|pay|notice|age|old|married|religion|visa|relocate|remote|hobby|hobbies|weakness|weaknesses)\b/;

const clean = (q: string) => q.toLowerCase().replace(/what's/g, 'what is').replace(/[^a-z0-9+/#.\s-]/g, ' ').replace(/[.\-/]+(?=\s|$)/g, ' ').trim();
const stem = (w: string) => (w.length >= 7 ? w.replace(/(ations?|ated|ating|ates?|ions?|ing|ed|es|e|s)$/, (m) => (/^at/.test(m) ? 'at' : '')) : w.length > 3 ? w.replace(/s$/, '') : w);

export function hits(text: string, word: string): boolean {
  return (same[word.toLowerCase()] ?? [word]).some((w) => hit(text, w));
}
function hit(text: string, term: string) {
  if (/^https?:|^\//.test(text)) return false;
  const safe = stem(term.toLowerCase()).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z0-9])${safe}${term.length < 3 ? '(?![a-z0-9+#])' : ''}`).test(text.toLowerCase());
}
const leaves = (v: Json): string[] => (v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => (Array.isArray(v) ? leaves(x) : [...(x && typeof x === 'object' && !Array.isArray(v) ? [k] : []), ...leaves(x)])) : [String(v)]);
const has = (v: Json, terms: string[]) => terms.every((t) => leaves(v).some((l) => hits(l, t)));

// What `curl … | grep word` keeps: whole entries of a list, or single fields of an object.
export function grep(v: Json, term: string): Json {
  if (Array.isArray(v)) {
    const kept = v.map((x) => (x?.items && !hits(x.group, term) ? { ...x, items: grep(x.items, term) ?? [] } : x)).filter((x) => (x?.items ? x.items.length : has(x, [term])));
    return kept.length ? kept : undefined;
  }
  if (v && typeof v === 'object') {
    const kept = Object.entries(v).map(([k, x]) => [k, hits(k, term) ? x : grep(x, term)]).filter(([, x]) => x !== undefined);
    return kept.length ? Object.fromEntries(kept) : undefined;
  }
  return hits(String(v), term) ? v : undefined;
}

export function plan(question: string): Plan {
  const q = clean(question), words = q.split(/\s+/).filter(Boolean);
  const wanted = fields.filter(([, re]) => re.test(q)).map(([f]) => f);
  const current = /\b(current|currently|now|present|today)\b/.test(q);
  const named = sections.filter(([, re]) => words.some((w) => re.test(w))).map(([s]) => s);
  let endpoint = named.includes('skills') && named.includes('languages') ? 'skills' : named[0];
  let terms = words.filter((w) => !stop.has(w) && !sections.some(([, re]) => re.test(w)) && !/^(current|currently|now|present|today|long)$/.test(w));
  const long = /\b(how long|how many years|years of)\b/.test(q);
  const telling = terms.filter((t) => !noise.test(t));
  if (telling.length || long) terms = telling;
  if (long && !terms.length) endpoint = 'experience';
  if (wanted.length) endpoint = wanted.some((f) => f === 'location' || f === 'availability') ? 'me' : 'contact';
  if (!endpoint && !terms.length) endpoint = current || /\b(work|worked|working|years?|long)\b/.test(q) ? 'experience' : /\b(who|about|yourself)\b/.test(q) ? 'me' : 'cv';
  if (/\bprogramming\b/.test(q) && !terms.length) terms.push('programming');
  return { endpoint: endpoint ?? 'cv', terms: wanted.length ? [] : terms, fields: wanted, current, offCv: offCv.test(q) };
}

const sentence = (s: string) => s.replace(/([^.!?])$/, '$1.');
// Turns each part of the CV into short, readable entries.
function entries(section: string, data: Json): Entry[] {
  const list = (make: (x: Json) => Omit<Entry, 'ref' | 'raw'>): Entry[] => data.map((x: Json, i: number) => ({ ...make(x), raw: x, ref: [section, i] }));
  switch (section) {
    case 'cv': return Object.entries(data).filter(([k]) => k !== 'contact').flatMap(([k, v]) => entries(k, v));
    case 'me': return [{ title: String(data.name), lines: [`${data.title}. ${data.location}.`, data.summary, sentence(data.availability)], raw: [data.title, data.location, data.summary, data.availability], ref: ['me'] }];
    case 'contact': return [{ title: 'Contact', lines: ['email', 'phone', 'linkedin', 'github', 'instagram'].map((k) => `${k}: ${data[k]}`), raw: data, ref: ['contact'] }];
    case 'skills': return data.flatMap((g: Json, a: number) => g.items.map((i: Json, b: number) => ({ title: `Skill: ${i.name}`, lines: i.usedAt ? [`Used at: ${i.usedAt}`] : [], raw: [g.group, i.name, i.usedAt ?? ''], ref: ['skills', a, 'items', b] })));
    case 'tools': return list((t) => ({ title: `Tool: ${t.name}`, lines: t.line ? [`${t.line} ${t.where}.`] : [] }));
    case 'experience': return list((e) => ({ title: `${e.role}, ${e.company} (${e.period})`, lines: e.highlights }));
    case 'projects': return list((p) => ({ title: `Project: ${p.title} (${p.kind}, ${p.year})`, lines: [p.summary ?? p.text, `Stack: ${[p.stack].flat().join(', ')}`] }));
    case 'education': return list((e) => ({ title: `${e.degree}, ${e.year}`, lines: [`${e.school}. ${e.result}.`] }));
    default: return list((x) => ({ title: section === 'certificates' ? `Certificate: ${x}` : String(x), lines: [] }));
  }
}
const pickLines = (e: Entry, picked: number[]): Answer => ({ title: e.title, lines: picked.map((i) => e.lines[i]), ref: e.ref, picked });
const all = (e: Entry) => pickLines(e, e.lines.map((_, i) => i));
const fieldAnswer = (endpoint: string, f: string, data: Json): Answer => ({ title: `${f}: ${data[f]}`, lines: [], ref: [endpoint], picked: [] });

export function answer(p: Plan, data: Json): Answer[] {
  if (p.offCv) return [];
  if (p.fields.length) return p.fields.filter((f) => data[f]).map((f) => fieldAnswer(p.endpoint, f, data));
  let found = entries(p.endpoint, data);
  if (p.current && p.endpoint === 'experience') found = found.filter((e) => e.raw.current);
  if (!p.terms.length) return found.map((e) => (p.endpoint === 'experience' && !p.current ? pickLines(e, []) : all(e)));
  return found.filter((e) => has(e.raw, p.terms)).map((e) => {
    if (p.terms.every((t) => hits(e.title, t))) return all(e); // they asked about this job or project itself
    const near = e.lines.flatMap((l, i) => (p.terms.some((t) => hits(l, t)) ? [i] : []));
    return pickLines(e, near.length ? near : e.lines.length ? [0] : []);
  });
}

// The same answer again, read from a changed response.
export function redo(p: Plan, was: Answer[], data: Json): Answer[] {
  if (p.fields.length) return p.fields.map((f) => fieldAnswer(p.endpoint, f, data));
  const now = new Map(entries(p.endpoint, data).map((e) => [e.ref.join(), e]));
  return was.map((a) => pickLines(now.get(a.ref.join())!, a.picked));
}

// One question worth asking next, based on where the answer came from.
export function followUp(found: Answer[], data: Json, asked: string): string {
  const [section, i] = found[0].ref, next: Record<string, string> = {
    me: 'What is your current job?', experience: 'What tools do you use?', tools: 'Which projects have you worked on?', skills: 'What tools do you use?', projects: 'What did you study?',
    education: 'Do you have certificates?', certificates: 'Which languages do you speak?', languages: 'Are you available?', contact: 'What is your current job?',
  };
  if (section === 'experience') {
    const job = (data.experience ?? data)[i], about = `What did you do at ${job.company}?`;
    if (found[0].lines.length < job.highlights.length && about !== asked) return about;
  }
  return next[section];
}
