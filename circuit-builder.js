// Circuit Builder Board — choose how three resistors are connected, switch them on and off, and probe each one.
import { createLoop, setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { solveBuilder, TOPOLOGIES } from './physics-math.js';

export default {
  title: 'Circuit Builder Board',
  level: 10,
  intro: 'Build a circuit from a battery and three resistors by choosing how they are connected: all in series, all in parallel, or a mix of the two. Switch each resistor on or off, change the values, and read the voltage, current and power of every part. The board checks Kirchhoff’s rules for you.',
  objectives: [
    'Build <strong>series, parallel and mixed</strong> circuits and predict the total resistance.',
    'Apply <strong>Ohm’s law (V = IR)</strong> to each component.',
    'Verify <strong>Kirchhoff’s rules</strong>: currents entering a junction equal currents leaving, and voltages around a loop add up to the battery voltage.',
    'Show that the battery’s power equals the total power used by the resistors (<strong>conservation of energy</strong>).',
  ],
  theory: `<p>Components in <strong>series</strong> share one path, so the same current flows through each and the voltages add up to the battery voltage. Components in <strong>parallel</strong> each connect directly across the same two points, so each has the same voltage and the branch currents add up.</p>
    <p>For a <strong>mixed</strong> circuit, first replace each parallel group by its equivalent resistance (1/R = 1/R₂ + 1/R₃), then add the series parts: R = R₁ + R<sub>parallel</sub>. Find the total current I = V/R, then work back to find the voltage and current in each part.</p>
    <p><strong>Kirchhoff’s current rule:</strong> the current into a junction equals the current out. <strong>Kirchhoff’s voltage rule:</strong> the voltage drops around any closed loop add up to the battery’s voltage. This board uses an ideal battery (no internal resistance) and fixed connection patterns; it is not a free-form wiring tool.</p>`,
  formulas: ['f-ohm', 'f-series', 'f-parallel', 'f-elec-power'],
  variables: { independent: ['How the resistors are connected', 'Battery voltage', 'Value of each resistor', 'Which switches are closed'], dependent: ['Total resistance and current', 'Voltage, current and power of each resistor'], controlled: ['Ideal battery and wires', 'Constant resistance (ohmic components)'] },
  stageNote: 'Resistors glow with the power they dissipate. An open switch shows the resistor greyed out. The highlighted resistor is the one shown in the probe readout.',
  observationPrompt: 'Choose “R1 in series with (R2 ∥ R3)” with R1 = 2 Ω, R2 = R3 = 4 Ω and 12 V. What is the current in R2? Now open the switch on R3. What happens to R1 and R2?',
  explanation: `<p>In the mixed circuit R₁ carries the whole current because it is in series with the battery, and the current then splits between R₂ and R₃. If R₂ and R₃ are equal the current splits evenly. Opening one branch of a parallel pair makes the total resistance rise, so the total current falls and R₁ gets less current, but the remaining branch still has the same voltage as before only if it is directly across the battery.</p>
    <p>The checks at the bottom show that the numbers are not just consistent with Ohm’s law but with energy: the battery supplies exactly as much power as the resistors use. The graph shows that every current is proportional to the battery voltage because the resistors are ohmic.</p>`,
  applications: [
    ['Home wiring', 'Sockets are in parallel with each other, and each is in series with a fuse or circuit breaker.'],
    ['Electronic circuits', 'Voltage dividers (series pairs) set the right voltage for sensors and chips.'],
    ['Fault finding', 'Electricians use the rules for current and voltage to find which part of a circuit has failed.'],
  ],
  quiz: [
    { q: 'Three 6 Ω resistors are connected in parallel. The total resistance is…', options: ['18 Ω', '6 Ω', '2 Ω', '0.5 Ω'], answer: 2, explain: '1/R = 3/6 = 1/2, so R = 2 Ω.' },
    { q: 'In a series circuit, the quantity that is the same through every resistor is…', options: ['voltage', 'current', 'power', 'resistance'], answer: 1, explain: 'There is only one path for the charge.' },
    { q: 'A 12 V battery is connected to a 2 Ω resistor in series with a pair of 4 Ω resistors in parallel. The total current is…', options: ['1.5 A', '2 A', '3 A', '6 A'], answer: 2, explain: 'R = 2 + 2 = 4 Ω, so I = 12 / 4 = 3 A.' },
    { q: 'Kirchhoff’s current rule is really a statement about conservation of…', options: ['energy', 'charge', 'mass', 'momentum'], answer: 1, explain: 'Charge cannot pile up at a junction, so what flows in must flow out.' },
  ],

  mount(ctx) {
    const st = { top: 'r1ThenPar', V: 12, R: [2, 4, 4], on: [true, true, true], probe: 0, ph: 0 };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 9, 270); const g = view.ctx;
    const c = ctx.panel('Connections');
    ctx.segmented(c, { label: 'How are the resistors connected?', options: Object.entries(TOPOLOGIES), value: st.top, onChange: (v) => { st.top = v; update(); } });
    ctx.slider(c, { key: 'V', label: 'Battery voltage', min: 1, max: 24, step: 0.5, value: st.V, unit: 'V', onChange: (v) => { st.V = v; update(); } });
    const rc = ctx.panel('Resistors and switches');
    [0, 1, 2].forEach((i) => { ctx.slider(rc, { key: 'R' + (i + 1), label: `R${i + 1}`, min: 1, max: 20, step: 0.5, value: st.R[i], unit: 'Ω', onChange: (v) => { st.R[i] = v; update(); } }); ctx.toggle(rc, { label: `Switch ${i + 1} closed`, value: true, onChange: (v) => { st.on[i] = v; update(); } }); });
    ctx.segmented(rc, { label: 'Probe', options: [['0', 'R1'], ['1', 'R2'], ['2', 'R3']], value: '0', onChange: (v) => { st.probe = +v; update(); } });
    const loop = createLoop({ dt: 1 / 30, step: (dt) => { st.ph += dt; }, render: () => draw() });
    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'Req', label: 'Total resistance', unit: 'Ω', digits: 2, hl: true }, { key: 'I', label: 'Battery current', unit: 'A', digits: 3, hl: true }, { key: 'P', label: 'Battery power', unit: 'W', digits: 2 },
      { key: 'pv', label: 'Probe: voltage across', unit: 'V', digits: 3 }, { key: 'pi', label: 'Probe: current through', unit: 'A', digits: 3 }, { key: 'pp', label: 'Probe: power in', unit: 'W', digits: 3 },
    ]);
    const gi = ctx.graph('Current in each resistor against battery voltage', { xLabel: 'battery voltage (V)', yLabel: 'current (A)', series: [{ name: 'R1', color: '--series-1' }, { name: 'R2', color: '--series-2' }, { name: 'R3', color: '--series-3' }], x: [0, 24], includeZero: true });
    const gp = ctx.graph('Total power against battery voltage', { xLabel: 'battery voltage (V)', yLabel: 'power (W)', series: [{ name: 'P = V²/R', color: '--series-4' }], x: [0, 24], includeZero: true });
    const table = ctx.table(['Resistor', 'R (Ω)', 'Switch', 'V (V)', 'I (A)', 'P (W)']);

    const solve = (V = st.V) => solveBuilder(st.top, V, st.R, st.on);
    function update() {
      const s = solve(), p = s.parts[st.probe], tp = s.parts.reduce((a, q) => a + q.P, 0);
      show({ Req: Number.isFinite(s.Req) ? s.Req : '∞ (open)', I: s.I, P: s.P, pv: p.V, pi: p.I, pp: p.P });
      for (let i = 0; i < 3; i++) { const a = []; for (let V = 0; V <= 24; V += 2) a.push([V, solve(V).parts[i].I]); gi.set(i, a); } gi.setMarker(st.V, p.I);
      const pw = []; for (let V = 0; V <= 24; V += 2) pw.push([V, solve(V).P]); gp.set(0, pw); gp.setMarker(st.V, s.P);
      table.setRows(s.parts.map((q, i) => [`R${i + 1}`, q.r, q.on ? 'closed' : 'open', q.V, q.I, q.P]), `Battery: ${fmt(st.V, 1)} V, ${fmt(s.I, 3)} A, ${fmt(s.P, 2)} W. Sum of resistor power: ${fmt(tp, 2)} W.`);
      const kcl = st.top === 'series' ? 'same current in all' : st.top === 'parallel' ? `${fmt(s.parts[0].I, 3)} + ${fmt(s.parts[1].I, 3)} + ${fmt(s.parts[2].I, 3)} = ${fmt(s.parts.reduce((a, q) => a + q.I, 0), 3)} A` : (() => { const sg = st.top === 'r1ThenPar' ? 0 : 2, pr = st.top === 'r1ThenPar' ? [1, 2] : [0, 1]; return `${fmt(s.parts[sg].I, 3)} A = ${fmt(s.parts[pr[0]].I, 3)} + ${fmt(s.parts[pr[1]].I, 3)} A`; })();
      const kvl = st.top === 'series' ? `${s.parts.map((q) => fmt(q.V, 2)).join(' + ')} = ${fmt(s.parts.reduce((a, q) => a + q.V, 0), 2)} V` : st.top === 'parallel' ? `each resistor: ${fmt(st.V, 2)} V (closed ones)` : (() => { const sg = st.top === 'r1ThenPar' ? 0 : 2, pr = st.top === 'r1ThenPar' ? 1 : 0; return `${fmt(s.parts[sg].V, 2)} + ${fmt(s.parts[pr].V, 2)} = ${fmt(s.parts[sg].V + s.parts[pr].V, 2)} V`; })();
      ctx.observe([s.I === 0 ? 'No current flows: a switch is open in the only path (or in every branch).' : `Total resistance ${fmt(s.Req, 2)} Ω, so the battery supplies ${fmt(s.I, 3)} A at ${fmt(st.V, 1)} V (${fmt(s.P, 2)} W).`,
        `Probe on R${st.probe + 1}: ${fmt(p.V, 3)} V across it, ${fmt(p.I, 3)} A through it, ${fmt(p.P, 3)} W.`, s.I ? `Current rule: ${kcl}. Voltage rule: ${kvl}.` : 'Close the switches to see the rules checked.']);
      ctx.calc(`<div class="stack" style="gap:10px"><div><span class="formula">${TOPOLOGIES[st.top]}: R = <span class="hl">${Number.isFinite(s.Req) ? fmt(s.Req, 3) + ' Ω' : 'open circuit'}</span></span></div><div><span class="formula">I = V/R = ${fmt(st.V, 1)} / ${Number.isFinite(s.Req) ? fmt(s.Req, 3) : '∞'} = ${fmt(s.I, 3)} A</span></div><div><span class="formula">Current rule: ${kcl}</span></div><div><span class="formula">Voltage rule: ${kvl}</span></div><div><span class="formula">Power check: battery ${fmt(s.P, 3)} W = resistors ${fmt(tp, 3)} W</span></div></div>`);
      if (!loop.running) loop.play(); else draw();
    }
    function draw() {
      const W = view.state.w, H = view.state.h, s = solve(); g.clearRect(0, 0, W, H);
      const wire = cssVar('--text-2'), box = (x, y, i, vertical) => { const q = s.parts[i], bw = vertical ? 34 : 74, bh = vertical ? 74 : 34, glow = Math.min(1, q.P / 40), pr = i === st.probe;
        g.fillStyle = q.on ? `rgba(251,191,36,${0.12 + 0.7 * glow})` : 'rgba(120,120,140,.12)'; g.strokeStyle = pr ? '#22d3ee' : q.on ? cssVar('--text') : cssVar('--text-3'); g.lineWidth = pr ? 3 : 2; g.fillRect(x - bw / 2, y - bh / 2, bw, bh); g.strokeRect(x - bw / 2, y - bh / 2, bw, bh);
        g.fillStyle = cssVar('--text'); g.font = `700 12px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText(`R${i + 1} ${fmt(q.r, 1)}Ω`, x, y - 2); g.font = `10px ${cssVar('--font-mono')}`; g.fillStyle = cssVar('--text-2'); g.fillText(q.on ? `${fmt(q.V, 2)}V ${fmt(q.I, 2)}A` : 'open', x, y + 11); };
      const ln = (pts) => { g.strokeStyle = wire; g.lineWidth = 2.5; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
      const L = 60, R = W - 60, T = H * 0.25, B = H * 0.8, M = H / 2;
      // battery
      ln([[L, M - 18], [L, T], [R, T]].slice(0, 2)); ln([[L, M + 18], [L, B]]); g.strokeStyle = cssVar('--text'); g.lineWidth = 3; g.beginPath(); g.moveTo(L - 16, M - 18); g.lineTo(L + 16, M - 18); g.stroke(); g.beginPath(); g.moveTo(L - 9, M - 8); g.lineTo(L + 9, M - 8); g.stroke(); g.fillStyle = cssVar('--text'); g.font = `700 12px ${cssVar('--font-sans')}`; g.textAlign = 'left'; g.fillText(`${fmt(st.V, 1)} V`, L + 20, M - 10); g.fillText('+', L - 28, M - 14);
      const cx = W / 2;
      if (st.top === 'series') { ln([[L, T], [R, T], [R, B], [L, B]]); [0.3, 0.5, 0.7].forEach((f, i) => box(L + (R - L) * f, T, i)); }
      else if (st.top === 'parallel') { ln([[L, T], [R, T]]); ln([[L, B], [R, B]]); [0.3, 0.5, 0.7].forEach((f, i) => { const x = L + (R - L) * f; ln([[x, T], [x, B]]); box(x, M, i, true); }); }
      else { const single = st.top === 'r1ThenPar' ? 0 : 2, pair = st.top === 'r1ThenPar' ? [1, 2] : [0, 1]; ln([[L, T], [R, T]]); ln([[L, B], [R, B]]);
        if (st.top === 'r1ThenPar') { const x1 = L + (R - L) * 0.35, x2 = L + (R - L) * 0.62, x3 = L + (R - L) * 0.85; box(x1, T, single); ln([[x2, T], [x2, B]]); ln([[x3, T], [x3, B]]); box(x2, M, pair[0], true); box(x3, M, pair[1], true); }
        else { const x1 = L + (R - L) * 0.28, x2 = L + (R - L) * 0.5, x3 = L + (R - L) * 0.8; ln([[x1, T], [x1, B]]); ln([[x2, T], [x2, B]]); box(x1, M, pair[0], true); box(x2, M, pair[1], true); box(x3, T, single); } }
      // current dots on the top wire
      if (s.I > 0) { const sp = 40 + s.I * 30, n = 16; g.fillStyle = '#22d3ee'; for (let i = 0; i < n; i++) { const x = L + ((((i * (R - L)) / n + st.ph * sp) % (R - L)) + (R - L)) % (R - L); g.beginPath(); g.arc(x, T - 28, 2.5, 0, 6.283); g.fill(); } g.fillStyle = cssVar('--text-3'); g.font = `10px ${cssVar('--font-sans')}`; g.textAlign = 'right'; g.fillText('moving charge (speed ∝ battery current)', R, T - 38); void cx; }
    }
    canvas.setAttribute('aria-label', 'A battery and three resistors connected in the chosen arrangement, with voltage and current labelled.');
    const onResize = () => { view.fit(); draw(); }; window.addEventListener('resize', onResize);
    update();
    return { snapshot: () => { const s = solve(); return { inputs: { circuit: TOPOLOGIES[st.top], 'V': st.V, 'R1 R2 R3': st.R.join(', '), switches: st.on.map((o) => (o ? 'on' : 'off')).join(', ') }, outputs: { 'total R': Number.isFinite(s.Req) ? s.Req : 'open', 'current A': s.I, 'power W': s.P } }; }, destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); } };
  },
};
