// Series & Parallel Circuits — three bulbs, individual switches, live current and brightness.
import { createLoop, setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { solveCircuit } from './physics-math.js';

export default {
  title: 'Series & Parallel Circuits',
  intro: 'Three bulbs, one battery, two ways to connect them. Switch between <strong>series</strong> and <strong>parallel</strong>, change each bulb’s resistance, and switch individual bulbs off. The circuit solver calculates every current, voltage and power — and the bulbs glow accordingly.',
  objectives: [
    'Calculate equivalent resistance in series (<strong>R = R₁ + R₂ + R₃</strong>) and in parallel (<strong>1/R = 1/R₁ + 1/R₂ + 1/R₃</strong>).',
    'Explain why the <strong>current is the same</strong> everywhere in a series circuit, while <strong>voltage is the same</strong> across parallel branches.',
    'Predict what happens to the other bulbs when one is switched off in each arrangement.',
    'Explain why household wiring uses parallel circuits.',
  ],
  theory: `<p>In a <strong>series</strong> circuit the components form a single loop. The same current flows through each one, and the battery’s voltage is shared between them: V = V₁ + V₂ + V₃. Resistances add: R<sub>s</sub> = R₁ + R₂ + R₃.</p>
    <p>In a <strong>parallel</strong> circuit each component has its own branch connected directly across the battery, so each gets the full voltage. The branch currents add: I = I₁ + I₂ + I₃, and the equivalent resistance is smaller than the smallest branch: 1/R<sub>p</sub> = 1/R₁ + 1/R₂ + 1/R₃.</p>
    <p>A bulb’s brightness depends on the power it receives, P = V·I = I²R.</p>`,
  formulas: ['f-series', 'f-parallel', 'f-ohm', 'f-elec-power'],
  variables: {
    independent: ['Circuit arrangement', 'Battery voltage', 'Each bulb’s resistance', 'Bulb switches'],
    dependent: ['Total current', 'Current, voltage and power of each bulb', 'Equivalent resistance'],
    controlled: ['Bulb resistance treated as constant (ohmic model)', 'Ideal connecting wires'],
  },
  level: 10,
  stageNote: 'Bulb glow is proportional to the electrical power it receives. Click a bulb to switch it on or off. Optional internal resistance models a real battery.',
  observationPrompt: 'Switch off one bulb in series, then in parallel. What happens to the remaining bulbs each time?',
  explanation: `<p>Adding bulbs in <strong>series</strong> adds resistance, so the total current falls and each bulb gets a smaller share of the voltage — every bulb dims. Break the loop anywhere (open one switch) and current stops everywhere: all bulbs go out.</p>
    <p>Adding bulbs in <strong>parallel</strong> adds extra paths for current, so the total resistance falls and the battery supplies more current. Each bulb still has the full battery voltage, so (with an ideal battery) each stays just as bright, and switching one off does not affect the others.</p>
    <p>With internal resistance turned on, a real battery’s terminal voltage drops as it supplies more current — so even parallel bulbs dim slightly when many are connected. This is why a battery runs down faster when powering many parallel loads.</p>`,
  applications: [
    ['House wiring', 'Lights and sockets are wired in parallel so each gets the full 230 V and can be switched independently.'],
    ['Decorative light strings', 'Cheap strings wire bulbs in series — one failed bulb can make the whole string go dark.'],
    ['Battery packs', 'Cells in series add voltage (a 9 V battery is six 1.5 V cells); cells in parallel provide more current for longer.'],
  ],
  quiz: [
    { q: 'Resistors of 4 Ω and 4 Ω are connected in parallel. The equivalent resistance is…', options: ['8 Ω', '4 Ω', '2 Ω', '16 Ω'], answer: 2, explain: '1/R = 1/4 + 1/4 = 1/2, so R = 2 Ω.' },
    { q: 'In a series circuit, which quantity is the same for every component?', options: ['Voltage', 'Current', 'Power', 'Resistance'], answer: 1, explain: 'There is only one path, so the same current flows through each component.' },
    { q: 'One bulb in a parallel circuit is switched off. The other bulbs…', options: ['go out', 'become dimmer', 'stay lit (same brightness with an ideal battery)', 'become brighter'], answer: 2, explain: 'Each branch is connected directly across the battery and is independent.' },
    { q: 'Three identical bulbs are in series across 12 V. The voltage across each is…', options: ['12 V', '6 V', '4 V', '36 V'], answer: 2, explain: 'The voltage is shared equally: 12 / 3 = 4 V each.' },
  ],

  mount(ctx) {
    const st = { mode: 'series', V: 6, r: 0, bulbs: [{ R: 6, on: true }, { R: 6, on: true }, { R: 6, on: true }], glowT: 0 };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 9, 300); const g = view.ctx;

    const c = ctx.panel('Experiment controls');
    ctx.segmented(c, { label: 'Arrangement', options: [['series', 'Series'], ['parallel', 'Parallel']], value: st.mode, onChange: (v) => { st.mode = v; update(); } });
    ctx.slider(c, { key: 'V', label: 'Battery voltage', min: 1.5, max: 12, step: 0.5, value: st.V, unit: 'V', onChange: (v) => { st.V = v; refreshGraphs(); update(); } });
    const toggles = st.bulbs.map((b, k) => ctx.slider(c, { key: `R${k}`, label: `Bulb ${k + 1} resistance`, min: 2, max: 30, step: 1, value: b.R, unit: 'Ω', onChange: (v) => { b.R = v; refreshGraphs(); update(); } }));
    const sw = st.bulbs.map((b, k) => ctx.toggle(c, { label: `Bulb ${k + 1} switch closed`, value: true, onChange: (v) => { b.on = v; update(); } }));
    ctx.slider(c, { key: 'r', label: 'Battery internal resistance', min: 0, max: 3, step: 0.1, value: 0, unit: 'Ω', hint: '0 = ideal battery', onChange: (v) => { st.r = v; refreshGraphs(); update(); } });

    const show = ctx.readouts(ctx.panel('Circuit measurements'), [
      { key: 'Req', label: 'Equivalent R', unit: 'Ω', hl: true }, { key: 'I', label: 'Total current', unit: 'A', hl: true, digits: 3 },
      { key: 'Vt', label: 'Terminal voltage', unit: 'V' }, { key: 'P', label: 'Total power', unit: 'W' },
      { key: 'state', label: 'Circuit status', wide: true },
    ]);
    const ig = ctx.graph('Total current vs number of identical bulbs', { xLabel: 'number of bulbs (each = bulb 1’s R)', yLabel: 'total current (A)', series: [{ name: 'Series', color: '--series-1' }, { name: 'Parallel', color: '--series-2' }], x: [1, 3] });
    const pg = ctx.graph('Power per bulb vs number of identical bulbs', { xLabel: 'number of bulbs', yLabel: 'power per bulb (W)', series: [{ name: 'Series', color: '--series-1' }, { name: 'Parallel', color: '--series-2' }], x: [1, 3] });
    const table = ctx.table(['bulb', 'R (Ω)', 'switch', 'I (A)', 'V (V)', 'P (W)', 'brightness']);

    function refreshGraphs() {
      const R = st.bulbs[0].R; const s = [], p = [], ps = [], pp = [];
      for (let n = 1; n <= 3; n++) {
        const L = Array.from({ length: n }, () => ({ R, on: true }));
        const a = solveCircuit('series', st.V, L, st.r), b = solveCircuit('parallel', st.V, L, st.r);
        s.push([n, a.I]); p.push([n, b.I]); ps.push([n, a.loads[0].P]); pp.push([n, b.loads[0].P]);
      }
      ig.set(0, s); ig.set(1, p); pg.set(0, ps); pg.set(1, pp);
    }

    function update() {
      const res = solveCircuit(st.mode, st.V, st.bulbs, st.r);
      const Pmax = (st.V * st.V) / Math.min(...st.bulbs.map((b) => b.R));
      show({ Req: res.Req, I: res.I, Vt: res.terminalV, P: res.loads.reduce((a, l) => a + l.P, 0), state: res.complete ? 'Complete — current flows' : 'Incomplete — no current' });
      table.setRows(st.bulbs.map((b, k) => [`Bulb ${k + 1}`, b.R, b.on ? 'closed' : 'open', res.loads[k].I, res.loads[k].V, res.loads[k].P, `${fmt((res.loads[k].P / Pmax) * 100, 0)}%`]), `${st.mode === 'series' ? 'Series' : 'Parallel'} circuit, ${st.V} V battery${st.r ? `, internal resistance ${st.r} Ω` : ''}. Brightness is relative to one bulb alone on the battery.`);
      draw(res, Pmax);
      const off = st.bulbs.filter((b) => !b.on).length;
      ctx.observe([
        st.mode === 'series' ? (off ? 'A switch is open, so the single loop is broken: <strong>no bulb lights</strong>.' : `The same current, ${fmt(res.I, 3)} A, flows through every bulb.`) : (off === 3 ? 'All branches are open — no current flows.' : `Each lit bulb has the full ${fmt(res.terminalV, 2)} V across it; the branch currents add to ${fmt(res.I, 3)} A.`),
        st.mode === 'series' ? `The voltages ${res.loads.map((l) => fmt(l.V, 2)).join(' + ')} add up to ${fmt(res.loads.reduce((a, l) => a + l.V, 0), 2)} V.` : `Equivalent resistance ${fmt(res.Req, 2)} Ω is smaller than the smallest active branch.`,
        st.mode === 'parallel' && off > 0 && off < 3 ? 'Switching a branch off leaves the other bulbs lit — that is why homes are wired in parallel.' : 'Click a bulb in the diagram to switch it on or off.',
      ]);
      const live = st.bulbs.filter((b) => b.on);
      ctx.calc(st.mode === 'series'
        ? `<div class="stack" style="gap:10px"><div><span class="formula">R<sub>s</sub> = ${st.bulbs.map((b) => b.R).join(' + ')} = <span class="hl">${fmt(res.Req, 2)} Ω</span></span></div>
           <div><span class="formula">I = V / (R<sub>s</sub> + r) = ${st.V} / (${fmt(res.Req, 2)} + ${st.r}) = <span class="hl">${fmt(res.complete ? st.V / (res.Req + st.r) : 0, 4)} A</span>${res.complete ? '' : ' (circuit open → 0 A)'}</span></div>
           ${st.bulbs.map((b, k) => `<div><span class="formula">V<sub>${k + 1}</sub> = I × R<sub>${k + 1}</sub> = ${fmt(res.I, 4)} × ${b.R} = ${fmt(res.loads[k].V, 3)} V</span></div>`).join('')}</div>`
        : `<div class="stack" style="gap:10px"><div><span class="formula">1/R<sub>p</sub> = ${live.length ? live.map((b) => `1/${b.R}`).join(' + ') : '0'} → R<sub>p</sub> = <span class="hl">${live.length ? fmt(res.Req, 3) + ' Ω' : '∞ (no branches)'}</span></span></div>
           <div><span class="formula">I = V / (R<sub>p</sub> + r) = <span class="hl">${fmt(res.I, 4)} A</span></span></div>
           ${st.bulbs.map((b, k) => `<div><span class="formula">I<sub>${k + 1}</sub> = V<sub>t</sub> / R<sub>${k + 1}</sub> = ${b.on ? `${fmt(res.terminalV, 3)} / ${b.R} = ${fmt(res.loads[k].I, 4)} A` : 'branch open → 0 A'}</span></div>`).join('')}</div>`);
    }

    let hit = [];
    function bulb(x, y, P, Pmax, on, label) {
      const glow = Math.min(1, P / Pmax);
      if (glow > 0.01) { const gr = g.createRadialGradient(x, y, 3, x, y, 60); gr.addColorStop(0, `rgba(255,214,102,${0.9 * glow})`); gr.addColorStop(1, 'rgba(255,214,102,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 60, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = cssVar('--sim-bg'); g.beginPath(); g.arc(x, y, 18, 0, Math.PI * 2); g.fill();
      g.fillStyle = `rgba(255,220,120,${0.08 + 0.85 * glow})`; g.strokeStyle = on ? cssVar('--text') : cssVar('--text-3'); g.lineWidth = 2;
      g.beginPath(); g.arc(x, y, 18, 0, Math.PI * 2); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(x - 12, y - 12); g.lineTo(x + 12, y + 12); g.moveTo(x + 12, y - 12); g.lineTo(x - 12, y + 12); g.stroke();
      g.fillStyle = cssVar('--text-2'); g.font = `600 11px ${cssVar('--font-sans')}`; g.textAlign = 'center';
      g.fillText(`${label}${on ? '' : ' (off)'}`, x, y + 34); g.font = `10px ${cssVar('--font-mono')}`; g.fillText(`${fmt(P, 2)} W`, x, y + 47);
      hit.push([x, y]);
    }

    function draw(res, Pmax) {
      const W = view.state.w, H = view.state.h; g.clearRect(0, 0, W, H); hit = [];
      const wire = cssVar('--text-2'), x0 = W * 0.1, x1 = W * 0.9, y0 = H * 0.15, y1 = H * 0.75, by = (y0 + y1) / 2;
      g.strokeStyle = res.complete ? wire : cssVar('--text-3'); g.lineWidth = 3;
      // battery on the left side
      const line = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
      if (st.mode === 'series') {
        line([[x0, by - 10], [x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, by + 10]]);
        const xs = [0.3, 0.5, 0.7].map((f) => x0 + (x1 - x0) * f);
        g.fillStyle = cssVar('--sim-bg'); xs.forEach((x) => g.fillRect(x - 20, y1 - 20, 40, 40));
        st.bulbs.forEach((b, k) => bulb(xs[k], y1, res.loads[k].P, Pmax, b.on, `B${k + 1}`));
      } else {
        line([[x0, by - 10], [x0, y0], [x1 - (x1 - x0) * 0.1, y0]]); line([[x0, by + 10], [x0, y1], [x1 - (x1 - x0) * 0.1, y1]]);
        const xs = [0.4, 0.62, 0.84].map((f) => x0 + (x1 - x0) * f);
        xs.forEach((x) => line([[x, y0], [x, y1]]));
        g.fillStyle = cssVar('--sim-bg'); xs.forEach((x) => g.fillRect(x - 20, by - 20, 40, 40));
        st.bulbs.forEach((b, k) => bulb(xs[k], by, res.loads[k].P, Pmax, b.on, `B${k + 1}`));
        g.fillStyle = cssVar('--text-3'); g.font = `10px ${cssVar('--font-mono')}`; g.textAlign = 'left';
        xs.forEach((x, k) => g.fillText(`${fmt(res.loads[k].I, 2)} A`, x + 6, y0 + 16));
      }
      g.fillStyle = cssVar('--sim-bg'); g.fillRect(x0 - 24, by - 14, 48, 28);
      g.strokeStyle = cssVar('--text'); g.lineWidth = 3; g.beginPath(); g.moveTo(x0 - 20, by - 6); g.lineTo(x0 + 20, by - 6); g.stroke();
      g.lineWidth = 6; g.beginPath(); g.moveTo(x0 - 10, by + 6); g.lineTo(x0 + 10, by + 6); g.stroke();
      g.fillStyle = cssVar('--text-2'); g.font = `600 12px ${cssVar('--font-sans')}`; g.textAlign = 'right'; g.fillText(`${st.V} V`, x0 - 28, by + 4);
      g.textAlign = 'center'; g.fillStyle = res.complete ? cssVar('--success') : cssVar('--danger'); g.font = `700 12px ${cssVar('--font-sans')}`;
      g.fillText(res.complete ? `I = ${fmt(res.I, 3)} A` : 'Circuit incomplete', (x0 + x1) / 2, y0 - 10);
    }

    canvas.addEventListener('click', (e) => {
      const r = canvas.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top;
      const k = hit.findIndex(([hx, hy]) => Math.hypot(hx - x, hy - y) < 26);
      if (k >= 0) sw[k].set(!st.bulbs[k].on);
    });
    canvas.setAttribute('aria-label', 'Circuit diagram. Click a bulb to toggle its switch; switches are also in the control panel.');
    void toggles;
    const loop = createLoop({ step: () => true, render: () => {}, dt: 1 });
    const onResize = () => { view.fit(); update(); };
    window.addEventListener('resize', onResize);
    refreshGraphs(); update();
    return {
      snapshot: () => { const res = solveCircuit(st.mode, st.V, st.bulbs, st.r); return { inputs: { arrangement: st.mode, 'V (V)': st.V, 'R₁/R₂/R₃ (Ω)': st.bulbs.map((b) => b.R).join(' / '), switches: st.bulbs.map((b) => (b.on ? 'on' : 'off')).join(' / ') }, outputs: { 'R eq (Ω)': res.Req, 'I total (A)': res.I, 'P₁/P₂/P₃ (W)': res.loads.map((l) => fmt(l.P, 2)).join(' / ') } }; },
      destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); },
    };
  },
};
