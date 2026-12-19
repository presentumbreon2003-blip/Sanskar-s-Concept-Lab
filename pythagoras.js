// Pythagoras Explorer — squares on the sides of a triangle.
import { setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { hypotenuse, missingLeg, classifyTriangle, pythagoreanTriples } from './maths-math.js';

const KIND = { right: 'Right-angled', acute: 'Acute (all angles under 90°)', obtuse: 'Obtuse (one angle over 90°)', invalid: 'Not a triangle' };

export default {
  title: 'Pythagoras Explorer',
  level: 9,
  intro: 'Draw a square on each side of a triangle and compare the areas. In a right-angled triangle the two small squares always add up exactly to the big one. Find a hypotenuse, find a missing side, or test whether any three lengths make a right angle.',
  objectives: [
    'See that <strong>a² + b² = c²</strong> by comparing the areas of the squares on the sides.',
    'Use the theorem to <strong>find the hypotenuse or a missing leg</strong>.',
    'Use the <strong>converse</strong> to test whether a triangle is right-angled, acute or obtuse.',
    'Recognise <strong>Pythagorean triples</strong> such as 3-4-5 and 5-12-13.',
  ],
  theory: `<p>In a right-angled triangle the longest side, opposite the right angle, is the <strong>hypotenuse</strong> c. Pythagoras’ theorem says that <strong>a² + b² = c²</strong>, where a and b are the other two sides. The squares drawn on the sides show it: the area of the big square is exactly the sum of the areas of the two smaller ones.</p>
    <p>To find a missing side, rearrange: c = √(a² + b²) or a = √(c² − b²).</p>
    <p>The <strong>converse</strong> also holds. For any triangle with longest side c: if a² + b² = c² it is right-angled; if a² + b² &gt; c² all angles are acute; if a² + b² &lt; c² the biggest angle is obtuse. A set of three whole numbers with a² + b² = c² is a <strong>Pythagorean triple</strong>.</p>
    <p>This explorer compares the areas of the squares rather than animating a cut-and-rearrange proof. Lengths are in arbitrary units, and decimals are treated as exact.</p>`,
  formulas: ['f-pythagoras'],
  variables: { independent: ['Length of the sides'], dependent: ['Areas of the squares', 'Length of the hypotenuse or missing leg', 'Type of triangle'], controlled: ['Right angle (in the first two modes)'] },
  stageNote: 'A square is drawn outward on each side of the triangle and its area is written inside. Blue and violet squares are on the two shorter sides and the green square is on the longest side. The labels always go by size: a is the shortest side, b the middle one and c the longest, so a and b can swap places when you move the sliders.',
  observationPrompt: 'Try the legs 3 and 4, then 5 and 12. What do you notice about the hypotenuse? Then test 5, 6, 7: is the sum of the two smaller squares larger or smaller than the big one?',
  explanation: `<p>Each square’s area is the side length multiplied by itself. In a right-angled triangle the pieces fit exactly: a² + b² = c². Making the angle between the two short sides smaller than 90° makes the third side shorter, so c² is less than a² + b² (acute); making it bigger makes c² larger (obtuse).</p>
    <p>The numbers 3, 4, 5 make a right angle, which is why builders in many cultures used a rope with 12 equally spaced knots, in a 3-4-5 triangle, to mark out a square corner.</p>`,
  applications: [
    ['Building and carpentry', 'Checking that a corner is square: the diagonal of a 3 m by 4 m rectangle must be 5 m.'],
    ['Navigation and maps', 'The straight-line distance between two points is found from the east–west and north–south distances.'],
    ['Screens and ladders', 'A 6 m ladder against a wall with its foot 2 m away reaches √(36 − 4) = 5.66 m up the wall.'],
  ],
  quiz: [
    { q: 'The legs of a right-angled triangle are 6 and 8. The hypotenuse is…', options: ['10', '12', '14', '48'], answer: 0, explain: 'c² = 36 + 64 = 100, so c = 10.' },
    { q: 'A ladder 13 m long has its foot 5 m from a wall. How high does it reach?', options: ['8 m', '12 m', '18 m', '144 m'], answer: 1, explain: 'a² = 13² − 5² = 169 − 25 = 144, so a = 12 m.' },
    { q: 'Triangle with sides 4, 5 and 6 is…', options: ['right-angled', 'acute', 'obtuse', 'not possible'], answer: 1, explain: '4² + 5² = 41, which is larger than 6² = 36, so the triangle is acute.' },
    { q: 'Which of these is a Pythagorean triple?', options: ['2, 3, 4', '5, 12, 13', '4, 5, 6', '6, 7, 8'], answer: 1, explain: '5² + 12² = 25 + 144 = 169 = 13².' },
  ],

  mount(ctx) {
    const st = { mode: 'legs', a: 3, b: 4, c: 5, la: 3, x: 5, y: 12, z: 13 };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 9, 260); const g2 = view.ctx;
    const cm = ctx.panel('What do you want to do?');
    ctx.segmented(cm, { label: 'Mode', options: [['legs', 'Find the hypotenuse'], ['leg', 'Find a missing leg'], ['test', 'Test a triangle']], value: st.mode, onChange: (k) => { st.mode = k; update(); } });
    const p1 = ctx.panel('The two legs');
    ctx.slider(p1, { key: 'a', label: 'Leg a', min: 0.5, max: 15, step: 0.1, value: st.a, unit: '', digits: 1, onChange: (v) => { st.a = v; update(); } });
    ctx.slider(p1, { key: 'b', label: 'Leg b', min: 0.5, max: 15, step: 0.1, value: st.b, unit: '', digits: 1, onChange: (v) => { st.b = v; update(); } });
    const p2 = ctx.panel('Hypotenuse and one leg');
    ctx.slider(p2, { key: 'c', label: 'Hypotenuse c', min: 1, max: 25, step: 0.1, value: st.c, unit: '', digits: 1, onChange: (v) => { st.c = v; update(); } });
    ctx.slider(p2, { key: 'la', label: 'Known leg a', min: 0.5, max: 24, step: 0.1, value: st.la, unit: '', digits: 1, onChange: (v) => { st.la = v; update(); } });
    const p3 = ctx.panel('Three side lengths');
    ctx.slider(p3, { key: 'x', label: 'Side 1', min: 1, max: 20, step: 0.1, value: st.x, unit: '', digits: 1, onChange: (v) => { st.x = v; update(); } });
    ctx.slider(p3, { key: 'y', label: 'Side 2', min: 1, max: 20, step: 0.1, value: st.y, unit: '', digits: 1, onChange: (v) => { st.y = v; update(); } });
    ctx.slider(p3, { key: 'z', label: 'Side 3', min: 1, max: 20, step: 0.1, value: st.z, unit: '', digits: 1, onChange: (v) => { st.z = v; update(); } });
    const show = ctx.readouts(ctx.panel('Live measurements'), [{ key: 's1', label: 'Area of the small square 1', unit: '', digits: 2 }, { key: 's2', label: 'Area of the small square 2', unit: '', digits: 2 }, { key: 'sum', label: 'Sum of the two small areas', unit: '', digits: 2, hl: true }, { key: 'big', label: 'Area of the big square', unit: '', digits: 2, hl: true }, { key: 'diff', label: 'Difference (sum − big)', unit: '', digits: 3 }, { key: 'side', label: 'Missing or longest side', unit: '', digits: 3, hl: true }, { key: 'kind', label: 'Type of triangle', unit: '' }]);
    const gt = ctx.graph('Hypotenuse c against leg a, for the current leg b', { xLabel: 'leg a', yLabel: 'hypotenuse c', series: [{ name: 'c = √(a² + b²)', color: '--series-1' }, { name: 'a + b (for comparison)', color: '--series-2' }], includeZero: true });
    const table = ctx.table(['a', 'b', 'c', 'Kind']);
    const trip = pythagoreanTriples(50);
    table.setRows(trip.map((q) => [q.a, q.b, q.c, q.primitive ? 'primitive' : 'multiple of a smaller triple']), 'Whole-number triples with c up to 50. A "primitive" triple has no common factor.');
    let tri = null; // current triangle sides [a,b,c] (sorted) or null

    function sides() {
      if (st.mode === 'legs') return [st.a, st.b, hypotenuse(st.a, st.b)];
      if (st.mode === 'leg') { const m = missingLeg(st.c, st.la); return m === null ? null : [st.la, m, st.c]; }
      return [st.x, st.y, st.z];
    }
    function update() {
      p1.hidden = st.mode !== 'legs'; p2.hidden = st.mode !== 'leg'; p3.hidden = st.mode !== 'test';
      const s = sides();
      const pts = []; for (let a = 0.5; a <= 15; a += 0.5) pts.push([a, hypotenuse(a, st.b)]); const pts2 = pts.map(([a]) => [a, a + st.b]); gt.set(0, pts); gt.set(1, pts2); gt.setMarker(st.a, hypotenuse(st.a, st.b));
      if (!s) {
        tri = null; show({ s1: NaN, s2: NaN, sum: NaN, big: NaN, diff: NaN, side: NaN, kind: 'Not possible' });
        ctx.observe([`A leg of ${fmt(st.la, 1)} is not shorter than a hypotenuse of ${fmt(st.c, 1)}. The hypotenuse is always the longest side, so make c bigger than a.`]); ctx.calc('<p class="muted">Choose a hypotenuse longer than the leg.</p>'); draw(); return;
      }
      const cl = classifyTriangle(...s); tri = cl.kind === 'invalid' ? null : cl;
      if (cl.kind === 'invalid') { show({ s1: NaN, s2: NaN, sum: NaN, big: NaN, diff: NaN, side: NaN, kind: KIND.invalid }); ctx.observe([`Sides ${fmt(s[0], 1)}, ${fmt(s[1], 1)} and ${fmt(s[2], 1)} cannot make a triangle: the two shorter sides must add up to more than the longest side.`]); ctx.calc('<p class="muted">The two shorter sides must be longer than the longest side together (triangle inequality).</p>'); draw(); return; }
      const { a, b, c } = cl, A = a * a, B = b * b, C = c * c;
      show({ s1: A, s2: B, sum: A + B, big: C, diff: A + B - C, side: st.mode === 'test' ? c : st.mode === 'legs' ? c : s[1], kind: KIND[cl.kind] });
      ctx.observe([st.mode === 'test' ? `The longest side is ${fmt(c, 2)}. The squares on the two shorter sides add up to ${fmt(A + B, 2)} and the square on the longest side is ${fmt(C, 2)}.` : `The squares on the two legs have areas ${fmt(A, 2)} and ${fmt(B, 2)}, adding up to ${fmt(A + B, 2)}, exactly the area ${fmt(C, 2)} of the square on the hypotenuse.`, `So the triangle is ${cl.kind === 'right' ? 'right-angled: a² + b² = c²' : cl.kind === 'acute' ? 'acute: a² + b² is larger than c²' : 'obtuse: a² + b² is smaller than c²'}.`, Number.isInteger(+a.toFixed(6)) && Number.isInteger(+b.toFixed(6)) && Number.isInteger(+c.toFixed(6)) && cl.kind === 'right' ? 'All three sides are whole numbers: this is a Pythagorean triple.' : 'Try to find lengths where all three sides are whole numbers.']);
      ctx.calc(st.mode === 'legs' ? `<div class="stack" style="gap:10px"><div><span class="formula">c² = a² + b² = ${fmt(st.a, 1)}² + ${fmt(st.b, 1)}² = ${fmt(st.a ** 2, 2)} + ${fmt(st.b ** 2, 2)} = ${fmt(C, 2)}</span></div><div><span class="formula">c = √${fmt(C, 2)} = <span class="hl">${fmt(c, 3)}</span></span></div></div>`
        : st.mode === 'leg' ? `<div class="stack" style="gap:10px"><div><span class="formula">b² = c² − a² = ${fmt(st.c, 1)}² − ${fmt(st.la, 1)}² = ${fmt(st.c ** 2, 2)} − ${fmt(st.la ** 2, 2)} = ${fmt(s[1] ** 2, 2)}</span></div><div><span class="formula">b = √${fmt(s[1] ** 2, 2)} = <span class="hl">${fmt(s[1], 3)}</span></span></div></div>`
        : `<div class="stack" style="gap:10px"><div><span class="formula">Shorter sides: ${fmt(a, 2)}² + ${fmt(b, 2)}² = ${fmt(A, 2)} + ${fmt(B, 2)} = ${fmt(A + B, 2)}</span></div><div><span class="formula">Longest side: ${fmt(c, 2)}² = ${fmt(C, 2)}</span></div><div><span class="formula">${fmt(A + B, 2)} ${Math.abs(A + B - C) < 1e-9 * C ? '=' : A + B > C ? '&gt;' : '&lt;'} ${fmt(C, 2)} → <span class="hl">${KIND[cl.kind]}</span></span></div></div>`);
      draw();
    }
    // triangle vertices from sorted sides (a ≤ b ≤ c): longest side along the x-axis, y up
    function vertices(t) { const { a, b, c } = t, x = (c * c + b * b - a * a) / (2 * c), h = Math.sqrt(Math.max(0, b * b - x * x)); return [[0, 0], [c, 0], [x, h]]; }
    function square(P, Q, T) { const dx = Q[0] - P[0], dy = Q[1] - P[1]; let nx = -dy, ny = dx; if (nx * (T[0] - P[0]) + ny * (T[1] - P[1]) > 0) { nx = -nx; ny = -ny; } return [P, Q, [Q[0] + nx, Q[1] + ny], [P[0] + nx, P[1] + ny]]; }
    function draw() {
      const W = view.state.w, H = view.state.h; g2.clearRect(0, 0, W, H);
      if (!tri) { g2.fillStyle = cssVar('--text-3'); g2.font = `13px ${cssVar('--font-sans')}`; g2.textAlign = 'center'; g2.fillText('These lengths do not make a triangle.', W / 2, H / 2); return; }
      const [P0, P1, P2] = vertices(tri), sq = [square(P0, P2, P1), square(P2, P1, P0), square(P0, P1, P2)]; // on side b (P0-P2), side a (P2-P1), side c (P0-P1)
      const lens = [tri.b, tri.a, tri.c], cols = ['rgba(167,139,250,.55)', 'rgba(96,165,250,.55)', 'rgba(52,211,153,.55)'];
      const all = [...sq.flat(), P0, P1, P2], xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
      const k = Math.min((W - 30) / (maxx - minx), (H - 30) / (maxy - miny)), ox = (W - k * (maxx - minx)) / 2 - k * minx, oy = (H + k * (maxy - miny)) / 2 + k * miny;
      const X = (p) => ox + k * p[0], Y = (p) => oy - k * p[1];
      sq.forEach((q, i) => { g2.fillStyle = cols[i]; g2.strokeStyle = cssVar('--border-strong'); g2.lineWidth = 1.5; g2.beginPath(); q.forEach((p, j) => (j ? g2.lineTo(X(p), Y(p)) : g2.moveTo(X(p), Y(p)))); g2.closePath(); g2.fill(); g2.stroke();
        const cx = q.reduce((s, p) => s + p[0], 0) / 4, cy = q.reduce((s, p) => s + p[1], 0) / 4; g2.fillStyle = cssVar('--text'); g2.font = `700 ${Math.max(10, Math.min(15, k * lens[i] * 0.22))}px ${cssVar('--font-sans')}`; g2.textAlign = 'center'; g2.fillText(`${['b', 'a', 'c'][i]}² = ${fmt(lens[i] ** 2, 2)}`, X([cx, cy]), Y([cx, cy]) + 4); });
      g2.fillStyle = 'rgba(251,191,36,.35)'; g2.strokeStyle = cssVar('--text'); g2.lineWidth = 2; g2.beginPath(); [P0, P1, P2].forEach((p, j) => (j ? g2.lineTo(X(p), Y(p)) : g2.moveTo(X(p), Y(p)))); g2.closePath(); g2.fill(); g2.stroke();
      if (tri.kind === 'right') { const v = P2, u1 = [P0[0] - v[0], P0[1] - v[1]], u2 = [P1[0] - v[0], P1[1] - v[1]], l1 = Math.hypot(...u1), l2 = Math.hypot(...u2), s = Math.min(l1, l2) * 0.18; const p1 = [v[0] + u1[0] / l1 * s, v[1] + u1[1] / l1 * s], p2 = [v[0] + u2[0] / l2 * s, v[1] + u2[1] / l2 * s], p3 = [p1[0] + u2[0] / l2 * s, p1[1] + u2[1] / l2 * s]; g2.strokeStyle = cssVar('--text'); g2.lineWidth = 1.5; g2.beginPath(); g2.moveTo(X(p1), Y(p1)); g2.lineTo(X(p3), Y(p3)); g2.lineTo(X(p2), Y(p2)); g2.stroke(); }
    }
    canvas.setAttribute('aria-label', 'A triangle with a square drawn on each side, with the area of each square written inside.');
    const onResize = () => { view.fit(); draw(); }; window.addEventListener('resize', onResize);
    update();
    return { snapshot: () => { const s = sides(); const cl = s ? classifyTriangle(...s) : null; return { inputs: { mode: st.mode, sides: s ? s.map((v) => +v.toFixed(3)).join(' / ') : 'none' }, outputs: { 'triangle': cl ? KIND[cl.kind] : 'not possible', 'a² + b²': cl && cl.kind !== 'invalid' ? cl.a ** 2 + cl.b ** 2 : '', 'c²': cl && cl.kind !== 'invalid' ? cl.c ** 2 : '' } }; }, destroy: () => { window.removeEventListener('resize', onResize); } };
  },
};
