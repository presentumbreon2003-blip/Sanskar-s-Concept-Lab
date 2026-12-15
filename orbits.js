// Orbits and Kepler's Laws — planets and comets moving around a star.
import { createLoop, setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { PLANETS, period, orbitPosition, visViva, perihelion, aphelion, arealVelocity } from './space-math.js';

export default {
  title: 'Orbits and Kepler’s Laws',
  level: 11,
  intro: 'Choose a planet or a comet, or design your own orbit by setting its size, shape and the mass of the star. The motion is calculated by solving Kepler’s equation, so you can see all three of Kepler’s laws at work: elliptical orbits, equal areas in equal times, and the link between orbit size and period.',
  objectives: [
    'State <strong>Kepler’s three laws</strong> of planetary motion.',
    'Describe how <strong>speed changes</strong> around an elliptical orbit and why.',
    'Use <strong>T² = a³</strong> (years and AU, for the Sun) to find the period of a planet from its orbit size.',
    'Explain how the <strong>mass of the star</strong> and the <strong>eccentricity</strong> change an orbit.',
  ],
  theory: `<p><strong>Kepler’s first law:</strong> each planet moves in an <strong>ellipse</strong> with the star at one focus. The semi-major axis a is half the longest width; the eccentricity e (0 for a circle, near 1 for a very stretched ellipse) describes the shape. The nearest point is the <strong>perihelion</strong> (distance a(1 − e)) and the farthest is the <strong>aphelion</strong> (a(1 + e)).</p>
    <p><strong>Second law:</strong> the line from the star to the planet sweeps out <strong>equal areas in equal times</strong>. So the planet moves fastest at perihelion and slowest at aphelion. This follows from conservation of angular momentum.</p>
    <p><strong>Third law:</strong> T² ∝ a³. In years and astronomical units (1 AU = Earth–Sun distance), for a star of M solar masses, <strong>T² = a³ / M</strong>. The speed at distance r is given by the <strong>vis-viva equation</strong> v² = GM(2/r − 1/a); with the Sun, v = 29.78 km/s × √(M(2/r − 1/a)).</p>
    <p>The positions come from Kepler’s equation M = E − e sin E, solved numerically. The model treats the star as fixed (a planet much lighter than the star) and ignores the pull of other planets.</p>`,
  formulas: ['f-kepler3', 'f-vis-viva', 'f-gravitation'],
  variables: { independent: ['Semi-major axis a', 'Eccentricity e', 'Mass of the star M'], dependent: ['Period T', 'Orbital speed', 'Perihelion and aphelion distance'], controlled: ['Star fixed at one focus', 'No other bodies'] },
  stageNote: 'The shaded wedges are the areas swept in twelve equal time intervals; all twelve have the same area (Kepler’s second law). The planet moves faster near the star.',
  observationPrompt: 'Choose Halley’s Comet. Where does it move fastest, and how long does it take for one orbit? Then choose Earth and compare the shape of the two orbits.',
  explanation: `<p>The wedges look different in shape but have the same area: near the star they are short and wide, far away they are long and thin, and the planet covers the long arc in the same time. That is why the speed graph is highest at perihelion.</p>
    <p>The third-law graph shows T² against a³ for the planets: they lie on a straight line whose slope is 1/M. A heavier star pulls harder and shortens every period. A comet like Halley, with a = 17.8 AU, takes √(17.8³) ≈ 75 years to orbit.</p>`,
  applications: [
    ['Satellites and space missions', 'Mission planners use Kepler’s laws to choose orbits and calculate transfer times.'],
    ['Finding exoplanets', 'Astronomers measure a star’s wobble and the period of the planet, then use T² ∝ a³ to find its distance.'],
    ['Comets and asteroids', 'Eccentric orbits let astronomers predict when a comet will return.'],
  ],
  quiz: [
    { q: 'Where in its orbit does a planet move fastest?', options: ['Aphelion', 'Perihelion', 'At the ends of the minor axis', 'Speed is constant'], answer: 1, explain: 'The planet is closest to the star at perihelion and moves fastest there.' },
    { q: 'A planet orbits the Sun with a = 4 AU. Its period is…', options: ['2 years', '4 years', '8 years', '16 years'], answer: 2, explain: 'T² = a³ = 64, so T = 8 years.' },
    { q: 'Kepler’s second law says that…', options: ['planets move in circles', 'equal areas are swept in equal times', 'T is proportional to a', 'all planets have the same speed'], answer: 1, explain: 'This is the law of equal areas, a consequence of conserving angular momentum.' },
    { q: 'If the star’s mass is quadrupled but the orbit stays the same, the period becomes…', options: ['4 times', '2 times', 'half', 'a quarter'], answer: 2, explain: 'T² = a³/M, so T falls by a factor of 2.' },
  ],

  mount(ctx) {
    const st = { a: 1, e: 0.017, M: 1, t: 0, preset: 'earth' };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 10, 300); const g = view.ctx;
    const c = ctx.panel('Orbit');
    ctx.segmented(c, { label: 'Choose a body', options: [...Object.entries(PLANETS).map(([k, p]) => [k, p.name.replace('’s Comet', '')]), ['custom', 'Custom']], value: st.preset, onChange: (k) => { st.preset = k; if (k !== 'custom') { st.a = PLANETS[k].a; st.e = PLANETS[k].e; sa.set(st.a, false); se.set(st.e, false); } restart(); } });
    const sa = ctx.slider(c, { key: 'a', label: 'Semi-major axis a', min: 0.3, max: 30, step: 0.1, value: st.a, unit: 'AU', onChange: (v) => { st.a = v; st.preset = 'custom'; restart(); } });
    const se = ctx.slider(c, { key: 'e', label: 'Eccentricity e', min: 0, max: 0.97, step: 0.01, value: st.e, unit: '', onChange: (v) => { st.e = v; st.preset = 'custom'; restart(); } });
    ctx.slider(c, { key: 'M', label: 'Mass of the star', min: 0.5, max: 3, step: 0.1, value: st.M, unit: 'solar masses', onChange: (v) => { st.M = v; restart(); } });
    const tr = ctx.transport({ onPlay: () => loop.play(), onPause: () => loop.pause(), onReset: () => restart(), showClock: false, extra: '<span class="small muted">One orbit takes about 12 seconds on screen</span>' });
    const loop = createLoop({ dt: 1 / 60, onState: (p) => tr.setPlaying(p), step: (dt) => { st.t += (period(st.a, st.M) / 12) * dt; }, render: () => update(true) });
    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'T', label: 'Period T', unit: 'years', digits: 3, hl: true }, { key: 'Td', label: 'Period in days', unit: 'days', digits: 0 }, { key: 'r', label: 'Distance now', unit: 'AU', digits: 3 }, { key: 'v', label: 'Speed now', unit: 'km/s', digits: 2, hl: true },
      { key: 'peri', label: 'Perihelion', unit: 'AU', digits: 3 }, { key: 'aph', label: 'Aphelion', unit: 'AU', digits: 3 }, { key: 'vp', label: 'Speed at perihelion', unit: 'km/s', digits: 2 }, { key: 'va', label: 'Speed at aphelion', unit: 'km/s', digits: 2 },
      { key: 'A', label: 'Area swept per year', unit: 'AU²/yr', digits: 3 }, { key: 'k3', label: 'T² × M ÷ a³ (should be 1)', unit: '', digits: 3 },
    ]);
    const gs = ctx.graph('Speed over one orbit', { xLabel: 'time (fraction of the period)', yLabel: 'speed (km/s)', series: [{ name: 'speed', color: '--series-1' }], x: [0, 1], includeZero: true });
    const gk = ctx.graph('Kepler’s third law: T² against a³ (M = 1 planets)', { xLabel: 'a³ (AU³)', yLabel: 'T² (years²)', series: [{ name: 'T² = a³/M (your star)', color: '--series-2' }, { name: 'Planets (M = 1)', color: '--series-3', type: 'scatter' }], x: [0, 150], includeZero: true });
    const table = ctx.table(['Body', 'a (AU)', 'e', 'Period (years)', 'Speed at perihelion (km/s)']);

    function restart() { loop.pause(); st.t = 0; update(); }
    function update(fromLoop) {
      const { a, e, M } = st, T = period(a, M), p = orbitPosition(a, e, M, st.t);
      show({ T, Td: T * 365.25, r: p.r, v: visViva(a, p.r, M), peri: perihelion(a, e), aph: aphelion(a, e), vp: visViva(a, perihelion(a, e), M), va: visViva(a, aphelion(a, e), M), A: arealVelocity(a, e, M), k3: (T * T * M) / (a * a * a) });
      if (!fromLoop) {
        const sp = []; for (let i = 0; i <= 60; i++) { const f = i / 60, q = orbitPosition(a, e, M, f * T); sp.push([f, visViva(a, q.r, M)]); } gs.set(0, sp);
        const ln = []; for (let x = 0; x <= 150; x += 10) ln.push([x, x / M]); gk.set(0, ln); gk.set(1, Object.values(PLANETS).filter((q) => q.a ** 3 <= 150).map((q) => [q.a ** 3, q.a ** 3]));
        if (a ** 3 <= 150) gk.setMarker(a ** 3, T * T);
        table.setRows(Object.values(PLANETS).map((q) => [q.name, q.a, q.e, period(q.a, 1), visViva(q.a, perihelion(q.a, q.e), 1)]), 'Values for the Sun (M = 1).');
      }
      gs.setMarker(((st.t % T) + T) % T / T, visViva(a, p.r, M));
      if (!fromLoop || Math.round(st.t * 60) % 6 === 0) {
        ctx.observe([`This orbit has a period of ${fmt(T, 2)} years (${fmt(T * 365.25, 0)} days), with the body between ${fmt(perihelion(a, e), 2)} and ${fmt(aphelion(a, e), 2)} AU from the star.`,
          `The speed varies from ${fmt(visViva(a, aphelion(a, e), M), 2)} km/s at aphelion to ${fmt(visViva(a, perihelion(a, e), M), 2)} km/s at perihelion — ${fmt(visViva(a, perihelion(a, e), M) / visViva(a, aphelion(a, e), M), 2)} times faster near the star.`,
          e < 0.05 ? 'The orbit is almost circular, so the speed hardly changes.' : e > 0.6 ? 'The orbit is very stretched, like a comet’s: the speed changes a lot around the orbit.' : 'Watch how the planet speeds up as it approaches the star.']);
        ctx.calc(`<div class="stack" style="gap:10px"><div><span class="formula">T² = a³ / M → T = √(${fmt(a, 2)}³ / ${fmt(M, 1)}) = <span class="hl">${fmt(T, 3)} years</span></span></div><div><span class="formula">Perihelion = a(1 − e) = ${fmt(perihelion(a, e), 3)} AU &nbsp; Aphelion = a(1 + e) = ${fmt(aphelion(a, e), 3)} AU</span></div><div><span class="formula">v = 29.78 √(M(2/r − 1/a)) = 29.78 √(${fmt(M, 1)}(2/${fmt(p.r, 2)} − 1/${fmt(a, 2)})) = <span class="hl">${fmt(visViva(a, p.r, M), 2)} km/s</span></span></div></div>`);
      }
      draw(p, T);
    }
    function draw(p, T) {
      const W = view.state.w, H = view.state.h, { a, e, M } = st, b = a * Math.sqrt(1 - e * e), sc = Math.min((W / 2 - 14) / a, (H / 2 - 14) / b), cx = W / 2, cy = H / 2, sx = cx + a * e * sc; g.clearRect(0, 0, W, H);
      const P = (q) => [cx + (q.x + a * e) * sc, cy - q.y * sc];
      for (let k = 0; k < 12; k++) { g.beginPath(); g.moveTo(sx, cy); for (let j = 0; j <= 12; j++) { const q = orbitPosition(a, e, M, ((k + j / 12) * T) / 12), [x, y] = P(q); g.lineTo(x, y); } g.closePath(); g.fillStyle = k % 2 ? 'rgba(96,165,250,.16)' : 'rgba(167,139,250,.2)'; g.fill(); }
      g.strokeStyle = cssVar('--text-3'); g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i <= 120; i++) { const q = orbitPosition(a, e, M, (i / 120) * T), [x, y] = P(q); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
      g.fillStyle = '#fbbf24'; g.beginPath(); g.arc(sx, cy, 8 + Math.min(6, M * 2), 0, 6.283); g.fill(); g.fillStyle = cssVar('--text-3'); g.font = `10px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText('star', sx, cy + 24);
      const [px, py] = P(p); g.strokeStyle = '#34d399'; g.lineWidth = 2; g.beginPath(); g.moveTo(sx, cy); g.lineTo(px, py); g.stroke(); g.fillStyle = cssVar('--series-1'); g.beginPath(); g.arc(px, py, 6, 0, 6.283); g.fill();
      g.fillStyle = cssVar('--text-2'); g.font = `600 11px ${cssVar('--font-mono')}`; g.textAlign = 'left'; g.fillText(`r = ${fmt(p.r, 2)} AU   v = ${fmt(visViva(a, p.r, M), 1)} km/s`, 10, 18);
      const [qx, qy] = P(orbitPosition(a, e, M, 0)); g.fillStyle = cssVar('--text-3'); g.font = `10px ${cssVar('--font-sans')}`; g.textAlign = qx > W - 70 ? 'right' : 'left'; g.fillText('perihelion', qx > W - 70 ? qx - 6 : qx + 6, qy - 6);
    }
    canvas.setAttribute('aria-label', 'An elliptical orbit around a star with equal-area wedges and a moving planet.');
    const onResize = () => { view.fit(); update(); }; window.addEventListener('resize', onResize);
    update();
    return { snapshot: () => { const T = period(st.a, st.M); return { inputs: { 'a AU': st.a, e: st.e, 'star mass': st.M }, outputs: { 'period years': T, 'perihelion AU': perihelion(st.a, st.e), 'aphelion AU': aphelion(st.a, st.e) } }; }, destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); } };
  },
};
