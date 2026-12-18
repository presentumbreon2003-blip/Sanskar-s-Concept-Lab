// Scientific Tools: calculator, unit converter, significant figures, quick calculators and a graph tool.
import { icon } from './icons.js';
import { esc, fmt, toast } from './ui.js';
import { kvGet, kvSet } from './storage.js';
import { setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import * as T from './tools-math.js';

const TABS = [['calc', 'Calculator'], ['convert', 'Unit converter'], ['sigfig', 'Significant figures'], ['quick', 'Quick calculators'], ['graph', 'Graph tool']];
const num = (id, root) => { const v = root.querySelector('#' + id).value.trim(); return v === '' ? null : T.parseNumber(v); };
// Display a result without floating-point noise, switching to scientific notation for very large or small values.
export function showNumber(v) {
  if (!Number.isFinite(v)) return String(v);
  const a = Math.abs(v);
  if (a !== 0 && (a >= 1e12 || a < 1e-6)) { const s = T.toScientific(v, 6); return `${s.mantissa.replace(/\.?0+$/, '')} × 10^${s.exponent}`; }
  return String(parseFloat(v.toPrecision(12)));
}
const field = (id, label, extra = '') => `<div class="field"><label for="${id}">${label}</label><input class="input" id="${id}" inputmode="decimal" autocomplete="off" ${extra}></div>`;

export default async function tools(root) {
  let tab = 'calc';
  try { tab = localStorage.getItem('cl-tools-tab') || 'calc'; } catch { /* storage can be blocked */ }
  if (!TABS.some(([k]) => k === tab)) tab = 'calc';
  let cleanup = () => {};
  root.innerHTML = `
    <div class="page-head"><div><div class="eyebrow">Workspace</div><h1>Scientific Tools</h1><p>Working calculators and converters for homework and lab reports. Everything runs on this device, with no sign-in and no internet needed.</p></div></div>
    <div class="seg" role="group" aria-label="Tool" id="toolTabs">${TABS.map(([k, l]) => `<button type="button" data-tab="${k}" aria-pressed="${k === tab}">${l}</button>`).join('')}</div>
    <div id="toolBody" class="section"></div>`;
  const body = root.querySelector('#toolBody');
  const open = async (k) => {
    tab = k; try { localStorage.setItem('cl-tools-tab', k); } catch { /* ignore */ }
    root.querySelectorAll('#toolTabs button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tab === k));
    cleanup(); cleanup = () => {}; body.innerHTML = '';
    cleanup = (await { calc, convert, sigfig, quick, graph }[k](body)) || (() => {});
  };
  root.querySelectorAll('#toolTabs button').forEach((b) => b.addEventListener('click', () => open(b.dataset.tab)));
  await open(tab);
  return { title: 'Scientific Tools', crumbs: [['Scientific Tools']], cleanup: () => cleanup() };
}

/* ---------------- Calculator ---------------- */
async function calc(body) {
  let angle = 'deg', ans = 0, history = (await kvGet('calcHistory', [])) || [];
  const KEYS = [['sin', 'sin('], ['cos', 'cos('], ['tan', 'tan('], ['ln', 'ln('], ['log', 'log('], ['7'], ['8'], ['9'], ['÷'], ['('], ['sin⁻¹', 'asin('], ['cos⁻¹', 'acos('], ['tan⁻¹', 'atan('], ['√', 'sqrt('], ['x²', '^2'], ['4'], ['5'], ['6'], ['×'], [')'], ['π'], ['e'], ['xʸ', '^'], ['n!', '!'], ['%'], ['1'], ['2'], ['3'], ['−'], ['Ans', 'ans'], ['0'], ['.'], ['EXP', 'e'], ['+'], ['|x|', 'abs(']];
  body.innerHTML = `
    <div class="dash"><div class="stack"><div class="card" id="calcCard">
      <div class="row" style="justify-content:space-between"><h3 style="margin:0">Scientific calculator</h3><div class="seg" role="group" aria-label="Angle unit"><button type="button" data-angle="deg" aria-pressed="true">Degrees</button><button type="button" data-angle="rad" aria-pressed="false">Radians</button></div></div>
      <div class="field" style="margin-top:12px"><label for="calcIn">Type an expression, for example 2*sin(30)+3^2 or 9.81*2.5^2/2</label><input class="input" id="calcIn" style="font-family:var(--font-mono);font-size:var(--fs-lg)" autocomplete="off" spellcheck="false" inputmode="text"></div>
      <div id="calcOut" class="readout hl" style="margin:12px 0" aria-live="polite"><div class="rk">Result</div><div class="rv" id="calcRes">—</div></div>
      <div class="calc-keys" style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px">${KEYS.map(([l, ins]) => `<button type="button" class="btn btn-sm" data-ins="${esc(ins ?? l)}" style="min-height:40px">${esc(l)}</button>`).join('')}
        <button type="button" class="btn btn-sm" id="calcBack" style="min-height:40px" aria-label="Delete the last character">⌫</button><button type="button" class="btn btn-sm" id="calcClear" style="min-height:40px">Clear</button><button type="button" class="btn btn-primary btn-sm" id="calcEq" style="min-height:40px;grid-column:span 3">=</button></div>
      <p class="dim small" style="margin:10px 0 0">Brackets, powers (^), square roots, logarithms (log is base 10, ln is natural), factorials (!), percent (%) and the constants π and e work. Implicit multiplication such as 2π or 3(4+1) is allowed.</p>
    </div></div>
    <aside class="stack"><div class="card"><div class="row" style="justify-content:space-between"><h4 style="margin:0">History</h4><button type="button" class="btn btn-ghost btn-sm" id="calcClearHist">${icon('trash')} Clear</button></div><div id="calcHist" class="list" style="margin-top:8px"></div></div></aside></div>`;
  const inp = body.querySelector('#calcIn'), res = body.querySelector('#calcRes');
  const tryEval = () => T.evaluate(inp.value, { angle, ans });
  const live = () => { try { res.textContent = inp.value.trim() ? '= ' + showNumber(tryEval()) : '—'; res.style.color = ''; } catch { res.textContent = '…'; } };
  const renderHist = () => { const h = body.querySelector('#calcHist'); h.innerHTML = history.length ? history.map((x, i) => `<button type="button" class="list-item" data-h="${i}" style="text-align:left"><div class="li-main"><b style="font-family:var(--font-mono)">${esc(x.expr)}</b><div class="dim small">= ${esc(x.res)}</div></div></button>`).join('') : '<p class="dim small" style="margin:0">Your calculations will appear here.</p>'; };
  const equals = async () => {
    try { const v = tryEval(); res.textContent = '= ' + showNumber(v); res.style.color = ''; ans = v; history = [{ expr: inp.value.trim(), res: showNumber(v) }, ...history].slice(0, 20); await kvSet('calcHistory', history); renderHist(); }
    catch (e) { res.textContent = e.message; res.style.color = 'var(--danger)'; }
  };
  const insert = (text) => { const s = inp.selectionStart ?? inp.value.length, e = inp.selectionEnd ?? s; inp.value = inp.value.slice(0, s) + text + inp.value.slice(e); inp.focus(); inp.setSelectionRange(s + text.length, s + text.length); live(); };
  body.querySelectorAll('[data-ins]').forEach((b) => b.addEventListener('click', () => insert(b.dataset.ins)));
  body.querySelectorAll('[data-angle]').forEach((b) => b.addEventListener('click', () => { angle = b.dataset.angle; body.querySelectorAll('[data-angle]').forEach((x) => x.setAttribute('aria-pressed', x === b)); live(); }));
  body.querySelector('#calcEq').addEventListener('click', equals);
  body.querySelector('#calcClear').addEventListener('click', () => { inp.value = ''; live(); inp.focus(); });
  body.querySelector('#calcBack').addEventListener('click', () => { inp.value = inp.value.slice(0, -1); live(); inp.focus(); });
  body.querySelector('#calcClearHist').addEventListener('click', async () => { history = []; await kvSet('calcHistory', history); renderHist(); });
  body.querySelector('#calcHist').addEventListener('click', (e) => { const b = e.target.closest('[data-h]'); if (b) { inp.value = history[+b.dataset.h].expr; live(); inp.focus(); } });
  inp.addEventListener('input', live); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); equals(); } });
  renderHist();
}

