// Universal search: indexes subjects, experiments, formulas, tools, pages and the learner's own notes.
import { SUBJECTS, ITEMS, ROUTES_EXTRA, itemRoute, subjectById } from './catalog.js';
import { FORMULAS } from './formulas.js';
import { listNotes, kvGet, kvSet } from './storage.js';
import { icon } from './icons.js';
import { esc, modal, $$ } from './ui.js';
import { navigate } from './router.js';

export const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'subject', label: 'Subjects' },
  { id: 'experiment', label: 'Experiments' },
  { id: 'topic', label: 'Topics' },
  { id: 'formula', label: 'Formulas' },
  { id: 'tool', label: 'Tools' },
  { id: 'page', label: 'Pages' },
  { id: 'note', label: 'My notes' },
];

const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '');

function staticIndex() {
  const docs = [];
  SUBJECTS.forEach((s) => docs.push({ kind: 'subject', id: s.id, title: s.name, sub: s.blurb, route: s.route, icon: s.icon, text: s.blurb }));
  ITEMS.forEach((i) => {
    const subj = subjectById(i.subject);
    docs.push({ kind: 'experiment', id: i.id, title: i.title, sub: `${subj.short} · ${i.category}${i.status === 'planned' ? ' · coming in a later phase' : ''}`, route: itemRoute(i), icon: i.icon, text: `${i.summary} ${i.keywords || ''}`, planned: i.status === 'planned' });
    (i.covers || []).forEach((c) => docs.push({ kind: 'topic', id: `${i.id}:${c}`, title: c, sub: `Topic · explored in ${i.title}`, route: itemRoute(i), icon: 'layers', text: `${c} ${i.keywords || ''}` }));
  });
  FORMULAS.forEach((f) => docs.push({ kind: 'formula', id: f.id, title: f.name, sub: f.eq, route: `#/formulas/${f.id}`, icon: 'book', text: `${f.eq} ${f.topic} ${f.symbols.map((s) => s[1]).join(' ')}` }));
  ROUTES_EXTRA.forEach((r) => docs.push({ kind: r.kind, id: r.id, title: r.title, sub: r.kind === 'tool' ? 'Tool' : 'Page', route: r.route, icon: r.icon, text: r.keywords }));
  docs.forEach((d) => { d._t = norm(d.title); d._x = norm(d.text + ' ' + d.sub); });
  return docs;
}
let STATIC = null;

export async function buildIndex() {
  STATIC ||= staticIndex();
  const notes = await listNotes().catch(() => []);
  const noteDocs = notes.map((n) => ({ kind: 'note', id: n.id, title: n.title, sub: n.body.slice(0, 90).replace(/\s+/g, ' '), route: `#/notes/${n.id}`, icon: 'note', _t: norm(n.title), _x: norm(n.body) }));
  return [...STATIC, ...noteDocs];
}

/** Score docs against a query. Exported for tests. */
export function rank(docs, query, kind = 'all') {
  const q = norm(query).trim();
  const terms = q.split(/\s+/).filter(Boolean);
  const pool = kind === 'all' ? docs : docs.filter((d) => d.kind === kind);
  if (!terms.length) return [];
  const out = [];
  for (const d of pool) {
    let score = 0, ok = true;
    for (const t of terms) {
      let s = 0;
      if (d._t === t) s = 100;
      else if (d._t.startsWith(t)) s = 60;
      else if (new RegExp('\\b' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(d._t)) s = 45;
      else if (d._t.includes(t)) s = 30;
      else if (new RegExp('\\b' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(d._x)) s = 15;
      else if (t.length > 2 && d._x.includes(t)) s = 8;
      if (!s) { ok = false; break; }
      score += s;
    }
    if (!ok) continue;
    if (d.planned) score -= 5;
    if (d.kind === 'topic') score -= 3;
    out.push({ ...d, score });
  }
  return out.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title)).slice(0, 40);
}

function highlight(text, query) {
  // One pass over the raw text (escaping each piece afterwards) so markup is never re-matched.
  const terms = [...new Set(norm(query).split(/\s+/).filter(Boolean))].sort((a, b) => b.length - a.length);
  if (!terms.length) return esc(text);
  const rx = new RegExp('(' + terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'ig');
  return String(text).split(rx).map((part, k) => (k % 2 ? `<mark>${esc(part)}</mark>` : esc(part))).join('');
}

async function addRecent(q) {
  q = q.trim(); if (!q) return;
  const list = (await kvGet('recentSearches', [])).filter((x) => x.toLowerCase() !== q.toLowerCase());
  list.unshift(q);
  await kvSet('recentSearches', list.slice(0, 8));
}

