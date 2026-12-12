import { icon } from './icons.js';
import { esc, timeAgo, fmt, emptyState, download, toast } from './ui.js';
import { listRuns, getProgress } from './storage.js';
import { ITEMS, itemById, itemRoute, subjectById } from './catalog.js';

const STEPS = ['Introduction', 'Learning objectives', 'Theory', 'Variables', 'Experiment controls', 'Simulation', 'Observations', 'Results', 'Graphs', 'Calculations', 'Explanation', 'Real-world application', 'Knowledge check'];

export default async function studio(root) {
  const [runs, prog] = await Promise.all([listRuns(), getProgress()]);
  const byExp = runs.reduce((m, r) => ((m[r.expId] ||= []).push(r), m), {});
  const ready = ITEMS.filter((i) => i.status === 'ready');
  root.innerHTML = `
    <div class="page-head"><div><div class="eyebrow">Workspace</div><h1>Experiment Studio</h1>
      <p>Every Sanskar’s Concept Lab experiment follows the same 13-part scientific structure. Here you can see all your recorded runs in one place, compare them, and export them.</p></div>
      ${runs.length ? `<button class="btn" id="csv">${icon('download')} Export all runs (CSV)</button>` : ''}</div>
    <div class="dash">
      <div class="stack">
        ${runs.length ? Object.entries(byExp).map(([id, list]) => { const it = itemById(id); if (!it) return ''; const ik = [...new Set(list.flatMap((r) => Object.keys(r.inputs)))], ok = [...new Set(list.flatMap((r) => Object.keys(r.outputs)))];
          return `<div class="card"><div class="section-head" style="margin-bottom:10px"><h3 style="margin:0">${esc(it.title)} <span class="badge">${list.length} run${list.length > 1 ? 's' : ''}</span></h3><a class="small" href="${itemRoute(it)}#sec-results">Open experiment →</a></div>
            <div class="table-wrap"><table class="data"><thead><tr><th>Run</th>${ik.map((k) => `<th>${esc(k)}</th>`).join('')}${ok.map((k) => `<th style="color:var(--accent)">${esc(k)}</th>`).join('')}</tr></thead><tbody>
            ${list.map((r, i) => `<tr><td><b>${esc(r.label || `Run ${i + 1}`)}</b><div class="dim" style="font-size:11px">${timeAgo(r.created)}</div></td>${ik.map((k) => `<td>${cell(r.inputs[k])}</td>`).join('')}${ok.map((k) => `<td>${cell(r.outputs[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`; }).join('')
        : emptyState({ icon: 'beaker', title: 'No experiment runs recorded yet', text: 'Inside any experiment, set your variables and press “Save run”. Each run stores the inputs, the measured results and your observation so you can compare them here.', action: '<a class="btn btn-primary" href="#/lab/physics/phy-motion">Start the Motion Lab</a>' })}
      </div>
      <aside class="stack">
        <div class="card"><h4>The Sanskar’s Concept Lab method</h4><ol class="prose small" style="padding-left:1.3em;margin:0">${STEPS.map((s) => `<li>${s}</li>`).join('')}</ol></div>
        <div class="card"><h4>Experiment checklist</h4><div class="list">${ready.map((i) => `<a class="list-item" href="${itemRoute(i)}">${icon(prog[i.id]?.completed ? 'checkCircle' : 'target').replace('<svg', `<svg width="20" height="20" style="color:${prog[i.id]?.completed ? 'var(--success)' : 'var(--text-3)'}"`)}<div class="li-main"><div class="li-title">${esc(i.title)}</div><div class="li-sub">${esc(subjectById(i.subject).short)} · ${(byExp[i.id] || []).length} runs</div></div></a>`).join('')}</div></div>
      </aside>
    </div>`;
  root.querySelector('#csv')?.addEventListener('click', () => {
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [['experiment', 'label', 'created', 'kind', 'quantity', 'value', 'observation'].join(',')];
    runs.forEach((r) => {
      const it = itemById(r.expId)?.title || r.expId;
      [['input', r.inputs], ['output', r.outputs]].forEach(([k, o]) => Object.entries(o).forEach(([name, v]) => lines.push([q(it), q(r.label), q(new Date(r.created).toISOString()), k, q(name), q(v), q(r.observation)].join(','))));
    });
    download('ConceptLab-experiment-runs.csv', lines.join('\n'), 'text/csv');
    toast('CSV downloaded — it opens in Excel or Google Sheets.', { type: 'success' });
  });
  return { title: 'Experiment Studio', crumbs: [['Experiment Studio']] };
}
const cell = (v) => (v == null ? '—' : typeof v === 'number' ? fmt(v, 3) : esc(v));