/* ---------------- Unit converter ---------------- */
function convert(body) {
  body.innerHTML = `<div class="card" style="max-width:820px"><h3>Unit converter</h3>
    <div class="grid grid-2" style="gap:12px"><div class="field"><label for="cvCat">Quantity</label><select class="select" id="cvCat">${Object.entries(T.UNITS).map(([k, c]) => `<option value="${k}">${c.name}</option>`).join('')}</select></div>${field('cvVal', 'Value', 'value="1"')}
    <div class="field"><label for="cvFrom">From</label><select class="select" id="cvFrom"></select></div><div class="field"><label for="cvTo">To</label><select class="select" id="cvTo"></select></div></div>
    <div class="row" style="margin:12px 0"><button type="button" class="btn btn-sm" id="cvSwap">⇄ Swap units</button></div>
    <div class="readout hl" aria-live="polite"><div class="rk">Result</div><div class="rv" id="cvRes">—</div></div>
    <h4 style="margin-top:18px">The same value in every unit</h4><div class="table-wrap" style="max-height:340px"><table class="data"><thead><tr><th>Unit</th><th>Value</th></tr></thead><tbody id="cvTable"></tbody></table></div></div>`;
  const $ = (s) => body.querySelector(s), cat = $('#cvCat'), from = $('#cvFrom'), to = $('#cvTo');
  const fillUnits = () => { const u = Object.keys(T.UNITS[cat.value].units); from.innerHTML = u.map((x) => `<option>${esc(x)}</option>`).join(''); to.innerHTML = from.innerHTML; to.selectedIndex = Math.min(1, u.length - 1); };
  const run = () => {
    const v = T.parseNumber($('#cvVal').value);
    if (Number.isNaN(v)) { $('#cvRes').textContent = 'Enter a number'; $('#cvTable').innerHTML = ''; return; }
    try {
      $('#cvRes').textContent = `${showNumber(v)} ${from.value} = ${showNumber(T.convert(v, from.value, to.value, cat.value))} ${to.value}`;
      $('#cvTable').innerHTML = Object.keys(T.UNITS[cat.value].units).map((u) => `<tr><td>${esc(u)}</td><td style="font-family:var(--font-mono)">${esc(showNumber(T.convert(v, from.value, u, cat.value)))}</td></tr>`).join('');
    } catch (e) { $('#cvRes').textContent = e.message; $('#cvTable').innerHTML = ''; }
  };
  cat.addEventListener('change', () => { fillUnits(); run(); }); [from, to, $('#cvVal')].forEach((n) => n.addEventListener('input', run));
  $('#cvSwap').addEventListener('click', () => { const a = from.value; from.value = to.value; to.value = a; run(); });
  fillUnits(); run();
}

