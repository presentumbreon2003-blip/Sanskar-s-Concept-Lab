// Energy Pendulum — conservation (and loss) of mechanical energy.
import { createLoop, setupCanvas, roundRect } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { pendulumStep, pendulumEnergy, smallAnglePeriod, largeAnglePeriod } from './physics-math.js';

const DEG = Math.PI / 180;
const PLANETS = [['9.8', 'Earth'], ['1.62', 'Moon'], ['3.71', 'Mars'], ['24.79', 'Jupiter']];

export default {
  title: 'Energy Pendulum',
  intro: 'Pull the pendulum aside and let go. As it swings, energy changes between <strong>potential</strong> (height) and <strong>kinetic</strong> (motion). Watch whether the total stays constant — and what air resistance does to it. You can drag the bob to set the release angle.',
  objectives: [
    'Calculate gravitational potential energy <strong>PE = mgh</strong> and kinetic energy <strong>KE = ½mv²</strong>.',
    'Verify that <strong>PE + KE stays constant</strong> when there is no air resistance.',
    'Explain where mechanical energy goes when air resistance acts (it becomes heat).',
    'Investigate which factors change the period of a pendulum — and which do not.',
  ],
  theory: `<p>At the highest point the bob is momentarily still: all its mechanical energy is <strong>potential energy</strong>, PE = m·g·h, where h is the height above the lowest point, h = L(1 − cos θ). At the bottom, h = 0 and all of it has become <strong>kinetic energy</strong>, KE = ½·m·v².</p>
    <p>The <strong>law of conservation of energy</strong> says energy cannot be created or destroyed, only transformed. With no friction or air resistance, PE + KE is constant. Real pendulums slowly lose mechanical energy to the air as heat.</p>`,
  formulas: ['f-pe', 'f-ke', 'f-energy-cons', 'f-pendulum', 'f-work'],
  variables: {
    independent: ['Mass m (kg)', 'String length L (m)', 'Release angle θ₀ (°)', 'Gravity g', 'Air resistance'],
    dependent: ['PE, KE and total energy (J)', 'Speed at the bottom (m/s)', 'Period T (s)'],
    controlled: ['Light, inextensible string', 'Bob treated as a point mass'],
  },
  stageNote: 'Model: exact pendulum equation θ″ = −(g/L)·sin θ − b·θ′, solved numerically (RK4) 240 times per second. Energy bars are drawn to scale.',
  observationPrompt: 'Try changing only the mass. Does the period change? Does the energy change?',
  explanation: `<p>The pendulum continually trades height for speed. At the extremes, KE = 0 and PE is maximum; at the bottom, PE = 0 and KE is maximum. Without air resistance the <em>total</em> line on the energy graph is flat — mechanical energy is conserved.</p>
    <p>Mass appears in both PE and KE, so it cancels out when you find the speed: v<sub>bottom</sub> = √(2gh). That is why a heavier bob swings with the same speed and the same period — it just carries more energy. The period depends on length and gravity: T ≈ 2π√(L/g) for small angles. At large angles the period grows slightly, which the simulation captures because it solves the full equation.</p>
    <p>Turning on air resistance makes the total energy fall over time; the missing mechanical energy has been transferred to the surrounding air as thermal energy, so energy overall is still conserved.</p>`,
  applications: [
    ['Pendulum clocks', 'A pendulum’s steady period made clocks accurate for centuries; adjusting the length tunes the clock.'],
    ['Roller coasters', 'Coasters are lifted once and then run on converted potential energy, so each hill must be lower than the first.'],
    ['Seismometers & Foucault pendulums', 'Pendulums measure ground motion and even demonstrate the Earth’s rotation.'],
  ],
  quiz: [
    { q: 'At which point does the pendulum have maximum kinetic energy?', options: ['At either extreme', 'At the lowest point', 'Halfway up', 'It is the same everywhere'], answer: 1, explain: 'The bob is fastest at the bottom, where all potential energy has been converted to kinetic energy.' },
    { q: 'A 2 kg bob is released from 0.2 m above its lowest point (g = 9.8 m/s²). Its maximum KE is about…', options: ['0.4 J', '3.9 J', '19.6 J', '39.2 J'], answer: 1, explain: 'KE_max = PE_max = mgh = 2 × 9.8 × 0.2 = 3.92 J.' },
    { q: 'Doubling the mass of the bob (same length and angle) makes the period…', options: ['double', 'halve', 'stay the same', 'four times longer'], answer: 2, explain: 'Mass cancels in the motion; the period depends on L and g only.' },
    { q: 'With air resistance, the total mechanical energy…', options: ['increases', 'stays constant', 'decreases, becoming heat', 'disappears completely from the universe'], answer: 2, explain: 'Mechanical energy is transferred to thermal energy of the air; total energy is still conserved.' },
  ],

  mount(ctx) {
    const st = { m: 1, L: 1.2, th0: 35, g: 9.8, b: 0, th: 35 * DEG, om: 0, t: 0, crossings: [], prevTh: 35 * DEG };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 9, 300); const g2 = view.ctx;

    const c = ctx.panel('Experiment controls');
    ctx.slider(c, { key: 'm', label: 'Mass m', min: 0.1, max: 5, step: 0.1, value: st.m, unit: 'kg', onChange: (v) => { st.m = v; update(); } });
    ctx.slider(c, { key: 'L', label: 'String length L', min: 0.3, max: 2.5, step: 0.05, value: st.L, unit: 'm', onChange: (v) => { st.L = v; reset(); } });
    const sTh = ctx.slider(c, { key: 'th0', label: 'Release angle θ₀', min: 5, max: 80, step: 1, value: st.th0, unit: '°', onChange: (v) => { st.th0 = v; reset(); } });
    ctx.segmented(c, { label: 'Gravity', options: PLANETS, value: '9.8', onChange: (v) => { st.g = +v; reset(); } });
    ctx.slider(c, { key: 'b', label: 'Air resistance (damping)', min: 0, max: 0.5, step: 0.01, value: 0, unit: '/s', hint: '0 = ideal (no air resistance)', onChange: (v) => { st.b = v; } });

    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'th', label: 'Angle θ', unit: '°' }, { key: 'h', label: 'Height h', unit: 'm' },
      { key: 'v', label: 'Speed v', unit: 'm/s' }, { key: 'pe', label: 'Potential energy', unit: 'J', hl: true },
      { key: 'ke', label: 'Kinetic energy', unit: 'J', hl: true }, { key: 'tot', label: 'Total mech. energy', unit: 'J' },
      { key: 'Tm', label: 'Measured period', unit: 's' }, { key: 'Tt', label: 'Theory period', unit: 's' },
    ]);
    const eg = ctx.graph('Energy–time', { xLabel: 'time t (s)', yLabel: 'energy (J)', series: [{ name: 'Potential', color: '--series-1' }, { name: 'Kinetic', color: '--series-3' }, { name: 'Total', color: '--series-2' }] });
    const ag = ctx.graph('Angle–time', { xLabel: 'time t (s)', yLabel: 'angle θ (°)', series: [{ name: 'θ', color: '--series-4' }] });
    const table = ctx.table(['t (s)', 'θ (°)', 'h (m)', 'v (m/s)', 'PE (J)', 'KE (J)', 'Total (J)']);
    const rows = [];

    let lastK = -1, lastRow = -1;
    const loop = createLoop({
      step: (dt) => {
        st.prevTh = st.th;
        [st.th, st.om] = pendulumStep(st.th, st.om, { L: st.L, g: st.g, b: st.b }, dt);
        st.t += dt;
        if (st.prevTh < 0 && st.th >= 0) st.crossings.push(st.t);
        return st.t < 120;
      },
      render: () => update(),
      onState: (p) => tr.setPlaying(p),
    });
    const tr = ctx.transport({ onPlay: () => loop.play(), onPause: () => loop.pause(), onReset: () => reset() });

    function reset() {
      loop.pause(); st.th = st.th0 * DEG; st.om = 0; st.t = 0; st.crossings = []; lastK = -1; lastRow = -1; rows.length = 0;
      eg.clear(); ag.clear(); update();
    }

    function measuredPeriod() { const c = st.crossings; return c.length >= 2 ? c[c.length - 1] - c[c.length - 2] : null; }

    function update() {
      const e = pendulumEnergy(st.th, st.om, st);
      const Tt = largeAnglePeriod(st.L, st.th0 * DEG, st.g), Tm = measuredPeriod();
      tr.setTime(st.t);
      show({ th: st.th / DEG, h: e.h, v: e.v, pe: e.pe, ke: e.ke, tot: e.total, Tm: Tm ?? '—', Tt });
      const k = Math.floor(st.t / 0.04);
      if (k !== lastK) {
        eg.push(0, st.t, e.pe); eg.push(1, st.t, e.ke); eg.push(2, st.t, e.total); ag.push(0, st.t, st.th / DEG);
        const rk = Math.floor(st.t / 0.25 + 1e-9);
        if (rk !== lastRow) { rows.push([st.t.toFixed(2), st.th / DEG, e.h, e.v, e.pe, e.ke, e.total]); lastRow = rk; }
        lastK = k;
      }
      table.setRows(rows.slice(-40), 'Readings every 0.25 s (latest 40 shown).');
      draw(e);
      const E0 = pendulumEnergy(st.th0 * DEG, 0, st).total;
      ctx.observe([
        st.b === 0 ? `Total mechanical energy stays at ${fmt(E0, 3)} J — it is conserved.` : `Total energy has fallen from ${fmt(E0, 3)} J to ${fmt(e.total, 3)} J; ${fmt(E0 - e.total, 3)} J has become heat in the air.`,
        Math.abs(st.om) < 0.05 && Math.abs(st.th) > 0.05 ? 'The bob is near an extreme: almost all its energy is potential.' : Math.abs(st.th) < 0.05 ? 'The bob is at the bottom: almost all its energy is kinetic.' : `Right now ${fmt((e.ke / Math.max(e.total, 1e-9)) * 100, 0)}% of the energy is kinetic.`,
        `Small-angle formula predicts T = ${fmt(smallAnglePeriod(st.L, st.g), 3)} s; at θ₀ = ${st.th0}° the true period is ${fmt(Tt, 3)} s${Tm ? `, measured ${fmt(Tm, 3)} s` : ''}.`,
      ]);
      const hMax = st.L * (1 - Math.cos(st.th0 * DEG));
      ctx.calc(`<div class="stack" style="gap:10px">
        <div><span class="formula">h<sub>max</sub> = L(1 − cos θ₀) = ${fmt(st.L, 2)}(1 − cos ${st.th0}°) = ${fmt(hMax, 4)} m</span></div>
        <div><span class="formula">PE<sub>max</sub> = m·g·h = ${fmt(st.m, 2)} × ${fmt(st.g, 2)} × ${fmt(hMax, 4)} = <span class="hl">${fmt(st.m * st.g * hMax, 3)} J</span></span></div>
        <div><span class="formula">v<sub>bottom</sub> = √(2gh) = √(2 × ${fmt(st.g, 2)} × ${fmt(hMax, 4)}) = <span class="hl">${fmt(Math.sqrt(2 * st.g * hMax), 3)} m/s</span> (no air resistance)</span></div>
        <div><span class="formula">Now: PE + KE = ${fmt(e.pe, 3)} + ${fmt(e.ke, 3)} = ${fmt(e.total, 3)} J</span></div>
        <div><span class="formula">T ≈ 2π√(L/g) = 2π√(${fmt(st.L, 2)}/${fmt(st.g, 2)}) = ${fmt(smallAnglePeriod(st.L, st.g), 3)} s</span></div></div>`);
    }

    let geom = null;
    function draw(e) {
      const W = view.state.w, H = view.state.h;
      g2.clearRect(0, 0, W, H);
      const barsW = Math.min(170, W * 0.28);
      const px = (W - barsW) / 2, py = 28, scale = (H - 90) / 2.5, len = st.L * scale;
      const bx = px + len * Math.sin(st.th), by = py + len * Math.cos(st.th);
      geom = { px, py, len, bx, by };
      // ceiling
      g2.fillStyle = cssVar('--surface-3'); g2.fillRect(px - 60, py - 10, 120, 10);
      // reference line and arc
      g2.setLineDash([4, 6]); g2.strokeStyle = cssVar('--border-strong'); g2.lineWidth = 1;
      g2.beginPath(); g2.moveTo(px, py); g2.lineTo(px, py + len + 20); g2.stroke();
      g2.beginPath(); g2.arc(px, py, len, Math.PI / 2 - st.th0 * DEG, Math.PI / 2 + st.th0 * DEG); g2.stroke();
      // height marker
      const lowY = py + len, hMaxY = py + len * Math.cos(st.th0 * DEG);
      g2.beginPath(); g2.moveTo(px - len - 10, lowY); g2.lineTo(px + len + 10, lowY); g2.moveTo(px - len - 10, hMaxY); g2.lineTo(px + len + 10, hMaxY); g2.stroke();
      g2.setLineDash([]);
      g2.fillStyle = cssVar('--text-3'); g2.font = `11px ${cssVar('--font-mono')}`; g2.textAlign = 'right';
      g2.fillText(`h = 0`, px - len - 14, lowY + 4); g2.fillText(`h max = ${fmt(st.L * (1 - Math.cos(st.th0 * DEG)), 3)} m`, px - len - 14, hMaxY + 4);
      // string & bob
      g2.strokeStyle = cssVar('--text-2'); g2.lineWidth = 2; g2.beginPath(); g2.moveTo(px, py); g2.lineTo(bx, by); g2.stroke();
      const r = 10 + Math.cbrt(st.m) * 8;
      const grad = g2.createRadialGradient(bx - r / 3, by - r / 3, 2, bx, by, r);
      grad.addColorStop(0, '#e9fbff'); grad.addColorStop(1, cssVar('--series-1'));
      g2.fillStyle = grad; g2.beginPath(); g2.arc(bx, by, r, 0, Math.PI * 2); g2.fill();
      g2.fillStyle = cssVar('--text'); g2.beginPath(); g2.arc(px, py, 4, 0, Math.PI * 2); g2.fill();
      // energy bars
      const E0 = Math.max(pendulumEnergy(st.th0 * DEG, 0, st).total, 1e-9);
      const bx0 = W - barsW + 10, bw = (barsW - 40) / 3, bh = H - 110, base = H - 46;
      [['PE', e.pe, '--series-1'], ['KE', e.ke, '--series-3'], ['Total', e.total, '--series-2']].forEach(([lab, val, col], i) => {
        const x = bx0 + i * (bw + 10), hgt = (val / E0) * bh;
        g2.fillStyle = cssVar('--surface-3'); roundRect(g2, x, base - bh, bw, bh, 6); g2.fill();
        g2.fillStyle = cssVar(col); roundRect(g2, x, base - hgt, bw, Math.max(hgt, 0.01), 6); g2.fill();
        g2.fillStyle = cssVar('--text-2'); g2.textAlign = 'center'; g2.font = `600 11px ${cssVar('--font-sans')}`; g2.fillText(lab, x + bw / 2, base + 16);
        g2.font = `10px ${cssVar('--font-mono')}`; g2.fillText(fmt(val, 2), x + bw / 2, base + 30);
      });
      g2.fillStyle = cssVar('--text-3'); g2.font = `10px ${cssVar('--font-sans')}`; g2.textAlign = 'center'; g2.fillText('Energy (J)', bx0 + (barsW - 20) / 2, base - bh - 8);
    }

    // drag bob to set the release angle (when paused)
    let dragging = false;
    const angleFrom = (ev) => { const r = canvas.getBoundingClientRect(); const x = ev.clientX - r.left, y = ev.clientY - r.top; return Math.atan2(x - geom.px, y - geom.py) / DEG; };
    canvas.addEventListener('pointerdown', (ev) => {
      const r = canvas.getBoundingClientRect(); if (!geom || Math.hypot(ev.clientX - r.left - geom.bx, ev.clientY - r.top - geom.by) > 40) return;
      loop.pause(); dragging = true; canvas.setPointerCapture(ev.pointerId);
    });
    canvas.addEventListener('pointermove', (ev) => {
      if (!dragging) return;
      const a = Math.max(-80, Math.min(80, angleFrom(ev)));
      st.th0 = Math.round(Math.abs(a)) || 5; sTh.set(st.th0, false);
      reset(); st.th = a * DEG; update();
    });
    canvas.addEventListener('pointerup', () => { dragging = false; });
    canvas.setAttribute('aria-label', 'Pendulum simulation. Drag the bob or use the release angle slider.');

    const onResize = () => { view.fit(); update(); };
    window.addEventListener('resize', onResize);
    reset();
    return {
      snapshot: () => { const hMax = st.L * (1 - Math.cos(st.th0 * DEG)); return { inputs: { 'm (kg)': st.m, 'L (m)': st.L, 'θ₀ (°)': st.th0, 'g (m/s²)': st.g, 'damping (/s)': st.b }, outputs: { 'PE max (J)': st.m * st.g * hMax, 'v bottom (m/s)': Math.sqrt(2 * st.g * hMax), 'period theory (s)': largeAnglePeriod(st.L, st.th0 * DEG, st.g), 'period measured (s)': measuredPeriod() ?? '—' } }; },
      destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); },
    };
  },
};
