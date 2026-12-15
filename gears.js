// Gear Trains — speed, torque and direction through meshing gears.
import { createLoop, setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { gearTrain } from './eng-math.js';

export default {
  title: 'Gear Trains',
  level: 10,
  intro: 'Gears pass motion and turning force from one shaft to another. Choose the number of teeth on each gear in a one- or two-stage train and see the output speed, the output torque and the direction of rotation, all calculated from the tooth counts.',
  objectives: [
    'Calculate the <strong>gear ratio</strong> from the numbers of teeth.',
    'Explain the <strong>trade-off between speed and torque</strong>.',
    'Predict whether the output turns in the <strong>same or opposite direction</strong>.',
    'Find the <strong>overall ratio of a compound train</strong> and the effect of friction losses.',
  ],
  theory: `<p>Two meshing gears have the same tooth spacing, so their <strong>speeds are in the inverse ratio of their teeth</strong>: n₁ × T₁ = n₂ × T₂. The gear ratio is <strong>driven teeth ÷ driving teeth</strong>. If it is above 1 the output is slower but stronger.</p>
    <p>The ideal torque on the output is the input torque × the ratio, because power (torque × speed) stays the same. Real gears lose a few percent at each mesh, so torque out = torque in × ratio × efficiencyⁿ for n meshes.</p>
    <p>Each meshing pair reverses the direction of rotation. In a two-stage train the overall ratio is the product of the two stage ratios, and the output turns in the same direction as the input. This model uses spur gears and does not consider tooth shape, backlash or gear weight.</p>`,
  formulas: ['f-gear-ratio', 'f-power'],
  variables: { independent: ['Teeth on each gear', 'Number of stages', 'Input speed and torque', 'Efficiency per mesh'], dependent: ['Gear ratio', 'Output speed', 'Output torque', 'Direction'], controlled: ['Spur gears with the same tooth size'] },
  stageNote: 'The gears turn at speeds set by the tooth counts. A white mark on each gear helps you see the speed. ↻ means clockwise and ↺ anticlockwise (for the input turning clockwise). In the two-pair train, gears 2 and 3 are fixed to the same shaft (gear 2 is drawn behind gear 3).',
  observationPrompt: 'Make the driven gear larger. What happens to the output speed and torque? Switch to two stages: does the direction change?',
  explanation: `<p>The big gear has more teeth, so each of its turns needs many teeth of the small gear to pass: it turns slowly, but the same power is delivered, so the turning force is larger. A bicycle in low gear (big rear sprocket) is slow and strong for hills; high gear is fast and weak.</p>
    <p>A compound train can reach high ratios in a small space. The overall ratio multiplies, so two 4:1 stages give 16:1. The output direction is reversed at each mesh, so an even number of meshes brings it back to the original direction.</p>`,
  applications: [
    ['Bicycles and cars', 'Gears match the engine speed to the wheel speed and give strong torque for starting and hills.'],
    ['Clocks and watches', 'Gear trains reduce the speed in precise ratios to drive the second, minute and hour hands.'],
    ['Wind turbines', 'Gearboxes raise the slow rotor speed to the fast speed needed by the generator.'],
  ],
  quiz: [
    { q: 'A 12-tooth gear drives a 36-tooth gear. The output speed is…', options: ['3 times faster', '3 times slower', 'the same', '12 times slower'], answer: 1, explain: 'Ratio = 36 ÷ 12 = 3, so the output is 3 times slower.' },
    { q: 'When the output gear is slower, the torque is…', options: ['smaller', 'larger', 'the same', 'zero'], answer: 1, explain: 'Power stays about the same, so slower means more torque.' },
    { q: 'Two gears mesh directly. The output turns…', options: ['in the same direction', 'in the opposite direction', 'it does not turn', 'both are possible'], answer: 1, explain: 'Meshing gears turn in opposite directions.' },
    { q: 'A two-stage train has ratios 3 and 4. The overall ratio is…', options: ['7', '12', '1', '0.75'], answer: 1, explain: 'The stage ratios multiply: 3 × 4 = 12.' },
  ],

  mount(ctx) {
    const st = { stages: 1, t1: 12, t2: 36, t3: 10, t4: 30, rpm: 120, torque: 5, eff: 0.97, ang: 0 };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 8, 240); const g2 = view.ctx;
    const c = ctx.panel('Gear train');
    ctx.segmented(c, { label: 'Stages', options: [['1', 'One pair'], ['2', 'Two pairs (compound)']], value: '1', onChange: (k) => { st.stages = +k; update(); } });
    ctx.slider(c, { key: 't1', label: 'Gear 1 (driver) teeth', min: 8, max: 60, step: 1, value: st.t1, unit: '', digits: 0, onChange: (v) => { st.t1 = Math.round(v); update(); } });
    ctx.slider(c, { key: 't2', label: 'Gear 2 (driven) teeth', min: 8, max: 60, step: 1, value: st.t2, unit: '', digits: 0, onChange: (v) => { st.t2 = Math.round(v); update(); } });
    const c2 = ctx.panel('Second pair');
    ctx.slider(c2, { key: 't3', label: 'Gear 3 (on the same shaft as gear 2) teeth', min: 8, max: 60, step: 1, value: st.t3, unit: '', digits: 0, onChange: (v) => { st.t3 = Math.round(v); update(); } });
    ctx.slider(c2, { key: 't4', label: 'Gear 4 (output) teeth', min: 8, max: 60, step: 1, value: st.t4, unit: '', digits: 0, onChange: (v) => { st.t4 = Math.round(v); update(); } });
    const c3 = ctx.panel('Input');
    ctx.slider(c3, { key: 'rpm', label: 'Input speed', min: 10, max: 600, step: 5, value: st.rpm, unit: 'rpm', onChange: (v) => { st.rpm = v; update(); } });
    ctx.slider(c3, { key: 'torque', label: 'Input torque', min: 0.5, max: 50, step: 0.5, value: st.torque, unit: 'N·m', onChange: (v) => { st.torque = v; update(); } });
    ctx.slider(c3, { key: 'eff', label: 'Efficiency per mesh', min: 0.8, max: 1, step: 0.01, value: st.eff, unit: '', onChange: (v) => { st.eff = v; update(); } });
    const tr = ctx.transport({ onPlay: () => loop.play(), onPause: () => loop.pause(), onReset: () => { st.ang = 0; loop.pause(); draw(); }, showClock: false, extra: '<span class="small muted">Animation runs slower than real speed so you can see the teeth</span>' });
    // on-screen rotation: input turns at a fixed slow rate; others follow the exact tooth ratios
    const loop = createLoop({ dt: 1 / 60, onState: (p) => tr.setPlaying(p), step: (dt) => { st.ang += dt * 1.2 * Math.min(2.5, Math.max(0.4, st.rpm / 120)); }, render: () => draw() });
    const show = ctx.readouts(ctx.panel('Live measurements'), [{ key: 'ratio', label: 'Overall gear ratio', unit: ': 1', digits: 2, hl: true }, { key: 'rpm', label: 'Output speed', unit: 'rpm', digits: 1, hl: true }, { key: 'tq', label: 'Output torque', unit: 'N·m', digits: 2, hl: true }, { key: 'dir', label: 'Output direction', unit: '' }, { key: 'pin', label: 'Power in', unit: 'W', digits: 1 }, { key: 'pout', label: 'Power out', unit: 'W', digits: 1 }]);
    const gt = ctx.graph('Output speed and torque against the ratio (your input)', { xLabel: 'gear ratio', yLabel: 'output (rpm, N·m)', series: [{ name: 'output speed (rpm)', color: '--series-1' }, { name: 'output torque (N·m)', color: '--series-2' }], includeZero: true });
    const table = ctx.table(['Stage', 'Driver teeth', 'Driven teeth', 'Stage ratio']);
    const list = () => (st.stages === 1 ? [[st.t1, st.t2]] : [[st.t1, st.t2], [st.t3, st.t4]]);

    function update() {
      c2.hidden = st.stages === 1;
      const r = gearTrain(list(), st.rpm, st.torque, st.eff), pin = (st.torque * st.rpm * 2 * Math.PI) / 60, pout = (r.torqueOut * r.rpmOut * 2 * Math.PI) / 60;
      show({ ratio: r.ratio, rpm: r.rpmOut, tq: r.torqueOut, dir: r.reversed ? 'Opposite to the input' : 'Same as the input', pin, pout });
      const pts1 = [], pts2 = []; for (let k = 0.25; k <= 8; k += 0.25) { const q = gearTrain([[10, 10 * k]], st.rpm, st.torque, st.eff); pts1.push([k, q.rpmOut]); pts2.push([k, q.torqueOut]); } gt.set(0, pts1); gt.set(1, pts2); gt.setMarker(r.ratio, r.rpmOut);
      table.setRows(list().map(([a, b], i) => [i + 1, a, b, b / a]), `Overall ratio = ${fmt(r.ratio, 2)}.`);
      ctx.observe([`The overall ratio is ${fmt(r.ratio, 2)} : 1, so the output turns ${r.ratio > 1 ? 'slower' : r.ratio < 1 ? 'faster' : 'at the same speed'}: ${fmt(r.rpmOut, 1)} rpm from ${st.rpm} rpm.`, `The output torque is ${fmt(r.torqueOut, 2)} N·m compared with ${st.torque} N·m at the input${r.ratio > 1 ? ' — a stronger turning force' : r.ratio < 1 ? ' — a weaker turning force' : ''}.`, `The output turns ${r.reversed ? 'in the opposite direction to' : 'in the same direction as'} the input (${list().length} mesh${list().length > 1 ? 'es' : ''}).`, `Power out is ${fmt(pout, 1)} W compared with ${fmt(pin, 1)} W in: ${fmt(100 * pout / pin, 1)}% of the power gets through.`]);
      ctx.calc(`<div class="stack" style="gap:10px">${list().map(([a, b], i) => `<div><span class="formula">Stage ${i + 1} ratio = driven ÷ driver = ${b} ÷ ${a} = ${fmt(b / a, 3)}</span></div>`).join('')}<div><span class="formula">Output speed = ${st.rpm} ÷ ${fmt(r.ratio, 3)} = <span class="hl">${fmt(r.rpmOut, 1)} rpm</span></span></div><div><span class="formula">Output torque = ${st.torque} × ${fmt(r.ratio, 3)} × ${st.eff}<sup>${list().length}</sup> = <span class="hl">${fmt(r.torqueOut, 2)} N·m</span></span></div></div>`);
      draw();
    }
    function gearPath(cx, cy, r, teeth, rot, col, alpha) {
      const rt = r + 6, n = teeth; g2.save(); g2.translate(cx, cy); g2.rotate(rot); g2.beginPath();
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, w = 3.14159 / n * 0.5; g2.lineTo(Math.cos(a - w * 1.5) * r, Math.sin(a - w * 1.5) * r); g2.lineTo(Math.cos(a - w) * rt, Math.sin(a - w) * rt); g2.lineTo(Math.cos(a + w) * rt, Math.sin(a + w) * rt); g2.lineTo(Math.cos(a + w * 1.5) * r, Math.sin(a + w * 1.5) * r); }
      g2.closePath(); g2.globalAlpha = alpha; g2.fillStyle = col; g2.fill(); g2.globalAlpha = 1; g2.strokeStyle = cssVar('--border-strong'); g2.lineWidth = 1.5; g2.stroke(); g2.fillStyle = cssVar('--surface'); g2.beginPath(); g2.arc(0, 0, r * 0.28, 0, 6.283); g2.fill(); g2.strokeStyle = '#fff'; g2.lineWidth = 3; g2.beginPath(); g2.moveTo(0, 0); g2.lineTo(r * 0.8, 0); g2.stroke(); g2.restore();
    }
    function draw() {
      const W = view.state.w, H = view.state.h; g2.clearRect(0, 0, W, H);
      const L = list(), cols = ['rgba(96,165,250,.9)', 'rgba(167,139,250,.9)', 'rgba(52,211,153,.95)', 'rgba(251,191,36,.9)'];
      const names = L.length === 1 ? ['Gear 1 (input)', 'Gear 2 (output)'] : ['Gear 1 (input)', 'Gear 2', 'Gear 3 (same shaft as 2)', 'Gear 4 (output)'];
      const dirs = L.length === 1 ? [1, -1] : [1, -1, -1, 1], teeth = L.length === 1 ? [L[0][0], L[0][1]] : [L[0][0], L[0][1], L[1][0], L[1][1]];
      const perRow = Math.max(1, Math.floor(W / 190)), rows = Math.ceil(teeth.length / perRow), legendH = 8 + rows * 18, areaH = H - legendH - 12;
      const maxT = Math.max(...teeth), mod = Math.min(6, (areaH - 14) / (maxT + 2)); // r = teeth × mod / 2, so the biggest gear fits the height
      const rad = (t) => Math.max(10, (t * mod) / 2), cy = areaH / 2 + 4;
      const g = []; let x = 20 + rad(teeth[0]); const r1 = rad(teeth[0]), r2 = rad(teeth[1]);
      g.push({ x, r: r1, rot: st.ang, a: 1 }); const rot2 = -st.ang * (teeth[0] / teeth[1]); x += r1 + r2 + 4; g.push({ x, r: r2, rot: rot2, a: L.length === 2 ? 0.55 : 1 });
      if (L.length === 2) { const r3 = rad(teeth[2]), r4 = rad(teeth[3]); g.push({ x, r: r3, rot: rot2, a: 1 }); x += r3 + r4 + 4; g.push({ x, r: r4, rot: -rot2 * (teeth[2] / teeth[3]), a: 1 }); }
      const total = x + g[g.length - 1].r + 20, k = Math.min(1, W / total); g2.save(); g2.scale(k, k);
      g.forEach((q, i) => gearPath(q.x, cy / k, q.r, teeth[i], q.rot, cols[i], q.a));
      if (L.length === 2) { g2.fillStyle = cssVar('--text-3'); g2.fillRect(g[1].x - 3, cy / k - 3, 6, 6); }
      g2.restore();
      g2.font = `600 11px ${cssVar('--font-sans')}`; g2.textAlign = 'left';
      teeth.forEach((t, i) => { const cx = 10 + (i % perRow) * Math.floor((W - 20) / perRow), ry = H - legendH + 14 + Math.floor(i / perRow) * 18; g2.fillStyle = cols[i]; g2.fillRect(cx, ry - 9, 10, 10); g2.fillStyle = cssVar('--text'); g2.fillText(`${names[i]}: ${t} teeth ${dirs[i] > 0 ? '↻' : '↺'}`, cx + 15, ry); });
    }
    canvas.setAttribute('aria-label', 'Meshing gears with different numbers of teeth turning at different speeds.');
    const onResize = () => { view.fit(); draw(); }; window.addEventListener('resize', onResize);
    update();
    return { snapshot: () => { const r = gearTrain(list(), st.rpm, st.torque, st.eff); return { inputs: { stages: st.stages, teeth: list().flat().join('/'), 'rpm in': st.rpm, 'torque in': st.torque, 'efficiency': st.eff }, outputs: { ratio: r.ratio, 'rpm out': r.rpmOut, 'torque out': r.torqueOut } }; }, destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); } };
  },
};
