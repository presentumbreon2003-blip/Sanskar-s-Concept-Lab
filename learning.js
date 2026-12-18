import { icon } from './icons.js';
import { esc, duration, timeAgo } from './ui.js';
import { dayKey } from './storage.js';
import { learningStats } from './achievements.js';
import { SUBJECTS, ITEMS, itemById, itemRoute } from './catalog.js';

export default async function learning(root) {
  const st = await learningStats();
  const ready = ITEMS.filter((i) => i.status === 'ready');
  const checks = st.events.filter((e) => e.type === 'check' && e.data);
  const history = [...st.events].filter((e) => itemById(e.ref)).sort((a, b) => b.ts - a.ts).slice(0, 25);
  const label = { open: 'Opened', complete: 'Completed', run: 'Saved a run in', check: 'Knowledge check in' };

  // activity heatmap: last 35 days
  const days = new Map(); st.events.forEach((e) => days.set(e.day, (days.get(e.day) || 0) + 1));
  const cells = [];
  for (let i = 34; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = dayKey(d); cells.push([k, days.get(k) || 0, d]); }
  const maxC = Math.max(1, ...cells.map((c) => c[1]));

  const weak = Object.values(checks.reduce((m, e) => { const r = (m[e.ref] ||= { ref: e.ref, c: 0, t: 0 }); r.c = e.data.correct; r.t = e.data.total; return m; }, {})).filter((r) => r.c / r.t < 0.75);

  root.innerHTML = `
    <div class="page-head"><div><div class="eyebrow">My space</div><h1>My Learning</h1><p>Everything here is calculated from your own activity on this device. Nothing is pre-filled.</p></div></div>
    <div class="grid grid-4 stats-grid">
      <div class="card stat"><span class="k">Completed</span><span class="v">${st.completed} / ${st.readyCount}</span><span class="dim small">interactive experiments</span></div>
      <div class="card stat"><span class="k">Current streak</span><span class="v">${st.streak.current} d</span><span class="dim small">best ${st.streak.best} d</span></div>
      <div class="card stat"><span class="k">Time in labs</span><span class="v">${duration(st.minutes * 60000)}</span><span class="dim small">${st.visited} opened</span></div>
      <div class="card stat"><span class="k">Knowledge checks</span><span class="v">${checks.length}</span><span class="dim small">${checks.length ? `avg ${Math.round((checks.reduce((a, e) => a + e.data.correct / e.data.total, 0) / checks.length) * 100)}%` : 'none taken yet'}</span></div>
    </div>
    <div class="dash section">
      <div class="stack">
        <div class="card"><h3>Subject progress</h3><div class="stack">${SUBJECTS.map((s) => { const r = ready.filter((i) => i.subject === s.id); const d = r.filter((i) => st.prog[i.id]?.completed).length; const p = r.length ? Math.round((d / r.length) * 100) : 0;
          return `<div><div class="row" style="justify-content:space-between"><a href="${s.route}" class="small" style="font-weight:700;color:var(--text)">${esc(s.name)}</a><span class="dim small">${r.length ? `${d}/${r.length} completed` : `opens in phase ${s.phase}`}</span></div><div class="progress" style="margin-top:6px"><span style="width:${p}%"></span></div></div>`; }).join('')}</div></div>
        <div class="card"><h3>Experiment status</h3><div class="table-wrap" style="max-height:none"><table class="data"><thead><tr><th>Experiment</th><th>Status</th><th>Visits</th><th>Time</th><th>Last opened</th></tr></thead><tbody>
          ${ready.map((i) => { const p = st.prog[i.id]; return `<tr><td><a href="${itemRoute(i)}">${esc(i.title)}</a></td><td>${p?.completed ? '<span class="badge badge-success">Completed</span>' : p ? '<span class="badge badge-accent">Started</span>' : '<span class="badge">Not started</span>'}</td><td>${p?.visits || 0}</td><td>${p ? duration(p.timeSpent || 0) : '—'}</td><td>${p ? timeAgo(p.lastOpened) : '—'}</td></tr>`; }).join('')}
        </tbody></table></div></div>
        <div class="card"><h3>Recent activity</h3>${history.length ? `<div class="list">${history.map((e) => { const it = itemById(e.ref); return `<a class="list-item" href="${itemRoute(it)}">${icon(e.type === 'complete' ? 'checkCircle' : e.type === 'run' ? 'record' : e.type === 'check' ? 'quiz' : 'eye').replace('<svg', '<svg width="20" height="20" style="color:var(--accent)"')}<div class="li-main"><div class="li-title">${label[e.type] || e.type} ${esc(it.title)}${e.type === 'check' && e.data ? ` — ${e.data.correct}/${e.data.total}` : ''}</div><div class="li-sub">${timeAgo(e.ts)}</div></div></a>`; }).join('')}</div>` : '<p class="muted small">No activity yet. Open an experiment to begin.</p>'}</div>
      </div>
      <aside class="stack">
        <div class="card"><h4>Last 5 weeks</h4><div style="display:grid;grid-template-columns:repeat(7,1fr);gap:5px" role="img" aria-label="Activity calendar for the last 35 days">${cells.map(([k, n, d]) => `<div title="${d.toLocaleDateString()} — ${n} action${n === 1 ? '' : 's'}" style="aspect-ratio:1;border-radius:4px;background:${n ? `color-mix(in srgb, var(--accent) ${20 + (n / maxC) * 80}%, var(--surface-3))` : 'var(--surface-3)'}"></div>`).join('')}</div>
          <p class="dim small" style="margin:8px 0 0">Darker = more learning actions that day.</p></div>
        <div class="card"><h4>Topics to revisit</h4>${weak.length ? `<div class="list">${weak.map((w) => { const it = itemById(w.ref); return `<a class="list-item" href="${itemRoute(it)}#sec-check"><div class="li-main"><div class="li-title">${esc(it.title)}</div><div class="li-sub">Last knowledge check ${w.c}/${w.t}</div></div></a>`; }).join('')}</div>` : '<p class="muted small" style="margin:0">Topics where your latest knowledge-check score is below 75% will appear here.</p>'}
          <p class="dim small" style="margin:10px 0 0">${st.quizzes ? `${st.quizzes} quiz${st.quizzes === 1 ? '' : 'zes'} taken. ` : ''}Your <a href="#/quizzes">mistake notebook and spaced revision</a> are in Quizzes.</p></div>
        <div class="card"><h4>Saved work</h4><p class="muted small" style="margin:0">${st.runsCount} experiment runs · ${st.notes.length} notes · ${st.bms.length} bookmarks</p><div class="row" style="margin-top:10px"><a class="btn btn-sm" href="#/studio">Open runs</a><a class="btn btn-sm" href="#/notes">Notes</a></div></div>
      </aside>
    </div>`;
  return { title: 'My Learning', crumbs: [['My Learning']] };
}
