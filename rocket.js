// Rocket Launch — thrust, mass and exhaust speed; the rocket equation and gravity losses.
import { createLoop, setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { launchRocket, tsiolkovsky, coastApogee, escapeVelocity, circularVelocity, G0 } from './space-math.js';

export default {
  title: 'Rocket Launch and the Rocket Equation',
  level: 11,
  intro: 'Design a single-stage rocket by choosing its empty mass, its fuel, how fast the exhaust leaves the engine and how fast the fuel burns. Launch it straight up and compare the speed it reaches with the ideal rocket equation, to see how much is lost fighting gravity.',
  objectives: [
    'Explain how a rocket moves using <strong>Newton’s third law</strong> and conservation of momentum.',
    'Use the <strong>thrust-to-weight ratio</strong> to decide whether a rocket can lift off.',
    'Use the <strong>rocket equation Δv = vₑ ln(m₀/m_f)</strong>.',
    'Explain <strong>gravity loss</strong> and why reaching orbit needs a very high mass ratio.',
  ],
  theory: `<p>A rocket pushes exhaust gas backwards at speed <strong>vₑ</strong>; by Newton’s third law the gas pushes the rocket forwards with a <strong>thrust F = vₑ·ṁ</strong>, where ṁ is the mass of fuel burned per second. As fuel is used, the rocket gets lighter, so the same thrust gives a growing acceleration a = F/m − g.</p>
    <p>The <strong>thrust-to-weight ratio</strong> F/(m₀g) must exceed 1 to lift off. Far from gravity, the speed gained depends only on the exhaust speed and the mass ratio: the <strong>Tsiolkovsky rocket equation Δv = vₑ ln(m₀/m_f)</strong>, where m₀ is the full mass and m_f the empty mass. Because of the logarithm, doubling the fuel does not double Δv.</p>
    <p>In the simulation the rocket goes straight up with no air resistance, and gravity weakens with height (g = GM/(R + h)²). The difference between the ideal Δv and the speed actually reached is the <strong>gravity loss</strong>: it is larger when the engine burns slowly. After the fuel is used, the rocket coasts up to its highest point. These results are simplified: real rockets also fight air drag and fly curved paths.</p>`,
  formulas: ['f-tsiolkovsky', 'f-momentum', 'f-weight'],
  variables: { independent: ['Empty mass', 'Fuel mass', 'Exhaust speed', 'Burn rate'], dependent: ['Burnout speed and height', 'Greatest height', 'Gravity loss'], controlled: ['Vertical flight only', 'No air resistance', 'Constant thrust'] },
  stageNote: 'The rocket flies up the screen; the altitude scale adjusts to the highest point. The flame shows the engine burning. The flight is shown faster than real time when it is long.',
  observationPrompt: 'Keep the exhaust at 3000 m/s and compare burn rates of 30 and 150 kg/s. Which gets higher? Why does the faster burn lose less to gravity?',
  explanation: `<p>A slow burn has a low thrust, so the rocket spends a long time climbing at low speed while gravity keeps pulling it back: large gravity loss. A fast burn gets the fuel used quickly, so the speed reaches nearly the ideal Δv. But a very fast burn needs a strong, heavy engine and gives a large acceleration (in g) that humans and delicate instruments cannot stand.</p>
    <p>To reach low orbit, a rocket needs a speed of about 7.8 km/s plus 1.5 to 2 km/s of losses. With an exhaust speed of 3 to 4.5 km/s, that needs a mass ratio of 10 or more — which is why real rockets are mostly fuel and are built in stages, dropping empty tanks as they go.</p>`,
  applications: [
    ['Launching satellites', 'Rocket designers use the rocket equation to decide how much fuel and how many stages are needed for an orbit.'],
    ['Probes and deep space', 'Missions plan a budget of Δv for every manoeuvre.'],
    ['Fireworks and model rockets', 'The same principle drives small rockets: gas pushed one way, rocket pushed the other.'],
  ],
  quiz: [
    { q: 'A rocket’s thrust is 100 000 N and it weighs 120 000 N. It will…', options: ['lift off slowly', 'lift off fast', 'stay on the pad', 'explode'], answer: 2, explain: 'The thrust is less than the weight (thrust-to-weight < 1), so it cannot lift off.' },
    { q: 'If the exhaust speed is doubled with the same mass ratio, the Δv from the rocket equation…', options: ['stays the same', 'doubles', 'quadruples', 'halves'], answer: 1, explain: 'Δv = vₑ ln(m₀/m_f) is proportional to vₑ.' },
    { q: 'A rocket with m₀ = 10 t and m_f = 1 t (vₑ = 3 km/s) has an ideal Δv of about…', options: ['3 km/s', '6.9 km/s', '9 km/s', '30 km/s'], answer: 1, explain: 'Δv = 3 × ln 10 = 3 × 2.303 ≈ 6.9 km/s.' },
    { q: 'Why does a rocket work in space where there is nothing to push against?', options: ['It pushes against sunlight', 'The exhaust gas is pushed back, and the rocket forward (Newton’s third law)', 'It pulls on gravity', 'It does not work in space'], answer: 1, explain: 'The rocket pushes the gas back; the gas pushes the rocket forward.' },
  ],

  mount(ctx) {
    const st = { dry: 1000, fuel: 4000, ve: 3000, mdot: 50, gravity: true, t: 0, fl: null };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 11, 340); const g = view.ctx;
    const c = ctx.panel('Rocket design');
    const re = () => { st.t = 0; loop.pause(); update(); };
    ctx.slider(c, { key: 'dry', label: 'Empty mass (rocket + payload)', min: 200, max: 5000, step: 50, value: st.dry, unit: 'kg', onChange: (v) => { st.dry = v; re(); } });
    ctx.slider(c, { key: 'fuel', label: 'Fuel mass', min: 200, max: 30000, step: 100, value: st.fuel, unit: 'kg', onChange: (v) => { st.fuel = v; re(); } });
    ctx.slider(c, { key: 've', label: 'Exhaust speed vₑ', min: 1500, max: 4500, step: 50, value: st.ve, unit: 'm/s', onChange: (v) => { st.ve = v; re(); } });
    ctx.slider(c, { key: 'mdot', label: 'Burn rate', min: 10, max: 300, step: 5, value: st.mdot, unit: 'kg/s', onChange: (v) => { st.mdot = v; re(); } });
    ctx.toggle(c, { label: 'Include gravity (uncheck for deep space)', value: true, onChange: (v) => { st.gravity = v; re(); } });
    const tr = ctx.transport({ onPlay: () => { if (st.t >= total()) st.t = 0; loop.play(); }, onPause: () => loop.pause(), onReset: () => re(), showClock: false, extra: '' });
    const total = () => (st.fl ? (st.fl.apogee ? st.fl.apogee.t : st.fl.pts[st.fl.pts.length - 1].t) : 0);
    const loop = createLoop({ dt: 1 / 60, onState: (p) => tr.setPlaying(p), step: (dt) => { st.t = Math.min(total(), st.t + dt * Math.max(1, total() / 14)); if (st.t >= total()) return false; }, render: () => draw() });
    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'twr', label: 'Thrust-to-weight at liftoff', unit: '', digits: 2, hl: true }, { key: 'dv', label: 'Ideal Δv (rocket equation)', unit: 'm/s', digits: 0 }, { key: 'vb', label: 'Burnout speed (simulated)', unit: 'm/s', digits: 0, hl: true },
      { key: 'loss', label: 'Gravity loss', unit: 'm/s', digits: 0 }, { key: 'hb', label: 'Height at burnout', unit: 'km', digits: 1 }, { key: 'ha', label: 'Greatest height', unit: 'km', digits: 1, hl: true },
      { key: 'tb', label: 'Burn time', unit: 's', digits: 1 }, { key: 'amax', label: 'Greatest acceleration', unit: 'g', digits: 1 }, { key: 'status', label: 'Result', unit: '', wide: true },
    ]);
    const gv = ctx.graph('Speed against time', { xLabel: 'time (s)', yLabel: 'speed (m/s)', series: [{ name: 'speed', color: '--series-1' }] });
    const gh = ctx.graph('Height against time', { xLabel: 'time (s)', yLabel: 'height (km)', series: [{ name: 'height', color: '--series-2' }], includeZero: true });
    const table = ctx.table(['Exhaust speed (m/s)', 'Ideal Δv (m/s)', 'Mass ratio m₀/m_f']);

    function update() {
      const f = launchRocket({ dry: st.dry, fuel: st.fuel, ve: st.ve, mdot: st.mdot, gravity: st.gravity, step: 1 }); st.fl = f;
      const ap = f.apogee ? f.apogee.h : Infinity, amax = (f.thrust / f.mf) / G0, hmax = f.pts.reduce((m, q) => Math.max(m, q.h), 0);
      const orbital = f.ideal > 7800 ? 'Ideal Δv is enough for low Earth orbit speed (7.9 km/s), but a straight-up flight does not reach orbit' : '';
      show({ twr: f.twr, dv: f.ideal, vb: f.liftoff ? f.burnout.v : 0, loss: f.liftoff ? f.ideal - f.burnout.v : 0, hb: f.burnout.h / 1000, ha: f.liftoff ? (Number.isFinite(ap) ? ap / 1000 : hmax / 1000) : 0, tb: f.burnTime, amax, status: !f.liftoff ? 'Cannot lift off: thrust is less than weight' : !Number.isFinite(ap) || (!f.apogee) ? 'Still climbing — above escape speed or very high' : 'Reaches its highest point and falls back' });
      gv.set(0, f.pts.filter((_, i, a) => i % Math.max(1, Math.floor(a.length / 120)) === 0).map((q) => [q.t, q.v])); gh.set(0, f.pts.filter((_, i, a) => i % Math.max(1, Math.floor(a.length / 120)) === 0).map((q) => [q.t, q.h / 1000]));
      table.setRows([1500, 2500, 3000, 4000, 4500].map((v) => [v, tsiolkovsky(v, f.m0, f.mf), f.m0 / f.mf]), `Mass ratio for your rocket: ${fmt(f.m0 / f.mf, 2)}. Escape speed from Earth’s surface: ${fmt(escapeVelocity() / 1000, 2)} km/s; low orbit: ${fmt(circularVelocity() / 1000, 2)} km/s.`);
      ctx.observe([f.liftoff ? `Thrust is ${fmt(f.thrust / 1000, 1)} kN against a weight of ${fmt(f.m0 * G0 / 1000, 1)} kN (ratio ${fmt(f.twr, 2)}), so the rocket lifts off and burns for ${fmt(f.burnTime, 0)} s.` : `Thrust (${fmt(f.thrust / 1000, 1)} kN) is less than the weight (${fmt(f.m0 * G0 / 1000, 1)} kN): the rocket stays on the launch pad. Increase the burn rate or exhaust speed, or reduce the mass.`,
        f.liftoff ? `It reaches ${fmt(f.burnout.v, 0)} m/s at burnout, but the ideal rocket equation gives ${fmt(f.ideal, 0)} m/s: ${fmt(f.ideal - f.burnout.v, 0)} m/s is lost to gravity.` : 'Without liftoff there is no flight to analyse.',
        f.liftoff && Number.isFinite(ap) ? `After burnout it coasts up to ${fmt(ap / 1000, 1)} km before falling back.` : (orbital || 'The highest point is not reached within the simulated time.')]);
      ctx.calc(`<div class="stack" style="gap:10px"><div><span class="formula">Thrust = vₑ × ṁ = ${st.ve} × ${st.mdot} = ${fmt(f.thrust / 1000, 1)} kN &nbsp; Weight = ${fmt(f.m0, 0)} × 9.81 = ${fmt(f.m0 * G0 / 1000, 1)} kN</span></div><div><span class="formula">Δv = vₑ ln(m₀/m_f) = ${st.ve} × ln(${fmt(f.m0, 0)}/${fmt(f.mf, 0)}) = <span class="hl">${fmt(f.ideal, 0)} m/s</span></span></div><div><span class="formula">Burn time = fuel / ṁ = ${fmt(st.fuel, 0)} / ${st.mdot} = ${fmt(f.burnTime, 1)} s</span></div>${f.liftoff ? `<div><span class="formula">Gravity loss = ${fmt(f.ideal, 0)} − ${fmt(f.burnout.v, 0)} = ${fmt(f.ideal - f.burnout.v, 0)} m/s</span></div>` : ''}</div>`);
      draw();
    }
    function at(t) { const pts = st.fl.pts; let i = Math.min(pts.length - 1, Math.floor(t)); const a = pts[i], b = pts[Math.min(pts.length - 1, i + 1)], k = t - i; return { t, h: a.h + (b.h - a.h) * k, v: a.v + (b.v - a.v) * k }; }
    function draw() {
      const W = view.state.w, H = view.state.h, f = st.fl; g.clearRect(0, 0, W, H); if (!f) return;
      const hmax = Math.max(1000, f.pts.reduce((m, q) => Math.max(m, q.h), 0)), top = 40, ground = H - 40, sc = (ground - top) / (hmax * 1.05), cur = at(st.t), y = ground - cur.h * sc, cx = W * 0.5;
      g.fillStyle = 'rgba(34,211,153,.15)'; g.fillRect(0, ground, W, 40); g.strokeStyle = cssVar('--border-strong'); g.beginPath(); g.moveTo(0, ground); g.lineTo(W, ground); g.stroke();
      g.fillStyle = cssVar('--text-3'); g.font = `10px ${cssVar('--font-mono')}`; g.textAlign = 'left'; for (let k = 0; k <= 4; k++) { const hh = (hmax * 1.05 * k) / 4, yy = ground - hh * sc; g.fillText(`${fmt(hh / 1000, 1)} km`, 6, yy - 3); g.strokeStyle = 'rgba(150,170,200,.15)'; g.beginPath(); g.moveTo(0, yy); g.lineTo(W, yy); g.stroke(); }
      const burning = f.liftoff && st.t < f.burnTime, mass = burning ? f.m0 - st.fuel * (st.t / f.burnTime) : f.mf, bodyH = 26 + 18 * (mass / f.m0);
      if (burning) { g.fillStyle = '#fbbf24'; g.beginPath(); g.moveTo(cx - 7, y); g.lineTo(cx + 7, y); g.lineTo(cx, y + 20 + 14 * Math.random()); g.fill(); g.fillStyle = '#ff6b6b'; g.beginPath(); g.moveTo(cx - 4, y); g.lineTo(cx + 4, y); g.lineTo(cx, y + 11); g.fill(); }
      g.fillStyle = '#e5e7eb'; g.fillRect(cx - 8, y - bodyH, 16, bodyH); g.fillStyle = '#ff6b6b'; g.beginPath(); g.moveTo(cx - 8, y - bodyH); g.lineTo(cx, y - bodyH - 14); g.lineTo(cx + 8, y - bodyH); g.fill(); g.fillStyle = '#9ca3af'; g.fillRect(cx - 13, y - 10, 5, 10); g.fillRect(cx + 8, y - 10, 5, 10);
      g.fillStyle = cssVar('--text-2'); g.font = `600 11px ${cssVar('--font-mono')}`; g.textAlign = 'left'; g.fillText(`t = ${fmt(st.t, 0)} s`, W - 150, 20); g.fillText(`height ${fmt(cur.h / 1000, 2)} km`, W - 150, 36); g.fillText(`speed ${fmt(cur.v, 0)} m/s`, W - 150, 52); g.fillText(burning ? 'engine ON' : f.liftoff ? 'coasting' : 'on the pad', W - 150, 68);
    }
    canvas.setAttribute('aria-label', 'A rocket flying up a height scale with an engine flame while burning.');
    const onResize = () => { view.fit(); draw(); }; window.addEventListener('resize', onResize);
    update();
    return { snapshot: () => { const f = st.fl; return { inputs: { 'empty kg': st.dry, 'fuel kg': st.fuel, 've m/s': st.ve, 'burn rate kg/s': st.mdot, gravity: st.gravity }, outputs: { 'thrust-to-weight': f.twr, 'ideal dv m/s': f.ideal, 'burnout speed m/s': f.liftoff ? f.burnout.v : 0, 'apogee km': f.apogee ? f.apogee.h / 1000 : 'not reached' } }; }, destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); } };
  },
};