/* ---------------- Significant figures ---------------- */
function sigfig(body) {
  body.innerHTML = `<div class="grid grid-2" style="align-items:start">
    <div class="card"><h3>Count and round</h3>${field('sfIn', 'Enter a number', 'value="0.004500"')}
      <div class="readouts" style="margin:12px 0"><div class="readout"><div class="rk">Significant figures</div><div class="rv" id="sfCount">—</div></div><div class="readout"><div class="rk">Decimal places</div><div class="rv" id="sfDec">—</div></div><div class="readout wide"><div class="rk">Scientific notation</div><div class="rv" id="sfSci">—</div></div></div>
      ${field('sfN', 'Round to this many significant figures', 'value="2"')}<div class="readout hl" style="margin-top:12px"><div class="rk">Rounded</div><div class="rv" id="sfRound">—</div></div>
      <p class="dim small" style="margin:10px 0 0">Rules used: leading zeros never count; zeros between digits count; trailing zeros count after a decimal point; trailing zeros of a whole number such as 4500 do not count (write 4.50 × 10³ to show 3 figures).</p></div>
    <div class="card"><h3>Calculate with the right precision</h3><div class="grid grid-3" style="gap:10px;align-items:end">${field('saA', 'First number', 'value="2.5"')}<div class="field"><label for="saOp">Operation</label><select class="select" id="saOp"><option value="+">+</option><option value="-">−</option><option value="*" selected>×</option><option value="/">÷</option></select></div>${field('saB', 'Second number', 'value="3.42"')}</div>
      <div class="readout hl" style="margin-top:12px" aria-live="polite"><div class="rk">Answer (correct precision)</div><div class="rv" id="saRes">—</div></div><p class="muted small" id="saWhy" style="margin:10px 0 0"></p>
      <p class="dim small" style="margin:10px 0 0">Add or subtract: keep the fewest decimal places. Multiply or divide: keep the fewest significant figures.</p></div></div>`;
  const $ = (s) => body.querySelector(s);
  const a = () => {
    const s = $('#sfIn').value.trim(), n = T.countSigFigs(s), v = T.parseNumber(s);
    if (!s || Number.isNaN(n) || Number.isNaN(v)) { ['#sfCount', '#sfDec', '#sfSci', '#sfRound'].forEach((i) => { $(i).textContent = s ? 'Not a number' : '—'; }); return; }
    $('#sfCount').textContent = n; $('#sfDec').textContent = Math.max(0, T.decimalPlaces(s)); $('#sfSci').textContent = T.toScientific(v, n - 1).text;
    const k = parseInt($('#sfN').value, 10); $('#sfRound').textContent = k >= 1 && k <= 15 ? `${T.formatSig(v, k)}   (${T.toScientific(T.roundSig(v, k), k - 1).text})` : 'Choose 1 to 15';
  };
  const b = () => {
    try { const r = T.sigFigArithmetic($('#saA').value, $('#saB').value, $('#saOp').value); $('#saRes').textContent = r.result; $('#saWhy').textContent = `The calculator gives ${showNumber(r.raw)}. This is a ${r.rule === 'decimal places' ? 'addition or subtraction, so we keep the fewest decimal places' : 'multiplication or division, so we keep the fewest significant figures'} (${r.keep} ${r.rule === 'decimal places' ? (r.keep === 1 ? 'decimal place' : 'decimal places') : (r.keep === 1 ? 'significant figure' : 'significant figures')}).`; }
    catch (e) { $('#saRes').textContent = e.message; $('#saWhy').textContent = ''; }
  };
  ['#sfIn', '#sfN'].forEach((i) => $(i).addEventListener('input', a)); ['#saA', '#saB', '#saOp'].forEach((i) => $(i).addEventListener('input', b));
  a(); b();
}

