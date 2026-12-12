import { icon } from './icons.js';
import { esc, $$ } from './ui.js';
import { expCard } from './cards.js';
import { getProgress } from './storage.js';
import { SUBJECTS, ITEMS } from './catalog.js';

export default async function explore(root, { query }) {
  const prog = await getProgress();
  let subj = query.subject || 'all', status = 'ready', level = 'any', text = '';

  root.innerHTML = `
    <div class="page-head"><div><div class="eyebrow">Explore</div><h1>Every concept, one place</h1>
      <p>Browse all experiments across the laboratories. Filter by subject, class level or status.</p></div></div>
    <div class="card stack" style="margin-bottom:var(--sp-6)">
      <div class="field"><label for="exq">Filter by name or topic</label><input id="exq" class="input" type="search" placeholder="e.g. velocity, circuit, wave…"></div>
      <div class="row"><span class="label">Subject</span><div class="row" id="fsubj">${[{ id: 'all', short: 'All' }, ...SUBJECTS].map((s) => `<button class="chip" data-v="${s.id}" aria-pressed="${s.id === subj}">${esc(s.short)}</button>`).join('')}</div></div>
      <div class="row"><span class="label">Status</span><div class="row" id="fstatus">${[['ready', 'Interactive now'], ['all', 'Include planned'], ['todo', 'Not completed'], ['done', 'Completed']].map(([v, l]) => `<button class="chip" data-v="${v}" aria-pressed="${v === status}">${l}</button>`).join('')}</div>
        <span class="label" style="margin-left:var(--sp-4)">Class</span><select id="flevel" class="select" style="width:auto"><option value="any">Any</option>${[6, 7, 8, 9, 10, 11, 12].map((l) => `<option value="${l}">Class ${l}</option>`).join('')}</select></div>
    </div>
    <div id="exres"></div>`;

  const out = root.querySelector('#exres');
  const draw = () => {
    const t = text.toLowerCase();
    const list = ITEMS.filter((i) => (subj === 'all' || i.subject === subj)
      && (status === 'all' || (status === 'ready' && i.status === 'ready') || (status === 'done' && prog[i.id]?.completed) || (status === 'todo' && i.status === 'ready' && !prog[i.id]?.completed))
      && (level === 'any' || i.level === +level)
      && (!t || `${i.title} ${i.summary} ${i.keywords} ${i.category}`.toLowerCase().includes(t)));
    out.innerHTML = list.length ? `<p class="dim small">${list.length} result${list.length === 1 ? '' : 's'}</p><div class="grid grid-auto">${list.map((i) => expCard(i, prog[i.id])).join('')}</div>`
      : `<div class="empty">${icon('search')}<h3>Nothing matches these filters</h3><p>Try clearing the text box or choosing “Include planned”.</p></div>`;
  };
  const bindChips = (sel, set) => $$(sel + ' .chip', root).forEach((c) => c.addEventListener('click', () => { set(c.dataset.v); $$(sel + ' .chip', root).forEach((x) => x.setAttribute('aria-pressed', x === c)); draw(); }));
  bindChips('#fsubj', (v) => (subj = v));
  bindChips('#fstatus', (v) => (status = v));
  root.querySelector('#flevel').onchange = (e) => { level = e.target.value; draw(); };
  root.querySelector('#exq').oninput = (e) => { text = e.target.value; draw(); };
  draw();
  return { title: 'Explore', crumbs: [['Explore']] };
}
