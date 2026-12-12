// Ohm's Law Bench — battery, switch, ammeter, voltmeter and a resistor or filament bulb.
import { createLoop, setupCanvas, roundRect } from './simulation-engine.js';
import { cssVar, linearFit } from './chart-engine.js';
import { fmt, toast } from './ui.js';
import { ohmCurrent } from './physics-math.js';

const BULB_BETA = 0.12; // filament resistance rises with voltage (heating) — simplified model

export default {
  title: "Ohm's Law Bench",
  intro: 'Build up a classic school experiment: a variable battery drives current through a resistor while an ammeter and a voltmeter take readings. Record several readings, plot your own V–I graph, and find the resistance from its slope. Then swap in a filament bulb to see a component that does <em>not</em> obey Ohm’s law.',
  objectives: [
    'Connect an <strong>ammeter in series</strong> and a <strong>voltmeter in parallel</strong> (correct meter placement).',
    'Verify <strong>Ohm’s law</strong>: V ∝ I for a resistor at constant temperature.',
    'Find resistance from the slope of a V–I graph.',
    'Calculate electrical power <strong>P = V·I</strong> and relate it to bulb brightness.',
  ],
  theory: `<p><strong>Current (I)</strong> is the rate of flow of charge, I = Q/t, measured in amperes (A). <strong>Potential difference (V)</strong> is the work done per unit charge, measured in volts (V). <strong>Resistance (R)</strong> opposes current and is measured in ohms (Ω).</p>
    <p><strong>Ohm’s law:</strong> for a conductor at constant temperature, the current is directly proportional to the potential difference across it: <strong>V = I·R</strong>. A graph of V against I is a straight line through the origin whose slope is R.</p>
    <p>A bulb’s filament gets hotter as more current flows, and its resistance rises — so its V–I graph curves. It is a <em>non-ohmic</em> component.</p>`,
  formulas: ['f-ohm', 'f-charge', 'f-elec-power'],
  variables: {
    independent: ['Battery voltage V (V)', 'Resistance R (Ω)', 'Component type'],
    dependent: ['Current I (A)', 'Power P (W)'],
    controlled: ['Temperature of the resistor (for ohmic behaviour)', 'Ideal meters and wires'],
  },
  level: 10,
  stageNote: 'Moving dots show electrons, which drift from the negative terminal towards the positive terminal; conventional current (arrow) is drawn the other way. Dot speed is proportional to current.',
  observationPrompt: 'Record at least five readings with the resistor, then five with the bulb. Compare the two V–I graphs.',
  explanation: `<p>For the resistor, every reading you take satisfies V/I = R, so the points lie on a straight line through the origin and the best-fit slope equals the resistance. Doubling the voltage doubles the current.</p>
    <p>For the filament bulb, higher voltage means more power, P = V·I, so the filament heats up. Hotter metal atoms vibrate more and obstruct the electrons more, so resistance rises and the graph bends: equal steps in voltage give smaller and smaller increases in current.</p>
    <p>The ammeter must be in series so the same current flows through it; it has (ideally) zero resistance. The voltmeter is connected in parallel across the component to measure the potential difference between its ends; it has (ideally) infinite resistance so it draws no current.</p>`,
  applications: [
    ['Fuses and circuit breakers', 'Fuse ratings are chosen with I = P/V so they melt before wires overheat.'],
    ['Phone chargers', 'Chargers regulate voltage and current to deliver the right power to the battery safely.'],
    ['Dimmer switches and sensors', 'Variable resistors control brightness; thermistors and LDRs change resistance with temperature or light.'],
  ],
  quiz: [
    { q: 'A 6 V battery is connected across a 3 Ω resistor. The current is…', options: ['0.5 A', '2 A', '9 A', '18 A'], answer: 1, explain: 'I = V/R = 6/3 = 2 A.' },
    { q: 'How must a voltmeter be connected?', options: ['In series with the component', 'In parallel across the component', 'Directly across the ammeter', 'Anywhere in the circuit'], answer: 1, explain: 'A voltmeter measures the potential difference between two points, so it goes across (in parallel with) the component.' },
    { q: 'The slope of a V–I graph (V on the y-axis) for a resistor gives its…', options: ['current', 'power', 'resistance', 'charge'], answer: 2, explain: 'Slope = ΔV/ΔI = R.' },
    { q: 'Why does a filament bulb not obey Ohm’s law?', options: ['Its resistance falls as it heats up', 'Its resistance rises as it heats up', 'It has no resistance', 'Bulbs only work on AC'], answer: 1, explain: 'Temperature is not constant: the filament heats up and its resistance increases.' },
  ],

  mount(ctx) {
    const st = { V: 6, R: 10, type: 'resistor', on: true, phase: 0, readings: { resistor: [], bulb: [] } };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 9, 300); const g = view.ctx;

    const Reff = () => (st.type === 'bulb' ? st.R * (1 + BULB_BETA * st.V) : st.R);
    const I = () => (st.on ? ohmCurrent(st.V, Reff()) : 0);

    const c = ctx.panel('Experiment controls');
    ctx.segmented(c, { label: 'Component under test', options: [['resistor', 'Resistor'], ['bulb', 'Filament bulb']], value: st.type, onChange: (v) => { st.type = v; refresh(); } });
    ctx.slider(c, { key: 'V', label: 'Battery voltage V', min: 0, max: 12, step: 0.5, value: st.V, unit: 'V', onChange: (v) => { st.V = v; update(); } });
    ctx.slider(c, { key: 'R', label: st.type === 'bulb' ? 'Cold resistance R₀' : 'Resistance R', min: 1, max: 100, step: 1, value: st.R, unit: 'Ω', onChange: (v) => { st.R = v; refresh(); } });
    ctx.toggle(c, { label: 'Switch closed', value: true, onChange: (v) => { st.on = v; update(); } });
    const row = document.createElement('div'); row.className = 'row'; row.style.marginTop = '8px';
    row.innerHTML = '<button class="btn btn-primary btn-sm" data-r>Record reading</button><button class="btn btn-sm" data-c>Clear readings</button><button class="btn btn-sm" data-a>Auto-sweep 0–12 V</button>';
    c.append(row);
    row.querySelector('[data-r]').onclick = () => record();
    row.querySelector('[data-c]').onclick = () => { st.readings[st.type] = []; refresh(); };
    row.querySelector('[data-a]').onclick = () => { const keep = st.V; for (let v = 0; v <= 12; v += 2) { st.V = v; record(true); } st.V = keep; refresh(); toast('Recorded 7 readings from 0 V to 12 V.', { type: 'success', timeout: 2000 }); };

    const show = ctx.readouts(ctx.panel('Meters'), [
      { key: 'A', label: 'Ammeter', unit: 'A', hl: true, digits: 3 }, { key: 'Vm', label: 'Voltmeter', unit: 'V', hl: true },
      { key: 'R', label: 'Resistance now', unit: 'Ω' }, { key: 'P', label: 'Power P = VI', unit: 'W' },
      { key: 'Q', label: 'Charge per minute Q = It', unit: 'C', wide: true },
    ]);
    const vi = ctx.graph('V–I graph from your readings', { xLabel: 'current I (A)', yLabel: 'potential difference V (V)', series: [{ name: 'Resistor readings', color: '--series-1', type: 'scatter' }, { name: 'Bulb readings', color: '--series-3', type: 'scatter' }, { name: 'Best-fit line (resistor)', color: '--series-1', dash: [5, 5] }, { name: 'Bulb trend', color: '--series-3', dash: [2, 4] }], minSpanX: 0.2, minSpanY: 2 });
    const pg = ctx.graph('Power vs voltage (current setup)', { xLabel: 'battery voltage V (V)', yLabel: 'power P (W)', series: [{ name: 'P = V²/R', color: '--series-2' }], x: [0, 12], minSpanY: 1 });
    const table = ctx.table(['#', 'component', 'V (V)', 'I (A)', 'R = V/I (Ω)', 'P (W)']);

    function record(silent) {
      if (!st.on) { toast('Close the switch first — no current flows in an open circuit.', { type: 'warning' }); return; }
      st.readings[st.type].push({ V: st.V, I: I(), R: Reff() });
      if (!silent) { refresh(); toast(`Reading recorded: ${fmt(st.V, 1)} V, ${fmt(I(), 3)} A`, { type: 'success', timeout: 1600 }); }
    }

    function refresh() {
      const rr = st.readings.resistor, br = st.readings.bulb;
      vi.set(0, rr.map((r) => [r.I, r.V])); vi.set(1, br.map((r) => [r.I, r.V]));
      const fit = linearFit(rr.map((r) => [r.I, r.V]));
      vi.set(2, fit && rr.length >= 2 ? [[0, fit.c], [Math.max(...rr.map((r) => r.I)) * 1.1, fit.c + fit.m * Math.max(...rr.map((r) => r.I)) * 1.1]] : []);
      vi.set(3, [...br].sort((a, b) => a.I - b.I).map((r) => [r.I, r.V]));
      const pp = []; for (let v = 0; v <= 12; v += 0.25) { const R = st.type === 'bulb' ? st.R * (1 + BULB_BETA * v) : st.R; pp.push([v, (v * v) / R]); }
      pg.set(0, pp);
      const all = [...rr.map((r) => ['resistor', r]), ...br.map((r) => ['bulb', r])];
      table.setRows(all.map(([t, r], i) => [i + 1, t, r.V, +r.I.toFixed(4), r.I > 0 ? r.V / r.I : '—', r.V * r.I]), all.length ? `${all.length} recorded reading${all.length > 1 ? 's' : ''}.${fit && rr.length >= 2 ? ` Resistor best-fit slope = ${fmt(fit.m, 2)} Ω (R² = ${fmt(fit.r2, 4)}).` : ''}` : 'Press “Record reading” to log the meter values, or use Auto-sweep.');
      update();
    }

    function update() {
      const i = I(), R = Reff(), V = st.on ? st.V : 0;
      show({ A: i, Vm: V, R, P: V * i, Q: i * 60 });
      pg.setMarker(st.V, st.on ? (st.V * st.V) / R : 0);
      draw(i, R);
      const fit = linearFit(st.readings.resistor.map((r) => [r.I, r.V]));
      ctx.observe([
        !st.on ? 'The switch is open: the circuit is incomplete, so no current flows and the bulb/resistor gets no power.' : `The ammeter reads ${fmt(i, 3)} A because I = V/R = ${fmt(st.V, 1)} / ${fmt(R, 1)}.`,
        st.type === 'bulb' ? `The filament’s resistance has risen from ${st.R} Ω (cold) to ${fmt(R, 1)} Ω at ${st.V} V because it heats up.` : 'For the resistor, V/I gives the same value at every voltage — it is ohmic.',
        fit && st.readings.resistor.length >= 3 ? `Your resistor readings fit a straight line with slope ${fmt(fit.m, 2)} Ω — compare with the set value ${st.R} Ω.` : 'Record three or more resistor readings to calculate a best-fit slope.',
      ]);
      ctx.calc(`<div class="stack" style="gap:10px">
        <div><span class="formula">I = V / R = ${fmt(V, 2)} / ${fmt(R, 2)} = <span class="hl">${fmt(i, 4)} A</span></span></div>
        ${st.type === 'bulb' ? `<div><span class="formula">R<sub>hot</sub> = R₀(1 + βV) = ${st.R}(1 + ${BULB_BETA} × ${fmt(st.V, 1)}) = ${fmt(R, 2)} Ω <small class="dim">(simplified heating model)</small></span></div>` : ''}
        <div><span class="formula">P = V × I = ${fmt(V, 2)} × ${fmt(i, 4)} = <span class="hl">${fmt(V * i, 3)} W</span></span></div>
        <div><span class="formula">Q = I × t = ${fmt(i, 4)} × 60 s = ${fmt(i * 60, 2)} C per minute</span></div></div>`);
    }

    function draw(i, R) {
      const W = view.state.w, H = view.state.h;
      g.clearRect(0, 0, W, H);
      const x0 = W * 0.12, x1 = W * 0.88, y0 = H * 0.16, y1 = H * 0.62;
      const wire = cssVar('--text-2'), acc = cssVar('--accent');
      const path = [[x0, y1], [x0, y0], [x1, y0], [x1, y1], [x0, y1]];
      g.strokeStyle = wire; g.lineWidth = 3; g.beginPath(); path.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
      // battery (left side)
      const by = (y0 + y1) / 2;
      g.fillStyle = cssVar('--sim-bg'); g.fillRect(x0 - 24, by - 22, 48, 44);
      g.strokeStyle = cssVar('--text'); g.lineWidth = 3; g.beginPath(); g.moveTo(x0 - 20, by - 8); g.lineTo(x0 + 20, by - 8); g.stroke();
      g.lineWidth = 6; g.beginPath(); g.moveTo(x0 - 10, by + 8); g.lineTo(x0 + 10, by + 8); g.stroke();
      g.fillStyle = cssVar('--text-2'); g.font = `600 12px ${cssVar('--font-sans')}`; g.textAlign = 'right';
      g.fillText(`${fmt(st.V, 1)} V`, x0 - 30, by + 4); g.textAlign = 'left'; g.fillText('+', x0 + 24, by - 10); g.fillText('−', x0 + 24, by + 14);
      // switch (top)
      const sx = (x0 + x1) / 2 - 80;
      g.fillStyle = cssVar('--sim-bg'); g.fillRect(sx - 4, y0 - 20, 58, 30);
      g.strokeStyle = wire; g.lineWidth = 3; g.beginPath(); g.moveTo(sx, y0); g.lineTo(sx + 50 * (st.on ? 1 : 0.85), y0 - (st.on ? 0 : 24)); g.stroke();
      g.fillStyle = cssVar('--text'); [sx, sx + 50].forEach((x) => { g.beginPath(); g.arc(x, y0, 4, 0, Math.PI * 2); g.fill(); });
      g.fillStyle = cssVar('--text-3'); g.textAlign = 'center'; g.font = `11px ${cssVar('--font-sans')}`; g.fillText(st.on ? 'switch: closed' : 'switch: open', sx + 25, y0 - 26);
      // ammeter (right)
      const ay = (y0 + y1) / 2; g.fillStyle = cssVar('--surface'); g.strokeStyle = acc; g.lineWidth = 2.5;
      g.beginPath(); g.arc(x1, ay, 22, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = acc; g.font = `700 16px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText('A', x1, ay + 6);
      g.font = `600 12px ${cssVar('--font-mono')}`; g.textAlign = 'left'; g.fillText(`${fmt(i, 3)} A`, x1 + 28, ay + 4);
      // component (bottom)
      const cx = (x0 + x1) / 2;
      g.fillStyle = cssVar('--sim-bg'); g.fillRect(cx - 50, y1 - 18, 100, 36);
      if (st.type === 'resistor') {
        g.fillStyle = cssVar('--surface-3'); g.strokeStyle = cssVar('--text'); g.lineWidth = 2; roundRect(g, cx - 40, y1 - 12, 80, 24, 4); g.fill(); g.stroke();
        g.fillStyle = cssVar('--text'); g.font = `600 12px ${cssVar('--font-mono')}`; g.textAlign = 'center'; g.fillText(`${st.R} Ω`, cx, y1 + 4);
        g.strokeStyle = wire; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 50, y1); g.lineTo(cx - 40, y1); g.moveTo(cx + 40, y1); g.lineTo(cx + 50, y1); g.stroke();
      } else {
        const P = st.on ? st.V * i : 0, glow = Math.min(1, P / 3);
        if (glow > 0.02) { const gr = g.createRadialGradient(cx, y1, 4, cx, y1, 70); gr.addColorStop(0, `rgba(255,214,102,${0.85 * glow})`); gr.addColorStop(1, 'rgba(255,214,102,0)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, y1, 70, 0, Math.PI * 2); g.fill(); }
        g.strokeStyle = cssVar('--text'); g.lineWidth = 2; g.fillStyle = `rgba(255,220,120,${0.15 + 0.8 * glow})`; g.beginPath(); g.arc(cx, y1, 17, 0, Math.PI * 2); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(cx - 12, y1 - 12); g.lineTo(cx + 12, y1 + 12); g.moveTo(cx + 12, y1 - 12); g.lineTo(cx - 12, y1 + 12); g.stroke();
        g.strokeStyle = wire; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 50, y1); g.lineTo(cx - 17, y1); g.moveTo(cx + 17, y1); g.lineTo(cx + 50, y1); g.stroke();
      }
      // voltmeter across component
      const vy = y1 + 58; g.strokeStyle = cssVar('--series-2'); g.lineWidth = 2; g.beginPath(); g.moveTo(cx - 60, y1); g.lineTo(cx - 60, vy); g.lineTo(cx - 22, vy); g.moveTo(cx + 22, vy); g.lineTo(cx + 60, vy); g.lineTo(cx + 60, y1); g.stroke();
      g.fillStyle = cssVar('--surface'); g.beginPath(); g.arc(cx, vy, 22, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = cssVar('--series-2'); g.font = `700 16px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText('V', cx, vy + 6);
      g.font = `600 12px ${cssVar('--font-mono')}`; g.textAlign = 'center'; g.fillText(`${fmt(st.on ? st.V : 0, 2)} V`, cx, vy + 40);
      [[cx - 60, y1], [cx + 60, y1]].forEach(([x, y]) => { g.fillStyle = cssVar('--series-2'); g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fill(); });
      // electrons: travel from − terminal (bottom of battery) around loop: down → bottom → right side up → top → back
      if (i > 0) {
        const loopPts = [[x0, by + 8], [x0, y1], [x1, y1], [x1, y0], [x0, y0], [x0, by - 8]];
        const segs = []; let total = 0;
        for (let k = 0; k < loopPts.length - 1; k++) { const [ax, ay2] = loopPts[k], [bx, by2] = loopPts[k + 1]; const l = Math.hypot(bx - ax, by2 - ay2); segs.push([ax, ay2, bx, by2, total, l]); total += l; }
        g.fillStyle = cssVar('--series-1');
        for (let d = (st.phase % 28); d < total; d += 28) {
          const s = segs.find((q) => d >= q[4] && d <= q[4] + q[5]); if (!s) continue;
          const f = (d - s[4]) / s[5], ex = s[0] + (s[2] - s[0]) * f, ey = s[1] + (s[3] - s[1]) * f;
          if (Math.abs(ey - y1) < 2 && Math.abs(ex - cx) < 52) continue; // electrons pass behind the component
          g.beginPath(); g.arc(ex, ey, 3, 0, Math.PI * 2); g.fill();
        }
        g.fillStyle = cssVar('--text-3'); g.font = `11px ${cssVar('--font-sans')}`; g.textAlign = 'center';
        g.fillText('conventional current →', (x0 + x1) / 2 + 60, y0 + 18); g.fillText('● electron flow (opposite)', (x0 + x1) / 2 + 60, y0 + 34);
      }
    }

    const loop = createLoop({ step: (dt) => { st.phase += I() * 120 * dt; return true; }, render: () => draw(I(), Reff()), dt: 1 / 60 });
    const onResize = () => { view.fit(); update(); };
    window.addEventListener('resize', onResize);
    refresh(); loop.play();
    return {
      snapshot: () => ({ inputs: { component: st.type, 'V (V)': st.V, 'R set (Ω)': st.R, switch: st.on ? 'closed' : 'open' }, outputs: { 'I (A)': I(), 'P (W)': (st.on ? st.V : 0) * I(), 'R actual (Ω)': Reff() } }),
      destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); },
    };
  },
};
