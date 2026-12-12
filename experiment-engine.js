// Experiment engine — renders every experiment in Concept Lab’s consistent 13-part structure
// and gives experiment modules a small toolkit (controls, readouts, graphs, tables, transport).
import { icon } from './icons.js';
import { esc, el, $, $$, fmt, toast, modal, download, timeAgo, confirmDialog } from './ui.js';
import { LineChart } from './chart-engine.js';
import { formulaById } from './formulas.js';
import { subjectById } from './catalog.js';
import * as store from './storage.js';
import { CREDIT, APP } from './brand.js';

const SECTIONS = [
  ['intro', 'Introduction'], ['objectives', 'Objectives'], ['theory', 'Theory'], ['variables', 'Variables'],
  ['lab', 'Controls & Simulation'], ['graphs', 'Graphs'], ['observations', 'Observations'], ['results', 'Results'],
  ['calculations', 'Calculations'], ['explanation', 'Explanation'], ['application', 'Real world'], ['check', 'Knowledge check'],
];

export async function mountExperiment(root, def, item) {
  const subj = subjectById(item.subject);
  const [bookmarked, prog] = await Promise.all([store.isBookmarked(item.id), store.getProgress()]);
  let completed = !!prog[item.id]?.completed;

  root.innerHTML = `
  <div class="exp-header" id="sec-intro">
    <div style="min-width:0;flex:1 1 420px">
      <div class="row" style="gap:8px;margin-bottom:8px"><span class="badge" style="background:${subj.color}22;color:${subj.color}">${esc(subj.short)}</span><span class="badge">${esc(item.category)}</span><span class="badge badge-violet">Class ${item.level}${item.level > 9 ? ' · advanced' : ''}</span></div>
      <h1>${esc(def.title || item.title)}</h1>
      <p class="lede">${def.intro}</p>
    </div>
    <div class="exp-actions">
      <a class="btn btn-primary" href="#sim" id="jumpSim">${icon('play')}<span class="btn-label">Jump to simulation</span></a>
      <button class="btn" id="bmBtn" aria-pressed="${bookmarked}">${icon('bookmark')}<span class="btn-label">${bookmarked ? 'Bookmarked' : 'Bookmark'}</span></button>
      <button class="btn" id="noteBtn">${icon('note')}<span class="btn-label">Add note</span></button>
      <button class="btn" id="doneBtn" aria-pressed="${completed}">${icon('checkCircle')}<span class="btn-label">${completed ? 'Completed' : 'Mark complete'}</span></button>
    </div>
  </div>
  <nav class="exp-tabs" aria-label="Experiment sections">${SECTIONS.map(([id, l], i) => `<a href="#sec-${id}" data-sec="${id}">${i + 1}. ${l}</a>`).join('')}</nav>

  <div class="grid grid-2" style="align-items:start">
    <section class="card exp-section" id="sec-objectives" style="margin-top:0"><h2 style="font-size:var(--fs-lg)"><span class="num">02</span> Learning objectives</h2>
      <ul class="objectives">${def.objectives.map((o) => `<li><span>${o}</span></li>`).join('')}</ul></section>
    <section class="card exp-section" id="sec-theory" style="margin-top:0"><h2 style="font-size:var(--fs-lg)"><span class="num">03</span> Theory</h2>
      <div class="prose">${def.theory}</div>
      ${def.formulas?.length ? `<div class="row" style="margin-top:12px">${def.formulas.map((id) => formulaById(id)).filter(Boolean).map((f) => `<a class="chip" href="#/formulas/${f.id}" title="${esc(f.name)}" style="font-family:var(--font-mono)">${esc(f.eq)}</a>`).join('')}</div>` : ''}</section>
  </div>
  <section class="exp-section" id="sec-variables" style="margin-top:var(--sp-4)"><div class="vars">
    ${[['Independent (you change)', def.variables.independent], ['Dependent (you measure)', def.variables.dependent], ['Controlled (kept fixed)', def.variables.controlled]].map(([t, l]) => `<div class="card"><h4>${t}</h4><ul>${l.map((x) => `<li>${x}</li>`).join('')}</ul></div>`).join('')}
  </div></section>

  <section class="exp-section" id="sec-lab"><h2><span class="num">05–06</span> Controls & simulation</h2>
    <div class="lab" id="sim">
      <div><div class="lab-stage" id="stage"></div>${def.stageNote ? `<p class="dim small" style="margin-top:8px">${def.stageNote}</p>` : ''}</div>
      <div class="lab-panel" id="panel"></div>
    </div>
  </section>

  <section class="exp-section" id="sec-graphs"><h2><span class="num">09</span> Graphs</h2><div class="graphs" id="graphs"></div></section>

  <section class="exp-section" id="sec-observations"><h2><span class="num">07</span> Observations</h2>
    <div class="grid grid-2" style="align-items:start">
      <div class="card"><h4>What the simulation shows right now</h4><ul class="prose" id="autoObs" aria-live="polite" style="margin:0"></ul></div>
      <div class="card obs-form"><h4 style="margin:0">Record this run</h4>
        <p class="muted small" style="margin:0">${def.observationPrompt || 'Describe what you noticed. Your inputs and the measured results are saved with it.'}</p>
        <label class="sr-only" for="obsText">Your observation</label>
        <textarea class="textarea" id="obsText" placeholder="I observed that…" style="min-height:90px"></textarea>
        <div class="row"><input class="input" id="runLabel" placeholder="Run label (optional)" style="flex:1;min-width:140px" aria-label="Run label"><button class="btn btn-primary" id="saveRun">${icon('record')} Save run</button></div>
      </div>
    </div>
  </section>

  <section class="exp-section" id="sec-results"><h2><span class="num">08</span> Results</h2>
    <div id="liveTable"></div>
    <div class="section-head" style="margin-top:var(--sp-5)"><h3 style="margin:0;font-size:var(--fs-lg)">Saved runs — compare your experiments</h3>
      <div class="row"><button class="btn btn-sm" id="exportReport">${icon('download')} Export report</button></div></div>
    <div id="runs"></div>
  </section>

  <section class="exp-section" id="sec-calculations"><h2><span class="num">10</span> Calculations</h2><div class="card" id="calc"></div></section>
  <section class="exp-section" id="sec-explanation"><h2><span class="num">11</span> Scientific explanation</h2><div class="card prose" style="max-width:none">${def.explanation}</div></section>
  <section class="exp-section" id="sec-application"><h2><span class="num">12</span> Real-world applications</h2><div class="grid grid-3">${def.applications.map(([t, d]) => `<div class="card"><h4>${t}</h4><p class="muted small" style="margin:0">${d}</p></div>`).join('')}</div></section>
  <section class="exp-section" id="sec-check"><h2><span class="num">13</span> Knowledge check</h2><div id="kc"></div></section>
  `;

  /* ---------- Toolkit given to the experiment module ---------- */
  const stage = $('#stage', root), panel = $('#panel', root), graphsEl = $('#graphs', root);
  const charts = [];
  const ctx = {
    root, stage, item,
    panel(title, extra = '') {
      const p = el(`<div class="panel"><div class="panel-title"><span>${esc(title)}</span>${extra}</div></div>`);
      panel.append(p); return p;
    },
    slider(parent, { key, label, min, max, step = 1, value, unit = '', hint = '', onChange, digits }) {
      const id = `ctl-${key}`;
      const d = digits ?? Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
      const node = el(`<div class="ctrl"><div class="ctrl-top"><label for="${id}">${label}</label>
        <span class="ctrl-val"><input type="number" inputmode="decimal" aria-label="${esc(label)} value" min="${min}" max="${max}" step="${step}" value="${value}"><span class="u">${unit}</span></span></div>
        <input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}" aria-valuetext="${value} ${unit}">${hint ? `<div class="ctrl-hint">${hint}</div>` : ''}</div>`);
      const range = node.querySelector('input[type=range]'), num = node.querySelector('input[type=number]');
      const paint = () => range.style.setProperty('--fill', ((range.value - min) / (max - min)) * 100 + '%');
      const set = (v, fire = true) => {
        v = Math.min(max, Math.max(min, +v)); if (Number.isNaN(v)) return;
        range.value = v; num.value = (+v).toFixed(d); range.setAttribute('aria-valuetext', `${(+v).toFixed(d)} ${unit}`); paint();
        if (fire) onChange?.(+v);
      };
      range.addEventListener('input', () => set(range.value));
      num.addEventListener('change', () => set(num.value));
      parent.append(node); paint(); num.value = (+value).toFixed(d);
      return { get: () => +range.value, set, el: node, disable: (b) => { range.disabled = b; num.disabled = b; } };
    },
    toggle(parent, { label, value = false, onChange }) {
      const node = el(`<label class="switch ctrl"><input type="checkbox" ${value ? 'checked' : ''}><span class="track"></span><span class="small" style="font-weight:600">${label}</span></label>`);
      const inp = node.querySelector('input'); inp.addEventListener('change', () => onChange?.(inp.checked));
      parent.append(node); return { get: () => inp.checked, set: (v) => { inp.checked = v; onChange?.(v); } };
    },
    segmented(parent, { label, options, value, onChange }) {
      const node = el(`<div class="ctrl"><div class="label" style="margin-bottom:6px">${label}</div><div class="seg" role="group" aria-label="${esc(label)}">${options.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${v === value}">${l}</button>`).join('')}</div></div>`);
      let cur = value;
      const set = (v, fire = true) => { cur = v; $$('button', node).forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === String(v))); if (fire) onChange?.(v); };
      $$('button', node).forEach((b) => b.addEventListener('click', () => set(b.dataset.v)));
      parent.append(node); return { get: () => cur, set };
    },
    readouts(parent, defs) {
      const node = el(`<div class="readouts">${defs.map((d) => `<div class="readout ${d.wide ? 'wide' : ''} ${d.hl ? 'hl' : ''}"><div class="rk">${d.label}</div><div class="rv" data-k="${d.key}">—<small>${d.unit || ''}</small></div></div>`).join('')}</div>`);
      parent.append(node);
      const map = Object.fromEntries(defs.map((d) => [d.key, { node: node.querySelector(`[data-k="${d.key}"]`), d }]));
      return (vals) => Object.entries(vals).forEach(([k, v]) => { const m = map[k]; if (!m) return; m.node.innerHTML = `${typeof v === 'string' ? esc(v) : fmt(v, m.d.digits ?? 2)}<small>${m.d.unit || ''}</small>`; });
    },
    transport({ onPlay, onPause, onReset, showClock = true, extra = '' } = {}) {
      const bar = el(`<div class="stage-bar">
        <button class="btn btn-primary btn-sm" data-act="play" aria-label="Play">${icon('play')}<span>Play</span></button>
        <button class="btn btn-sm" data-act="reset" aria-label="Reset">${icon('reset')}<span>Reset</span></button>${extra}
        ${showClock ? '<span class="clock" aria-live="off">t = 0.00 s</span>' : ''}</div>`);
      stage.append(bar);
      const playBtn = bar.querySelector('[data-act=play]');
      let playing = false;
      const setPlaying = (p) => { if (p === playing && playBtn.dataset.ready) return; playBtn.dataset.ready = '1'; playing = p; playBtn.innerHTML = p ? `${icon('pause')}<span>Pause</span>` : `${icon('play')}<span>Play</span>`; playBtn.setAttribute('aria-label', p ? 'Pause' : 'Play'); };
      playBtn.onclick = () => (playing ? onPause?.() : onPlay?.());
      bar.querySelector('[data-act=reset]').onclick = () => onReset?.();
      return { setPlaying, setTime: (t) => { const c = bar.querySelector('.clock'); if (c) c.textContent = `t = ${t.toFixed(2)} s`; }, bar };
    },
    graph(title, opts) {
      const card = el(`<div class="graph-card"><h4>${esc(title)}</h4><canvas></canvas><div class="legend">${opts.series.map((s) => `<span><i style="background:${s.color.startsWith('--') ? `var(${s.color})` : s.color}"></i>${esc(s.name)}</span>`).join('')}</div></div>`);
      graphsEl.append(card);
      const ch = new LineChart(card.querySelector('canvas'), opts); charts.push(ch); return ch;
    },
    table(columns) {
      const wrap = $('#liveTable', root);
      return {
        setRows(rows, caption = '') {
          wrap.innerHTML = rows.length ? `${caption ? `<p class="muted small">${caption}</p>` : ''}<div class="table-wrap"><table class="data"><thead><tr>${columns.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((v) => `<td>${typeof v === 'number' ? fmt(v, 2) : esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
            : `<p class="muted small">${caption || 'Run the simulation to generate a data table.'}</p>`;
        },
      };
    },
    calc(html) { $('#calc', root).innerHTML = html; },
    observe(lines) { $('#autoObs', root).innerHTML = lines.map((l) => `<li>${l}</li>`).join(''); },
  };

  /* ---------- Mount the simulation ---------- */
  const sim = def.mount(ctx) || {};

  /* ---------- Header actions ---------- */
  $('#jumpSim', root).onclick = (e) => { e.preventDefault(); $('#sec-lab', root).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  $('#bmBtn', root).onclick = async (e) => {
    const btn = e.currentTarget; // currentTarget is cleared once the handler awaits, so keep a reference
    const on = await store.toggleBookmark(item.id);
    btn.setAttribute('aria-pressed', on); btn.querySelector('.btn-label').textContent = on ? 'Bookmarked' : 'Bookmark';
    toast(on ? 'Added to your bookmarks.' : 'Removed from bookmarks.', { type: on ? 'success' : 'info', timeout: 2200 });
  };
  $('#doneBtn', root).onclick = async (e) => {
    const btn = e.currentTarget;
    completed = !completed; await store.setCompleted(item.id, completed);
    btn.setAttribute('aria-pressed', completed); btn.querySelector('.btn-label').textContent = completed ? 'Completed' : 'Mark complete';
    toast(completed ? `“${item.title}” marked as completed.` : 'Marked as not completed.', { type: completed ? 'success' : 'info', timeout: 2500 });
  };
  $('#noteBtn', root).onclick = () => noteDialog(item);

  /* ---------- Section tab highlighting ---------- */
  const tabs = $$('.exp-tabs a', root);
  tabs.forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); $(`#sec-${a.dataset.sec}`, root)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { const id = en.target.id.replace('sec-', ''); tabs.forEach((t) => t.classList.toggle('active', t.dataset.sec === id)); }
  }), { rootMargin: '-30% 0px -60% 0px' });
  SECTIONS.forEach(([id]) => { const s = $(`#sec-${id}`, root); if (s) io.observe(s); });

  /* ---------- Runs ---------- */
  const drawRuns = async () => {
    const runs = await store.listRuns(item.id);
    const box = $('#runs', root);
    if (!runs.length) { box.innerHTML = `<div class="empty" style="padding:24px">${icon('record')}<h3>No saved runs yet</h3><p>Set up the simulation, run it, then press “Save run” to store the inputs and results. Save several runs to compare them here.</p></div>`; return; }
    const inKeys = [...new Set(runs.flatMap((r) => Object.keys(r.inputs)))], outKeys = [...new Set(runs.flatMap((r) => Object.keys(r.outputs)))];
    box.innerHTML = `<div class="table-wrap" style="max-height:none"><table class="data runs-table"><thead><tr><th>Run</th>${inKeys.map((k) => `<th>${esc(k)}</th>`).join('')}${outKeys.map((k) => `<th style="color:var(--accent)">${esc(k)}</th>`).join('')}<th>Observation</th><th></th></tr></thead>
      <tbody>${runs.map((r, i) => `<tr><td><b>${esc(r.label || `Run ${i + 1}`)}</b><div class="dim" style="font-size:11px">${timeAgo(r.created)}</div></td>${inKeys.map((k) => `<td>${fmtCell(r.inputs[k])}</td>`).join('')}${outKeys.map((k) => `<td>${fmtCell(r.outputs[k])}</td>`).join('')}
        <td style="text-align:left;white-space:normal;min-width:180px">${esc(r.observation) || '<span class="dim">—</span>'}</td><td class="actions"><button class="icon-btn" data-del="${r.id}" aria-label="Delete run ${i + 1}">${icon('trash')}</button></td></tr>`).join('')}</tbody></table></div>`;
    $$('[data-del]', box).forEach((b) => b.onclick = async () => { if (await confirmDialog({ title: 'Delete this run?', message: 'The saved inputs, results and observation will be removed.', confirmLabel: 'Delete', danger: true })) { await store.deleteRun(b.dataset.del, item.id); drawRuns(); } });
  };
  $('#saveRun', root).onclick = async () => {
    const snap = sim.snapshot ? sim.snapshot() : { inputs: {}, outputs: {} };
    await store.saveRun({ expId: item.id, label: $('#runLabel', root).value.trim(), observation: $('#obsText', root).value.trim(), ...snap });
    $('#obsText', root).value = ''; $('#runLabel', root).value = '';
    toast('Run saved to this device.', { type: 'success', timeout: 2200 });
    drawRuns();
  };
  $('#exportReport', root).onclick = async () => exportReport(def, item, await store.listRuns(item.id), sim.snapshot?.());
  drawRuns();

  /* ---------- Knowledge check ---------- */
  renderCheck($('#kc', root), def.quiz, item);

  /* ---------- Progress & time tracking ---------- */
  store.markVisited(item.id);
  let since = Date.now();
  const flush = () => { store.addTimeSpent(item.id, Date.now() - since); since = Date.now(); };
  const onVis = () => (document.hidden ? flush() : (since = Date.now()));
  document.addEventListener('visibilitychange', onVis);

  return () => {
    flush(); document.removeEventListener('visibilitychange', onVis);
    io.disconnect(); charts.forEach((c) => c.destroy()); sim.destroy?.();
  };
}

