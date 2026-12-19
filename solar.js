// Solar System Explorer — planet data, orbits, and what the numbers mean for you.
import { createLoop, setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { PLANET_DATA, weightOn, lightMinutes, ageOn, circularSpeed } from './space-math.js';

const byId = Object.fromEntries(PLANET_DATA.map((p) => [p.id, p]));
const dayText = (h) => { const a = Math.abs(h); return `${a >= 48 ? fmt(a / 24, 1) + ' Earth days' : fmt(a, 1) + ' hours'}${h < 0 ? ' (spins backwards)' : ''}`; };

export default {
  title: 'Solar System Explorer',
  level: 9,
  intro: 'Pick a planet and read its facts, then enter your own mass and age to find your weight, your age and how long light takes to reach it. The orbits move at the right relative speeds, so you can see why a year on Neptune is so long.',
  objectives: [
    'Compare the <strong>size, distance, year and gravity</strong> of the eight planets.',
    'Explain why <strong>planets farther from the Sun take longer</strong> to go round it.',
    'Calculate your <strong>weight on another planet</strong> and explain why your mass does not change.',
    'Describe the sizes of the solar system using <strong>astronomical units and light-minutes</strong>.',
  ],
  theory: `<p>The eight planets go round the Sun in nearly circular orbits. The <strong>astronomical unit (AU)</strong> is the average Earth–Sun distance, about 150 million km. Mercury is 0.39 AU from the Sun and Neptune is 30 AU.</p>
    <p><strong>Kepler’s third law</strong> links the year of a planet to its distance: T² = a³ (T in Earth years, a in AU). A planet that is 4 times farther away has a year 8 times longer. The graph shows this as a straight line.</p>
    <p>Your <strong>mass</strong> is the amount of matter in you and is the same everywhere. Your <strong>weight</strong> is the gravitational pull on that mass: W = m × g, and g depends on the planet. Your age in "planet years" is your age in Earth years divided by the planet’s year.</p>
    <p>Light travels at 299 792 km every second, so the time from the Sun is distance ÷ speed of light: 8.3 minutes to Earth, but over 4 hours to Neptune. In this model the orbits are drawn as circles with all planets starting in a line, the data are mean values, and the sizes and distances on the screen are <strong>not to scale</strong>.</p>`,
  formulas: ['f-kepler3', 'f-weight'],
  variables: { independent: ['Planet chosen', 'Your mass', 'Your age', 'Time speed'], dependent: ['Weight on that planet', 'Your age on that planet', 'Light travel time', 'Orbital speed'], controlled: ['Circular orbits', 'Mean values for each planet'] },
  stageNote: 'Top view of the solar system. NOT TO SCALE: planet sizes are exaggerated and distances are squeezed (the spacing follows the square root of the distance) so that all eight planets fit. The chosen planet has a white ring. Each planet moves at the correct speed relative to the others.',
  observationPrompt: 'Run the time forward. How many times does Mercury go round before Earth does once? Choose Jupiter and compare your weight with Earth. Which planet would make you the lightest, and which the heaviest?',
  explanation: `<p>Planets closer to the Sun feel a stronger pull of its gravity and must move faster to stay in orbit, and they also have a shorter path, so their years are short. Mercury goes round in 88 days; Neptune needs almost 165 years, so it has not yet completed one orbit since it was discovered in 1846.</p>
    <p>Your weight depends on a planet’s mass and size: g = GM ÷ R². Jupiter is 318 times the mass of Earth, but also 11 times wider, so g is only about 2.5 times larger. Mars has a small mass, so g is only 38% of Earth’s.</p>`,
  applications: [
    ['Space missions', 'Mission planners use orbital periods to find the launch windows to Mars, which open about every 26 months.'],
    ['Radio communication', 'A signal to a spacecraft near Neptune takes over 4 hours one way, so rovers and probes must work on their own.'],
    ['Looking for other worlds', 'Astronomers use the same T² = a³ rule (with the star’s mass) to find the orbits of planets around other stars.'],
  ],
  quiz: [
    { q: 'Which planet has the longest year?', options: ['Mercury', 'Earth', 'Jupiter', 'Neptune'], answer: 3, explain: 'Neptune is the farthest, so its orbit is the longest and it moves slowest: its year is about 165 Earth years.' },
    { q: 'You take your mass to Mars. Your mass there is…', options: ['smaller', 'the same', 'larger', 'zero'], answer: 1, explain: 'Mass is the amount of matter in you and does not change. Only your weight changes, because g is different.' },
    { q: 'Light from the Sun takes about 8 minutes to reach Earth. For a planet at 4 AU it takes about…', options: ['2 minutes', '8 minutes', '33 minutes', '64 minutes'], answer: 2, explain: 'Time is proportional to distance: 8.3 × 4 ≈ 33 minutes.' },
    { q: 'Kepler’s third law says that if a planet is 4 times as far from the Sun as Earth, its year is…', options: ['2 years', '4 years', '8 years', '16 years'], answer: 2, explain: 'T² = a³ = 64, so T = 8 years.' },
  ],

  mount(ctx) {
    const st = { sel: 'earth', mass: 50, age: 14, speed: 0.5, t: 0 };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 9, 260); const g2 = view.ctx;
    const c = ctx.panel('Choose a planet');
    ctx.segmented(c, { label: 'Planet', options: PLANET_DATA.map((p) => [p.id, p.name]), value: st.sel, onChange: (k) => { st.sel = k; update(); } });
    const c2 = ctx.panel('About you');
    ctx.slider(c2, { key: 'mass', label: 'Your mass', min: 20, max: 120, step: 1, value: st.mass, unit: 'kg', digits: 0, onChange: (v) => { st.mass = v; update(); } });
    ctx.slider(c2, { key: 'age', label: 'Your age', min: 5, max: 60, step: 1, value: st.age, unit: 'years', digits: 0, onChange: (v) => { st.age = v; update(); } });
    const c3 = ctx.panel('Time');
    ctx.slider(c3, { key: 'speed', label: 'Time speed', min: 0.05, max: 10, step: 0.05, value: st.speed, unit: 'Earth years per second', digits: 2, onChange: (v) => { st.speed = v; } });
    const tr = ctx.transport({ onPlay: () => loop.play(), onPause: () => loop.pause(), onReset: () => { st.t = 0; loop.pause(); draw(); }, showClock: false, extra: '<span class="small muted" id="solClock"></span>' });
    const loop = createLoop({ dt: 1 / 60, onState: (p) => tr.setPlaying(p), step: (dt) => { st.t += dt * st.speed; }, render: () => { draw(); const el = document.getElementById('solClock'); if (el) el.textContent = `Time: ${fmt(st.t, 2)} Earth years`; } });
    const show = ctx.readouts(ctx.panel('This planet'), [
      { key: 'type', label: 'Type', unit: '' }, { key: 'a', label: 'Distance from the Sun', unit: 'AU', digits: 3, hl: true }, { key: 'year', label: 'Year (one orbit)', unit: 'Earth years', digits: 3, hl: true }, { key: 'day', label: 'Day (one spin)', unit: '' },
      { key: 'diam', label: 'Diameter', unit: 'km', digits: 0 }, { key: 'mass', label: 'Mass', unit: '× Earth', digits: 3 }, { key: 'g', label: 'Surface gravity g', unit: 'm/s²', digits: 2 }, { key: 'temp', label: 'Mean temperature', unit: '°C', digits: 0 },
      { key: 'light', label: 'Sunlight takes', unit: 'minutes', digits: 1 }, { key: 'v', label: 'Orbital speed', unit: 'km/s', digits: 1 }, { key: 'w', label: 'Your weight here', unit: 'N', digits: 0, hl: true }, { key: 'ya', label: 'Your age here', unit: 'planet years', digits: 2, hl: true }]);
    const gt = ctx.graph('Kepler’s third law: T² against a³ for the eight planets', { xLabel: 'a³ (AU³)', yLabel: 'T² (years²)', series: [{ name: 'planets', color: '--series-1' }], includeZero: true });
    const table = ctx.table(['Planet', 'Distance (AU)', 'Year (Earth years)', 'Your weight (N)', 'Your age (planet years)']);
    const note = document.createElement('p'); note.className = 'small muted'; note.style.margin = '8px 0 0'; c.appendChild(note);

    function update() {
      const p = byId[st.sel];
      show({ type: p.type, a: p.a, year: p.T, day: dayText(p.day), diam: p.d, mass: p.m, g: p.g, temp: p.temp, light: lightMinutes(p.a), v: circularSpeed(p.a), w: weightOn(st.mass, p.g), ya: ageOn(st.age, p.T) });
      note.textContent = `${p.name}: ${p.note} Moons: ${p.moons}.`;
      gt.set(0, PLANET_DATA.map((q) => [q.a ** 3, q.T ** 2])); gt.setMarker(p.a ** 3, p.T ** 2);
      table.setRows(PLANET_DATA.map((q) => [q.name + (q.id === st.sel ? ' ◀' : ''), fmt(q.a, 2), fmt(q.T, 2), fmt(weightOn(st.mass, q.g), 0), fmt(ageOn(st.age, q.T), 2)]), `Your mass is ${st.mass} kg on every planet. Moon counts change as new moons are discovered, so they are given as approximate.`);
      const e = byId.earth;
      ctx.observe([`${p.name} is ${fmt(p.a, 2)} AU from the Sun. Its year lasts ${fmt(p.T, 2)} Earth years, so you would be ${fmt(ageOn(st.age, p.T), 2)} there.`, `With a mass of ${st.mass} kg you weigh ${fmt(weightOn(st.mass, p.g), 0)} N on ${p.name} compared with ${fmt(weightOn(st.mass, e.g), 0)} N on Earth (${fmt(100 * p.g / e.g, 0)}% of your Earth weight).`, `Sunlight takes ${fmt(lightMinutes(p.a), 1)} minutes to arrive${lightMinutes(p.a) > 90 ? ` (${fmt(lightMinutes(p.a) / 60, 1)} hours)` : ''}, compared with ${fmt(lightMinutes(1), 1)} minutes to Earth.`, `The mean temperature is about ${p.temp} °C.`]);
      ctx.calc(`<div class="stack" style="gap:10px"><div><span class="formula">Weight = m × g = ${st.mass} × ${fmt(p.g, 2)} = <span class="hl">${fmt(weightOn(st.mass, p.g), 1)} N</span></span></div><div><span class="formula">Year check: T = √(a³) = √(${fmt(p.a, 3)}³) = ${fmt(Math.sqrt(p.a ** 3), 3)} years (table: ${fmt(p.T, 3)})</span></div><div><span class="formula">Your age = ${st.age} ÷ ${fmt(p.T, 3)} = <span class="hl">${fmt(ageOn(st.age, p.T), 2)}</span> planet years</span></div><div><span class="formula">Light time = ${fmt(p.a, 3)} × 149 600 000 km ÷ 299 792 km/s = <span class="hl">${fmt(lightMinutes(p.a) * 60, 0)} s</span></span></div></div>`);
      draw();
    }
    function draw() {
      const W = view.state.w, H = view.state.h; g2.clearRect(0, 0, W, H);
      const cx = W / 2, cy = H / 2, rmax = Math.min(W / 2, H / 2) - 12, sun = Math.max(7, rmax * 0.06);
      const rad = (a) => sun + 10 + (rmax - sun - 14) * Math.sqrt((a - 0.3) / (30.07 - 0.3));
      g2.fillStyle = '#fbbf24'; g2.beginPath(); g2.arc(cx, cy, sun, 0, 6.2832); g2.fill();
      [...PLANET_DATA].sort((p, q) => (p.id === st.sel) - (q.id === st.sel)).forEach((p) => {
        const r = rad(p.a), ang = (2 * Math.PI * st.t) / p.T, x = cx + r * Math.cos(ang), y = cy - r * Math.sin(ang), pr = Math.max(3, Math.min(11, 2.6 * Math.cbrt(p.d / 4879)));
        g2.strokeStyle = p.id === st.sel ? cssVar('--text-3') : cssVar('--border'); g2.lineWidth = 1; g2.beginPath(); g2.arc(cx, cy, r, 0, 6.2832); g2.stroke();
        g2.fillStyle = p.color; g2.beginPath(); g2.arc(x, y, pr, 0, 6.2832); g2.fill();
        if (p.id === st.sel) { g2.strokeStyle = '#fff'; g2.lineWidth = 2; g2.beginPath(); g2.arc(x, y, pr + 4, 0, 6.2832); g2.stroke(); g2.fillStyle = cssVar('--text'); g2.font = `700 12px ${cssVar('--font-sans')}`; g2.textAlign = 'center'; g2.fillText(p.name, Math.min(W - 30, Math.max(30, x)), y - pr - 9); }
      });
    }
    canvas.setAttribute('aria-label', 'Top view of the eight planets on their orbits around the Sun. Distances and sizes are not to scale.');
    const onResize = () => { view.fit(); draw(); }; window.addEventListener('resize', onResize);
    update();
    return { snapshot: () => { const p = byId[st.sel]; return { inputs: { planet: p.name, 'your mass (kg)': st.mass, 'your age (years)': st.age }, outputs: { 'distance (AU)': p.a, 'year (Earth years)': p.T, 'weight (N)': weightOn(st.mass, p.g), 'age on planet': ageOn(st.age, p.T), 'light time (min)': lightMinutes(p.a) } }; }, destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); } };
  },
};