/* ---------------- Quick calculators ---------------- */
function quick(body) {
  body.innerHTML = `<div class="grid grid-2" style="align-items:start">
    <div class="card"><h3>Percentages</h3>
      <div class="row inline-fields">${field('pcA', 'Percent', 'value="15"')}<span>% of</span>${field('pcB', 'Number', 'value="240"')}</div><p class="small" style="margin:6px 0 14px"><b id="pcR1">—</b></p>
      <div class="row inline-fields">${field('pdA', 'Part', 'value="30"')}<span>is what % of</span>${field('pdB', 'Total', 'value="240"')}</div><p class="small" style="margin:6px 0 14px"><b id="pcR2">—</b></p>
      <div class="row inline-fields">${field('peA', 'Change from', 'value="80"')}<span>to</span>${field('peB', 'New value', 'value="100"')}</div><p class="small" style="margin:6px 0 0"><b id="pcR3">—</b></p></div>
    <div class="card"><h3>Ratio and proportion</h3>
      <div class="row inline-fields">${field('raA', 'a', 'value="12"')}<span>:</span>${field('raB', 'b', 'value="18"')}</div><p class="small" style="margin:6px 0 14px">Simplest form: <b id="raR">—</b></p>
      <div class="row inline-fields">${field('rpA', 'a', 'value="3"')}<span>÷</span>${field('rpB', 'b', 'value="4"')}<span>=</span>${field('rpC', 'c', 'value="9"')}<span>÷ x</span></div><p class="small" style="margin:6px 0 0">So x = <b id="rpR">—</b></p></div>
    <div class="card"><h3>Density</h3><p class="dim small" style="margin-top:0">ρ = m ÷ V. Leave exactly one box empty; the tool finds it. Keep the units consistent (for example g, cm³ and g/cm³).</p>
      <div class="grid grid-3" style="gap:8px">${field('dnM', 'Mass m', 'value="270"')}${field('dnV', 'Volume V', 'value="100"')}${field('dnQ', 'Density ρ')}</div><p class="small" style="margin:8px 0 0"><b id="dnR">—</b></p></div>
    <div class="card"><h3>Speed</h3><p class="dim small" style="margin-top:0">v = d ÷ t. Leave exactly one box empty.</p>
      <div class="grid grid-3" style="gap:8px">${field('spD', 'Distance d', 'value="120"')}${field('spT', 'Time t')}${field('spQ', 'Speed v', 'value="40"')}</div><p class="small" style="margin:8px 0 0"><b id="spR">—</b></p></div></div>`;
  const $ = (s) => body.querySelector(s), safe = (fn, out) => { try { $(out).textContent = fn(); } catch (e) { $(out).textContent = e.message; } };
  const N = (id) => { const v = num(id, body); return v; };
  const all = () => {
    safe(() => { const p = N('pcA'), x = N('pcB'); if (p === null || x === null || Number.isNaN(p) || Number.isNaN(x)) throw new Error('Enter two numbers'); return `${showNumber(p)}% of ${showNumber(x)} = ${showNumber(T.percentOf(p, x))}`; }, '#pcR1');
    safe(() => { const p = N('pdA'), x = N('pdB'); if (p === null || x === null || Number.isNaN(p) || Number.isNaN(x)) throw new Error('Enter two numbers'); return `${showNumber(p)} is ${showNumber(T.whatPercent(p, x))}% of ${showNumber(x)}`; }, '#pcR2');
    safe(() => { const p = N('peA'), x = N('peB'); if (p === null || x === null || Number.isNaN(p) || Number.isNaN(x)) throw new Error('Enter two numbers'); const c = T.percentChange(p, x); return `${c >= 0 ? 'Increase' : 'Decrease'} of ${showNumber(Math.abs(c))}%`; }, '#pcR3');
    safe(() => { const a = N('raA'), b = N('raB'); if (a === null || b === null || Number.isNaN(a) || Number.isNaN(b)) throw new Error('Enter two numbers'); const r = T.simplifyRatio(a, b); return `${r.a} : ${r.b}   (${showNumber(parseFloat(r.decimal.toPrecision(6)))} as a decimal)`; }, '#raR');
    safe(() => { const a = N('rpA'), b = N('rpB'), c = N('rpC'); if ([a, b, c].some((v) => v === null || Number.isNaN(v))) throw new Error('Enter three numbers'); return showNumber(T.solveProportion(a, b, c)); }, '#rpR');
    const triple = (q, n, d, out, name, nName, dName) => safe(() => { const v = [N(q), N(n), N(d)]; if (v.some((x) => Number.isNaN(x))) throw new Error('Enter valid numbers'); const r = T.solveTriple({ q: v[0], n: v[1], d: v[2] }); return r.q !== undefined ? `${name} = ${showNumber(r.q)}` : r.n !== undefined ? `${nName} = ${showNumber(r.n)}` : `${dName} = ${showNumber(r.d)}`; }, out);
    triple('dnQ', 'dnM', 'dnV', '#dnR', 'Density', 'Mass', 'Volume'); triple('spQ', 'spD', 'spT', '#spR', 'Speed', 'Distance', 'Time');
  };
  body.querySelectorAll('input').forEach((i) => i.addEventListener('input', all)); all();
}

