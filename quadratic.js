// Quadratic Graph Explorer — y = ax² + bx + c, its roots, vertex and the discriminant.
import { setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { analyseQuadratic, evalQuadratic } from './maths-math.js';

const PRESETS = [['x² − 5x + 6', 1, -5, 6], ['(x + 1)²', 1, 2, 1], ['x² + 1', 1, 0, 1], ['−x² + 4', -1, 0, 4], ['2x − 4', 0, 2, -4]];
const sgn = (v, d = 2) => (v < 0 ? '− ' : '+ ') + fmt(Math.abs(v), d);

export default {
  title: 'Quadratic Graph Explorer',
  intro: 'Change a, b and c and watch the curve y = ax² + bx + c move. See where it crosses the x-axis (the roots), where it turns (the vertex), and how the discriminant D = b² − 4ac decides how many roots exist. Move your pointer across the graph to trace points on the curve.',
  objectives: [
    'Describe how <strong>a</strong> controls the direction and width of the parabola, <strong>c</strong> the y-intercept, and <strong>b</strong> the sideways shift.',
    'Find the <strong>roots</strong> as the points where the curve meets the x-axis.',
    'Use the <strong>discriminant</strong> D = b² − 4ac to predict whether there are 2, 1 or 0 real roots.',
    'Locate the <strong>vertex</strong> and the axis of symmetry x = −b / 2a.',
  ],
  theory: `<p>A <strong>quadratic polynomial</strong> has the form y = ax² + bx + c with a ≠ 0. Its graph is a smooth U-shaped curve called a <strong>parabola</strong>. If a &gt; 0 it opens upwards (a minimum); if a &lt; 0 it opens downwards (a maximum).</p>
    <p>The <strong>roots</strong> (or zeroes) are the values of x for which y = 0. They are given by the quadratic formula x = (−b ± √D) / 2a, where D = b² − 4ac is the <strong>discriminant</strong>. If D &gt; 0 there are two real roots, if D = 0 one repeated root (the curve just touches the axis) and if D &lt; 0 no real roots.</p>
    <p>The parabola is symmetric about the vertical line x = −b / 2a, and the vertex lies on that line.</p>`,
  formulas: ['f-quad-formula', 'f-discriminant', 'f-vertex'],
  variables: {
    independent: ['Coefficient a', 'Coefficient b', 'Coefficient c'],
    dependent: ['Discriminant D', 'Roots', 'Vertex and axis of symmetry'],
    controlled: ['The horizontal view (zoom) of the graph'],
  },
  stageNote: 'Faint lines mark whole units. Roots are shown in cyan, the vertex in violet and the axis of symmetry as a dashed line. Move the pointer to trace the curve.',
  observationPrompt: 'Set a = 1, b = 0 and slowly increase c. At what value of c do the roots disappear? What is D at that moment?',
  explanation: `<p>Every point on the curve satisfies y = ax² + bx + c. The roots are the special points where y is exactly 0 — the curve crosses the x-axis. Raising c lifts the whole curve without changing its shape; once it floats above the axis (for a &gt; 0) there is nothing left to cross.</p>
    <p>The discriminant packages this idea in a single number. D is positive when the vertex lies on the far side of the axis from the arms (two crossings), zero when the vertex sits exactly on the axis, and negative when the vertex is on the same side as the arms (no crossings).</p>
    <p>Look at the second graph: as c increases, the two roots move towards each other, meet when D = 0 and then vanish.</p>`,
  applications: [
    ['Projectile paths', 'A thrown ball follows a parabola. Its roots tell you when it leaves and lands; the vertex gives the maximum height.'],
    ['Satellite dishes and headlights', 'A parabolic mirror focuses parallel rays to a single point, or sends light from a point source out in a parallel beam.'],
    ['Business and design', 'Profit and area problems often form quadratics; the vertex gives the best (maximum or minimum) value.'],
  ],
  quiz: [
    { q: 'For y = x² − 6x + 5, the discriminant D is…', options: ['16', '−16', '36', '0'], answer: 0, explain: 'D = b² − 4ac = 36 − 20 = 16, which is positive, so there are two real roots (1 and 5).' },
    { q: 'If D is negative, the parabola…', options: ['touches the x-axis once', 'crosses the x-axis twice', 'never meets the x-axis', 'is a straight line'], answer: 2, explain: 'A negative discriminant means there are no real roots, so the curve never reaches y = 0.' },
    { q: 'In y = ax² + bx + c, which coefficient is the y-intercept?', options: ['a', 'b', 'c', 'D'], answer: 2, explain: 'Putting x = 0 gives y = c.' },
    { q: 'The axis of symmetry of y = x² − 4x + 7 is…', options: ['x = 4', 'x = −4', 'x = 2', 'x = 7'], answer: 2, explain: 'x = −b / 2a = 4 / 2 = 2.' },
  ],

  mount(ctx) {
    const st = { a: 1, b: -5, c: 6, half: 5, roots: true, trace: null };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 10, 300); const g = view.ctx;

    const c = ctx.panel('Coefficients');
    const sa = ctx.slider(c, { key: 'a', label: 'a (coefficient of x²)', min: -5, max: 5, step: 0.1, value: st.a, onChange: (v) => { st.a = v; update(); }, hint: 'a = 0 turns the curve into a straight line.' });
    const sb = ctx.slider(c, { key: 'b', label: 'b (coefficient of x)', min: -10, max: 10, step: 0.1, value: st.b, onChange: (v) => { st.b = v; update(); } });
    const sc = ctx.slider(c, { key: 'c', label: 'c (constant term)', min: -10, max: 10, step: 0.1, value: st.c, onChange: (v) => { st.c = v; update(); } });
    const v = ctx.panel('View and presets');
    ctx.segmented(v, { label: 'Graph range', options: [['5', '±5'], ['10', '±10'], ['20', '±20']], value: '5', onChange: (k) => { st.half = +k; update(); } });
    ctx.toggle(v, { label: 'Mark roots, vertex and axis', value: true, onChange: (on) => { st.roots = on; update(); } });
    const pr = document.createElement('div'); pr.className = 'row'; pr.style.flexWrap = 'wrap'; pr.style.gap = '8px';
    PRESETS.forEach(([label, a, b, cc]) => { const bt = document.createElement('button'); bt.className = 'btn btn-sm'; bt.textContent = label; bt.onclick = () => { st.a = a; st.b = b; st.c = cc; sa.set(a, false); sb.set(b, false); sc.set(cc, false); update(); }; pr.append(bt); });
    v.append(pr);

    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'D', label: 'Discriminant D', unit: '', hl: true }, { key: 'nroots', label: 'Real roots', unit: '' },
      { key: 'r1', label: 'Root 1', unit: '' }, { key: 'r2', label: 'Root 2', unit: '' },
      { key: 'vx', label: 'Vertex x', unit: '' }, { key: 'vy', label: 'Vertex y', unit: '' },
      { key: 'yi', label: 'y-intercept', unit: '' }, { key: 'open', label: 'Opens', unit: '' },
    ]);
    const gD = ctx.graph('Discriminant D as c changes (a and b fixed)', { xLabel: 'c', yLabel: 'D = b² − 4ac', series: [{ name: 'D', color: '--series-1' }, { name: 'D = 0', color: '--text-3', dash: [4, 5] }], x: [-10, 10], minSpanY: 4 });
    const gR = ctx.graph('Roots as c changes (a and b fixed)', { xLabel: 'c', yLabel: 'root x', series: [{ name: 'smaller root', color: '--series-2' }, { name: 'larger root', color: '--series-3' }], x: [-10, 10], includeZero: true, minSpanY: 4 });
    const table = ctx.table(['x', 'y = ax² + bx + c']);

    function update() {
      const q = analyseQuadratic(st.a, st.b, st.c);
      show({
        D: q.D == null ? '—' : q.D, nroots: q.roots.length || (q.kind === 'constant' && q.rootNature.startsWith('every') ? '∞' : 0),
        r1: q.roots.length ? q.roots[0] : 'none', r2: q.roots.length > 1 ? q.roots[1] : q.roots.length ? 'same' : 'none',
        vx: q.vertex ? q.vertex.x : '—', vy: q.vertex ? q.vertex.y : '—', yi: q.yIntercept, open: q.opens ? (q.opens === 'up' ? 'upwards' : 'downwards') : 'straight line',
      });
      // graphs against c
      const dPts = [], lo = [], hi = [];
      for (let cc = -10; cc <= 10.0001; cc += 0.25) {
        const qq = analyseQuadratic(st.a, st.b, cc); if (qq.D != null) dPts.push([cc, qq.D]);
        if (qq.roots.length) { lo.push([cc, qq.roots[0]]); hi.push([cc, qq.roots[qq.roots.length - 1]]); }
      }
      gD.set(0, dPts); gD.set(1, [[-10, 0], [10, 0]]); gR.set(0, lo); gR.set(1, hi);
      if (q.D != null) gD.setMarker(st.c, q.D); else gD.marker = null;
      if (q.roots.length) gR.setMarker(st.c, q.roots[0]); else gR.marker = null;
      const xs = []; for (let x = -5; x <= 5; x++) xs.push(x);
      table.setRows(xs.map((x) => [x, evalQuadratic(st.a, st.b, st.c, x)]), `Values of y for whole-number x. Where y changes sign, a root lies between those x-values.`);
      draw(q);
      const obs = [];
      if (q.kind === 'quadratic') {
        obs.push(`a = ${fmt(st.a, 1)} is ${st.a > 0 ? 'positive' : 'negative'}, so the parabola opens <strong>${q.opens === 'up' ? 'upwards' : 'downwards'}</strong> and its vertex is a ${q.opens === 'up' ? 'minimum' : 'maximum'}.`);
        obs.push(q.D > 1e-9 ? `D = ${fmt(q.D, 2)} &gt; 0: the curve crosses the x-axis at two points.` : Math.abs(q.D) <= 1e-9 ? 'D = 0: the vertex lies exactly on the x-axis, so the curve just touches it (one repeated root).' : `D = ${fmt(q.D, 2)} &lt; 0: the curve never reaches the x-axis, so there are no real roots.`);
        obs.push(`The axis of symmetry is x = ${fmt(q.axis, 2)}; the two roots (if any) are equally far from it.`);
      } else obs.push(q.kind === 'linear' ? 'With a = 0 the graph is a straight line with one root.' : 'With a = 0 and b = 0 the graph is a horizontal line.');
      ctx.calc(calcHtml(q));
      ctx.observe(obs);
    }
    function calcHtml(q) {
      const a = st.a, b = st.b, cc = st.c;
      if (q.kind !== 'quadratic') return `<div class="formula">y = ${fmt(b, 2)}x ${sgn(cc)} → ${q.kind === 'linear' ? `root: x = −c / b = <span class="hl">${fmt(q.roots[0], 3)}</span>` : q.rootNature}</div>`;
      return `<div class="stack" style="gap:10px">
        <div><span class="formula">D = b² − 4ac = (${fmt(b, 2)})² − 4 × ${fmt(a, 2)} × ${fmt(cc, 2)} = <span class="hl">${fmt(q.D, 3)}</span></span></div>
        <div><span class="formula">${q.D < -1e-9 ? 'D &lt; 0 → no real roots' : `x = (−b ± √D) / 2a = (${fmt(-b, 2)} ± √${fmt(Math.max(q.D, 0), 3)}) / ${fmt(2 * a, 2)} → <span class="hl">${q.roots.map((r) => fmt(r, 3)).join(' and ')}</span>`}</span></div>
        <div><span class="formula">vertex: x = −b / 2a = ${fmt(-b, 2)} / ${fmt(2 * a, 2)} = ${fmt(q.axis, 3)}, y = ${fmt(q.vertex.y, 3)}</span></div></div>`;
    }

    let map = null;
    function draw(q) {
      const W = view.state.w, H = view.state.h, half = st.half, k = W / (2 * half), hy = H / 2 / k;
      const X = (x) => W / 2 + x * k, Y = (y) => H / 2 - y * k;
      map = { X, Y, k, W, H };
      g.clearRect(0, 0, W, H);
      g.lineWidth = 1; g.strokeStyle = cssVar('--grid-line'); g.fillStyle = cssVar('--text-3'); g.font = `10px ${cssVar('--font-sans')}`;
      const step = half <= 5 ? 1 : half <= 10 ? 1 : 5;
      for (let x = -Math.floor(half); x <= half; x += step) { g.beginPath(); g.moveTo(Math.round(X(x)) + .5, 0); g.lineTo(Math.round(X(x)) + .5, H); g.stroke(); if (x && Math.abs(X(x) - W) > 10 && X(x) > 10) { g.textAlign = 'center'; g.fillText(x, X(x), Y(0) + 12); } }
      for (let y = -Math.floor(hy); y <= hy; y += step) { g.beginPath(); g.moveTo(0, Math.round(Y(y)) + .5); g.lineTo(W, Math.round(Y(y)) + .5); g.stroke(); if (y) { g.textAlign = 'left'; g.fillText(y, X(0) + 4, Y(y) - 3); } }
      g.strokeStyle = cssVar('--grid-axis'); g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, Y(0)); g.lineTo(W, Y(0)); g.moveTo(X(0), 0); g.lineTo(X(0), H); g.stroke();
      g.fillStyle = cssVar('--text-2'); g.font = `600 12px ${cssVar('--font-sans')}`; g.textAlign = 'right'; g.fillText('x', W - 6, Y(0) - 6); g.textAlign = 'left'; g.fillText('y', X(0) + 6, 14);
      // axis of symmetry
      if (st.roots && q.axis != null) { g.setLineDash([6, 6]); g.strokeStyle = cssVar('--series-2'); g.lineWidth = 1.4; g.beginPath(); g.moveTo(X(q.axis), 0); g.lineTo(X(q.axis), H); g.stroke(); g.setLineDash([]); }
      // curve
      g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
      g.strokeStyle = cssVar('--series-3'); g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath();
      for (let px = 0; px <= W; px += 2) { const x = (px - W / 2) / k, y = evalQuadratic(st.a, st.b, st.c, x); px ? g.lineTo(px, Y(y)) : g.moveTo(px, Y(y)); }
      g.stroke(); g.restore();
      const dot = (x, y, col, r = 6) => { g.fillStyle = col; g.beginPath(); g.arc(X(x), Y(y), r, 0, Math.PI * 2); g.fill(); g.strokeStyle = cssVar('--bg'); g.lineWidth = 2; g.stroke(); };
      const label = (txt, x, y, col, dx, dy, align) => { g.fillStyle = col; g.font = `600 11px ${cssVar('--font-sans')}`; g.textAlign = align; g.fillText(txt, X(x) + dx, Y(y) + dy); };
      if (st.roots) {
        q.roots.forEach((r, i) => { dot(r, 0, cssVar('--series-1')); const left = q.roots.length === 2 ? i === 0 : r < (q.axis ?? 0); label(`x = ${fmt(r, 2)}`, r, 0, cssVar('--series-1'), left ? -10 : 10, -8, left ? 'right' : 'left'); });
        if (q.vertex) { dot(q.vertex.x, q.vertex.y, cssVar('--series-2')); label(`vertex (${fmt(q.vertex.x, 2)}, ${fmt(q.vertex.y, 2)})`, q.vertex.x, q.vertex.y, cssVar('--series-2'), 0, q.opens === 'up' ? 22 : -14, 'center'); }
      }
      if (st.trace != null) { const y = evalQuadratic(st.a, st.b, st.c, st.trace); dot(st.trace, y, cssVar('--text'), 5); g.fillStyle = cssVar('--text'); g.font = `600 12px ${cssVar('--font-sans')}`; g.textAlign = 'left'; g.fillText(`(${fmt(st.trace, 2)}, ${fmt(y, 2)})`, Math.min(X(st.trace) + 10, W - 110), Math.max(18, Math.min(H - 8, Y(y) - 10))); }
    }
    canvas.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); st.trace = ((e.clientX - r.left) - r.width / 2) / (r.width / (2 * st.half)); update(); });
    canvas.addEventListener('pointerleave', () => { st.trace = null; update(); });
    canvas.setAttribute('aria-label', 'Graph of the quadratic y = ax² + bx + c. Use the sliders to change a, b and c.');
    const onResize = () => { view.fit(); update(); };
    window.addEventListener('resize', onResize);
    update();
    return {
      snapshot: () => { const q = analyseQuadratic(st.a, st.b, st.c); return { inputs: { a: st.a, b: st.b, c: st.c }, outputs: { D: q.D ?? '—', 'root 1': q.roots[0] ?? 'none', 'root 2': q.roots[1] ?? 'none', 'vertex x': q.vertex?.x ?? '—', 'vertex y': q.vertex?.y ?? '—' } }; },
      destroy: () => window.removeEventListener('resize', onResize),
    };
  },
};
