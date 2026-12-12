// Motion Laboratory — uniform acceleration in one dimension.
import { createLoop, setupCanvas, arrow, roundRect } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt, fmtSigned } from './ui.js';
import { position, velocity, distanceTravelled } from './physics-math.js';

export default {
  title: 'Motion Laboratory',
  intro: 'A cart moves along a straight track. Choose how fast it starts and how strongly it accelerates, then watch displacement, velocity and the motion graphs build up second by second. Every number is calculated from the equations of motion.',
  objectives: [
    'Distinguish <strong>distance</strong> (path length) from <strong>displacement</strong> (change in position).',
    'Relate velocity and acceleration using <strong>v = u + at</strong> and <strong>s = ut + ½at²</strong>.',
    'Read position–time and velocity–time graphs: slope of x–t is velocity; slope of v–t is acceleration; area under v–t is displacement.',
    'Predict when an object slows down, stops and reverses.',
  ],
  theory: `<p>When acceleration is constant, an object’s velocity changes by the same amount every second. Starting with initial velocity <strong>u</strong> and acceleration <strong>a</strong>, after time <strong>t</strong>:</p>
    <ul><li>velocity <strong>v = u + at</strong></li><li>displacement <strong>s = ut + ½at²</strong></li><li><strong>v² = u² + 2as</strong></li></ul>
    <p>If <strong>a</strong> and <strong>u</strong> have opposite signs the object slows down, stops at <strong>t = −u/a</strong>, and then moves the other way. Displacement can then be smaller than the distance travelled.</p>`,
  formulas: ['f-v-u-at', 'f-s-ut', 'f-v2', 'f-accel', 'f-velocity'],
  variables: {
    independent: ['Initial velocity u (m/s)', 'Acceleration a (m/s²)'],
    dependent: ['Displacement s (m)', 'Velocity v (m/s)', 'Distance travelled (m)'],
    controlled: ['Straight, level track', 'Acceleration constant during a run', 'Run duration'],
  },
  observationPrompt: 'For example: “With u = 10 m/s and a = −2 m/s², the cart stopped at t = 5 s and came back.”',
  explanation: `<p>The cart follows the equations of motion exactly because its acceleration never changes during a run. The <strong>x–t graph</strong> is a parabola: its steepness at any instant is the velocity. The <strong>v–t graph</strong> is a straight line whose slope is the acceleration, and the signed area between it and the time axis equals the displacement.</p>
    <p>When the v–t line crosses zero, the cart is momentarily at rest — the turning point. After that, velocity has the opposite sign, so the cart moves back towards the start. Distance keeps increasing (it counts every metre travelled) while displacement starts to decrease.</p>
    <p><strong>Units:</strong> positions in metres (m), time in seconds (s), velocity in m/s, acceleration in m/s².</p>`,
  applications: [
    ['Braking distances', 'Road-safety rules use v² = u² + 2as to calculate how far a vehicle travels while braking at a known deceleration.'],
    ['Train and metro timetables', 'Engineers plan acceleration and braking phases between stations to meet journey-time targets comfortably.'],
    ['Sports science', 'Sprint coaches analyse velocity–time graphs to see how quickly athletes accelerate off the blocks.'],
  ],
  quiz: [
    { q: 'A cart starts from rest with a = 2 m/s². What is its velocity after 4 s?', options: ['2 m/s', '4 m/s', '8 m/s', '16 m/s'], answer: 2, explain: 'v = u + at = 0 + 2 × 4 = 8 m/s.' },
    { q: 'What does the slope of a velocity–time graph represent?', options: ['Displacement', 'Acceleration', 'Speed', 'Distance'], answer: 1, explain: 'Slope = change in velocity ÷ time = acceleration.' },
    { q: 'u = 10 m/s and a = −2 m/s². When does the cart stop momentarily?', options: ['2 s', '5 s', '10 s', 'It never stops'], answer: 1, explain: 'v = 0 when t = −u/a = −10 / −2 = 5 s.' },
    { q: 'After the cart reverses direction, which statement is true?', options: ['Distance and displacement both decrease', 'Distance increases while displacement decreases', 'Both stay the same', 'Displacement becomes larger than distance'], answer: 1, explain: 'Distance counts every metre moved; displacement measures net change in position, which shrinks as the cart comes back.' },
  ],

  mount(ctx) {
    const st = { u: 5, a: 1, T: 10, t: 0 };
    const canvas = document.createElement('canvas');
    ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 6.2, 240);
    const g = view.ctx;

    const controls = ctx.panel('Experiment controls');
    const sU = ctx.slider(controls, { key: 'u', label: 'Initial velocity u', min: -10, max: 20, step: 0.5, value: st.u, unit: 'm/s', onChange: (v) => { st.u = v; restart(); } });
    const sA = ctx.slider(controls, { key: 'a', label: 'Acceleration a', min: -5, max: 5, step: 0.1, value: st.a, unit: 'm/s²', onChange: (v) => { st.a = v; restart(); } });
    ctx.slider(controls, { key: 'T', label: 'Run duration', min: 2, max: 20, step: 1, value: st.T, unit: 's', onChange: (v) => { st.T = v; restart(); } });
    const presets = document.createElement('div'); presets.className = 'row'; presets.style.marginTop = '8px';
    [['Speeding up', 2, 1.5], ['Slowing & reversing', 10, -2], ['Constant velocity', 6, 0], ['From rest', 0, 2.5]].forEach(([l, u, a]) => {
      const b = document.createElement('button'); b.className = 'chip'; b.textContent = l;
      b.onclick = () => { sU.set(u, false); sA.set(a, false); st.u = u; st.a = a; restart(); };
      presets.append(b);
    });
    controls.append(presets);

    const outPanel = ctx.panel('Live measurements');
    const show = ctx.readouts(outPanel, [
      { key: 't', label: 'Elapsed time', unit: 's' }, { key: 'x', label: 'Displacement s', unit: 'm', hl: true },
      { key: 'v', label: 'Velocity v', unit: 'm/s', hl: true }, { key: 'a', label: 'Acceleration a', unit: 'm/s²' },
      { key: 'd', label: 'Distance travelled', unit: 'm' }, { key: 'sp', label: 'Speed |v|', unit: 'm/s' },
      { key: 'eq', label: 'Formula in use', wide: true },
    ]);

    const xt = ctx.graph('Position–time (x–t)', { xLabel: 'time t (s)', yLabel: 'position x (m)', series: [{ name: 'Measured', color: '--series-1' }, { name: 'Prediction', color: '--text-3', dash: [4, 5] }] });
    const vt = ctx.graph('Velocity–time (v–t)', { xLabel: 'time t (s)', yLabel: 'velocity v (m/s)', series: [{ name: 'Measured', color: '--series-2' }, { name: 'Prediction', color: '--text-3', dash: [4, 5] }] });
    const table = ctx.table(['t (s)', 'x (m)', 'v (m/s)', 'a (m/s²)', 'distance (m)']);

    let lastSample = -1;
    const loop = createLoop({
      step: (dt) => { st.t = Math.min(st.T, st.t + dt); return st.t < st.T; },
      render: () => update(),
      onState: (p) => tr.setPlaying(p),
    });
    const tr = ctx.transport({
      onPlay: () => { if (st.t >= st.T) restart(); loop.play(); },
      onPause: () => loop.pause(),
      onReset: () => restart(),
    });

    function bounds() {
      let lo = 0, hi = 0;
      for (let i = 0; i <= 200; i++) { const x = position(st.u, st.a, (st.T * i) / 200); lo = Math.min(lo, x); hi = Math.max(hi, x); }
      const pad = Math.max(2, (hi - lo) * 0.08);
      return [lo - pad, hi + pad];
    }
    let range = bounds();

    function restart() {
      loop.pause(); st.t = 0; lastSample = -1; range = bounds();
      xt.clear(); vt.clear();
      const pred = [], predV = [];
      for (let i = 0; i <= 100; i++) { const t = (st.T * i) / 100; pred.push([t, position(st.u, st.a, t)]); predV.push([t, velocity(st.u, st.a, t)]); }
      xt.set(1, pred); vt.set(1, predV);
      update();
    }

    function update() {
      const t = st.t, x = position(st.u, st.a, t), v = velocity(st.u, st.a, t), d = distanceTravelled(st.u, st.a, t);
      tr.setTime(t);
      show({ t, x, v, a: st.a, d, sp: Math.abs(v), eq: `s = ${fmt(st.u, 1)}×${fmt(t, 2)} + ½×${fmt(st.a, 1)}×${fmt(t, 2)}²` });
      // graph sampling every 0.05 s of sim time
      const k = Math.floor(t / 0.05);
      if (k !== lastSample) {
        for (let j = lastSample + 1; j <= k; j++) { const tj = Math.min(j * 0.05, t); xt.push(0, tj, position(st.u, st.a, tj)); vt.push(0, tj, velocity(st.u, st.a, tj)); }
        lastSample = k;
      }
      xt.setMarker(t, x); vt.setMarker(t, v);
      draw(t, x, v);
      // table every 0.5 s up to t
      const rows = [];
      for (let tt = 0; tt <= t + 1e-9; tt += 0.5) rows.push([tt.toFixed(1), position(st.u, st.a, tt), velocity(st.u, st.a, tt), st.a, distanceTravelled(st.u, st.a, tt)]);
      table.setRows(rows, 'Readings every 0.5 s (like a ticker-timer tape).');
      const tr0 = st.a !== 0 ? -st.u / st.a : null;
      ctx.observe([
        st.a === 0 ? 'Acceleration is zero, so velocity stays constant and the x–t graph is a straight line.' :
          Math.sign(v) === Math.sign(st.a) || v === 0 ? 'Velocity and acceleration point the same way — the cart is <strong>speeding up</strong>.' : 'Velocity and acceleration point in opposite directions — the cart is <strong>slowing down</strong>.',
        tr0 && tr0 > 0 && tr0 < st.T ? `The cart stops momentarily at t = ${fmt(tr0, 2)} s (where the v–t line crosses zero) and then reverses.` : 'The cart does not change direction during this run.',
        `Distance travelled (${fmt(d, 2)} m) ${Math.abs(d - Math.abs(x)) < 0.01 ? 'equals' : 'is greater than'} the size of the displacement (${fmt(Math.abs(x), 2)} m).`,
        `The dots on the track are 0.5 s apart — ${st.a > 0 ? 'their spacing grows' : st.a < 0 ? 'their spacing changes' : 'their spacing is equal'} because velocity ${st.a === 0 ? 'is constant' : 'changes'}.`,
      ]);
      ctx.calc(`<div class="stack" style="gap:10px">
        <div><span class="formula">v = u + a·t = ${fmt(st.u, 2)} + (${fmt(st.a, 2)})(${fmt(t, 2)}) = <span class="hl">${fmt(v, 2)} m/s</span></span></div>
        <div><span class="formula">s = u·t + ½·a·t² = (${fmt(st.u, 2)})(${fmt(t, 2)}) + ½(${fmt(st.a, 2)})(${fmt(t, 2)})² = <span class="hl">${fmt(x, 2)} m</span></span></div>
        <div><span class="formula">v² = u² + 2·a·s → ${fmt(v * v, 2)} = ${fmt(st.u * st.u, 2)} + 2(${fmt(st.a, 2)})(${fmt(x, 2)}) = ${fmt(st.u * st.u + 2 * st.a * x, 2)} ✓</span></div>
        ${t > 0 ? `<div><span class="formula">average velocity = s / t = ${fmt(x, 2)} / ${fmt(t, 2)} = <span class="hl">${fmt(x / t, 2)} m/s</span></span></div>` : ''}
      </div>`);
    }

    function draw(t, x, v) {
      const W = view.state.w, H = view.state.h;
      const [lo, hi] = range;
      const L = 36, R = W - 24, trackY = H * 0.62;
      const X = (m) => L + ((m - lo) / (hi - lo)) * (R - L);
      g.clearRect(0, 0, W, H);
      const text3 = cssVar('--text-3'), border = cssVar('--border-strong'), acc = cssVar('--series-1'), vio = cssVar('--series-2'), text = cssVar('--text');
      // track
      g.fillStyle = cssVar('--surface-3'); roundRect(g, L - 10, trackY, R - L + 20, 10, 5); g.fill();
      // scale ticks
      g.font = `11px ${cssVar('--font-mono')}`; g.fillStyle = text3; g.textAlign = 'center'; g.strokeStyle = border; g.lineWidth = 1;
      const span = hi - lo, step = span > 200 ? 50 : span > 80 ? 20 : span > 30 ? 10 : span > 12 ? 5 : 2;
      for (let m = Math.ceil(lo / step) * step; m <= hi; m += step) {
        const px = X(m); g.beginPath(); g.moveTo(px, trackY + 14); g.lineTo(px, trackY + (m === 0 ? 30 : 22)); g.stroke();
        g.fillText(`${m} m`, px, trackY + 42);
      }
      g.fillStyle = cssVar('--accent'); g.fillText('start', X(0), trackY + 58);
      // ticker dots
      g.fillStyle = vio;
      for (let tt = 0; tt <= t + 1e-9; tt += 0.5) { g.beginPath(); g.arc(X(position(st.u, st.a, tt)), trackY + 5, 2.6, 0, Math.PI * 2); g.fill(); }
      // cart
      const cx = X(x), cw = 54, ch = 26, cy = trackY - ch - 8;
      g.fillStyle = acc; roundRect(g, cx - cw / 2, cy, cw, ch, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.25)'; roundRect(g, cx - cw / 2 + 6, cy + 5, cw - 12, 7, 3); g.fill();
      g.fillStyle = text; [-15, 15].forEach((o) => { g.beginPath(); g.arc(cx + o, trackY - 4, 6, 0, Math.PI * 2); g.fill(); });
      // vectors
      const vs = Math.min(1, 160 / Math.max(10, Math.abs(st.u) + Math.abs(st.a) * st.T)) * 6;
      if (Math.abs(v) > 0.01) { arrow(g, cx, cy - 18, cx + v * vs, cy - 18, acc, 3.5); g.fillStyle = acc; g.textAlign = 'left'; g.font = `600 12px ${cssVar('--font-sans')}`; g.fillText(`v = ${fmtSigned(v, 1)} m/s`, Math.min(cx + v * vs, cx) , cy - 30); }
      if (Math.abs(st.a) > 0.01) { arrow(g, cx, cy - 48, cx + st.a * 14, cy - 48, vio, 3); g.fillStyle = vio; g.textAlign = 'left'; g.fillText(`a = ${fmtSigned(st.a, 1)} m/s²`, Math.min(cx + st.a * 14, cx), cy - 58); }
    }

    const onResize = () => { view.fit(); update(); };
    window.addEventListener('resize', onResize);
    restart();
    return {
      snapshot: () => ({ inputs: { 'u (m/s)': st.u, 'a (m/s²)': st.a, 't (s)': +st.t.toFixed(2) }, outputs: { 'displacement (m)': position(st.u, st.a, st.t), 'velocity (m/s)': velocity(st.u, st.a, st.t), 'distance (m)': distanceTravelled(st.u, st.a, st.t) } }),
      destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); },
    };
  },
};
