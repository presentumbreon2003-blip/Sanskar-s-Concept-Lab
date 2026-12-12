import { icon } from './icons.js';
import { esc, $$ } from './ui.js';
import { FORMULAS, formulaById } from './formulas.js';
import { itemById, itemRoute } from './catalog.js';

const formulaCard = (f) => `<a class="card card-link" href="#/formulas/${f.id}" style="display:flex;flex-direction:column;gap:10px">
  <div class="row" style="justify-content:space-between"><span class="badge badge-accent">${esc(f.topic)}</span>${f.level && f.level > 9 ? `<span class="badge badge-violet">Class ${f.level}</span>` : ''}</div>
  <h3 style="margin:0;font-size:var(--fs-md)">${esc(f.name)}</h3><span class="formula" style="align-self:flex-start">${esc(f.eq)}</span></a>`;

function detail(root, f) {
  const exp = f.exp && itemById(f.exp);
  root.innerHTML = `
    <div class="page-head"><div><div class="eyebrow">${esc(f.topic)} · Formula</div><h1>${esc(f.name)}</h1></div>
      <a class="btn" href="#/formulas">${icon('book')} All formulas</a></div>
    <div class="dash">
      <div class="stack">
        <div class="card" style="text-align:center;padding:var(--sp-8)"><span class="formula" style="font-size:clamp(1.3rem,1rem + 2vw,2.2rem);padding:16px 28px">${esc(f.eq)}</span></div>
        <div class="card"><h3>Symbols and units</h3><div class="table-wrap" style="max-height:none"><table class="data"><thead><tr><th>Symbol</th><th style="text-align:left">Meaning</th><th>SI unit</th></tr></thead>
          <tbody>${f.symbols.map(([s, m, u]) => `<tr><td style="font-family:var(--font-mono);font-weight:700">${esc(s)}</td><td style="text-align:left;white-space:normal">${esc(m)}</td><td>${esc(u)}</td></tr>`).join('')}</tbody></table></div></div>
        <div class="card"><h3>Worked example</h3><p style="font-weight:600">${esc(f.example[0])}</p><div class="callout ok"><b>Solution:</b> <span class="mono">${esc(f.example[1])}</span></div></div>
      </div>
      <aside class="stack">
        <div class="card"><h4>When it applies</h4><p class="muted small" style="margin:0">${esc(f.conditions)}</p></div>
        ${exp ? `<a class="card card-link" href="${itemRoute(exp)}"><div class="eyebrow">Try it live</div><div class="row">${icon(exp.icon).replace('<svg', '<svg width="22" height="22" style="color:var(--accent)"')}<b>${esc(exp.title)}</b></div><p class="muted small" style="margin:8px 0 0">Change the variables and watch this formula calculate in real time.</p></a>` : ''}
        <div class="card"><h4>Related formulas</h4><div class="list">${(f.related || []).map(formulaById).filter(Boolean).map((r) => `<a class="list-item" href="#/formulas/${r.id}"><div class="li-main"><div class="li-title">${esc(r.name)}</div><div class="li-sub mono">${esc(r.eq)}</div></div></a>`).join('') || '<p class="dim small">None listed.</p>'}</div></div>
      </aside>
    </div>`;
  return { title: f.name, crumbs: [['Formula Library', '#/formulas'], [f.name]] };
}

export default async function formulas(root, { params }) {
  if (params.id) {
    const f = formulaById(params.id);
    if (f) return detail(root, f);
  }
  const topics = [...new Set(FORMULAS.map((f) => f.topic))];
  let topic = 'all', q = '';
  root.innerHTML = `
    <div class="page-head"><div><div class="eyebrow">Reference</div><h1>Formula Library</h1>
      <p>${FORMULAS.length} formulas, each with symbol definitions, SI units, when it applies, a worked example and links to the live experiment. Formulas for Chemistry and Mathematics are added as those labs are built.</p></div></div>
    <div class="card stack" style="margin-bottom:var(--sp-6)">
      <div class="field"><label for="fq">Search formulas</label><input id="fq" class="input" type="search" placeholder="Name, symbol or quantity — e.g. momentum, λ, power"></div>
      <div class="row" id="ft">${['all', ...topics].map((t) => `<button class="chip" data-t="${esc(t)}" aria-pressed="${t === 'all'}">${t === 'all' ? 'All topics' : esc(t)}</button>`).join('')}</div>
    </div><div id="fl"></div>`;
  const out = root.querySelector('#fl');
  const draw = () => {
    const t = q.toLowerCase();
    const list = FORMULAS.filter((f) => (topic === 'all' || f.topic === topic) && (!t || `${f.name} ${f.eq} ${f.topic} ${f.symbols.flat().join(' ')}`.toLowerCase().includes(t)));
    out.innerHTML = list.length ? `<div class="grid grid-auto">${list.map(formulaCard).join('')}</div>` : `<div class="empty">${icon('book')}<h3>No formulas match</h3><p>Try another word or clear the topic filter.</p></div>`;
  };
  $$('#ft .chip', root).forEach((c) => c.onclick = () => { topic = c.dataset.t; $$('#ft .chip', root).forEach((x) => x.setAttribute('aria-pressed', x === c)); draw(); });
  root.querySelector('#fq').oninput = (e) => { q = e.target.value; draw(); };
  draw();
  return { title: 'Formula Library', crumbs: [['Formula Library']] };
}
