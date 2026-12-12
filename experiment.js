import { icon } from './icons.js';
import { esc } from './ui.js';
import { mountExperiment } from './experiment-engine.js';
import { itemById, subjectById, ITEMS, itemRoute } from './catalog.js';
import { expCard } from './cards.js';
import { getProgress } from './storage.js';

export default async function experiment(root, { params }) {
  const item = itemById(params.item);
  const subj = subjectById(params.subject);
  if (!item || !subj || item.subject !== subj.id) {
    root.innerHTML = `<div class="empty">${icon('compass')}<h3>Experiment not found</h3><p>It may have been renamed. Try searching for it.</p><a class="btn btn-primary" href="#/explore">Explore experiments</a></div>`;
    return { title: 'Not found', crumbs: [['Not found']] };
  }
  const crumbs = [[subj.name, subj.route], [item.title]];
  if (item.status !== 'ready') {
    const prog = await getProgress();
    const alt = ITEMS.filter((i) => i.subject === item.subject && i.status === 'ready').slice(0, 3);
    root.innerHTML = `<div class="phase-card"><div class="eyebrow">Scheduled · build phase ${item.phase}</div><h1 style="font-size:var(--fs-2xl)">${esc(item.title)}</h1>
      <p class="muted" style="max-width:65ch">${esc(item.summary)}</p>
      <p class="muted" style="max-width:65ch">This simulation is planned but not built yet, so there is nothing interactive here — Sanskar’s Concept Lab doesn’t show mock-ups that don’t calculate.</p>
      <a class="btn" href="${subj.route}">${icon('arrowRight')} Back to ${esc(subj.name)}</a></div>
      ${alt.length ? `<div class="section"><div class="section-head"><h2>Ready to try now</h2></div><div class="grid grid-3">${alt.map((i) => expCard(i, prog[i.id])).join('')}</div></div>` : ''}`;
    return { title: item.title, crumbs };
  }
  const mod = await import(`./${item.module}`);
  const cleanup = await mountExperiment(root, mod.default, item);
  return { title: item.title, crumbs, cleanup };
}
