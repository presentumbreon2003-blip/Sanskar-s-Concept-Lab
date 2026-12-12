// Newton's Second Law — push a block, vary mass and friction, measure acceleration.
import { createLoop, setupCanvas, arrow, roundRect } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { forceBalance, G_EARTH } from './physics-math.js';

export default {
  title: "Newton's Second Law",
  intro: 'A block rests on a long, level floor. Apply a force, change the block’s mass and the roughness of the floor, and measure the acceleration that results. This is <strong>F = ma</strong> in action — and with friction turned off, it shows Newton’s first law too.',
  objectives: [
    'State and apply <strong>F<sub>net</sub> = m·a</strong>.',
    'Show that, for a fixed force, acceleration is <strong>inversely proportional</strong> to mass.',
    'Explain how friction reduces the net force, and why a small push may not move a heavy block at all.',
    'Observe <strong>Newton’s first law</strong>: with no net force, a moving object keeps moving at constant velocity.',
  ],
  theory: `<p>Newton’s second law says the <strong>net</strong> (resultant) force on an object equals its mass times its acceleration: <strong>F<sub>net</sub> = m·a</strong>. One newton (1 N) is the force that gives 1 kg an acceleration of 1 m/s².</p>
    <p>On a floor, friction opposes motion. In this simplified model the largest friction force is <strong>f = μ·N = μ·m·g</strong>. If your push is smaller than that, friction balances it and the block stays at rest. Once it moves, net force = applied force − friction.</p>`,
  formulas: ['f-newton2', 'f-friction', 'f-weight', 'f-momentum'],
  variables: {
    independent: ['Applied force F (N)', 'Mass m (kg)', 'Coefficient of friction μ'],
    dependent: ['Acceleration a (m/s²)', 'Velocity v (m/s)', 'Net force (N)'],
    controlled: ['Level surface', 'g = 9.8 m/s²', 'Force applied horizontally'],
  },
  stageNote: 'Arrows: cyan = applied force, red = friction, violet = net force. Vertical arrows show weight and the normal reaction. Arrow lengths are drawn to scale with each other.',
  observationPrompt: 'Try: keep F = 20 N and compare a for m = 2 kg, 4 kg and 8 kg. What pattern do you see?',
  explanation: `<p>The acceleration you measure is always the net force divided by the mass. Doubling the force (with no friction) doubles the acceleration; doubling the mass halves it. That is why the <em>a vs m</em> graph is a curve (a ∝ 1/m), not a straight line.</p>
    <p>Friction depends on how hard the surfaces press together (the normal force, m·g here) and on the surfaces themselves (μ). A heavier block therefore has more friction, which is why a small push can fail to move it — the forces are balanced and the net force is zero.</p>
    <p>When you release the force on a frictionless floor, the block keeps sliding at constant velocity: no net force means no acceleration. This is <strong>Newton’s first law</strong> (inertia). With friction, the block decelerates at μ·g until it stops.</p>`,
  applications: [
    ['Vehicle design', 'Lighter cars accelerate faster with the same engine force — a key reason designers use aluminium and composites.'],
    ['Lifts and cranes', 'Engineers compute the cable tension needed for a lift to accelerate a known load safely (F = ma + mg).'],
    ['Seat belts', 'Your body keeps moving when a car stops suddenly (inertia); the belt supplies the force that decelerates you.'],
  ],
  quiz: [
    { q: 'A 4 kg trolley experiences a net force of 12 N. What is its acceleration?', options: ['0.33 m/s²', '3 m/s²', '8 m/s²', '48 m/s²'], answer: 1, explain: 'a = F/m = 12/4 = 3 m/s².' },
    { q: 'If the mass is doubled and the net force stays the same, the acceleration…', options: ['doubles', 'stays the same', 'halves', 'becomes zero'], answer: 2, explain: 'a = F/m, so a is inversely proportional to m.' },
    { q: 'A 10 kg box sits on a floor with μ = 0.5 (g = 9.8 m/s²). You push with 30 N. What happens?', options: ['It accelerates at 3 m/s²', 'It stays at rest', 'It accelerates at 0.1 m/s²', 'It moves at constant speed'], answer: 1, explain: 'Maximum friction is 0.5 × 10 × 9.8 = 49 N, which is more than 30 N, so the forces balance and the box stays still.' },
    { q: 'On a frictionless surface you stop pushing a moving block. It will…', options: ['stop immediately', 'slow down gradually', 'keep moving at constant velocity', 'speed up'], answer: 2, explain: 'With no net force there is no acceleration — Newton’s first law.' },
  ],

  mount(ctx) {
    const st = { F: 20, m: 4, mu: 0, x: 0, v: 0, t: 0, released: false };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 7, 260); const g = view.ctx;

    const c = ctx.panel('Experiment controls');
    ctx.slider(c, { key: 'F', label: 'Applied force F', min: 0, max: 100, step: 1, value: st.F, unit: 'N', onChange: (v) => { st.F = v; st.released = false; update(); } });
    ctx.slider(c, { key: 'm', label: 'Mass m', min: 0.5, max: 20, step: 0.5, value: st.m, unit: 'kg', onChange: (v) => { st.m = v; drawAM(); update(); } });
    ctx.slider(c, { key: 'mu', label: 'Friction coefficient μ', min: 0, max: 0.8, step: 0.05, value: st.mu, unit: '', hint: '0 = ice-smooth (ideal), 0.3 ≈ wood on wood, 0.7 ≈ rubber on concrete', onChange: (v) => { st.mu = v; drawAM(); update(); } });
    const rel = document.createElement('button'); rel.className = 'btn btn-sm'; rel.textContent = 'Release force (F → 0) while moving';
    rel.onclick = () => { st.released = true; update(); };
    c.append(rel);

    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'Fa', label: 'Applied force', unit: 'N' }, { key: 'fr', label: 'Friction', unit: 'N' },
      { key: 'net', label: 'Net force', unit: 'N', hl: true }, { key: 'a', label: 'Acceleration', unit: 'm/s²', hl: true },
      { key: 'v', label: 'Velocity', unit: 'm/s' }, { key: 'x', label: 'Distance moved', unit: 'm' },
      { key: 'p', label: 'Momentum p = mv', unit: 'kg·m/s', wide: true },
    ]);
    const vt = ctx.graph('Velocity–time', { xLabel: 'time t (s)', yLabel: 'velocity v (m/s)', series: [{ name: 'Velocity', color: '--series-1' }] });
    const am = ctx.graph('Acceleration vs mass (at the current force and μ)', { xLabel: 'mass m (kg)', yLabel: 'acceleration a (m/s²)', series: [{ name: 'a = (F − μmg)/m', color: '--series-2' }], x: [0, 20] });
    const table = ctx.table(['m (kg)', 'F (N)', 'μ', 'friction (N)', 'net F (N)', 'a (m/s²)']);

    const effF = () => (st.released ? 0 : st.F);
    const loop = createLoop({
      step: (dt) => {
        const fb = forceBalance(effF(), st.m, st.mu, st.v);
        let nv = st.v + fb.a * dt;
        if (st.v > 0 && nv < 0 && effF() <= fb.fMax) nv = 0; // friction cannot reverse motion
        st.x += (st.v + nv) / 2 * dt; st.v = nv; st.t += dt;
        return st.t < 30;
      },
      render: () => { update(); },
      onState: (p) => tr.setPlaying(p),
    });
    let lastK = -1;
    const tr = ctx.transport({ onPlay: () => loop.play(), onPause: () => loop.pause(), onReset: () => { loop.pause(); Object.assign(st, { x: 0, v: 0, t: 0, released: false }); vt.clear(); lastK = -1; update(); } });

    function drawAM() {
      const pts = [];
      for (let m = 0.5; m <= 20; m += 0.25) pts.push([m, Math.max(0, forceBalance(st.F, m, st.mu, 0).a)]);
      am.set(0, pts);
      am.setMarker(st.m, Math.max(0, forceBalance(st.F, st.m, st.mu, 0).a));
      const rows = [1, 2, 4, 8, 16].map((m) => { const fb = forceBalance(st.F, m, st.mu, 0); return [m, st.F, st.mu, Math.abs(fb.friction), fb.net, fb.a]; });
      table.setRows(rows, `Predicted results for different masses at F = ${st.F} N and μ = ${st.mu} (starting from rest).`);
    }

    function update() {
      const fb = forceBalance(effF(), st.m, st.mu, st.v);
      tr.setTime(st.t);
      show({ Fa: effF(), fr: fb.friction, net: fb.net, a: fb.a, v: st.v, x: st.x, p: st.m * st.v });
      const k = Math.floor(st.t / 0.05); if (k !== lastK) { vt.push(0, st.t, st.v); lastK = k; }
      vt.setMarker(st.t, st.v);
      draw(fb);
      ctx.observe([
        fb.net === 0 && st.v === 0 && effF() > 0 ? `Friction (up to ${fmt(fb.fMax, 1)} N) balances the ${fmt(effF(), 0)} N push, so the block stays at rest.` :
          fb.net === 0 ? 'Net force is zero: the block is at rest or moving at constant velocity.' : `Net force ${fmt(fb.net, 2)} N ÷ mass ${fmt(st.m, 1)} kg gives a = ${fmt(fb.a, 2)} m/s².`,
        st.released && st.mu === 0 && st.v > 0 ? 'Force released on a frictionless floor: velocity stays constant — Newton’s first law.' :
          st.released && st.v > 0 ? `Force released: friction decelerates the block at μg = ${fmt(st.mu * G_EARTH, 2)} m/s².` : 'Velocity–time graph slope equals the acceleration.',
        `Doubling the mass to ${fmt(st.m * 2, 1)} kg would give a = ${fmt(Math.max(0, forceBalance(st.F, st.m * 2, st.mu, 0).a), 2)} m/s² (from rest).`,
      ]);
      ctx.calc(`<div class="stack" style="gap:10px">
        <div><span class="formula">Weight W = m·g = ${fmt(st.m, 1)} × 9.8 = ${fmt(fb.weight, 2)} N = Normal force N</span></div>
        <div><span class="formula">Max friction f = μ·N = ${fmt(st.mu, 2)} × ${fmt(fb.normal, 2)} = ${fmt(fb.fMax, 2)} N</span></div>
        <div><span class="formula">F<sub>net</sub> = ${fmt(effF(), 1)} ${fb.friction <= 0 ? '−' : '+'} ${fmt(Math.abs(fb.friction), 2)} = <span class="hl">${fmt(fb.net, 2)} N</span></span></div>
        <div><span class="formula">a = F<sub>net</sub> / m = ${fmt(fb.net, 2)} / ${fmt(st.m, 1)} = <span class="hl">${fmt(fb.a, 2)} m/s²</span></span></div></div>`);
    }

    function draw(fb) {
      const W = view.state.w, H = view.state.h, ground = H * 0.72;
      g.clearRect(0, 0, W, H);
      const cam = st.x * 40; // 40 px per metre, camera follows block
      g.fillStyle = cssVar('--surface-3'); g.fillRect(0, ground, W, H - ground);
      g.strokeStyle = cssVar('--border-strong'); g.lineWidth = 1;
      g.font = `11px ${cssVar('--font-mono')}`; g.fillStyle = cssVar('--text-3'); g.textAlign = 'center';
      for (let m = Math.floor((cam - W) / 40); m < (cam + W) / 40; m++) {
        const px = W * 0.4 + m * 40 - cam; if (px < -10 || px > W + 10) continue;
        g.beginPath(); g.moveTo(px, ground); g.lineTo(px, ground + (m % 5 === 0 ? 14 : 7)); g.stroke();
        if (m % 5 === 0) g.fillText(`${m} m`, px, ground + 28);
      }
      if (st.mu > 0) { g.fillStyle = cssVar('--text-3'); for (let i = 0; i < W; i += 6) { const px = (i - cam % 6); g.fillRect(px, ground, 2, 2 + st.mu * 5); } }
      const side = 46 + Math.sqrt(st.m) * 14, bx = W * 0.4, by = ground - side;
      g.fillStyle = cssVar('--series-2'); roundRect(g, bx - side / 2, by, side, side, 8); g.fill();
      g.fillStyle = '#fff'; g.font = `700 13px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText(`${fmt(st.m, 1)} kg`, bx, by + side / 2 + 5);
      const sc = Math.min(2.4, 120 / Math.max(10, st.F, fb.weight * 0.8));
      const cy = by + side / 2;
      const lbl = (txt, x, y, col) => { g.fillStyle = col; g.font = `600 12px ${cssVar('--font-sans')}`; g.fillText(txt, x, y); };
      if (effF() > 0) { arrow(g, bx - side / 2 - effF() * sc - 4, cy, bx - side / 2 - 4, cy, cssVar('--series-1'), 4); lbl(`F = ${fmt(effF(), 0)} N`, bx - side / 2 - effF() * sc / 2 - 4, cy - 12, cssVar('--series-1')); }
      if (Math.abs(fb.friction) > 0.01) { arrow(g, bx, ground - 4, bx + fb.friction * sc, ground - 4, '#f87171', 3.5); lbl(`f = ${fmt(Math.abs(fb.friction), 1)} N`, bx + fb.friction * sc / 2, ground - 14, '#f87171'); }
      if (Math.abs(fb.net) > 0.01) { arrow(g, bx, by - 22, bx + fb.net * sc, by - 22, cssVar('--accent-2'), 4); lbl(`F net = ${fmt(fb.net, 1)} N`, bx + fb.net * sc / 2, by - 32, cssVar('--accent-2')); }
      const wl = Math.min(70, fb.weight * sc * 0.4);
      arrow(g, bx + side / 2 + 18, cy, bx + side / 2 + 18, cy + wl, cssVar('--text-3'), 2.5); lbl('W', bx + side / 2 + 30, cy + wl, cssVar('--text-3'));
      arrow(g, bx + side / 2 + 18, cy, bx + side / 2 + 18, cy - wl, cssVar('--text-3'), 2.5); lbl('N', bx + side / 2 + 30, cy - wl + 8, cssVar('--text-3'));
    }

    const onResize = () => { view.fit(); update(); };
    window.addEventListener('resize', onResize);
    drawAM(); update();
    return {
      snapshot: () => { const fb = forceBalance(st.F, st.m, st.mu, 0); return { inputs: { 'F (N)': st.F, 'm (kg)': st.m, 'μ': st.mu }, outputs: { 'net force (N)': fb.net, 'a (m/s²)': fb.a, 'friction (N)': Math.abs(fb.friction) } }; },
      destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); },
    };
  },
};
