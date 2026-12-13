// Gas Laws — a piston, moving molecules, and PV = nRT solved for whichever quantity you choose.
import { setupCanvas, createLoop } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { idealGas, rmsSpeed, R_KPA } from './chem-math.js';

const RANGES = { P: [20, 400, 1, 'kPa', 'Pressure P'], V: [1, 50, 0.5, 'L', 'Volume V'], T: [100, 600, 5, 'K', 'Temperature T'], n: [0.1, 5, 0.1, 'mol', 'Amount of gas n'] };
const NAMES = { P: 'pressure', V: 'volume', T: 'temperature', n: 'amount of gas' };

export default {
  title: 'Gas Laws: Pressure, Volume and Temperature',
  intro: 'A gas in a cylinder with a movable piston. Choose which quantity you want to find, set the other three, and the ideal-gas law PV = nRT calculates it. Watch the molecules speed up when the gas is heated and crowd together when it is compressed, and see Boyle’s and Charles’s laws appear in the graphs.',
  objectives: [
    'State <strong>Boyle’s law</strong> (P ∝ 1/V at constant T) and <strong>Charles’s law</strong> (V ∝ T at constant P).',
    'Use <strong>PV = nRT</strong> to calculate an unknown pressure, volume, temperature or amount of gas.',
    'Explain gas pressure using the <strong>motion of molecules</strong> colliding with the walls.',
    'Convert between <strong>°C and kelvin</strong> and explain why kelvin must be used.',
  ],
  theory: `<p>Gas molecules move randomly and constantly. Pressure is produced by their collisions with the container walls. For an <strong>ideal gas</strong> the relation between pressure P, volume V, amount n (in moles) and absolute temperature T (in kelvin) is <strong>PV = nRT</strong>, where R = 8.314 J/(mol·K) = 8.314 L·kPa/(mol·K).</p>
    <p><strong>Boyle’s law:</strong> at constant temperature and amount, P × V is constant, so halving the volume doubles the pressure. <strong>Charles’s law:</strong> at constant pressure and amount, V / T is constant, so doubling the kelvin temperature doubles the volume.</p>
    <p>Temperature in kelvin = °C + 273.15. At 0 K the volume of an ideal gas would shrink to zero, which is why the kelvin scale starts there.</p>`,
  formulas: ['f-ideal-gas', 'f-boyle', 'f-charles'],
  variables: {
    independent: ['The three quantities you set (from P, V, T and n)'],
    dependent: ['The quantity you chose to calculate', 'Average speed of the molecules'],
    controlled: ['R, the gas constant (8.314 L·kPa/(mol·K))', 'Ideal behaviour of the gas'],
  },
  stageNote: 'The piston height shows the volume. The number of molecules is proportional to n and their speed to the square root of the temperature. The gauge shows the calculated pressure; the thermometer shows T.',
  observationPrompt: 'Choose “Find pressure”, keep n and T fixed and halve V. What happens to P? Now keep P and n fixed and double T: what happens to V?',
  explanation: `<p>When the cylinder is made smaller, the same molecules hit the walls more often, so pressure rises. When the gas is heated, the molecules move faster, hit the walls harder and more often, so either the pressure rises (fixed volume) or the volume expands (free piston).</p>
    <p>The first graph shows Boyle’s law: P against V is a curve that falls as 1/V, and a hotter gas has a higher curve. The second graph shows Charles’s law: V against T is a straight line that would reach zero at 0 K.</p>
    <p>Real gases follow these laws well at moderate pressures and high temperatures; at very high pressures or very low temperatures real gases deviate from ideal behaviour.</p>`,
  applications: [
    ['Tyres, balloons and weather balloons', 'Tyre pressure rises on a hot day, and weather balloons expand as the outside pressure falls with height.'],
    ['Breathing and diving', 'Lungs work by changing volume and pressure; divers must account for pressure rising with depth.'],
    ['Engines and aerosol cans', 'Heated gases expand to push pistons; compressed gas drives the spray in aerosol cans.'],
  ],
  quiz: [
    { q: 'The pressure of a fixed amount of gas at constant temperature is 100 kPa at 6 L. What is it at 3 L?', options: ['50 kPa', '100 kPa', '200 kPa', '300 kPa'], answer: 2, explain: 'Boyle’s law: P₁V₁ = P₂V₂ → 100 × 6 = P₂ × 3 → P₂ = 200 kPa.' },
    { q: '27 °C expressed in kelvin is…', options: ['27 K', '246 K', '300 K', '373 K'], answer: 2, explain: 'T = 27 + 273 = 300 K (273.15 gives 300.15 K).' },
    { q: 'A gas at constant pressure is heated from 300 K to 600 K. Its volume…', options: ['halves', 'stays the same', 'doubles', 'quadruples'], answer: 2, explain: 'Charles’s law: V ∝ T, so doubling the kelvin temperature doubles the volume.' },
    { q: 'Gas pressure is caused by…', options: ['gravity pulling the gas down', 'molecules colliding with the walls', 'molecules repelling each other', 'the gas getting heavier'], answer: 1, explain: 'Countless molecular collisions with the container walls produce a steady push — pressure.' },
  ],

  mount(ctx) {
    const st = { find: 'P', P: 100, V: 20, T: 300, n: 1, mols: [], rnd: null };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 10, 300); const g = view.ctx;
    const seed = (() => { let a = 12345; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; })();
    for (let i = 0; i < 60; i++) st.mols.push({ x: seed(), y: seed(), a: seed() * Math.PI * 2 });

    const c = ctx.panel('What do you want to find?');
    ctx.segmented(c, { label: 'Calculate', options: [['P', 'Pressure'], ['V', 'Volume'], ['T', 'Temperature'], ['n', 'Amount']], value: 'P', onChange: (k) => { Object.assign(st, vals()); st.find = k; rebuild(); update(); } });
    const host = ctx.panel('Set the other three');
    const sliders = {};
    function rebuild() {
      host.querySelectorAll('.ctrl').forEach((e) => e.remove());
      ['P', 'V', 'T', 'n'].filter((k) => k !== st.find).forEach((k) => { const [min, max, step, unit, label] = RANGES[k]; st[k] = Math.min(max, Math.max(min, Math.round(st[k] / step) * step)); sliders[k] = ctx.slider(host, { key: k, label, min, max, step, value: st[k], unit, onChange: (v) => { st[k] = v; update(); } }); });
    }
    const tc = ctx.panel('Temperature helper');
    const cel = document.createElement('div'); cel.className = 'small muted'; tc.append(cel);
    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'ans', label: 'Calculated', unit: '', hl: true, wide: true }, { key: 'P', label: 'Pressure P', unit: 'kPa' }, { key: 'V', label: 'Volume V', unit: 'L' },
      { key: 'T', label: 'Temperature T', unit: 'K' }, { key: 'n', label: 'Amount n', unit: 'mol' }, { key: 'PV', label: 'P × V', unit: 'kPa·L' }, { key: 'v', label: 'Typical molecular speed', unit: 'm/s' },
    ]);
    const gB = ctx.graph('Boyle’s law: pressure against volume (n fixed)', { xLabel: 'volume V (L)', yLabel: 'pressure P (kPa)', series: [{ name: 'at your temperature', color: '--series-1' }, { name: 'at +100 K (hotter)', color: '--series-2' }], x: [1, 50], y: [0, 800] });
    const gC = ctx.graph('Charles’s law: volume against temperature (P and n fixed)', { xLabel: 'temperature T (K)', yLabel: 'volume V (L)', series: [{ name: 'V at constant P', color: '--series-3' }], x: [0, 600], includeZero: true });
    const table = ctx.table(['Quantity', 'Value', 'Unit']);

    const loop = createLoop({ dt: 1 / 60, step: (dt) => { const sp = rmsSpeed(32, st.T) / 1200; st.mols.forEach((m) => { m.x += Math.cos(m.a) * sp * dt * 3; m.y += Math.sin(m.a) * sp * dt * 3; if (m.x < 0 || m.x > 1) { m.a = Math.PI - m.a; m.x = Math.min(1, Math.max(0, m.x)); } if (m.y < 0 || m.y > 1) { m.a = -m.a; m.y = Math.min(1, Math.max(0, m.y)); } }); }, render: () => draw() });
    function vals() { const v = { P: st.P, V: st.V, T: st.T, n: st.n }; v[st.find] = idealGas(v, st.find); return v; }
    function update() {
      const v = vals(), speed = rmsSpeed(32, v.T);
      show({ ans: `${NAMES[st.find]} = ${fmt(v[st.find], 3)} ${RANGES[st.find][3]}`, P: v.P, V: v.V, T: v.T, n: v.n, PV: v.P * v.V, v: speed });
      cel.textContent = `${fmt(v.T, 1)} K = ${fmt(v.T - 273.15, 1)} °C`;
      const boyle = [], boyle2 = [], ch = [];
      for (let V = 1; V <= 50; V += 1) { boyle.push([V, Math.min(800, idealGas({ V, n: v.n, T: v.T }, 'P'))]); boyle2.push([V, Math.min(800, idealGas({ V, n: v.n, T: v.T + 100 }, 'P'))]); }
      for (let T = 0; T <= 600; T += 20) ch.push([T, idealGas({ P: v.P, n: v.n, T }, 'V')]);
      gB.set(0, boyle); gB.set(1, boyle2); gC.set(0, ch);
      if (v.V <= 50) gB.setMarker(v.V, Math.min(800, v.P)); else gB.marker = null; gC.setMarker(v.T, v.V);
      table.setRows([['Pressure P', v.P, 'kPa'], ['Volume V', v.V, 'L'], ['Temperature T', v.T, 'K'], ['Amount n', v.n, 'mol'], ['R (constant)', R_KPA, 'L·kPa/(mol·K)'], ['Molecules (n × 6.022×10²³)', v.n * 6.022e23, '']], 'The values used in PV = nRT.');
      if (!loop.running) loop.play();
      ctx.observe([`${NAMES[st.find][0].toUpperCase() + NAMES[st.find].slice(1)} is calculated as ${fmt(v[st.find], 3)} ${RANGES[st.find][3]}. P × V = ${fmt(v.P * v.V, 1)} kPa·L, and nRT = ${fmt(v.n * R_KPA * v.T, 1)} kPa·L — they match, as the law requires.`, `At ${fmt(v.T, 0)} K the typical molecular speed is about ${fmt(speed, 0)} m/s (for oxygen).`,
        v.V > 50 ? 'The volume is beyond the range of the Boyle graph (50 L).' : 'Move the marker on the graphs by changing the sliders: the point always stays on the curves.']);
      ctx.calc(`<div class="stack" style="gap:10px"><div><span class="formula">PV = nRT → ${st.find} = ${{ P: 'nRT / V', V: 'nRT / P', T: 'PV / nR', n: 'PV / RT' }[st.find]}</span></div>
        <div><span class="formula">${{ P: `P = ${fmt(v.n, 2)} × 8.314 × ${fmt(v.T, 1)} / ${fmt(v.V, 2)}`, V: `V = ${fmt(v.n, 2)} × 8.314 × ${fmt(v.T, 1)} / ${fmt(v.P, 2)}`, T: `T = ${fmt(v.P, 2)} × ${fmt(v.V, 2)} / (${fmt(v.n, 2)} × 8.314)`, n: `n = ${fmt(v.P, 2)} × ${fmt(v.V, 2)} / (8.314 × ${fmt(v.T, 1)})` }[st.find]} = <span class="hl">${fmt(v[st.find], 3)} ${RANGES[st.find][3]}</span></span></div></div>`);
      draw();
    }
    function draw() {
      const v = vals(), W = view.state.w, H = view.state.h, cx = W * 0.12, cw = W * 0.5, top = 20, bot = H - 24, hMax = bot - top;
      g.clearRect(0, 0, W, H);
      const frac = Math.min(1, Math.max(0.06, v.V / 50)), gasTop = bot - hMax * frac;
      g.strokeStyle = cssVar('--text-2'); g.lineWidth = 3; g.beginPath(); g.moveTo(cx, top); g.lineTo(cx, bot); g.lineTo(cx + cw, bot); g.lineTo(cx + cw, top); g.stroke();
      const hot = Math.min(1, Math.max(0, (v.T - 100) / 500)); g.fillStyle = `rgba(${Math.round(60 + 190 * hot)},${Math.round(150 - 70 * hot)},${Math.round(255 - 200 * hot)},.13)`; g.fillRect(cx + 1, gasTop, cw - 2, bot - gasTop);
      g.fillStyle = cssVar('--text-2'); g.fillRect(cx - 4, gasTop - 14, cw + 8, 14); g.fillRect(cx + cw / 2 - 5, top, 10, gasTop - 14 - top);
      g.fillStyle = cssVar('--text'); g.fillRect(cx + cw / 2 - 18, top - 6, 36, 8);
      const N = Math.max(3, Math.min(60, Math.round(v.n * 12)));
      for (let i = 0; i < N; i++) { const m = st.mols[i]; const x = cx + 8 + m.x * (cw - 16), y = gasTop + 8 + m.y * Math.max(1, bot - gasTop - 16); g.fillStyle = `hsl(${200 - 160 * hot}, 90%, 60%)`; g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill(); }
      // pressure gauge
      const gx = W * 0.8, gy = H * 0.34, gr = Math.min(70, W * 0.13);
      g.strokeStyle = cssVar('--border-strong'); g.lineWidth = 3; g.beginPath(); g.arc(gx, gy, gr, 0, Math.PI * 2); g.stroke();
      const p = Math.min(1, v.P / 800), ang = Math.PI * 0.8 + p * Math.PI * 1.4; g.strokeStyle = cssVar('--series-3'); g.lineWidth = 3; g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + Math.cos(ang) * gr * 0.85, gy + Math.sin(ang) * gr * 0.85); g.stroke();
      g.fillStyle = cssVar('--text-2'); g.textAlign = 'center'; g.font = `600 11px ${cssVar('--font-sans')}`; g.fillText('PRESSURE', gx, gy + gr + 16); g.font = `700 13px ${cssVar('--font-mono')}`; g.fillStyle = cssVar('--series-3'); g.fillText(`${fmt(v.P, 1)} kPa`, gx, gy + gr + 33);
      // thermometer
      const tx = W * 0.7, ty = H * 0.14, th = H * 0.56; g.strokeStyle = cssVar('--text-2'); g.lineWidth = 2; g.strokeRect(tx - 6, ty, 12, th);
      g.fillStyle = `hsl(${220 - 220 * hot}, 90%, 55%)`; const lv = Math.min(1, (v.T - 100) / 500); g.fillRect(tx - 4, ty + th * (1 - lv), 8, th * lv); g.beginPath(); g.arc(tx, ty + th + 8, 10, 0, Math.PI * 2); g.fill();
      g.fillStyle = cssVar('--text-2'); g.font = `700 12px ${cssVar('--font-mono')}`; g.fillText(`${fmt(v.T, 0)} K`, tx, ty - 8);
      g.fillStyle = cssVar('--text-3'); g.font = `11px ${cssVar('--font-sans')}`; g.fillText(`V = ${fmt(v.V, 1)} L`, cx + cw / 2, bot + 16);
    }
    canvas.setAttribute('aria-label', 'A gas cylinder with a movable piston, moving molecules, a pressure gauge and a thermometer.');
    const onResize = () => { view.fit(); update(); };
    window.addEventListener('resize', onResize);
    rebuild(); update();
    return {
      snapshot: () => { const v = vals(); return { inputs: { 'calculated quantity': NAMES[st.find], P: v.P, V: v.V, T: v.T, n: v.n }, outputs: { [NAMES[st.find]]: v[st.find], 'P×V': v.P * v.V } }; },
      destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); },
    };
  },
};
