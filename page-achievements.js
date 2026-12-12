import { icon } from './icons.js';
import { esc } from './ui.js';
import { evaluateAchievements } from './achievements.js';

export default async function achievements(root) {
  const list = await evaluateAchievements();
  const n = list.filter((a) => a.unlocked).length;
  root.innerHTML = `
    <div class="page-head"><div><div class="eyebrow">My space</div><h1>Achievements</h1><p>Badges unlock automatically from your real activity — opening experiments, saving runs, writing notes and keeping a learning streak.</p></div>
      <div class="card row" style="padding:12px 16px"><div class="ring" style="--p:${(n / list.length) * 100}"><span>${n}/${list.length}</span></div><div><b>Unlocked</b><div class="dim small">${list.length - n} to go</div></div></div></div>
    <div class="grid grid-auto">${list.map((a) => `<div class="card" style="display:flex;gap:14px;align-items:flex-start;${a.unlocked ? `border-color:color-mix(in srgb,var(--accent) 45%,var(--border))` : 'opacity:.78'}">
      <span class="exp-ico" style="width:48px;height:48px;border-radius:14px;display:grid;place-items:center;flex:none;${a.unlocked ? 'background:linear-gradient(135deg,var(--accent),var(--accent-2));color:var(--accent-ink)' : 'background:var(--surface-3);color:var(--text-3)'}">${icon(a.unlocked ? a.icon : 'shield').replace('<svg', '<svg width="24" height="24"')}</span>
      <div style="flex:1;min-width:0"><div class="row" style="justify-content:space-between;gap:6px"><h3 style="margin:0;font-size:var(--fs-md)">${esc(a.title)}</h3>${a.unlocked ? '<span class="badge badge-success">Unlocked</span>' : '<span class="badge">Locked</span>'}</div>
        <p class="muted small" style="margin:4px 0 8px">${esc(a.text)}</p>
        ${a.goal > 1 ? `<div class="progress" role="progressbar" aria-label="${esc(a.title)} progress" aria-valuenow="${a.value}" aria-valuemin="0" aria-valuemax="${a.goal}"><span style="width:${(a.value / a.goal) * 100}%"></span></div><div class="dim small" style="margin-top:4px">${a.value} / ${a.goal}</div>` : ''}</div></div>`).join('')}</div>`;
  return { title: 'Achievements', crumbs: [['Achievements']] };
}
