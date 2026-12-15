// Circular Motion — a ball on a string; centripetal acceleration and force, with a "cut the string" test of Newton's first law.
import { createLoop, setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { centripetalAcc, centripetalForce, circPeriod } from './physics-math.js';

export default {
  title: 'Circular Motion',
  level: 9,
  intro: 'A ball whirls on a string at constant speed. Its speed stays the same but its direction keeps changing, so it is accelerating — towards the centre. Change the radius, speed and mass, see the centripetal acceleration and force, then release the string and watch the ball fly off in a straight line.',
  objectives: [
    'Explain why an object in <strong>uniform circular motion</strong> accelerates even though its speed is constant.',
    'Calculate <strong>period, frequency and angular speed</strong> (ω = v/r).',
    'Use <strong>a = v²/r</strong> and <strong>F = mv²/r</strong> for the centripetal acceleration and force.',
    'Explain, using Newton’s first law, why the ball moves along the <strong>tangent</strong> when the string is cut.',
  ],
  theory: `<p>In uniform circular motion the <strong>speed is constant</strong>, but the <strong>velocity changes</strong> because its direction keeps turning. A changing velocity means an acceleration, and it points <strong>towards the centre</strong> of the circle: the centripetal acceleration a = v²/r.</p>
    <p>By Newton’s second law, a net force of F = ma = mv²/r must also point towards the centre. This <strong>centripetal force</strong> is not a new kind of force; here it is the tension in the string. For a car on a bend it is friction; for a planet it is gravity.</p>
    <p>The time for one turn is the period T = 2πr/v, the frequency is f = 1/T, and the angular speed is ω = v/r = 2π/T. If the centripetal force disappears, the object continues in a straight line along the tangent (Newton’s first law).</p>`,
  formulas: ['f-centripetal', 'f-newton2'],
  variables: { independent: ['Radius r', 'Speed v', 'Mass m'], dependent: ['Centripetal acceleration', 'Centripetal force', 'Period and angular speed'], controlled: ['Constant speed', 'Horizontal circle with no friction', 'Gravity ignored'] },
  stageNote: 'Green arrow: velocity (tangent). Red arrow: acceleration and force (towards the centre). Use “Release the string” to cut it.',
  observationPrompt: 'Double the speed. By what factor does the force change? Then double the radius at the same speed. What happens?',
  explanation: `<p>Because a = v²/r, doubling the speed makes the centripetal acceleration and force four times larger, while doubling the radius at the same speed halves them. The graph of a against v is therefore a parabola, and tighter circles (smaller r) need a greater force.</p>
    <p>When the string is released, there is no force on the ball, so it moves in a straight line at constant speed along the tangent at the point of release — not outwards. There is no “outward force” acting on the ball; the feeling of being pushed outwards in a turning car is the body trying to continue in a straight line.</p>`,
  applications: [
    ['Cars on bends and roller coasters', 'Friction or the track supplies the centripetal force; faster speeds or sharper bends need more.'],
    ['Washing machine spin cycle', 'The drum holes cannot supply a force, so the water leaves along tangents while the clothes are held back.'],
    ['Satellites and planets', 'Gravity provides the centripetal force that keeps them moving in circles or ellipses.'],
  ],
  quiz: [
    { q: 'In uniform circular motion the acceleration is directed…', options: ['along the velocity', 'towards the centre', 'away from the centre', 'it is zero'], answer: 1, explain: 'The velocity turns towards the centre, so the acceleration points inwards.' },
    { q: 'The speed of a ball on a string is doubled (same radius). The tension must become…', options: ['2 times', '4 times', 'half', 'unchanged'], answer: 1, explain: 'F = mv²/r is proportional to v², so doubling v gives 4 times the force.' },
    { q: 'The string is cut when the ball is at the top of the circle. It moves…', options: ['outward from the centre', 'in a straight line along the tangent', 'in a smaller circle', 'straight down only'], answer: 1, explain: 'With no force it keeps its velocity: a straight line along the tangent.' },
    { q: 'A ball moves at 6 m/s on a circle of radius 3 m. Its centripetal acceleration is…', options: ['2 m/s²', '6 m/s²', '12 m/s²', '36 m/s²'], answer: 2, explain: 'a = v²/r = 36 / 3 = 12 m/s².' },
  ],

  mount(ctx) {
    const st = { r: 2, v: 5, m: 1, th: 0, released: false, bx: 0, by: 0, trail: [] };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 10, 300); const g = view.ctx;
    const c = ctx.panel('Ball on a string');
    ctx.slider(c, { key: 'r', label: 'Radius r', min: 0.5, max: 4, step: 0.1, value: st.r, unit: 'm', onChange: (v) => { st.r = v; fresh(); } });
    ctx.slider(c, { key: 'v', label: 'Speed v', min: 0.5, max: 10, step: 0.1, value: st.v, unit: 'm/s', onChange: (v) => { st.v = v; fresh(); } });
    ctx.slider(c, { key: 'm', label: 'Mass m', min: 0.1, max: 5, step: 0.1, value: st.m, unit: 'kg', onChange: (v) => { st.m = v; update(); } });
    const rel = document.createElement('button'); rel.className = 'btn'; rel.textContent = 'Release the string'; rel.onclick = () => { if (!st.released) { st.released = true; st.bx = st.r * Math.cos(st.th); st.by = st.r * Math.sin(st.th); } update(); loop.play(); }; c.append(rel);
    const tr = ctx.transport({ onPlay: () => loop.play(), onPause: () => loop.pause(), onReset: () => fresh(), showClock: false, extra: '' });
    const loop = createLoop({ dt: 1 / 60, onState: (p) => tr.setPlaying(p), step: (dt) => {
      if (!st.released) st.th += (st.v / st.r) * dt; else { const tx = -Math.sin(st.th), ty = Math.cos(st.th); st.bx += tx * st.v * dt; st.by += ty * st.v * dt; if (Math.hypot(st.bx, st.by) > 4.4 * Math.max(1, st.r / 2)) return false; }
      st.trail.push([st.released ? st.bx : st.r * Math.cos(st.th), st.released ? st.by : st.r * Math.sin(st.th)]); if (st.trail.length > 90) st.trail.shift();
    }, render: () => update() });
    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'ac', label: 'Centripetal acceleration', unit: 'm/s²', digits: 2, hl: true }, { key: 'fc', label: 'Centripetal force', unit: 'N', digits: 2, hl: true },
      { key: 'T', label: 'Period', unit: 's', digits: 3 }, { key: 'f', label: 'Frequency', unit: 'Hz', digits: 3 }, { key: 'w', label: 'Angular speed ω', unit: 'rad/s', digits: 2 }, { key: 'st', label: 'String', unit: '', wide: true },
    ]);
    const ga = ctx.graph('Centripetal acceleration against speed', { xLabel: 'speed v (m/s)', yLabel: 'a (m/s²)', series: [{ name: 'r = 1 m', color: '--series-3' }, { name: 'r = 2 m', color: '--series-1' }, { name: 'r = 4 m', color: '--series-2' }], x: [0, 10], includeZero: true });
    const gx = ctx.graph('x and y position over one revolution', { xLabel: 'time (s)', yLabel: 'position (m)', series: [{ name: 'x = r cos ωt', color: '--series-1' }, { name: 'y = r sin ωt', color: '--series-2' }] });
    const table = ctx.table(['Speed (m/s)', 'a (m/s²)', 'F (N)']);

    function fresh() { loop.pause(); st.th = 0; st.released = false; st.trail = []; update(); }
    function update() {
      const ac = centripetalAcc(st.v, st.r), fc = centripetalForce(st.m, st.v, st.r), T = circPeriod(st.v, st.r);
      show({ ac: st.released ? 0 : ac, fc: st.released ? 0 : fc, T, f: 1 / T, w: st.v / st.r, st: st.released ? 'Cut — no force, straight-line motion' : `Tension ${fmt(fc, 2)} N` });
      [1, 2, 4].forEach((rr, i) => { const a = []; for (let v = 0; v <= 10.001; v += 0.5) a.push([v, centripetalAcc(v, rr)]); ga.set(i, a); }); ga.setMarker(st.v, ac);
      const x = [], y = []; for (let i = 0; i <= 60; i++) { const t = (T * i) / 60; x.push([t, st.r * Math.cos((2 * Math.PI * t) / T)]); y.push([t, st.r * Math.sin((2 * Math.PI * t) / T)]); } gx.set(0, x); gx.set(1, y);
      table.setRows([2, 4, 6, 8, 10].map((v) => [v, centripetalAcc(v, st.r), centripetalForce(st.m, v, st.r)]), `r = ${fmt(st.r, 1)} m, m = ${fmt(st.m, 1)} kg.`);
      ctx.observe([`At ${fmt(st.v, 1)} m/s on a radius of ${fmt(st.r, 1)} m, the ball completes a revolution in ${fmt(T, 2)} s (${fmt(60 / T, 0)} turns per minute).`,
        st.released ? 'The string is cut: the ball moves along the tangent at constant speed because no force acts on it.' : `The centripetal acceleration is ${fmt(ac, 2)} m/s² towards the centre, which needs a string tension of ${fmt(fc, 2)} N.`,
        'The speed is constant, but the velocity keeps changing direction — that is why there is an acceleration.']);
      ctx.calc(`<div class="stack" style="gap:10px"><div><span class="formula">a = v²/r = ${fmt(st.v, 1)}² / ${fmt(st.r, 1)} = <span class="hl">${fmt(ac, 2)} m/s²</span></span></div><div><span class="formula">F = m·a = ${fmt(st.m, 1)} × ${fmt(ac, 2)} = <span class="hl">${fmt(fc, 2)} N</span></span></div><div><span class="formula">T = 2πr/v = ${fmt(T, 3)} s &nbsp; ω = v/r = ${fmt(st.v / st.r, 2)} rad/s</span></div></div>`);
      draw();
    }
    function draw() {
      const W = view.state.w, H = view.state.h, cx = W / 2, cy = H / 2, sc = Math.min(W, H) / 2 / (Math.max(4.4, st.r * 1.25)); g.clearRect(0, 0, W, H);
      g.strokeStyle = cssVar('--border-strong'); g.setLineDash([4, 6]); g.beginPath(); g.arc(cx, cy, st.r * sc, 0, 6.283); g.stroke(); g.setLineDash([]);
      g.strokeStyle = cssVar('--series-4'); g.lineWidth = 2; g.beginPath(); st.trail.forEach(([x, y], i) => (i ? g.lineTo(cx + x * sc, cy - y * sc) : g.moveTo(cx + x * sc, cy - y * sc))); g.stroke();
      const bx = st.released ? st.bx : st.r * Math.cos(st.th), by = st.released ? st.by : st.r * Math.sin(st.th), px = cx + bx * sc, py = cy - by * sc;
      g.fillStyle = cssVar('--text-2'); g.beginPath(); g.arc(cx, cy, 5, 0, 6.283); g.fill();
      if (!st.released) { g.strokeStyle = cssVar('--text-2'); g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(px, py); g.stroke(); }
      const arrow = (x0, y0, dx, dy, colr, label) => { const L = Math.hypot(dx, dy); if (L < 3) return; g.strokeStyle = g.fillStyle = colr; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + dx, y0 + dy); g.stroke(); const a = Math.atan2(dy, dx); g.beginPath(); g.moveTo(x0 + dx, y0 + dy); g.lineTo(x0 + dx - 10 * Math.cos(a - 0.4), y0 + dy - 10 * Math.sin(a - 0.4)); g.lineTo(x0 + dx - 10 * Math.cos(a + 0.4), y0 + dy - 10 * Math.sin(a + 0.4)); g.fill(); g.font = `600 11px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText(label, x0 + dx * 1.15, y0 + dy * 1.15 - 4); };
      const tx = -Math.sin(st.th), ty = Math.cos(st.th), vl = Math.min(80, 6 + st.v * 8);
      arrow(px, py, tx * vl, -ty * vl, '#34d399', 'v');
      if (!st.released) { const al = Math.min(90, 6 + centripetalAcc(st.v, st.r) * 3); arrow(px, py, -Math.cos(st.th) * al, Math.sin(st.th) * al, '#ff6b6b', 'a, F'); }
      g.fillStyle = cssVar('--series-1'); g.beginPath(); g.arc(px, py, 9 + st.m * 1.5, 0, 6.283); g.fill();
    }
    canvas.setAttribute('aria-label', 'A ball moving in a circle on a string with velocity and acceleration arrows.');
    const onResize = () => { view.fit(); draw(); }; window.addEventListener('resize', onResize);
    update(); loop.play();
    return { snapshot: () => ({ inputs: { 'radius m': st.r, 'speed m/s': st.v, 'mass kg': st.m, released: st.released }, outputs: { 'a m/s²': centripetalAcc(st.v, st.r), 'F N': centripetalForce(st.m, st.v, st.r), 'period s': circPeriod(st.v, st.r) } }), destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); } };
  },
};
