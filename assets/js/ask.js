/* "Ask the site" (v23). Loaded only when someone opens it.
   There is no AI in this box. It holds a list of sentences read from these pages (assets/data/ask.json, built and proved word for
   word by _tools/build-ask.mjs), finds the ones that match the question, and shows them as quotes with a link to where they stand.
   When nothing matches well enough it says so and offers the email address. It never writes a sentence of its own about the work. */
const V = '?v=26';
const STOP = new Set('a an the and or of to in on at for with by from as is are was were be been am do does did done you your yours u ur i me my mine we can could would should will shall may might must what which who whom whose how where when why it its this that these those there here have has had having about any some tell show give get got please know want need like just also so than then too very more most much many kind kinds sort type types thing things anything something else up out if not no yes ok hi hello hey'.split(' '));
/* words people use → words the site uses. Only for finding; nothing here is ever shown */
const SYN = { cv: ['resume'], location: ['based'], located: ['based'], city: ['based'], country: ['based', 'india'], timezone: ['ist'], zone: ['ist'],
  email: ['contact'], mail: ['contact'], reach: ['contact'], phone: ['contact'], message: ['contact'], talk: ['contact'],
  chatbot: ['assistant'], chatbots: ['assistant'], bot: ['assistant'], bots: ['assistant'], llm: ['ai'], llms: ['ai'], genai: ['ai'], ml: ['ai'],
  testing: ['test'], qa: ['test'], quality: ['test'], hallucination: ['invented', 'guardrails'], hallucinations: ['invented', 'guardrails'], hallucinate: ['invented', 'guardrails'], safe: ['safety', 'guardrails'], reliable: ['test', 'guardrails'],
  degree: ['education', 'tech'], university: ['education'], college: ['education'], study: ['education'], studied: ['education'], qualification: ['education', 'certificate'], qualifications: ['education', 'certificate'], certified: ['certificate'], certification: ['certificate'], certifications: ['certificate'],
  video: ['video'], videos: ['video'], ads: ['ad'], avatar: ['avatar', 'talking'], speech: ['voice'], audio: ['voice'], call: ['voice'], calls: ['voice'],
  automation: ['automation', 'automations'], automations: ['automation'], workflow: ['automation'], workflows: ['automation'], search: ['vector', 'search'],
  stack: ['skills'], tools: ['skills'], technologies: ['skills'], tech: ['skills'], language: ['english', 'gujarati', 'hindi'], languages: ['english', 'gujarati', 'hindi'], speak: ['english', 'gujarati', 'hindi'],
  job: ['experience'], role: ['experience'], company: ['experience'], employer: ['experience'], career: ['experience'], projects: ['project'], portfolio: ['project'], products: ['product'], apps: ['app'],
  privacy: ['cookies', 'counted'], track: ['counted', 'cookies'], tracking: ['counted', 'cookies'], tracked: ['counted', 'cookies'], cookie: ['cookies'], visitors: ['visits'], visitor: ['visits'], analytics: ['counted'], data: ['data'], stocks: ['stock'], trading: ['stock'], fashion: ['kart'], tryon: ['kart'], whatsapp: ['whatsapp'] };
const stem = w => w.length > 4 ? w.replace(/ies$/, 'y').replace(/(ing|ed|es|s)$/, '') : w.length > 3 ? w.replace(/s$/, '') : w;
const words = s => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);

let data, units, vocab, avg, dlg, input, out, opener;
/* the links in the list are written from the home page. On any other page they are read from the site's root, so the box works everywhere */
const ROOT = new URL('../../', import.meta.url), HOME = !!document.getElementById('work') && !!document.getElementById('contact');
const link = h => HOME ? h : new URL(h.startsWith('#') ? './' + h : h, ROOT).href;

async function load() {
  if (data) return;
  data = await (await fetch(new URL('../data/ask.json' + V, import.meta.url))).json();
  vocab = new Map(); let total = 0;
  units = data.u.map(([t, s, h, w, k], i) => {
    const body = words(t).filter(x => !STOP.has(x)).map(stem);
    const ss = new Set(words(s).filter(x => !STOP.has(x)).map(stem)), ks = new Set(words(k).filter(x => !STOP.has(x)).map(stem));   /* where it stands; helper words */
    const tf = new Map(); body.forEach(x => tf.set(x, (tf.get(x) || 0) + 1));
    new Set([...tf.keys(), ...ss, ...ks]).forEach(x => { if (!vocab.has(x)) vocab.set(x, []); vocab.get(x).push(i); });
    total += body.length; return { t, s, h, w, tf, ss, ks, len: body.length };
  });
  avg = total / units.length;
}

