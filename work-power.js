// Work and Power — pull a box across rough ground at an angle; compare work, energy and power.
import { createLoop, setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { pullBox, G_EARTH } from './physics-math.js';

export default {
  title: 'Work and Power',
  level: 9,
  intro: 'Pull a box along the floor with a rope. Change the force, the angle of the rope, the mass, the roughness of the floor and the distance. See the work done by you, the work wasted against friction, the kinetic energy the box gains, and the power of your effort.',
  objectives: [
    'Calculate <strong>work done by a force at an angle: W = F·s·cos θ</strong>.',
    'Explain why work done by a force perpendicular to the motion is <strong>zero</strong>.',
    'Use the <strong>work–energy idea</strong>: net work done = change in kinetic energy.',
    'Calculate <strong>power = work ÷ time</strong> and state its unit, the watt.',
  ],
  theory: `<p>Work is done when a force moves something. For a force F acting at an angle θ to the direction of motion, only the component along the motion does work: <strong>W = F·s·cos θ</strong>, in joules (J). A force at right angles to the motion does no work.</p>
    <p>Pulling upwards at an angle also lifts part of the box’s weight, so the normal force is N = mg − F sin θ and the friction (μN) is reduced. The <strong>net work</strong> (work by you minus work against friction) becomes the box’s <strong>kinetic energy</strong>: W<sub>net</sub> = ½mv².</p>
    <p><strong>Power</strong> is the rate of doing work: P = W/t, measured in watts (1 W = 1 J/s).</p>
    <p>This model starts the box from rest and uses one friction coefficient for starting and sliding. If your pull cannot overcome friction, the box does not move and no work is done on it.</p>`,
  formulas: ['f-work', 'f-power', 'f-ke'],
  variables: { independent: ['Applied force F', 'Rope angle θ', 'Mass m', 'Friction coefficient μ', 'Distance s'], dependent: ['Work done', 'Kinetic energy gained', 'Time and power'], controlled: ['Box starts from rest', 'Constant force', 'g = 9.8 m/s²'] },
  stageNote: 'The box starts from rest at the left. Arrows show your pull, friction, weight and the normal force. The bars compare the work done with the energy gained.',
  observationPrompt: 'Keep F at 100 N and increase the angle from 0° to 60°. What happens to the work done by you? What happens to the friction? Which angle gives the highest final speed?',
  explanation: `<p>Tilting the rope reduces the useful component (F cos θ) and so reduces the work done by the force, but it also reduces the friction because the upward component of the pull takes some of the box’s weight. That is why the best angle is not zero when friction is large: there is a trade-off.</p>
    <p>The kinetic energy the box gains equals the net work: the work you do minus the work lost to friction. The lost work becomes heat in the floor and box. The same work done faster means a larger power: lifting the same load in half the time needs twice the power.</p>`,
  applications: [
    ['Pulling luggage', 'A slightly raised handle reduces friction and makes a suitcase easier to pull.'],
    ['Machines and engines', 'Engines are rated in watts or horsepower because power tells how fast work can be done.'],
    ['Electricity bills', 'Energy is billed in kilowatt-hours: power × time.'],
  ],
  quiz: [
    { q: 'A 50 N force moves a box 4 m along the direction of the force. The work done is…', options: ['12.5 J', '54 J', '200 J', '400 J'], answer: 2, explain: 'W = F × s = 50 × 4 = 200 J.' },
    { q: 'A force acts at 90° to the direction of motion. The work done by that force is…', options: ['maximum', 'zero', 'negative', 'equal to F·s'], answer: 1, explain: 'cos 90° = 0, so no work is done.' },
    { q: 'A machine does 600 J of work in 12 s. Its power is…', options: ['50 W', '72 W', '600 W', '7200 W'], answer: 0, explain: 'P = W/t = 600 / 12 = 50 W.' },
    { q: 'Net work done on a box that starts from rest equals…', options: ['its weight', 'the kinetic energy it gains', 'its mass', 'the friction force'], answer: 1, explain: 'This is the work–energy relation: net work = change in kinetic energy.' },
  ],

  mount(ctx) {
    const st = { F: 100, theta: 20, m: 20, mu: 0.2, s: 10, t: 0 };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 8, 250); const g = view.ctx;
    const c = ctx.panel('Pulling the box');
    ctx.slider(c, { key: 'F', label: 'Pulling force F', min: 0, max: 200, step: 5, value: st.F, unit: 'N', onChange: (v) => { st.F = v; fresh(); } });
    ctx.slider(c, { key: 'theta', label: 'Rope angle θ', min: 0, max: 80, step: 1, value: st.theta, unit: '°', onChange: (v) => { st.theta = v; fresh(); } });
    ctx.slider(c, { key: 'm', label: 'Mass of the box', min: 5, max: 60, step: 1, value: st.m, unit: 'kg', onChange: (v) => { st.m = v; fresh(); } });
    ctx.slider(c, { key: 'mu', label: 'Friction coefficient μ', min: 0, max: 0.8, step: 0.02, value: st.mu, unit: '', onChange: (v) => { st.mu = v; fresh(); } });
    ctx.slider(c, { key: 's', label: 'Distance pulled s', min: 1, max: 20, step: 1, value: st.s, unit: 'm', onChange: (v) => { st.s = v; fresh(); } });
    const tr = ctx.transport({ onPlay: () => { if (st.t >= run().t && run().t > 0) st.t = 0; loop.play(); }, onPause: () => loop.pause(), onReset: () => fresh(), showClock: false, extra: '' });
    const run = () => pullBox(st);
    const loop = createLoop({ dt: 1 / 60, onState: (p) => tr.setPlaying(p), step: (dt) => { const r = run(), speed = r.t > 4 ? r.t / 4 : 1; st.t = Math.min(r.t || 0, st.t + dt * speed); if (st.t >= r.t) return false; }, render: () => draw() });
    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'wa', label: 'Work done by you', unit: 'J', digits: 1, hl: true }, { key: 'wf', label: 'Work against friction', unit: 'J', digits: 1 }, { key: 'wn', label: 'Net work = KE gained', unit: 'J', digits: 1, hl: true },
      { key: 'v', label: 'Final speed', unit: 'm/s', digits: 2 }, { key: 't', label: 'Time taken', unit: 's', digits: 2 }, { key: 'p', label: 'Average power', unit: 'W', digits: 1, hl: true },
      { key: 'N', label: 'Normal force', unit: 'N', digits: 1 }, { key: 'fr', label: 'Friction force', unit: 'N', digits: 1 },
    ]);
    const gw = ctx.graph('Work against distance', { xLabel: 'distance (m)', yLabel: 'work (J)', series: [{ name: 'Work by you', color: '--series-1' }, { name: 'Against friction', color: '--series-3' }, { name: 'Net work', color: '--series-2' }], x: [0, 20], includeZero: true });
    const ga = ctx.graph('Work by you against rope angle (your F and s)', { xLabel: 'angle θ (°)', yLabel: 'W = F s cos θ (J)', series: [{ name: 'work', color: '--series-1' }], x: [0, 80], includeZero: true });
    const table = ctx.table(['Quantity', 'Value', 'How it is found']);

    function fresh() { loop.pause(); st.t = 0; update(); }
    function update() {
      const r = run();
      show({ wa: r.wApplied, wf: r.moves ? r.wFriction : 0, wn: r.moves ? r.wNet : 0, v: r.v, t: r.t, p: r.power, N: r.normal, fr: r.friction });
      const a = [], f = [], n = []; for (let x = 0; x <= 20; x += 1) { const q = pullBox({ ...st, s: x }); a.push([x, q.wApplied]); f.push([x, q.moves ? q.wFriction : 0]); n.push([x, q.moves ? q.wNet : 0]); } gw.set(0, a); gw.set(1, f); gw.set(2, n); gw.setMarker(st.s, r.moves ? r.wNet : 0);
      const ang = []; for (let th = 0; th <= 80; th += 2) ang.push([th, st.F * st.s * Math.cos((th * Math.PI) / 180)]); ga.set(0, ang); ga.setMarker(st.theta, r.wApplied);
      table.setRows([['Component of the pull along the floor', `${fmt(st.F * Math.cos((st.theta * Math.PI) / 180), 1)} N`, 'F cos θ'], ['Normal force', `${fmt(r.normal, 1)} N`, 'mg − F sin θ'], ['Friction force', `${fmt(r.friction, 1)} N`, 'μ × normal force'], ['Acceleration', `${fmt(r.a, 2)} m/s²`, '(F cos θ − friction) / m']], r.moves ? 'The box moves.' : 'The pull is not enough to overcome friction, so the box stays at rest.');
      ctx.observe([r.moves ? `Your ${st.F} N pull at ${st.theta}° does ${fmt(r.wApplied, 1)} J of work over ${st.s} m; ${fmt(r.wFriction, 1)} J is lost to friction.` : `The horizontal part of the pull (${fmt(st.F * Math.cos((st.theta * Math.PI) / 180), 1)} N) is smaller than the friction (${fmt(r.friction, 1)} N): the box does not move, so no work is done on it.`,
        r.moves ? `The box ends with ${fmt(r.ke, 1)} J of kinetic energy, moving at ${fmt(r.v, 2)} m/s after ${fmt(r.t, 2)} s. Your average power is ${fmt(r.power, 1)} W.` : 'Increase the force, reduce the angle or the friction, or reduce the mass.',
        st.theta > 0 ? `Pulling upwards at ${st.theta}° takes ${fmt(st.F * Math.sin((st.theta * Math.PI) / 180), 1)} N off the floor, reducing friction.` : 'The pull is horizontal, so it does not reduce the weight on the floor.']);
      ctx.calc(`<div class="stack" style="gap:10px"><div><span class="formula">W = F s cos θ = ${st.F} × ${st.s} × cos ${st.theta}° = <span class="hl">${fmt(r.wApplied, 1)} J</span></span></div><div><span class="formula">N = mg − F sin θ = ${fmt(st.m * G_EARTH, 1)} − ${fmt(st.F * Math.sin((st.theta * Math.PI) / 180), 1)} = ${fmt(r.normal, 1)} N; friction = μN = ${fmt(r.friction, 1)} N</span></div><div><span class="formula">Net work = ${fmt(r.wApplied, 1)} − ${fmt(r.moves ? r.wFriction : 0, 1)} = ${fmt(r.moves ? r.wNet : 0, 1)} J = ½mv² → v = ${fmt(r.v, 2)} m/s</span></div><div><span class="formula">P = W/t = ${fmt(r.wApplied, 1)} / ${fmt(r.t, 2)} = <span class="hl">${fmt(r.power, 1)} W</span></span></div></div>`);
      draw();
    }
    function draw() {
      const Wd = view.state.w, H = view.state.h, r = run(), frac = r.t > 0 ? 0.5 * r.a * st.t * st.t / st.s : 0, ty = H * 0.5; g.clearRect(0, 0, Wd, H);
      const x0 = 50, x1 = Wd - 60, bw = 60, bh = 34 + st.m * 0.3, bx = x0 + (x1 - x0 - bw) * Math.min(1, frac); g.fillStyle = cssVar('--border-strong'); g.fillRect(20, ty + 26, Wd - 40, 5);
      g.strokeStyle = cssVar('--text-3'); g.setLineDash([3, 4]); g.beginPath(); g.moveTo(x1, ty - 40); g.lineTo(x1, ty + 26); g.stroke(); g.setLineDash([]); g.fillStyle = cssVar('--text-3'); g.font = `10px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText(`${st.s} m`, x1, ty - 46);
      g.fillStyle = cssVar('--series-2'); g.globalAlpha = 0.85; g.fillRect(bx, ty + 26 - bh, bw, bh); g.globalAlpha = 1; g.fillStyle = '#fff'; g.font = `700 12px ${cssVar('--font-sans')}`; g.fillText(`${st.m} kg`, bx + bw / 2, ty + 26 - bh / 2 + 4);
      const th = (st.theta * Math.PI) / 180, L = 20 + st.F * 0.45; const arrow = (x, y, dx, dy, colr, label) => { if (Math.hypot(dx, dy) < 3) return; g.strokeStyle = g.fillStyle = colr; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y + dy); g.stroke(); const a = Math.atan2(dy, dx); g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx - 9 * Math.cos(a - 0.4), y + dy - 9 * Math.sin(a - 0.4)); g.lineTo(x + dx - 9 * Math.cos(a + 0.4), y + dy - 9 * Math.sin(a + 0.4)); g.fill(); g.font = `600 10px ${cssVar('--font-sans')}`; if (dx < 0) { g.textAlign = 'right'; g.fillText(label, x + dx - 4, y + dy + 4); } else { g.textAlign = 'left'; g.fillText(label, x + dx + 4, y + dy); } };
      const cx = bx + bw / 2, cy = ty + 26 - bh / 2;
      arrow(bx + bw, cy, L * Math.cos(th), -L * Math.sin(th), '#22d3ee', `F ${st.F} N`);
      if (r.friction > 0.5) arrow(bx, cy + 8, -Math.min(70, r.friction * 0.45), 0, '#ff6b6b', `friction ${fmt(r.friction, 0)} N`);
      arrow(cx - 12, cy, 0, Math.min(46, st.m * 0.7), '#a78bfa', 'mg'); if (r.normal > 1) arrow(cx + 10, cy, 0, -Math.min(60, r.normal * 0.2), '#34d399', 'N');
      // energy bars
      const mx = Math.max(1, r.wApplied), bY = H - 26; [['Work by you', r.wApplied, '--series-1'], ['Lost to friction', r.moves ? r.wFriction : 0, '--series-3'], ['KE gained', r.moves ? r.wNet : 0, '--series-2']].forEach(([lab, v, colr], i) => { const y = bY - 54 + i * 18, w = (v / mx) * (Wd * 0.4); g.fillStyle = cssVar(colr); g.fillRect(30, y, Math.max(1, w), 11); g.fillStyle = cssVar('--text-2'); g.textAlign = 'left'; g.font = `10px ${cssVar('--font-mono')}`; g.fillText(`${lab}: ${fmt(v, 0)} J`, 36 + Math.max(1, w), y + 9); });
    }
    canvas.setAttribute('aria-label', 'A box pulled along the floor with force arrows and energy bars.');
    const onResize = () => { view.fit(); draw(); }; window.addEventListener('resize', onResize);
    update();
    return { snapshot: () => { const r = run(); return { inputs: { 'F N': st.F, 'angle °': st.theta, 'mass kg': st.m, mu: st.mu, 'distance m': st.s }, outputs: { 'work by F J': r.wApplied, 'net work J': r.moves ? r.wNet : 0, 'power W': r.power } }; }, destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); } };
  },
};
