// Statistics Lab — type or click in data and see the mean, median, mode, spread and a box plot respond.
import { setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt, esc } from './ui.js';
import { describe, mean, median, parseNumbers } from './maths-math.js';

const PRESETS = [
  ['Test scores', '12, 15, 15, 18, 20, 22, 25, 25, 25, 30'],
  ['Heights (cm)', '148, 150, 152, 152, 155, 156, 158, 160, 160, 163, 165'],
  ['With an outlier', '10, 12, 12, 12, 13, 14, 95'],
  ['Symmetric', '2, 4, 4, 4, 5, 5, 7, 9'],
];

export default {
  title: 'Statistics Lab',
  intro: 'Enter your own data (or choose an example) and see its mean, median, mode, range, quartiles and standard deviation at once. Click on the dot plot to add a value and watch which measures move — and which stay put.',
  objectives: [
    'Calculate the <strong>mean, median and mode</strong> of a data set and explain what each tells you.',
    'Find the <strong>range, quartiles, interquartile range</strong> and standard deviation, and read a box plot.',
    'See why an <strong>outlier</strong> pulls the mean far more than the median.',
    'Build a <strong>frequency table</strong> from raw data.',
  ],
  theory: `<p>The <strong>mean</strong> is the sum of the values divided by how many there are. The <strong>median</strong> is the middle value when the data are in order (the average of the two middle values if there is an even number). The <strong>mode</strong> is the value that occurs most often.</p>
    <p>The <strong>range</strong> (largest − smallest) is the simplest measure of spread. The <strong>quartiles</strong> split the ordered data into four equal parts; Q₁ is the median of the lower half and Q₃ the median of the upper half, and the <strong>interquartile range</strong> is Q₃ − Q₁. The <strong>standard deviation</strong> measures the typical distance of the values from the mean.</p>
    <p>A value much larger or smaller than the rest is an <strong>outlier</strong>. A common rule marks a value as an outlier if it lies more than 1.5 × IQR below Q₁ or above Q₃.</p>`,
  formulas: ['f-mean', 'f-median', 'f-sd'],
  variables: {
    independent: ['The data values you enter'],
    dependent: ['Mean, median, mode', 'Range, quartiles, IQR, standard deviation', 'Outliers'],
    controlled: ['Population formulas (divide by n)'],
  },
  stageNote: 'Each dot is one value (repeated values stack). The cyan line is the mean, the violet line the median. The box plot below shows Q₁, the median, Q₃ and the whiskers; outliers appear as separate red dots. Click or tap the plot to add a value.',
  observationPrompt: 'Load “With an outlier”. Which is closer to the typical value, the mean or the median? Remove the 95 and compare again.',
  explanation: `<p>Every summary number answers a different question. The mean uses every value, so it is sensitive: one huge value drags it upwards. The median only cares about the order, so it stays where the middle of the data is. That is why house prices and incomes are usually reported as medians.</p>
    <p>The graph shows what happens when you add one extra value x to your data: the mean follows x along a straight line, but the median can only move a little and then stops. This is called <strong>robustness</strong>.</p>
    <p>The spread tells a different story from the centre. Two classes can have the same mean score but very different standard deviations — one class where everyone scored about the same, and one with scores all over the place.</p>`,
  applications: [
    ['Reading exam results', 'Teachers compare the mean and spread of scores to see how a class performed and who needs support.'],
    ['Sports analytics', 'Medians and quartiles describe a player’s typical performance without being distorted by one exceptional game.'],
    ['Quality control', 'Factories track the mean and standard deviation of product sizes to catch faulty machines early.'],
  ],
  quiz: [
    { q: 'The median of 3, 7, 9, 12, 20 is…', options: ['7', '9', '10.2', '12'], answer: 1, explain: 'The middle value of five ordered numbers is the third one: 9.' },
    { q: 'Which measure changes the most when one very large outlier is added?', options: ['median', 'mode', 'mean', 'they all change equally'], answer: 2, explain: 'The mean uses every value, so an extreme value pulls it strongly. The median moves only slightly.' },
    { q: 'The mean of 4, 6, 8, 10, 12 is…', options: ['6', '8', '10', '40'], answer: 1, explain: '(4 + 6 + 8 + 10 + 12) / 5 = 40 / 5 = 8.' },
    { q: 'If Q₁ = 12 and Q₃ = 20, the interquartile range is…', options: ['8', '16', '32', '4'], answer: 0, explain: 'IQR = Q₃ − Q₁ = 20 − 12 = 8.' },
  ],

  mount(ctx) {
    const st = { data: parseNumbers(PRESETS[0][1]).values, showLines: true };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 9, 300); const g = view.ctx;

    const c = ctx.panel('Your data');
    const lab = document.createElement('label'); lab.className = 'label'; lab.htmlFor = 'dataText'; lab.textContent = 'Values (separate with commas, spaces or new lines)';
    const ta = document.createElement('textarea'); ta.className = 'textarea'; ta.id = 'dataText'; ta.style.minHeight = '84px'; ta.value = st.data.join(', ');
    const msg = document.createElement('div'); msg.className = 'ctrl-hint'; msg.setAttribute('role', 'status');
    c.append(lab, ta, msg);
    const row = document.createElement('div'); row.className = 'row'; row.style.cssText = 'flex-wrap:wrap;gap:8px;margin-top:8px';
    PRESETS.forEach(([name, text]) => { const b = document.createElement('button'); b.className = 'btn btn-sm'; b.textContent = name; b.onclick = () => { ta.value = text; read(); }; row.append(b); });
    const rnd = document.createElement('button'); rnd.className = 'btn btn-sm'; rnd.textContent = 'Random 15 values'; rnd.onclick = () => { ta.value = Array.from({ length: 15 }, () => Math.round(20 + Math.random() * 60)).join(', '); read(); };
    const undo = document.createElement('button'); undo.className = 'btn btn-sm'; undo.textContent = 'Remove last value'; undo.onclick = () => { st.data.pop(); ta.value = st.data.join(', '); update(); };
    row.append(rnd, undo); c.append(row);
    ctx.toggle(ctx.panel('Display'), { label: 'Show mean and median lines', value: true, onChange: (v) => { st.showLines = v; update(); } });
    ta.addEventListener('input', read);
    function read() {
      const { values, bad } = parseNumbers(ta.value);
      st.data = values.slice(0, 200);
      msg.textContent = bad.length ? `Ignored (not numbers): ${bad.slice(0, 4).join(', ')}${bad.length > 4 ? '…' : ''}` : values.length > 200 ? 'Only the first 200 values are used.' : '';
      update();
    }

    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'n', label: 'Count n', unit: '', digits: 0 }, { key: 'mean', label: 'Mean', unit: '', hl: true }, { key: 'median', label: 'Median', unit: '', hl: true }, { key: 'mode', label: 'Mode', unit: '' },
      { key: 'range', label: 'Range', unit: '' }, { key: 'q1', label: 'Q₁', unit: '' }, { key: 'q3', label: 'Q₃', unit: '' }, { key: 'iqr', label: 'IQR', unit: '' },
      { key: 'sd', label: 'Standard deviation', unit: '' }, { key: 'out', label: 'Outliers', unit: '' },
    ]);
    const gr = ctx.graph('What one extra value does to the mean and the median', { xLabel: 'extra value x added to the data', yLabel: 'value of the measure', series: [{ name: 'mean', color: '--series-1' }, { name: 'median', color: '--series-2' }], minSpanY: 2, includeZero: false });
    const table = ctx.table(['Value', 'Frequency', 'Cumulative frequency']);

    function update() {
      const d = st.data;
      if (!d.length) { show({ n: 0, mean: '—', median: '—', mode: '—', range: '—', q1: '—', q3: '—', iqr: '—', sd: '—', out: '—' }); table.setRows([], 'Enter some numbers to see the frequency table.'); gr.set(0, []); gr.set(1, []); drawEmpty(); ctx.observe(['No data yet — type numbers above or click the dot plot.']); ctx.calc('<p class="muted">Add data to see the working.</p>'); return; }
      const s = describe(d);
      show({ n: s.n, mean: s.mean, median: s.median, mode: s.modes.length ? s.modes.join(', ') : 'none', range: s.range, q1: s.q1, q3: s.q3, iqr: s.iqr, sd: s.sd, out: s.outliers.length ? s.outliers.join(', ') : 'none' });
      const freq = new Map(); d.forEach((x) => freq.set(x, (freq.get(x) || 0) + 1));
      let cum = 0; table.setRows([...freq.entries()].sort((a, b) => a[0] - b[0]).map(([v, f]) => [v, f, (cum += f)]), `Frequency table for ${s.n} values.`);
      const lo = s.min - Math.max(1, s.range), hi = s.max + Math.max(1, s.range), m = [], md = [];
      for (let i = 0; i <= 60; i++) { const x = lo + ((hi - lo) * i) / 60, ext = [...d, x]; m.push([x, mean(ext)]); md.push([x, median(ext)]); }
      gr.set(0, m); gr.set(1, md);
      draw(s);
      ctx.observe([
        `Mean ${fmt(s.mean, 2)}, median ${fmt(s.median, 2)}${s.modes.length ? `, mode ${s.modes.join(' and ')}` : ', no mode (no value repeats)'}.`,
        Math.abs(s.mean - s.median) > 0.25 * (s.sd || 1) ? `The mean is ${s.mean > s.median ? 'above' : 'below'} the median: the data are stretched towards the ${s.mean > s.median ? 'high' : 'low'} end${s.outliers.length ? ', and the outlier(s) pull the mean that way' : ''}.` : 'The mean and median are close together: the data are fairly balanced.',
        `The middle half of the data lies between ${fmt(s.q1, 2)} and ${fmt(s.q3, 2)} (IQR ${fmt(s.iqr, 2)}); the standard deviation is ${fmt(s.sd, 2)}.`,
      ]);
      const sorted = [...d].sort((a, b) => a - b);
      ctx.calc(`<div class="stack" style="gap:10px">
        <div><span class="formula">sorted: ${esc(sorted.slice(0, 40).join(', '))}${sorted.length > 40 ? ', …' : ''}</span></div>
        <div><span class="formula">mean = Σx / n = ${fmt(d.reduce((a, b) => a + b, 0), 2)} / ${s.n} = <span class="hl">${fmt(s.mean, 3)}</span></span></div>
        <div><span class="formula">median = ${s.n % 2 ? `middle value (position ${(s.n + 1) / 2})` : `average of positions ${s.n / 2} and ${s.n / 2 + 1}`} = <span class="hl">${fmt(s.median, 3)}</span></span></div>
        <div><span class="formula">variance = Σ(x − mean)² / n = ${fmt(s.variance, 3)}, so SD = √variance = <span class="hl">${fmt(s.sd, 3)}</span></span></div>
        <div><span class="formula">outlier fences: Q₁ − 1.5·IQR = ${fmt(s.q1 - 1.5 * s.iqr, 2)}, Q₃ + 1.5·IQR = ${fmt(s.q3 + 1.5 * s.iqr, 2)}</span></div></div>`);
    }

    let geo = null;
    function drawEmpty() { g.clearRect(0, 0, view.state.w, view.state.h); g.fillStyle = cssVar('--text-3'); g.font = `600 14px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText('Add data to draw the dot plot', view.state.w / 2, view.state.h / 2); geo = null; }
    function draw(s) {
      const W = view.state.w, H = view.state.h, L = 24, R = 24, pad = Math.max(1, s.range * 0.12);
      const x0 = s.min - pad, x1 = s.max + pad, X = (v) => L + ((v - x0) / (x1 - x0)) * (W - L - R);
      geo = { x0, x1, L, R, W };
      g.clearRect(0, 0, W, H);
      const axisY = H * 0.62, boxY = H * 0.8;
      // axis + ticks
      g.strokeStyle = cssVar('--grid-axis'); g.lineWidth = 1.4; g.beginPath(); g.moveTo(L, axisY); g.lineTo(W - R, axisY); g.stroke();
      const step = (() => { const raw = (x1 - x0) / 8, mag = 10 ** Math.floor(Math.log10(raw)), n = raw / mag; return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * mag; })();
      g.fillStyle = cssVar('--text-3'); g.font = `11px ${cssVar('--font-sans')}`; g.textAlign = 'center';
      for (let v = Math.ceil(x0 / step) * step; v <= x1; v += step) { const px = X(v); g.beginPath(); g.moveTo(px, axisY); g.lineTo(px, axisY + 5); g.stroke(); g.fillText(fmt(v, step < 1 ? 1 : 0), px, axisY + 18); }
      // stacked dots
      const counts = new Map(), r = Math.max(4, Math.min(9, (axisY - 40) / Math.max(...[...st.data.reduce((m, x) => m.set(x, (m.get(x) || 0) + 1), new Map()).values()], 1) / 2.2));
      g.fillStyle = cssVar('--series-3');
      st.data.forEach((v) => { const k = (counts.get(v) || 0); counts.set(v, k + 1); g.beginPath(); g.arc(X(v), axisY - 10 - r - k * r * 2.1, r, 0, Math.PI * 2); g.fill(); });
      // mean & median lines
      if (st.showLines) {
        const line = (v, col, label, yy) => { g.strokeStyle = col; g.lineWidth = 2.2; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(X(v), 40); g.lineTo(X(v), axisY); g.stroke(); g.setLineDash([]); g.fillStyle = col; g.font = `700 11px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText(`${label} ${fmt(v, 2)}`, X(v), yy); };
        const close = Math.abs(X(s.mean) - X(s.median)) < 90;
        line(s.mean, cssVar('--series-1'), 'mean', 16); line(s.median, cssVar('--series-2'), 'median', close ? 32 : 16);
      }
      // box plot
      if (s.n >= 2) {
        const bh = 22, lo = s.outliers.length ? Math.min(...st.data.filter((x) => !s.outliers.includes(x))) : s.min, hi = s.outliers.length ? Math.max(...st.data.filter((x) => !s.outliers.includes(x))) : s.max;
        g.strokeStyle = cssVar('--text-2'); g.lineWidth = 2;
        g.beginPath(); g.moveTo(X(lo), boxY); g.lineTo(X(s.q1), boxY); g.moveTo(X(s.q3), boxY); g.lineTo(X(hi), boxY); g.moveTo(X(lo), boxY - 8); g.lineTo(X(lo), boxY + 8); g.moveTo(X(hi), boxY - 8); g.lineTo(X(hi), boxY + 8); g.stroke();
        g.fillStyle = 'rgba(34,211,238,.22)'; g.fillRect(X(s.q1), boxY - bh / 2, Math.max(1, X(s.q3) - X(s.q1)), bh); g.strokeRect(X(s.q1), boxY - bh / 2, Math.max(1, X(s.q3) - X(s.q1)), bh);
        g.strokeStyle = cssVar('--series-2'); g.lineWidth = 3; g.beginPath(); g.moveTo(X(s.median), boxY - bh / 2); g.lineTo(X(s.median), boxY + bh / 2); g.stroke();
        g.fillStyle = '#f87171'; s.outliers.forEach((o) => { g.beginPath(); g.arc(X(o), boxY, 5, 0, Math.PI * 2); g.fill(); });
        g.fillStyle = cssVar('--text-3'); g.font = `11px ${cssVar('--font-sans')}`; g.textAlign = 'left'; g.fillText('box plot', L, boxY - bh / 2 - 8);
      }
    }
    canvas.addEventListener('pointerdown', (e) => {
      if (!geo) return;
      const rc = canvas.getBoundingClientRect(), px = (e.clientX - rc.left) * (view.state.w / rc.width);
      const v = geo.x0 + ((px - geo.L) / (geo.W - geo.L - geo.R)) * (geo.x1 - geo.x0), span = geo.x1 - geo.x0;
      st.data.push(span > 40 ? Math.round(v) : Math.round(v * 10) / 10);
      ta.value = st.data.join(', '); update();
    });
    canvas.setAttribute('aria-label', 'Dot plot with mean and median lines and a box plot. Click to add a value, or type values in the box.');
    const onResize = () => { view.fit(); update(); };
    window.addEventListener('resize', onResize);
    update();
    return {
      snapshot: () => { const s = st.data.length ? describe(st.data) : null; return { inputs: { data: st.data.slice(0, 30).join(', ') + (st.data.length > 30 ? ', …' : ''), n: st.data.length }, outputs: s ? { mean: s.mean, median: s.median, 'mode': s.modes.join(', ') || 'none', range: s.range, 'SD': s.sd } : {} }; },
      destroy: () => window.removeEventListener('resize', onResize),
    };
  },
};