/* the question → groups of words; a group is one word of the question with the site's words for it */
/* questions made only of small words ("who are you?") → the words the site uses for them */
const PLAIN = [[/\bwho\b.*\b(you|u|he|this|parshwa)\b|\babout (you|yourself|him)\b|\bintroduce\b/, 'parshwa engineer'], [/\bwhat\b.*\b(you|u|he) do\b|\bwhat can (you|u|he)\b/, 'build'], [/\bwhere\b.*\b(you|u|he)\b/, 'based'], [/\bhow\b.*\b(contact|reach|write|email|mail)\b|\bget in touch\b/, 'contact']];
function ask(q) {
  let raw = words(q).filter(x => !STOP.has(x));
  if (!raw.length) { const m = PLAIN.find(([re]) => re.test(q.toLowerCase())); if (m) raw = m[1].split(' '); }
  const groups = raw.map(x => [...new Set([x, ...(SYN[x] || [])].map(stem))]);
  if (!groups.length) return { groups, hits: [] };
  const N = units.length, score = new Map(), cover = new Map();
  groups.forEach((g, gi) => {
    const best = new Map();
    g.forEach(term => {
      const keys = vocab.has(term) ? [[term, 1]] : term.length >= 3 ? [...vocab.keys()].filter(k => k.startsWith(term)).slice(0, 8).map(k => [k, .6]) : [];
      keys.forEach(([k, f]) => { const ids = vocab.get(k), idf = Math.log(1 + (N - ids.length + .5) / (ids.length + .5));
        ids.forEach(i => { const u = units[i], tf = u.tf.get(k) || 0;
          const s = f * idf * ((tf ? (tf * 2.2) / (tf + 1.2 * (.6 + .4 * u.len / avg)) : 0) + (u.ss.has(k) ? 2 : u.ks.has(k) ? .8 : 0));
          if (s > (best.get(i) || 0)) best.set(i, s); }); });
    });
    best.forEach((s, i) => { score.set(i, (score.get(i) || 0) + s); cover.set(i, (cover.get(i) || 0) + 1); });
  });
  const need = groups.length === 1 ? 1 : Math.ceil(groups.length * .6);
  const ranked = [...score].filter(([i]) => cover.get(i) >= need).map(([i, s]) => [i, s * units[i].w * (cover.get(i) / groups.length)]).sort((a, b) => b[1] - a[1]);
  const hits = [], per = {};
  const top = ranked.length ? ranked[0][1] : 0;
  for (const [i, s] of ranked) { if (s < 1.6 || s < top * .5) break; const u = units[i], key = u.s.split(',')[0]; per[key] = (per[key] || 0) + 1; if (per[key] > 2) continue; hits.push(u); if (hits.length === 4) break; }
  return { groups, hits };
}

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

function quote(u, groups) {
  const want = new Set(groups.flat()); const q = el('blockquote');
  u.t.split(/(\s+)/).forEach(part => { const k = stem((words(part)[0] || '')); if (k && (want.has(k) || [...want].some(w => w.length >= 3 && k.startsWith(w)))) q.append(el('mark', '', part)); else q.append(part); });
  return q;
}

function show(q) {
  out.textContent = '';
  if (!q.trim()) { dlg.classList.remove('has-q'); return; }
  dlg.classList.add('has-q');
  if (!units) return;   /* typed before the list arrived: openAsk() shows the answer as soon as it has loaded */
  const { groups, hits } = ask(q);
  if (!hits.length) {
    const li = el('li', 'ask-none'); li.append(el('b', '', 'Nothing on this site answers that, so it will not guess.'), ' Write to me and I will answer it myself: ');
    const a = el('a', '', data.mail); a.href = 'mailto:' + data.mail; li.append(a, '.'); out.append(li); return;
  }
  hits.forEach(u => { const li = el('li'); const a = el('a', 'ask-src'); a.href = link(u.h); a.append(el('span', '', u.s), el('i', '', 'Open'));
    a.addEventListener('click', () => close());
    li.append(quote(u, groups), a); out.append(li); });
}

function close() { if (dlg && dlg.open) dlg.close(); }

function build() {
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../css/ask.css' + V, import.meta.url).href; document.head.append(l);
  dlg = el('dialog', 'askbox'); dlg.setAttribute('aria-labelledby', 'askT');
  const head = el('div', 'ask-head'); const x = el('button', 'ask-x', 'Close'); x.type = 'button'; x.addEventListener('click', close);
  const h = el('h2', '', 'Ask the site'); h.id = 'askT'; head.append(h, x);
  const lab = el('label', 'sr', 'Your question'); lab.htmlFor = 'askQ';
  input = el('input'); input.id = 'askQ'; input.type = 'text'; input.inputMode = 'search';   /* not type=search: there Esc empties the field instead of closing the box */ input.autocomplete = 'off'; input.spellcheck = false; input.enterKeyHint = 'search'; input.placeholder = 'For example: voice agents';
  input.setAttribute('aria-describedby', 'askRule');
  const rule = el('p', 'ask-rule', 'There is no AI in this box, and nothing you type leaves your browser. It answers only by quoting this site, word for word. If the answer is not here, it says so.'); rule.id = 'askRule';
  const tries = el('p', 'ask-try'); tries.append(el('span', '', 'Try'));
  ['What do you build?', 'How do you test?', 'Voice agents', 'Certificates', 'Where are you based?'].forEach(t => { const b = el('button', '', t); b.type = 'button'; b.addEventListener('click', () => { input.value = t; show(t); input.focus(); }); tries.append(b); });
  out = el('ol', 'ask-out'); out.setAttribute('aria-live', 'polite'); out.setAttribute('role', 'list');
  dlg.append(head, lab, input, rule, tries, out); document.body.append(dlg);
  let timer; input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => show(input.value), 90); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(timer); show(input.value); const a = out.querySelector('a'); if (a && out.children.length === 1) a.focus(); } });
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });   /* a click on the dark surround */
  dlg.addEventListener('close', () => { document.documentElement.classList.remove('ask-on'); if (opener && opener.isConnected) opener.focus(); });
}

export async function openAsk(from) {
  opener = from || document.activeElement;
  if (!dlg) build();
  if (dlg.open) return;
  document.documentElement.classList.add('ask-on'); dlg.showModal(); input.focus(); input.select();
  try { await load(); if (input.value) show(input.value); }
  catch (e) { out.textContent = ''; const li = el('li', 'ask-none', 'The list of quotes did not load. Please try again, or write to me.'); out.append(li); }
}
export const _test = { ask: async q => { await load(); return ask(q).hits.map(u => [u.t, u.s, u.h]); } };
