// Inclined Plane — a ramp as a simple machine: effort, friction, mechanical advantage and work.
import { createLoop, setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { incline, inclineWork } from './eng-math.js';

export default {
  title: 'Inclined Plane',
  level: 9,
  intro: 'A ramp lets you raise a heavy load with a small push, but over a longer distance. Change the angle, the load, the friction and the height, and see the push needed, the mechanical advantage and the work done, all calculated from the forces on the block.',
  objectives: [
    'Split the weight of a block into a part <strong>along the slope</strong> and a part <strong>into the slope</strong>.',
    'Calculate the <strong>effort</strong> needed to push a load up a ramp, with and without friction.',
    'Explain why a gentler slope gives a larger <strong>mechanical advantage</strong> but needs more distance.',
    'Show that <strong>friction wastes work</strong> and lowers the efficiency.',
  ],
  theory: `<p>On a slope at angle θ the weight <strong>W = mg</strong> splits into two parts: <strong>W sin θ</strong> pulls the block down the slope, and <strong>W cos θ</strong> presses it into the slope (this is the normal force). Friction is at most <strong>μ × W cos θ</strong> and acts against the motion.</p>
    <p>To push the block up at a steady speed you need an effort parallel to the slope: <strong>F = W sin θ + μ W cos θ</strong>. Without friction this is just W sin θ, and the ideal mechanical advantage is <strong>W ÷ F = 1 ÷ sin θ = length ÷ height</strong>.</p>
    <p>The work you do is F × length. Lifting straight up needs W × height. On a frictionless ramp these are equal (<em>work in = work out</em>): the ramp trades force for distance but does not save energy. With friction, you do extra work, so the <strong>efficiency = useful work ÷ work done</strong> is below 100%.</p>
    <p>If tan θ is larger than μ the block slides down by itself; if it is smaller, friction can hold it in place. The model uses one value of μ for starting and moving, and the effort is parallel to the slope.</p>`,
  formulas: ['f-incline', 'f-weight', 'f-work'],
  variables: { independent: ['Ramp angle', 'Mass of the load', 'Coefficient of friction', 'Height to be lifted'], dependent: ['Effort', 'Mechanical advantage', 'Efficiency', 'Work done'], controlled: ['Constant speed', 'Effort parallel to the slope', 'g = 9.81 m/s²'] },
  stageNote: 'The block is pushed up the ramp. Blue arrow: weight (straight down). Green: normal force. Red: friction. Amber: your effort. Arrow lengths are drawn in proportion to the forces, and the weight arrow is always the same length.',
  observationPrompt: 'Make the ramp steeper and gentler in turn. What happens to the effort and the length of the ramp? Then switch friction on. Does the work done change?',
  explanation: `<p>A gentle ramp makes the push small because only a small part of the weight (W sin θ) pulls the block down the slope. But the block has to travel further to reach the same height, so the work, force × distance, stays the same when there is no friction.</p>
    <p>Friction adds a second force to push against. It grows with W cos θ, which is bigger on gentle slopes, so a very long, very gentle ramp with a rough surface can be inefficient. Wedges, screws and staircases all work on the same idea.</p>`,
  applications: [
    ['Loading ramps', 'Rolling or sliding a barrel up a ramp needs far less force than lifting it onto a truck.'],
    ['Mountain roads', 'Roads zig-zag up a hillside so that the slope is gentle, which keeps the engine force needed small.'],
    ['Screws and wedges', 'A screw thread is an inclined plane wrapped around a cylinder, and a wedge is two ramps back to back.'],
  ],
  quiz: [
    { q: 'A frictionless ramp is 4 m long and rises 1 m. Its ideal mechanical advantage is…', options: ['1', '2', '4', '0.25'], answer: 2, explain: 'MA = length ÷ height = 4 ÷ 1 = 4.' },
    { q: 'On a frictionless ramp, making the slope steeper makes the effort…', options: ['smaller', 'larger', 'the same', 'zero'], answer: 1, explain: 'The effort is W sin θ, which increases as θ increases.' },
    { q: 'Friction on the ramp makes the work done to raise the load…', options: ['less than m g h', 'equal to m g h', 'more than m g h', 'zero'], answer: 2, explain: 'You also have to do work against friction, so the work done is more than the work needed to lift the load straight up.' },
    { q: 'A block stays at rest on a slope. We know that…', options: ['tan θ is larger than μ', 'tan θ is smaller than μ (or equal)', 'there is no friction', 'the angle is 90°'], answer: 1, explain: 'Friction can hold the block when W sin θ ≤ μ W cos θ, which means tan θ ≤ μ.' },
  ],

  mount(ctx) {
    const st = { mass: 20, ang: 30, mu: 0.2, h: 2, s: 0.15 };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 8, 240); const g2 = view.ctx;
    const c = ctx.panel('The ramp and the load');
    ctx.slider(c, { key: 'ang', label: 'Ramp angle', min: 5, max: 60, step: 1, value: st.ang, unit: '°', digits: 0, onChange: (v) => { st.ang = v; update(); } });
    ctx.slider(c, { key: 'mass', label: 'Mass of the load', min: 1, max: 100, step: 1, value: st.mass, unit: 'kg', digits: 0, onChange: (v) => { st.mass = v; update(); } });
    ctx.slider(c, { key: 'mu', label: 'Coefficient of friction μ', min: 0, max: 1, step: 0.01, value: st.mu, unit: '', digits: 2, onChange: (v) => { st.mu = v; update(); } });
    ctx.slider(c, { key: 'h', label: 'Height to lift the load', min: 0.5, max: 5, step: 0.1, value: st.h, unit: 'm', digits: 1, onChange: (v) => { st.h = v; update(); } });
    const tr = ctx.transport({ onPlay: () => loop.play(), onPause: () => loop.pause(), onReset: () => { st.s = 0.15; loop.pause(); draw(); }, showClock: false, extra: '<span class="small muted">The block moves up at a steady speed (slowed down so you can watch)</span>' });
    const loop = createLoop({ dt: 1 / 60, onState: (p) => tr.setPlaying(p), step: (dt) => { st.s += dt * 0.12; if (st.s > 0.85) st.s = 0.15; }, render: () => draw() });
    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'effort', label: 'Effort to push up', unit: 'N', digits: 1, hl: true }, { key: 'ma', label: 'Actual mechanical advantage', unit: '', digits: 2, hl: true }, { key: 'ideal', label: 'Ideal MA (length ÷ height)', unit: '', digits: 2 },
      { key: 'eff', label: 'Efficiency', unit: '%', digits: 1, hl: true }, { key: 'len', label: 'Ramp length', unit: 'm', digits: 2 }, { key: 'win', label: 'Work done by you', unit: 'J', digits: 1 }, { key: 'wout', label: 'Work to lift straight up', unit: 'J', digits: 1 }, { key: 'slide', label: 'On its own the block…', unit: '' }]);
    const gt = ctx.graph('Effort against the ramp angle for this load', { xLabel: 'ramp angle (°)', yLabel: 'effort (N)', series: [{ name: 'with your friction', color: '--series-1' }, { name: 'no friction', color: '--series-2' }], includeZero: true });
    const table = ctx.table(['Force', 'Size (N)', 'Direction']);

    function update() {
      const r = inclineWork({ mass: st.mass, angleDeg: st.ang, mu: st.mu, height: st.h });
      show({ effort: r.pushUp, ma: r.ma, ideal: r.idealMa, eff: r.efficiency * 100, len: r.length, win: r.workIn, wout: r.workOut, slide: r.slides ? 'slides down' : 'stays put' });
      const p1 = [], p2 = []; for (let a = 5; a <= 60; a += 1) { p1.push([a, incline({ mass: st.mass, angleDeg: a, mu: st.mu }).pushUp]); p2.push([a, incline({ mass: st.mass, angleDeg: a, mu: 0 }).pushUp]); } gt.set(0, p1); gt.set(1, p2); gt.setMarker(st.ang, r.pushUp);
      table.setRows([['Weight W = mg', fmt(r.weight, 1), 'straight down'], ['Along the slope, W sin θ', fmt(r.along, 1), 'down the slope'], ['Normal force, W cos θ', fmt(r.normal, 1), 'at right angles to the slope'], ['Friction, μ W cos θ', fmt(r.friction, 1), 'against the motion'], ['Effort needed', fmt(r.pushUp, 1), 'up the slope']], r.slides ? `Because tan ${st.ang}° = ${fmt(Math.tan(st.ang * Math.PI / 180), 2)} is larger than μ = ${fmt(st.mu, 2)}, the block would slide down: you would need ${fmt(r.holdUp, 1)} N up the slope just to hold it.` : `Because tan ${st.ang}° = ${fmt(Math.tan(st.ang * Math.PI / 180), 2)} is not larger than μ = ${fmt(st.mu, 2)}, friction alone holds the block on the slope.`);
      ctx.observe([`The effort is ${fmt(r.pushUp, 1)} N compared with the weight of ${fmt(r.weight, 1)} N: the ramp gives a mechanical advantage of ${fmt(r.ma, 2)}.`, `The ramp is ${fmt(r.length, 2)} m long to lift the load ${fmt(st.h, 1)} m, so you push ${fmt(r.length / st.h, 2)} times as far as lifting it straight up.`, `You do ${fmt(r.workIn, 1)} J of work and the load gains ${fmt(r.workOut, 1)} J of potential energy: efficiency ${fmt(r.efficiency * 100, 1)}%.`, r.slides ? 'Left alone, the block would slide down this ramp.' : 'Left alone, friction would keep the block from sliding down.']);
      ctx.calc(`<div class="stack" style="gap:10px"><div><span class="formula">W = m g = ${st.mass} × 9.807 = ${fmt(r.weight, 1)} N</span></div><div><span class="formula">Effort F = W sin θ + μ W cos θ = ${fmt(r.along, 1)} + ${fmt(r.friction, 1)} = <span class="hl">${fmt(r.pushUp, 1)} N</span></span></div><div><span class="formula">Length = h ÷ sin θ = ${fmt(st.h, 1)} ÷ ${fmt(Math.sin(st.ang * Math.PI / 180), 3)} = ${fmt(r.length, 2)} m</span></div><div><span class="formula">Work done = F × length = ${fmt(r.pushUp, 1)} × ${fmt(r.length, 2)} = <span class="hl">${fmt(r.workIn, 1)} J</span></span></div><div><span class="formula">Efficiency = m g h ÷ work done = ${fmt(r.workOut, 1)} ÷ ${fmt(r.workIn, 1)} = <span class="hl">${fmt(r.efficiency * 100, 1)}%</span></span></div></div>`);
      draw();
    }
    function arrow(x, y, dx, dy, col, label, lx = 6, ly = -6) {
      const len = Math.hypot(dx, dy); if (len < 3) return;
      g2.strokeStyle = col; g2.fillStyle = col; g2.lineWidth = 2.5; g2.beginPath(); g2.moveTo(x, y); g2.lineTo(x + dx, y + dy); g2.stroke();
      const a = Math.atan2(dy, dx); g2.beginPath(); g2.moveTo(x + dx, y + dy); g2.lineTo(x + dx - 9 * Math.cos(a - 0.4), y + dy - 9 * Math.sin(a - 0.4)); g2.lineTo(x + dx - 9 * Math.cos(a + 0.4), y + dy - 9 * Math.sin(a + 0.4)); g2.closePath(); g2.fill();
      g2.font = `600 11px ${cssVar('--font-sans')}`; g2.textAlign = 'left'; g2.fillText(label, x + dx + lx, y + dy + ly);
    }
    function draw() {
      const W = view.state.w, H = view.state.h; g2.clearRect(0, 0, W, H);
      const th = st.ang * Math.PI / 180, nx = -Math.sin(th), ny = -Math.cos(th), S = Math.min((W - 190) / Math.cos(th), (H - 60) / Math.sin(th)), ax = 24, ay = H - 18, bx = ax + S * Math.cos(th), cy = ay - S * Math.sin(th);
      g2.fillStyle = cssVar('--surface-2'); g2.strokeStyle = cssVar('--border-strong'); g2.lineWidth = 2; g2.beginPath(); g2.moveTo(ax, ay); g2.lineTo(bx, ay); g2.lineTo(bx, cy); g2.closePath(); g2.fill(); g2.stroke();
      g2.fillStyle = cssVar('--text-3'); g2.font = `11px ${cssVar('--font-sans')}`; g2.textAlign = 'center'; g2.fillText(`${st.ang}°`, ax + 74, ay - 5); g2.textAlign = 'right'; g2.fillText(`height ${fmt(st.h, 1)} m`, bx - 6, (ay + cy) / 2); g2.textAlign = 'center'; g2.fillText(`slope length ${fmt(st.h / Math.sin(th), 2)} m`, ax + S * Math.cos(th) / 2 + nx * 18, ay - S * Math.sin(th) / 2 + ny * 18);
      const ux = Math.cos(th), uy = -Math.sin(th); // up-slope direction (screen); nx, ny is the outward normal
      const px = ax + st.s * S * ux, py = ay + st.s * S * uy, bs = 34;
      g2.save(); g2.translate(px, py); g2.rotate(-th); g2.fillStyle = 'rgba(167,139,250,.9)'; g2.strokeStyle = cssVar('--border-strong'); g2.lineWidth = 1.5; g2.fillRect(-bs / 2, -bs, bs, bs); g2.strokeRect(-bs / 2, -bs, bs, bs); g2.restore();
      const r = incline({ mass: st.mass, angleDeg: st.ang, mu: st.mu }), k = 70 / r.weight, cx = px + nx * bs / 2, cyy = py + ny * bs / 2;
      g2.save(); g2.font = `600 11px ${cssVar('--font-sans')}`;
      arrow(cx, cyy, 0, r.weight * k, cssVar('--series-1'), 'W');
      arrow(cx, cyy, nx * r.normal * k, ny * r.normal * k, '#34d399', 'N');
      arrow(px + nx * 3, py + ny * 3, -ux * r.friction * k, -uy * r.friction * k, '#f87171', 'friction', 8, 18);
      arrow(cx, cyy, ux * r.pushUp * k, uy * r.pushUp * k, '#fbbf24', 'effort');
      g2.restore();
    }
    canvas.setAttribute('aria-label', 'A block on a ramp with arrows for its weight, the normal force, friction and the pushing effort.');
    const onResize = () => { view.fit(); draw(); }; window.addEventListener('resize', onResize);
    update();
    return { snapshot: () => { const r = inclineWork({ mass: st.mass, angleDeg: st.ang, mu: st.mu, height: st.h }); return { inputs: { 'angle (°)': st.ang, 'mass (kg)': st.mass, 'friction μ': st.mu, 'height (m)': st.h }, outputs: { 'effort (N)': r.pushUp, 'mechanical advantage': r.ma, 'efficiency (%)': r.efficiency * 100, 'work done (J)': r.workIn } }; }, destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); } };
  },
};