const fmtCell = (v) => (v == null ? '—' : typeof v === 'number' ? fmt(v, 2) : esc(v));

function renderCheck(box, quiz = [], item) {
  let answered = 0, correct = 0;
  box.innerHTML = quiz.map((q, i) => `<div class="kc-q"><p>${i + 1}. ${q.q}</p><div class="kc-opts">${q.options.map((o, j) => `<button class="kc-opt" data-q="${i}" data-o="${j}">${o}</button>`).join('')}</div><div class="kc-explain" hidden></div></div>`).join('') + '<div id="kcScore" class="callout ok" hidden></div>';
  $$('.kc-opt', box).forEach((b) => b.addEventListener('click', () => {
    const q = quiz[+b.dataset.q], card = b.closest('.kc-q');
    $$('.kc-opt', card).forEach((x) => { x.disabled = true; if (+x.dataset.o === q.answer) x.classList.add('correct'); });
    const ok = +b.dataset.o === q.answer;
    if (!ok) b.classList.add('wrong');
    answered++; if (ok) correct++;
    const ex = card.querySelector('.kc-explain'); ex.hidden = false;
    ex.innerHTML = `<b style="color:var(${ok ? '--success' : '--danger'})">${ok ? 'Correct.' : 'Not quite.'}</b> ${q.explain}`;
    if (answered === quiz.length) {
      const s = $('#kcScore', box); s.hidden = false;
      s.innerHTML = `<b>You scored ${correct} / ${quiz.length}.</b> ${correct === quiz.length ? 'Excellent — consider marking this experiment as completed.' : 'Review the theory and explanation, then reload the page to try again.'}`;
      store.logEvent('check', item.id, { correct, total: quiz.length });
    }
  }));
}