/* ---------------- Graph tool ---------------- */
function graph(body) {
  let mode = 'fn', kind = 'line';
  body.innerHTML = `<div class="dash"><div class="stack"><div class="card"><canvas id="gtCanvas" role="img" aria-label="Graph" style="width:100%;display:block"></canvas>
      <div class="row" style="margin-top:10px"><button type="button" class="btn btn-sm" id="gtPng">${icon('download')} Save as image</button><span class="dim small" id="gtNote"></span></div></div></div>
    <aside class="stack"><div class="card"><div class="seg" role="group" aria-label="Graph type"><button type="button" data-gm="fn" aria-pressed="true">Function y = f(x)</button><button type="button" data-gm="data" aria-pressed="false">My data</button></div>
      <div id="gtFn" class="stack" style="gap:10px;margin-top:12px">${field('gtF1', 'y₁ =', 'value="sin(x)"')}${field('gtF2', 'y₂ = (optional)', 'value="x/3"')}<div class="grid grid-2" style="gap:8px">${field('gtX0', 'x from', 'value="-10"')}${field('gtX1', 'x to', 'value="10"')}</div>
        <div class="seg" role="group" aria-label="Angle unit"><button type="button" data-ga="rad" aria-pressed="true">Radians</button><button type="button" data-ga="deg" aria-pressed="false">Degrees</button></div><p class="dim small" style="margin:0">Use x, + − × ÷ ^, brackets, sin cos tan ln log sqrt abs and constants π and e.</p></div>
      <div id="gtData" class="stack" style="gap:10px;margin-top:12px" hidden><div class="seg" role="group" aria-label="Chart style"><button type="button" data-gk="line" aria-pressed="true">Line</button><button type="button" data-gk="scatter" aria-pressed="false">Scatter</button><button type="button" data-gk="bar" aria-pressed="false">Bar</button></div>
        <div class="field"><label for="gtDX">x values (separate by commas or spaces; bars may be names)</label><input class="input" id="gtDX" value="1, 2, 3, 4, 5, 6" autocomplete="off"></div><div class="field"><label for="gtDY">y values</label><input class="input" id="gtDY" value="2.1, 3.9, 6.2, 7.8, 10.1, 12.2" autocomplete="off"></div>
        <div class="grid grid-2" style="gap:8px">${field('gtXL', 'x-axis label', 'value="time (s)"')}${field('gtYL', 'y-axis label', 'value="distance (m)"')}</div>
        <label class="switch ctrl" id="gtFitSw"><input type="checkbox" id="gtFit" checked><span class="track"></span><span>Show best-fit line</span></label><div class="readout" id="gtFitOut" style="display:none"><div class="rk">Best fit  y = m x + c</div><div class="rv" id="gtFitTxt" style="font-size:var(--fs-sm);white-space:normal;overflow:visible;text-overflow:clip">—</div></div></div></div></aside></div>`;
  const $ = (s) => body.querySelector(s), canvas = $('#gtCanvas'), view = setupCanvas(canvas, 16 / 10, 300), g = view.ctx;
  const pal = () => ['--series-1', '--series-2', '--series-3'].map((v) => cssVar(v) || '#22d3ee');
  function render() {
    let series = [], xl = 'x', yl = 'y', note = '', labels = null;
    try {
      if (mode === 'fn') {
        const a = view.angle || 'rad', x0 = T.parseNumber($('#gtX0').value), x1 = T.parseNumber($('#gtX1').value);
        if (Number.isNaN(x0) || Number.isNaN(x1) || !(x1 > x0)) throw new Error('Choose x from a smaller number to a larger one');
        [['#gtF1', 0], ['#gtF2', 1]].forEach(([id, k]) => { const e = $(id).value.trim(); if (e) series.push({ pts: T.sampleFunction(e, x0, x1, 500, a), color: pal()[k], type: 'line', label: 'y = ' + e }); });
        if (!series.length) throw new Error('Type a function of x');
        if (series.every((s) => s.pts.every((p) => Number.isNaN(p[1])))) { let m = ''; try { T.evaluate($('#gtF1').value, { vars: { x: 1 }, angle: a }); } catch (e) { m = e.message; } throw new Error(m || 'This function has no real values in this range'); }
        note = 'Gaps appear where the function is undefined or jumps (for example tan x).';
      } else {
        const ys = T.parseList($('#gtDY').value); xl = $('#gtXL').value; yl = $('#gtYL').value;
        if (ys.length < 1 || ys.some(Number.isNaN)) throw new Error('y values must be numbers');
        if (kind === 'bar') { labels = $('#gtDX').value.split(/[,;]+|\s+/).filter(Boolean); if (labels.length !== ys.length) throw new Error(`${labels.length} labels but ${ys.length} y values`); series = [{ pts: ys.map((y, i) => [i, y]), color: pal()[0], type: 'bar' }]; }
        else {
          const xs = T.parseList($('#gtDX').value); if (xs.length !== ys.length) throw new Error(`${xs.length} x values but ${ys.length} y values: they must match`); if (xs.some(Number.isNaN)) throw new Error('x values must be numbers');
          const pts = xs.map((x, i) => [x, ys[i]]).sort((p, q) => p[0] - q[0]); series = [{ pts, color: pal()[0], type: kind, label: 'data' }];
          const show = $('#gtFit').checked && pts.length >= 2;
          $('#gtFitOut').style.display = show ? '' : 'none';
          if (show) { const f = T.linearFit(pts); $('#gtFitTxt').textContent = `y = ${showNumber(parseFloat(f.m.toPrecision(5)))} x ${f.c < 0 ? '−' : '+'} ${showNumber(parseFloat(Math.abs(f.c).toPrecision(5)))}    (R² = ${f.r2.toFixed(4)})`; const xa = pts[0][0], xb = pts[pts.length - 1][0]; series.push({ pts: [[xa, f.m * xa + f.c], [xb, f.m * xb + f.c]], color: pal()[1], type: 'line', dash: true, label: 'best fit' }); }
        }
        note = kind === 'bar' ? '' : 'The best-fit line is the least-squares straight line through your points.';
      }
      $('#gtNote').textContent = note; draw(series, xl, yl, labels);
    } catch (e) { $('#gtNote').textContent = e.message; $('#gtNote').style.color = 'var(--danger)'; clear(); return; }
    $('#gtNote').style.color = '';
  }
  const clear = () => { g.clearRect(0, 0, view.state.w, view.state.h); };
  function draw(series, xl, yl, labels) {
    const W = view.state.w, H = view.state.h, L = 58, R = 16, Tp = 16, B = 46; clear();
    const all = series.flatMap((s) => s.pts.filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1])));
    let xmin = Math.min(...all.map((p) => p[0])), xmax = Math.max(...all.map((p) => p[0])), ymin = Math.min(...all.map((p) => p[1])), ymax = Math.max(...all.map((p) => p[1]));
    if (series.some((s) => s.type === 'bar')) { xmin = -0.6; xmax = series[0].pts.length - 0.4; ymin = Math.min(0, ymin); ymax = Math.max(0, ymax); }
    if (mode === 'fn') { const ys = all.map((p) => p[1]).sort((a, b) => a - b), lo = ys[Math.floor(ys.length * 0.03)], hi = ys[Math.ceil(ys.length * 0.97) - 1]; if (ymax - ymin > 30 * Math.max(hi - lo, 1e-9)) { ymin = lo; ymax = hi; } }
    if (!(xmax > xmin)) { xmin -= 1; xmax += 1; } if (!(ymax > ymin)) { ymin -= 1; ymax += 1; }
    const padY = (ymax - ymin) * 0.06; if (!series.some((s) => s.type === 'bar') || ymin < 0) ymin -= padY; ymax += padY;
    if (mode === 'data' && kind !== 'bar') { const px = (xmax - xmin) * 0.04; xmin -= px; xmax += px; }
    const X = (x) => L + ((x - xmin) / (xmax - xmin)) * (W - L - R), Y = (y) => H - B - ((y - ymin) / (ymax - ymin)) * (H - B - Tp);
    const text = cssVar('--text-2') || '#9ca3af', grid = cssVar('--border') || '#334', strong = cssVar('--border-strong') || '#667';
    g.font = `11px ${cssVar('--font-mono') || 'monospace'}`; g.lineWidth = 1;
    const xt = labels ? labels.map((_, i) => i) : T.niceTicks(xmin, xmax, Math.max(3, Math.floor((W - L) / 80))), yt = T.niceTicks(ymin, ymax, 6);
    g.textAlign = 'right'; yt.forEach((t) => { const y = Y(t); g.strokeStyle = grid; g.beginPath(); g.moveTo(L, y); g.lineTo(W - R, y); g.stroke(); g.fillStyle = text; g.fillText(showNumber(t), L - 6, y + 4); });
    g.textAlign = 'center'; xt.forEach((t, i) => { const x = X(t); g.strokeStyle = grid; g.beginPath(); g.moveTo(x, Tp); g.lineTo(x, H - B); g.stroke(); g.fillStyle = text; g.fillText(labels ? labels[i] : showNumber(t), x, H - B + 16); });
    g.strokeStyle = strong; g.lineWidth = 1.5; if (xmin < 0 && xmax > 0) { g.beginPath(); g.moveTo(X(0), Tp); g.lineTo(X(0), H - B); g.stroke(); } if (ymin < 0 && ymax > 0) { g.beginPath(); g.moveTo(L, Y(0)); g.lineTo(W - R, Y(0)); g.stroke(); }
    g.beginPath(); g.rect(L, Tp, W - L - R, H - B - Tp); g.stroke();
    g.save(); g.beginPath(); g.rect(L, Tp, W - L - R, H - B - Tp); g.clip();
    series.forEach((s) => {
      g.strokeStyle = s.color; g.fillStyle = s.color; g.lineWidth = 2.2; g.setLineDash(s.dash ? [6, 5] : []);
      if (s.type === 'bar') { const bw = ((W - L - R) / s.pts.length) * 0.6; s.pts.forEach(([i, y]) => { g.fillRect(X(i) - bw / 2, Math.min(Y(y), Y(0)), bw, Math.abs(Y(y) - Y(0))); }); }
      else if (s.type === 'scatter') s.pts.forEach(([x, y]) => { g.beginPath(); g.arc(X(x), Y(y), 4.5, 0, 6.283); g.fill(); });
      else { g.beginPath(); let pen = false, prev = null; s.pts.forEach(([x, y]) => { if (!Number.isFinite(y)) { pen = false; prev = null; return; } if (prev !== null && Math.abs(y - prev) > (ymax - ymin) * 1.5) pen = false; if (pen) g.lineTo(X(x), Y(y)); else g.moveTo(X(x), Y(y)); pen = true; prev = y; }); g.stroke(); if (mode === 'data' && s.label === 'data') s.pts.forEach(([x, y]) => { g.beginPath(); g.arc(X(x), Y(y), 3.5, 0, 6.283); g.fill(); }); }
    });
    g.restore(); g.setLineDash([]);
    g.fillStyle = cssVar('--text') || '#fff'; g.font = `600 12px ${cssVar('--font-sans') || 'sans-serif'}`; g.textAlign = 'center'; g.fillText(xl, (L + W - R) / 2, H - 6);
    g.save(); g.translate(14, (Tp + H - B) / 2); g.rotate(-Math.PI / 2); g.fillText(yl, 0, 0); g.restore();
    if (mode === 'fn') { g.font = `11px ${cssVar('--font-sans') || 'sans-serif'}`; g.textAlign = 'left'; series.forEach((s, i) => { g.fillStyle = s.color; g.fillRect(L + 10, Tp + 10 + i * 16, 14, 3); g.fillStyle = text; g.fillText(s.label, L + 30, Tp + 15 + i * 16); }); }
  }
  body.querySelectorAll('[data-gm]').forEach((b) => b.addEventListener('click', () => { mode = b.dataset.gm; body.querySelectorAll('[data-gm]').forEach((x) => x.setAttribute('aria-pressed', x === b)); $('#gtFn').hidden = mode !== 'fn'; $('#gtData').hidden = mode !== 'data'; render(); }));
  body.querySelectorAll('[data-ga]').forEach((b) => b.addEventListener('click', () => { view.angle = b.dataset.ga; body.querySelectorAll('[data-ga]').forEach((x) => x.setAttribute('aria-pressed', x === b)); render(); }));
  body.querySelectorAll('[data-gk]').forEach((b) => b.addEventListener('click', () => { kind = b.dataset.gk; body.querySelectorAll('[data-gk]').forEach((x) => x.setAttribute('aria-pressed', x === b)); $('#gtFitSw').hidden = kind === 'bar'; if (kind === 'bar') $('#gtFitOut').style.display = 'none'; render(); }));
  body.querySelectorAll('input').forEach((i) => i.addEventListener('input', render));
  $('#gtPng').addEventListener('click', () => { const a = document.createElement('a'); a.download = 'concept-lab-graph.png'; a.href = canvas.toDataURL('image/png'); a.click(); toast('Graph saved as an image.', { type: 'success' }); });
  const onResize = () => { view.fit(); render(); }; window.addEventListener('resize', onResize);
  render();
  return () => window.removeEventListener('resize', onResize);
}
