// Trigonometry on the unit circle — sine, cosine and tangent as lengths you can see.
import { setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { trig, rightTriangle } from './maths-math.js';

const DEG = Math.PI / 180;
const SPECIAL = [0, 30, 45, 60, 90, 180, 270];

export default {
  title: 'Trigonometry on the Unit Circle',
  intro: 'A point moves round a circle of radius 1. Its height is sin θ and its distance across is cos θ. Drag the point (or use the slider) and watch the right-angled triangle, the ratios and the graphs respond. Then change the hypotenuse to see how the sides of a triangle follow from an angle.',
  objectives: [
    'Define <strong>sin θ, cos θ and tan θ</strong> as ratios of sides of a right-angled triangle.',
    'See that sin and cos always stay between −1 and 1 and that <strong>sin²θ + cos²θ = 1</strong>.',
    'Find the values at the special angles <strong>0°, 30°, 45°, 60° and 90°</strong>.',
    'Notice where the tangent <strong>is undefined</strong> and how its sign changes with the quadrant.',
  ],
  theory: `<p>In a right-angled triangle with an acute angle θ: <strong>sin θ = opposite / hypotenuse</strong>, <strong>cos θ = adjacent / hypotenuse</strong> and <strong>tan θ = opposite / adjacent = sin θ / cos θ</strong>.</p>
    <p>On the <strong>unit circle</strong> (radius 1) the hypotenuse is 1, so the point at angle θ has coordinates (cos θ, sin θ). This lets us extend the ratios to any angle, including those above 90°, where the signs depend on the quadrant.</p>
    <p>By Pythagoras, (cos θ)² + (sin θ)² = 1, so <strong>sin²θ + cos²θ = 1</strong> for every angle. When cos θ = 0 (at 90° and 270°) the tangent is undefined.</p>`,
  formulas: ['f-trig-ratios', 'f-trig-identity', 'f-pythagoras'],
  variables: {
    independent: ['Angle θ (degrees)', 'Hypotenuse h of the triangle'],
    dependent: ['sin θ, cos θ, tan θ', 'Opposite and adjacent sides', 'Quadrant and reference angle'],
    controlled: ['Angle measured anticlockwise from the positive x-axis'],
  },
  stageNote: 'Cyan = sin θ (vertical), violet = cos θ (horizontal), amber = tan θ (along the tangent line touching the circle at (1, 0)). Drag anywhere on the circle.',
  observationPrompt: 'Record sin θ and cos θ at 30°, 45° and 60°. Which angle has sin θ = cos θ?',
  explanation: `<p>As the point travels once round the circle, its height rises to 1, falls to −1 and returns: that is the sine wave you see in the graph. Its horizontal position traces the same wave shifted by 90° — the cosine.</p>
    <p>The right-angled triangle inside the circle always has hypotenuse 1, so its sides are exactly sin θ and cos θ. Pythagoras then forces sin²θ + cos²θ = 1 — you can check it in the live readouts at any angle.</p>
    <p>The tangent is the slope of the radius. As θ gets close to 90° the radius becomes vertical, the slope grows without limit and tan θ is undefined at 90°. The tangent graph shows this steep climb.</p>`,
  applications: [
    ['Measuring heights', 'Surveyors find the height of a tower or mountain from the angle of elevation and the distance, using tan θ.'],
    ['Navigation and GPS', 'Positions and bearings are calculated with sines and cosines of angles.'],
    ['Waves, sound and electricity', 'Sound, light and alternating current are described by sine waves.'],
  ],
  quiz: [
    { q: 'For which angle is sin θ = cos θ (for θ between 0° and 90°)?', options: ['30°', '45°', '60°', '90°'], answer: 1, explain: 'At 45° the triangle is isosceles, so opposite = adjacent and sin 45° = cos 45° = 0.707.' },
    { q: 'sin²θ + cos²θ equals…', options: ['0', '1', 'tan θ', '2'], answer: 1, explain: 'It is the Pythagorean identity: it equals 1 for every angle.' },
    { q: 'tan 90° is…', options: ['0', '1', 'infinite / undefined', '−1'], answer: 2, explain: 'cos 90° = 0, and dividing by zero is undefined, so tan 90° does not exist.' },
    { q: 'A 10 m ladder makes 30° with the ground. How high up the wall does it reach?', options: ['5 m', '8.66 m', '10 m', '17.3 m'], answer: 0, explain: 'Height = 10 × sin 30° = 10 × 0.5 = 5 m.' },
  ],

  mount(ctx) {
    const st = { deg: 40, h: 10 };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 10, 300); const g = view.ctx;

    const c = ctx.panel('Angle');
    const sd = ctx.slider(c, { key: 'deg', label: 'Angle θ', min: 0, max: 360, step: 1, value: st.deg, unit: '°', onChange: (v) => { st.deg = v; update(); } });
    const row = document.createElement('div'); row.className = 'row'; row.style.flexWrap = 'wrap'; row.style.gap = '6px';
    SPECIAL.forEach((a) => { const b = document.createElement('button'); b.className = 'btn btn-sm'; b.textContent = a + '°'; b.onclick = () => { st.deg = a; sd.set(a, false); update(); }; row.append(b); });
    c.append(row);
    const t = ctx.panel('Triangle size');
    ctx.slider(t, { key: 'h', label: 'Hypotenuse h (e.g. a ladder)', min: 1, max: 30, step: 0.5, value: st.h, unit: 'units', onChange: (v) => { st.h = v; update(); }, hint: 'The unit circle has h = 1. Larger triangles at the same angle have the same ratios.' });

    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'sin', label: 'sin θ', unit: '', digits: 4, hl: true }, { key: 'cos', label: 'cos θ', unit: '', digits: 4, hl: true },
      { key: 'tan', label: 'tan θ', unit: '', digits: 4, hl: true }, { key: 'id', label: 'sin²θ + cos²θ', unit: '', digits: 4 },
      { key: 'quad', label: 'Quadrant', unit: '' }, { key: 'ref', label: 'Reference angle', unit: '°' },
      { key: 'opp', label: 'Opposite side', unit: 'units' }, { key: 'adj', label: 'Adjacent side', unit: 'units' },
    ]);
    const gw = ctx.graph('Sine and cosine waves', { xLabel: 'angle θ (°)', yLabel: 'value', series: [{ name: 'sin θ', color: '--series-1' }, { name: 'cos θ', color: '--series-2' }], x: [0, 360], y: [-1.2, 1.2] });
    const gt = ctx.graph('Tangent from 0° to 85°', { xLabel: 'angle θ (°)', yLabel: 'tan θ', series: [{ name: 'tan θ', color: '--series-3' }], x: [0, 90], y: [0, 12] });
    const table = ctx.table(['θ', 'sin θ', 'cos θ', 'tan θ']);
    const sinP = [], cosP = [], tanP = [];
    for (let a = 0; a <= 360; a += 2) { const r = trig(a); sinP.push([a, r.sin]); cosP.push([a, r.cos]); }
    for (let a = 0; a <= 85; a += 1) tanP.push([a, Math.min(12, trig(a).tan)]);
    gw.set(0, sinP); gw.set(1, cosP); gt.set(0, tanP);
    table.setRows([0, 30, 45, 60, 90, 120, 135, 150, 180, 270, 360].map((a) => { const r = trig(a); return [a, r.sin, r.cos, r.tan == null ? 'undefined' : r.tan]; }), 'Standard angles. Compare them with the live readouts as you move the point.');

    function update() {
      const r = trig(st.deg), rt = rightTriangle(st.h, st.deg);
      show({ sin: r.sin, cos: r.cos, tan: r.tan == null ? 'undefined' : r.tan, id: r.sin ** 2 + r.cos ** 2, quad: r.quadrant === 0 ? 'on an axis' : `${r.quadrant}`, ref: r.reference, opp: rt.opposite, adj: rt.adjacent });
      gw.setMarker(st.deg, r.sin);
      if (r.normalised <= 85) gt.setMarker(r.normalised, Math.min(12, r.tan)); else gt.marker = null;
      draw(r);
      ctx.observe([
        `θ = ${fmt(st.deg, 0)}°: sin θ = ${fmt(r.sin, 3)}, cos θ = ${fmt(r.cos, 3)}${r.tan == null ? ', tan θ is <strong>undefined</strong> (cos θ = 0)' : `, tan θ = ${fmt(r.tan, 3)}`}.`,
        r.quadrant ? `The point is in quadrant ${r.quadrant}: sin is ${r.sin >= 0 ? 'positive' : 'negative'} and cos is ${r.cos >= 0 ? 'positive' : 'negative'}.` : 'The point is on an axis, so one of sin and cos is 0 and the other is 1 or −1.',
        `(sin θ)² + (cos θ)² = ${fmt(r.sin ** 2 + r.cos ** 2, 4)} — always 1, because the point stays on a circle of radius 1.`,
      ]);
      ctx.calc(`<div class="stack" style="gap:10px">
        <div><span class="formula">opposite = h × sin θ = ${fmt(st.h, 1)} × ${fmt(r.sin, 4)} = <span class="hl">${fmt(rt.opposite, 3)}</span></span></div>
        <div><span class="formula">adjacent = h × cos θ = ${fmt(st.h, 1)} × ${fmt(r.cos, 4)} = <span class="hl">${fmt(rt.adjacent, 3)}</span></span></div>
        <div><span class="formula">check: opposite² + adjacent² = ${fmt(rt.opposite ** 2 + rt.adjacent ** 2, 3)} = h² = ${fmt(st.h ** 2, 3)}</span></div>
        <div><span class="formula">${r.tan == null ? 'tan θ = sin θ / cos θ = sin θ / 0 → undefined' : `tan θ = sin θ / cos θ = ${fmt(r.sin, 4)} / ${fmt(r.cos, 4)} = <span class="hl">${fmt(r.tan, 4)}</span>`}</span></div></div>`);
    }

    let geo = null;
    function draw(r) {
      const W = view.state.w, H = view.state.h, R = Math.min(H * 0.38, W * 0.27), cx = W * 0.4, cy = H / 2;
      geo = { cx, cy, R };
      g.clearRect(0, 0, W, H);
      g.strokeStyle = cssVar('--grid-axis'); g.lineWidth = 1.2; g.beginPath(); g.moveTo(10, cy); g.lineTo(W - 10, cy); g.moveTo(cx, 10); g.lineTo(cx, H - 10); g.stroke();
      g.strokeStyle = cssVar('--border-strong'); g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
      g.fillStyle = cssVar('--text-3'); g.font = `11px ${cssVar('--font-sans')}`; g.textAlign = 'center';
      [[1, 0, '0°'], [0, 1, '90°'], [-1, 0, '180°'], [0, -1, '270°']].forEach(([x, y, t]) => g.fillText(t, cx + x * (R + 20), cy - y * (R + 12) + 4));
      const a = st.deg * DEG, px = cx + Math.cos(a) * R, py = cy - Math.sin(a) * R;
      // angle arc
      g.strokeStyle = cssVar('--text-2'); g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R * 0.22, 0, -a, true); g.stroke();
      g.fillStyle = cssVar('--text-2'); g.font = `600 12px ${cssVar('--font-sans')}`; g.fillText(`θ = ${fmt(st.deg, 0)}°`, cx + Math.cos(a / 2) * R * 0.42, cy - Math.sin(a / 2) * R * 0.42 + 4);
      // tangent line at (1,0) and tan segment
      if (r.tan != null && Math.abs(r.tan) * R < H * 0.46) {
        const ty = cy - r.tan * R; g.strokeStyle = cssVar('--series-3'); g.lineWidth = 2.5; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(cx + R, cy); g.lineTo(cx + R, ty); g.stroke();
        g.lineWidth = 1; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + R, ty); g.stroke(); g.setLineDash([]);
              }
      // sin (vertical) and cos (horizontal)
      g.lineWidth = 4; g.lineCap = 'round';
      g.strokeStyle = cssVar('--series-1'); g.beginPath(); g.moveTo(px, cy); g.lineTo(px, py); g.stroke();
      g.strokeStyle = cssVar('--series-2'); g.beginPath(); g.moveTo(cx, cy); g.lineTo(px, cy); g.stroke();
      // radius (hypotenuse)
      g.strokeStyle = cssVar('--text'); g.lineWidth = 2.5; g.beginPath(); g.moveTo(cx, cy); g.lineTo(px, py); g.stroke();
      g.font = `700 12px ${cssVar('--font-sans')}`; g.textAlign = 'left';
      [['sin', r.sin, '--series-1'], ['cos', r.cos, '--series-2'], ['tan', r.tan, '--series-3']].forEach(([n, v, col], k) => { g.fillStyle = cssVar(col); g.fillText(`${n} θ = ${v == null ? 'undefined' : fmt(v, 3)}`, 14, 22 + k * 18); });
      g.fillStyle = cssVar('--text'); g.beginPath(); g.arc(px, py, 9, 0, Math.PI * 2); g.fill(); g.strokeStyle = cssVar('--accent'); g.lineWidth = 3; g.stroke();
      // sine wave tracer on the right
      const wx = cx + R + 50, ww = W - wx - 16, amp = R * 0.9;
      if (ww > 90) {
        g.strokeStyle = cssVar('--grid-line'); g.lineWidth = 1; g.beginPath(); g.moveTo(wx, cy); g.lineTo(wx + ww, cy); g.stroke();
        g.strokeStyle = cssVar('--series-1'); g.lineWidth = 2.2; g.beginPath(); for (let d = 0; d <= 360; d += 3) { const X = wx + (d / 360) * ww, Y = cy - Math.sin(d * DEG) * amp; d ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke();
        g.strokeStyle = cssVar('--text-3'); g.setLineDash([3, 4]); g.beginPath(); g.moveTo(px, py); g.lineTo(wx + (st.deg / 360) * ww, py); g.stroke(); g.setLineDash([]);
        g.fillStyle = cssVar('--series-1'); g.beginPath(); g.arc(wx + (st.deg / 360) * ww, py, 5, 0, Math.PI * 2); g.fill();
        g.fillStyle = cssVar('--text-3'); g.font = `11px ${cssVar('--font-sans')}`; g.textAlign = 'left'; g.fillText('sin θ against θ (0°–360°)', wx, cy - amp - 8);
      }
    }
    let dragging = false;
    const aim = (e) => {
      const rc = canvas.getBoundingClientRect(), x = (e.clientX - rc.left) * (view.state.w / rc.width) - geo.cx, y = geo.cy - (e.clientY - rc.top) * (view.state.h / rc.height);
      let d = Math.round(((Math.atan2(y, x) / DEG) + 360) % 360); st.deg = d; sd.set(d, false); update();
    };
    canvas.addEventListener('pointerdown', (e) => { dragging = true; canvas.setPointerCapture(e.pointerId); aim(e); });
    canvas.addEventListener('pointermove', (e) => dragging && aim(e));
    canvas.addEventListener('pointerup', () => { dragging = false; });
    canvas.setAttribute('aria-label', 'Unit circle. Drag the point round the circle, or use the angle slider.');
    const onResize = () => { view.fit(); update(); };
    window.addEventListener('resize', onResize);
    update();
    return {
      snapshot: () => { const r = trig(st.deg); return { inputs: { 'θ (°)': st.deg, 'hypotenuse h': st.h }, outputs: { 'sin θ': r.sin, 'cos θ': r.cos, 'tan θ': r.tan ?? 'undefined', 'opposite': rightTriangle(st.h, st.deg).opposite, 'adjacent': rightTriangle(st.h, st.deg).adjacent } }; },
      destroy: () => window.removeEventListener('resize', onResize),
    };
  },
};