const SUGGESTIONS = ['acceleration', 'F = ma', 'refraction', "Ohm's law", 'kinetic energy', 'wavelength', 'parallel circuit'];
let open = false;

export async function openSearch(initial = '') {
  if (open) return; open = true;
  STATIC ||= staticIndex();
  let docs = STATIC; // usable immediately; the learner's notes are added once they load
  let kind = 'all', sel = 0, results = [];
  const body = document.createElement('div');
  body.innerHTML = `
    <div class="palette-input">${icon('search')}<input type="search" placeholder="Search experiments, topics, formulas, tools, notes…" aria-label="Search Sanskar’s Concept Lab" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="palette-results" value="${esc(initial)}"><kbd>Esc</kbd></div>
    <div class="palette-filters" role="toolbar" aria-label="Filter results">${CATEGORIES.map((c) => `<button class="chip" data-kind="${c.id}" aria-pressed="${c.id === 'all'}">${c.label}</button>`).join('')}</div>
    <div class="palette-results" id="palette-results" role="listbox" aria-label="Search results"></div>
    <div class="palette-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Ctrl</kbd> <kbd>K</kbd> or <kbd>/</kbd> search anywhere</span></div>`;
  const m = modal({ body, className: 'palette', labelledBy: 'Search', onClose: () => { open = false; } });
  const input = body.querySelector('input');
  const list = body.querySelector('.palette-results');

  const go = (r) => { if (!r) return; addRecent(input.value || r.title); m.close(); navigate(r.route); };

  async function render() {
    const q = input.value;
    if (!q.trim()) {
      const recent = await kvGet('recentSearches', []);
      results = [];
      list.innerHTML = `${recent.length ? `<div class="palette-group">Recent searches</div>${recent.map((r) => `<div class="result" data-q="${esc(r)}" role="option">${'<span class="r-ico">' + icon('clock') + '</span>'}<div class="r-text"><div class="r-title">${esc(r)}</div></div></div>`).join('')}` : ''}
        <div class="palette-group">Try searching</div>${SUGGESTIONS.map((s) => `<div class="result" data-q="${esc(s)}" role="option"><span class="r-ico">${icon('sparkle')}</span><div class="r-text"><div class="r-title">${esc(s)}</div></div></div>`).join('')}`;
      $$('.result', list).forEach((n) => n.addEventListener('click', () => { input.value = n.dataset.q; render(); input.focus(); }));
      return;
    }
    results = rank(docs, q, kind);
    sel = Math.min(sel, Math.max(0, results.length - 1));
    if (!results.length) {
      list.innerHTML = `<div class="empty" style="margin:12px">${icon('search')}<h3>No matches for “${esc(q)}”</h3><p>Try a broader word such as “force”, “energy” or “circuit”, or switch the filter to All.</p></div>`;
      return;
    }
    let lastKind = null;
    list.innerHTML = results.map((r, i) => {
      const g = kind === 'all' && r.kind !== lastKind ? `<div class="palette-group">${CATEGORIES.find((c) => c.id === r.kind)?.label || r.kind}</div>` : '';
      lastKind = r.kind;
      return `${g}<a class="result" href="${r.route}" data-i="${i}" role="option" aria-selected="${i === sel}" id="res-${i}"><span class="r-ico">${icon(r.icon)}</span><div class="r-text"><div class="r-title">${highlight(r.title, q)}</div><div class="r-sub">${esc(r.sub)}</div></div>${r.planned ? '<span class="badge">Planned</span>' : ''}</a>`;
    }).join('');
    input.setAttribute('aria-activedescendant', `res-${sel}`);
    $$('.result', list).forEach((n) => n.addEventListener('click', (e) => { e.preventDefault(); go(results[+n.dataset.i]); }));
  }

  input.addEventListener('input', () => { sel = 0; render(); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, results.length - 1); render(); list.querySelector(`#res-${sel}`)?.scrollIntoView({ block: 'nearest' }); }
    if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); render(); list.querySelector(`#res-${sel}`)?.scrollIntoView({ block: 'nearest' }); }
    if (e.key === 'Enter') { e.preventDefault(); go(results[sel]); }
  });
  $$('.chip', body).forEach((c) => c.addEventListener('click', () => {
    kind = c.dataset.kind; sel = 0;
    $$('.chip', body).forEach((x) => x.setAttribute('aria-pressed', x === c));
    render(); input.focus();
  }));
  render();
  buildIndex().then((full) => { docs = full; if (input.value.trim()) render(); });
  input.focus();
  input.setSelectionRange(input.value.length, input.value.length);
}