export function noteDialog(item, existing = null) {
  const body = el(`<div class="stack"><div class="field"><label for="nt">Title</label><input id="nt" class="input" value="${esc(existing?.title || (item ? `Notes: ${item.title}` : ''))}"></div>
    <div class="field"><label for="nb">Note</label><textarea id="nb" class="textarea" style="min-height:180px" placeholder="Write what you learned, questions you have, or results to remember…">${esc(existing?.body || '')}</textarea></div>
    ${item ? `<p class="dim small" style="margin:0">Linked to <b>${esc(item.title)}</b>. You can find it in Notes and through search.</p>` : ''}</div>`);
  modal({
    title: existing ? 'Edit note' : 'New note', body,
    actions: [{ label: 'Cancel' }, { label: 'Save note', variant: 'primary', onClick: async () => {
      const body = $('#nb').value.trim(); if (!body) { toast('Write something before saving.', { type: 'warning' }); return false; }
      await store.saveNote({ ...(existing || {}), title: $('#nt').value, body, ref: existing?.ref || item?.id || null });
      toast('Note saved.', { type: 'success', timeout: 2000 });
    } }],
  });
}

function exportReport(def, item, runs, snap) {
  const rows = (o) => Object.entries(o || {}).map(([k, v]) => `<tr><th>${esc(k)}</th><td>${typeof v === 'number' ? fmt(v, 3) : esc(v)}</td></tr>`).join('');
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(item.title)} — Sanskar’s Concept Lab report</title>
<style>body{font-family:system-ui,Segoe UI,Arial,sans-serif;max-width:860px;margin:32px auto;padding:0 20px;color:#0b1630;line-height:1.55}h1{margin:0}h2{border-bottom:2px solid #0789a6;padding-bottom:4px;margin-top:28px}table{border-collapse:collapse;width:100%;margin:8px 0}th,td{border:1px solid #cfd8ea;padding:6px 10px;text-align:left;font-size:14px}th{background:#eef3fb}.k{color:#0789a6;font-weight:700;letter-spacing:.1em;font-size:12px;text-transform:uppercase}.foot{margin-top:40px;color:#66759a;font-size:13px;border-top:1px solid #cfd8ea;padding-top:10px}</style></head><body>
<div class="k">Sanskar’s Concept Lab experiment report</div><h1>${esc(item.title)}</h1><p>Generated ${new Date().toLocaleString()}</p>
<h2>Introduction</h2><p>${def.intro}</p><h2>Learning objectives</h2><ul>${def.objectives.map((o) => `<li>${o}</li>`).join('')}</ul>
<h2>Variables</h2><p><b>Independent:</b> ${def.variables.independent.join(', ')}<br><b>Dependent:</b> ${def.variables.dependent.join(', ')}<br><b>Controlled:</b> ${def.variables.controlled.join(', ')}</p>
${snap ? `<h2>Current settings and results</h2><table>${rows(snap.inputs)}${rows(snap.outputs)}</table>` : ''}
<h2>Saved runs (${runs.length})</h2>${runs.length ? runs.map((r, i) => `<h3>${esc(r.label || `Run ${i + 1}`)} <small>(${new Date(r.created).toLocaleString()})</small></h3><table>${rows(r.inputs)}${rows(r.outputs)}</table>${r.observation ? `<p><b>Observation:</b> ${esc(r.observation)}</p>` : ''}`).join('') : '<p>No runs saved.</p>'}
<h2>Explanation</h2>${def.explanation}
<div class="foot">${APP.name} v${APP.version} — ${CREDIT}</div></body></html>`;
  download(`ConceptLab-${item.id}-report.html`, html, 'text/html');
  toast('Report downloaded. Open it in any browser and print or save as PDF.', { type: 'success' });
}
