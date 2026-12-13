// Quadrilateral Explorer — drag the four corners and let the geometry tell you which shape you have made.
import { setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { measureQuad, classifyQuad, midpointQuad, polygonArea } from './maths-math.js';

const PRESETS = {
  Square: [[-2, -2], [2, -2], [2, 2], [-2, 2]],
  Rectangle: [[-4, -2], [4, -2], [4, 2], [-4, 2]],
  Rhombus: [[-4, -2], [1, -2], [4, 2], [-1, 2]],
  Parallelogram: [[-5, -2], [1, -2], [5, 2], [-1, 2]],
  Kite: [[0, -4], [3, 0], [0, 3], [-3, 0]], // A and C on the axis, B and D mirror images
  Trapezium: [[-4, -2], [4, -2], [2, 2], [-2, 2]],
  General: [[-4, -3], [3, -2], [5, 2], [-2, 4]],
};
const NAMES = ['A', 'B', 'C', 'D'];

export default {
  title: 'Quadrilateral Explorer',
  intro: 'Drag the corners A, B, C and D (or use the preset buttons) and watch the sides, angles, diagonals, perimeter and area update. The explorer checks the geometry for you and names the shape — square, rectangle, rhombus, parallelogram, kite, trapezium or none of these.',
  objectives: [
    'Verify that the <strong>angle sum of a quadrilateral is 360°</strong> whatever its shape.',
    'Recognise a <strong>parallelogram, rectangle, rhombus, square, kite and trapezium</strong> from their sides, angles and diagonals.',
    'Compare the <strong>diagonals</strong> of different quadrilaterals (equal? perpendicular? bisecting?).',
    'Discover that joining the <strong>midpoints of the sides</strong> of any quadrilateral gives a parallelogram.',
  ],
  theory: `<p>A <strong>quadrilateral</strong> has four sides, four angles and two diagonals. Drawing one diagonal splits it into two triangles, each with angle sum 180°, so the angles of a quadrilateral always add up to <strong>360°</strong>.</p>
    <p><strong>Parallelogram:</strong> both pairs of opposite sides are parallel (and equal); its diagonals bisect each other. A <strong>rectangle</strong> is a parallelogram with four right angles (equal diagonals); a <strong>rhombus</strong> is a parallelogram with four equal sides (perpendicular diagonals); a <strong>square</strong> is both.</p>
    <p>A <strong>kite</strong> has two pairs of equal adjacent sides; a <strong>trapezium</strong> has exactly one pair of parallel sides. The <strong>mid-point theorem</strong> says the quadrilateral formed by joining the mid-points of the sides of <em>any</em> quadrilateral is a parallelogram.</p>`,
  formulas: ['f-quad-angle-sum', 'f-shoelace', 'f-distance'],
  variables: {
    independent: ['Positions of corners A, B, C and D'],
    dependent: ['Side lengths, angles, diagonals', 'Perimeter and area', 'The name of the shape'],
    controlled: ['The grid scale (1 unit per square)'],
  },
  stageNote: 'Corners snap to whole grid units when snapping is on. Select a corner with the pointer, or press 1–4 and use the arrow keys. Lengths are in grid units; the shape is recognised within a 1% tolerance.',
  observationPrompt: 'Turn a rectangle into a general quadrilateral by dragging one corner. What stays the same? What changes?',
  explanation: `<p>Whatever you do to the corners, the four angles keep adding up to exactly 360°: the diagonal always cuts the figure into two triangles. That is why only three angles of a quadrilateral are free — the fourth is decided by the others.</p>
    <p>The explorer names the shape by testing the definitions directly: are opposite sides parallel? are all sides equal? are the angles right angles? For example, if opposite sides are parallel <em>and</em> all four sides are equal it reports a rhombus; if it is a rhombus with right angles it is a square — the most special shape of all.</p>
    <p>The graph compares the <strong>area</strong> with the <strong>perimeter</strong> of the shapes you make. Among all quadrilaterals with the same perimeter P, none can have more area than a square, which has area P² / 16 — the dashed curve. Your shapes always sit on or below it.</p>`,
  applications: [
    ['Architecture and tiling', 'Rectangles, parallelograms and trapezia are used for floors, roofs, windows and tiling patterns.'],
    ['Engineering frames', 'A hinged parallelogram (like a scissor lift or a laptop stand) keeps opposite sides parallel while it changes shape.'],
    ['Kites and sails', 'A kite’s symmetry gives it balance in the wind, and its diagonals can be used as light, strong struts.'],
  ],
  quiz: [
    { q: 'The four angles of any quadrilateral add up to…', options: ['180°', '270°', '360°', '540°'], answer: 2, explain: 'A diagonal splits the quadrilateral into two triangles, each with angle sum 180°.' },
    { q: 'A quadrilateral whose diagonals bisect each other at right angles is a…', options: ['trapezium', 'rhombus', 'rectangle', 'kite with unequal sides'], answer: 1, explain: 'In a rhombus the diagonals bisect each other at 90°. (A rectangle’s diagonals bisect each other but are not generally perpendicular.)' },
    { q: 'A parallelogram has one angle of 70°. Its adjacent angle is…', options: ['70°', '90°', '110°', '290°'], answer: 2, explain: 'Adjacent angles of a parallelogram add up to 180°, so 180° − 70° = 110°.' },
    { q: 'Joining the mid-points of the sides of any quadrilateral in order always gives a…', options: ['square', 'rectangle', 'parallelogram', 'kite'], answer: 2, explain: 'Each side of the new quadrilateral is parallel to a diagonal of the original and half its length.' },
  ],

  mount(ctx) {
    const st = { pts: PRESETS.Parallelogram.map((p) => [...p]), snap: true, diag: true, mid: false, sel: 0, history: [] };
    const canvas = document.createElement('canvas'); canvas.tabIndex = 0; ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 4 / 3, 320); const g = view.ctx;
    const HALF_X = 8; // horizontal half-range in grid units
    const scale = () => view.state.w / (2 * HALF_X);
    const toPx = (p) => [view.state.w / 2 + p[0] * scale(), view.state.h / 2 - p[1] * scale()];
    const fromPx = (x, y) => [(x - view.state.w / 2) / scale(), (view.state.h / 2 - y) / scale()];

    const c = ctx.panel('Choose a shape');
    const row = document.createElement('div'); row.className = 'row'; row.style.flexWrap = 'wrap'; row.style.gap = '8px';
    Object.keys(PRESETS).forEach((name) => { const b = document.createElement('button'); b.className = 'btn btn-sm'; b.textContent = name; b.onclick = () => { st.pts = PRESETS[name].map((p) => [...p]); record(); update(); }; row.append(b); });
    c.append(row);
    ctx.toggle(c, { label: 'Snap corners to the grid', value: true, onChange: (v) => { st.snap = v; } });
    ctx.toggle(c, { label: 'Show diagonals', value: true, onChange: (v) => { st.diag = v; update(); } });
    ctx.toggle(c, { label: 'Show mid-point quadrilateral', value: false, onChange: (v) => { st.mid = v; update(); } });

    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'name', label: 'Shape', wide: true, hl: true }, { key: 'perim', label: 'Perimeter', unit: 'units' }, { key: 'area', label: 'Area', unit: 'sq units' },
      { key: 'A', label: '∠A', unit: '°' }, { key: 'B', label: '∠B', unit: '°' }, { key: 'C', label: '∠C', unit: '°' }, { key: 'D', label: '∠D', unit: '°' },
      { key: 'sum', label: 'Angle sum', unit: '°', hl: true }, { key: 'd1', label: 'Diagonal AC', unit: 'units' }, { key: 'd2', label: 'Diagonal BD', unit: 'units' },
    ]);
    const gr = ctx.graph('Area against perimeter for your shapes', { xLabel: 'perimeter (units)', yLabel: 'area (sq units)', series: [{ name: 'Largest possible area, P² / 16 (a square)', color: '--text-3', dash: [4, 5] }, { name: 'Shapes you made', color: '--series-1', type: 'scatter' }], x: [0, 36], y: [0, 81] });
    const table = ctx.table(['Side', 'Length (units)', 'Angle at its start', 'Angle (°)']);
    const bound = []; for (let p = 0; p <= 36; p += 1) bound.push([p, (p * p) / 16]);
    gr.set(0, bound);

    function record() {
      const m = measureQuad(st.pts);
      if (m.selfIntersecting || m.area < 1e-9) return;
      st.history.push([m.perimeter, m.area]); if (st.history.length > 40) st.history.shift();
      gr.set(1, st.history);
    }

    function update() {
      const m = measureQuad(st.pts), cl = classifyQuad(st.pts), [A, B, C, D] = st.pts;
      show({ name: cl.name, perim: m.perimeter, area: m.area, A: m.angles[0], B: m.angles[1], C: m.angles[2], D: m.angles[3], sum: m.angleSum, d1: m.diagonals[0], d2: m.diagonals[1] });
      table.setRows(m.sides.map((s, i) => [`${NAMES[i]}${NAMES[(i + 1) % 4]}`, s, `∠${NAMES[i]}`, m.angles[i]]), `Corners: A(${fmt(A[0], 1)}, ${fmt(A[1], 1)}), B(${fmt(B[0], 1)}, ${fmt(B[1], 1)}), C(${fmt(C[0], 1)}, ${fmt(C[1], 1)}), D(${fmt(D[0], 1)}, ${fmt(D[1], 1)}).`);
      draw(m, cl);
      const mq = midpointQuad(st.pts), mcl = classifyQuad(mq);
      ctx.observe([
        `The shape is recognised as: <strong>${cl.name}</strong>.${cl.reasons.map((r) => ` ${r}`).join('')}`,
        m.selfIntersecting ? 'The sides cross, so this is a “bow-tie”, not a quadrilateral. Drag a corner to untangle it.' : `The four angles add up to ${fmt(m.angleSum, 1)}°${Math.abs(m.angleSum - 360) < 0.01 ? ' — always 360°.' : '.'}${m.convex ? '' : ' One angle is more than 180° (a concave quadrilateral).'}`,
        m.selfIntersecting ? 'Mid-point quadrilateral is not defined for crossing sides.' : `The mid-point quadrilateral has area ${fmt(polygonArea(mq), 2)}, exactly half of ${fmt(m.area, 2)}, and is a <strong>${mcl.name.toLowerCase()}</strong>.`,
      ]);
      const s = m.sides, parts = [`<div><span class="formula">Perimeter = AB + BC + CD + DA = ${s.map((x) => fmt(x, 2)).join(' + ')} = <span class="hl">${fmt(m.perimeter, 2)}</span></span></div>`,
        `<div><span class="formula">Area (shoelace) = ½ |Σ (xᵢ yᵢ₊₁ − xᵢ₊₁ yᵢ)| = <span class="hl">${fmt(m.area, 2)}</span></span></div>`,
        `<div><span class="formula">Angle sum = ${m.angles.map((a) => fmt(a, 1)).join('° + ')}° = <span class="hl">${fmt(m.angleSum, 1)}°</span></span></div>`,
        `<div><span class="formula">Largest area for this perimeter = P² / 16 = ${fmt(m.perimeter ** 2 / 16, 2)} (this shape uses ${fmt((m.area / (m.perimeter ** 2 / 16)) * 100, 1)}% of it)</span></div>`];
      ctx.calc(`<div class="stack" style="gap:10px">${parts.join('')}</div>`);
    }

    function draw(m, cl) {
      const W = view.state.w, H = view.state.h, k = scale();
      g.clearRect(0, 0, W, H);
      g.lineWidth = 1; g.strokeStyle = cssVar('--grid-line');
      for (let x = -HALF_X; x <= HALF_X; x++) { const px = Math.round(W / 2 + x * k) + 0.5; g.beginPath(); g.moveTo(px, 0); g.lineTo(px, H); g.stroke(); }
      for (let y = -Math.floor(H / 2 / k); y <= H / 2 / k; y++) { const py = Math.round(H / 2 - y * k) + 0.5; g.beginPath(); g.moveTo(0, py); g.lineTo(W, py); g.stroke(); }
      g.strokeStyle = cssVar('--grid-axis'); g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke();
      const P = st.pts.map(toPx);
      const poly = (pts, close = true) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); };
      if (st.mid && !m.selfIntersecting) { const M = midpointQuad(st.pts).map(toPx); poly(M); g.fillStyle = 'rgba(167,139,250,.18)'; g.fill(); g.strokeStyle = cssVar('--series-2'); g.lineWidth = 2; g.setLineDash([5, 4]); g.stroke(); g.setLineDash([]); }
      poly(P); g.fillStyle = m.selfIntersecting ? 'rgba(248,113,113,.12)' : 'rgba(34,211,238,.18)'; g.fill();
      g.strokeStyle = m.selfIntersecting ? '#f87171' : cssVar('--series-1'); g.lineWidth = 3; g.lineJoin = 'round'; g.stroke();
      if (st.diag) { g.setLineDash([6, 5]); g.strokeStyle = cssVar('--series-3'); g.lineWidth = 1.6; g.beginPath(); g.moveTo(...P[0]); g.lineTo(...P[2]); g.moveTo(...P[1]); g.lineTo(...P[3]); g.stroke(); g.setLineDash([]); }
      // side labels
      g.font = `600 11px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillStyle = cssVar('--text-2');
      const cx = P.reduce((s, p) => s + p[0], 0) / 4, cy = P.reduce((s, p) => s + p[1], 0) / 4;
      P.forEach((p, i) => { const q = P[(i + 1) % 4], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, dx = mx - cx, dy = my - cy, d = Math.hypot(dx, dy) || 1; g.fillText(fmt(m.sides[i], 2), mx + (dx / d) * 16, my + (dy / d) * 16 + 4); });
      // corner handles with angle labels
      P.forEach((p, i) => {
        const dx = p[0] - cx, dy = p[1] - cy, d = Math.hypot(dx, dy) || 1;
        g.fillStyle = cssVar('--text'); g.beginPath(); g.arc(p[0], p[1], i === st.sel ? 11 : 9, 0, Math.PI * 2); g.fill();
        g.lineWidth = 3; g.strokeStyle = i === st.sel ? cssVar('--accent') : cssVar('--series-2'); g.stroke();
        g.fillStyle = cssVar('--bg'); g.font = `700 11px ${cssVar('--font-sans')}`; g.fillText(NAMES[i], p[0], p[1] + 4);
        g.fillStyle = cssVar('--series-2'); g.font = `600 11px ${cssVar('--font-sans')}`; g.fillText(`${fmt(m.angles[i], 1)}°`, p[0] + (dx / d) * 30, p[1] + (dy / d) * 30 + 4);
      });
      g.textAlign = 'left'; g.fillStyle = cssVar('--text'); g.font = `700 14px ${cssVar('--font-sans')}`; g.fillText(cl.name, 12, 22);
    }

    let dragging = -1;
    const pos = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * (view.state.w / r.width), (e.clientY - r.top) * (view.state.h / r.height)]; };
    canvas.addEventListener('pointerdown', (e) => {
      const [x, y] = pos(e); let best = -1, bd = 26;
      st.pts.forEach((p, i) => { const [px, py] = toPx(p), d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; best = i; } });
      if (best >= 0) { dragging = best; st.sel = best; canvas.setPointerCapture(e.pointerId); canvas.focus({ preventScroll: true }); update(); }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (dragging < 0) return;
      const [x, y] = pos(e); let [gx, gy] = fromPx(x, y);
      const maxY = view.state.h / 2 / scale() - 0.3; gx = Math.max(-HALF_X + 0.3, Math.min(HALF_X - 0.3, gx)); gy = Math.max(-maxY, Math.min(maxY, gy));
      if (st.snap) { gx = Math.round(gx); gy = Math.round(gy); } else { gx = Math.round(gx * 10) / 10; gy = Math.round(gy * 10) / 10; }
      st.pts[dragging] = [gx, gy]; update();
    });
    const end = () => { if (dragging >= 0) { dragging = -1; record(); } };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('keydown', (e) => {
      if (/^[1-4]$/.test(e.key)) { st.sel = +e.key - 1; update(); e.preventDefault(); return; }
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!d) return;
      e.preventDefault(); const stepSize = st.snap ? 1 : 0.5, p = st.pts[st.sel];
      st.pts[st.sel] = [Math.max(-HALF_X + 0.3, Math.min(HALF_X - 0.3, p[0] + d[0] * stepSize)), p[1] + d[1] * stepSize]; update(); clearTimeout(canvas._t); canvas._t = setTimeout(record, 400);
    });
    canvas.setAttribute('aria-label', 'Quadrilateral ABCD. Drag the corners, or press 1 to 4 to choose a corner and use the arrow keys to move it.');
    const onResize = () => { view.fit(); update(); };
    window.addEventListener('resize', onResize);
    record(); update();
    return {
      snapshot: () => { const m = measureQuad(st.pts); return { inputs: Object.fromEntries(st.pts.map((p, i) => [`${NAMES[i]} (x, y)`, `(${fmt(p[0], 1)}, ${fmt(p[1], 1)})`])), outputs: { shape: classifyQuad(st.pts).name, 'perimeter': m.perimeter, 'area': m.area, 'angle sum (°)': m.angleSum } }; },
      destroy: () => { window.removeEventListener('resize', onResize); clearTimeout(canvas._t); },
    };
  },
};
