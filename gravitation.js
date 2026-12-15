// Gravitation and Free Fall — drop a ball on different worlds and compare with Earth.
import { createLoop, setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { BODIES, surfaceG, fallTime, impactSpeed } from './physics-math.js';

export default {
  title: 'Gravitation and Free Fall',
  level: 9,
  intro: 'Drop a ball from the same height on Mercury, the Moon, Mars, Earth or Jupiter and race it against a ball dropped on Earth. The gravitational field strength g is calculated from the planet’s mass and radius using Newton’s law of gravitation, so you can see why weight changes from world to world while mass does not.',
  objectives: [
    'State <strong>Newton’s universal law of gravitation</strong> and calculate the force between two masses.',
    'Calculate <strong>g = GM/R²</strong> for a planet and explain why it differs from planet to planet.',
    'Distinguish <strong>mass</strong> (kg, the same everywhere) from <strong>weight</strong> (N, depends on g).',
    'Use the equations of free fall, <strong>t = √(2h/g)</strong> and <strong>v = √(2gh)</strong>.',
  ],
  theory: `<p><strong>Universal law of gravitation:</strong> every two masses attract each other with a force F = G·m₁·m₂ / r², where G = 6.674×10⁻¹¹ N·m²/kg² and r is the distance between their centres. The force depends on the product of the masses and falls with the <strong>square of the distance</strong>.</p>
    <p>At the surface of a planet of mass M and radius R, the pull on a mass m is F = GMm/R² = m·g, so <strong>g = GM/R²</strong>. Weight is W = m·g. A heavier planet has a larger g; a larger radius makes g smaller. At a height h above the surface, g = GM/(R + h)².</p>
    <p>Ignoring air resistance, every object in free fall has the <strong>same acceleration g</strong> regardless of its mass. Starting from rest, the time to fall a height h is t = √(2h/g) and the speed on landing is v = √(2gh).</p>`,
  formulas: ['f-gravitation', 'f-gfield', 'f-weight'],
  variables: { independent: ['The planet (M and R)', 'Drop height', 'Mass of the ball', 'Height above the surface for the field strength'], dependent: ['Field strength g', 'Weight', 'Fall time and impact speed'], controlled: ['No air resistance', 'g treated as constant during the drop'] },
  stageNote: 'The left ball falls on the planet you chose and the right ball on Earth, released together from the same height. Jupiter’s value is the pull at its cloud tops.',
  observationPrompt: 'Drop from 20 m on the Moon and on Earth. Which ball lands first? Does changing the mass change the fall time?',
  explanation: `<p>The ball with the larger g speeds up faster and lands first: t = √(2h/g). On the Moon g is about one sixth of Earth’s, so the fall takes about 2.4 times as long. Changing the ball’s mass changes its weight but not its fall time, because the greater pull on a heavier ball is exactly balanced by its greater inertia.</p>
    <p>Moving away from a planet reduces g with the square of the distance from its centre. At a height equal to Earth’s radius (6371 km), g is only one quarter of the surface value. Astronauts in orbit are not beyond gravity; they are falling around Earth continuously.</p>`,
  applications: [
    ['Space exploration', 'Engineers use g on each world to design landers, rovers and the force needed to take off again.'],
    ['Satellites and tides', 'The inverse-square law explains orbits and why the Moon causes ocean tides.'],
    ['Weight on other planets', 'A 50 kg person weighs about 80 N on the Moon but about 490 N on Earth, yet the mass is still 50 kg.'],
  ],
  quiz: [
    { q: 'If the distance between two masses is doubled, the gravitational force becomes…', options: ['half', 'one quarter', 'double', 'four times'], answer: 1, explain: 'F ∝ 1/r², so doubling r divides F by 4.' },
    { q: 'An astronaut has a mass of 70 kg on Earth. On the Moon his mass is…', options: ['about 12 kg', '70 kg', 'about 420 kg', 'zero'], answer: 1, explain: 'Mass does not change; only the weight does.' },
    { q: 'Ignoring air, a heavy ball and a light ball dropped together from the same height…', options: ['land together', 'the heavy one lands first', 'the light one lands first', 'depends on the colour'], answer: 0, explain: 'Free-fall acceleration g does not depend on mass.' },
    { q: 'A ball is dropped from 5 m on a planet where g = 10 m/s². The fall time is…', options: ['0.5 s', '1 s', '2 s', '5 s'], answer: 1, explain: 't = √(2 × 5 / 10) = 1 s.' },
  ],

  mount(ctx) {
    const st = { body: 'moon', h: 20, m: 10, alt: 0, t: 0 };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 9, 270); const g = view.ctx;
    const B = () => BODIES[st.body], gs = () => surfaceG(B().M, B().R), gE = () => surfaceG(BODIES.earth.M, BODIES.earth.R);
    const c = ctx.panel('Planet and ball');
    ctx.segmented(c, { label: 'Planet', options: Object.entries(BODIES).map(([k, b]) => [k, b.name]), value: st.body, onChange: (k) => { st.body = k; reset(); } });
    ctx.slider(c, { key: 'h', label: 'Drop height', min: 1, max: 100, step: 1, value: st.h, unit: 'm', onChange: (v) => { st.h = v; reset(); } });
    ctx.slider(c, { key: 'm', label: 'Mass of the ball', min: 1, max: 100, step: 1, value: st.m, unit: 'kg', onChange: (v) => { st.m = v; update(); } });
    ctx.slider(c, { key: 'alt', label: 'Height above the surface (for g)', min: 0, max: 20000, step: 100, value: st.alt, unit: 'km', onChange: (v) => { st.alt = v; update(); } });
    const tr = ctx.transport({ onPlay: () => { if (st.t > Math.max(fallTime(st.h, gs()), fallTime(st.h, gE())) + 0.3) reset(); loop.play(); }, onPause: () => loop.pause(), onReset: () => reset(), showClock: false, extra: '' });
    const loop = createLoop({ dt: 1 / 60, onState: (p) => tr.setPlaying(p), step: (dt) => { st.t += dt; if (st.t > Math.max(fallTime(st.h, gs()), fallTime(st.h, gE())) + 0.3) return false; }, render: () => update() });
    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'g', label: 'Field strength g', unit: 'm/s²', digits: 2, hl: true }, { key: 'w', label: 'Weight on the surface', unit: 'N', digits: 1, hl: true },
      { key: 'tf', label: 'Fall time', unit: 's', digits: 2 }, { key: 'vi', label: 'Impact speed', unit: 'm/s', digits: 1 },
      { key: 'ga', label: 'g at that height', unit: 'm/s²', digits: 3 }, { key: 'wa', label: 'Weight at that height', unit: 'N', digits: 1 },
      { key: 'gEarth', label: 'Earth’s g for comparison', unit: 'm/s²', digits: 2 }, { key: 'tnow', label: 'Time', unit: 's', digits: 2 },
    ]);
    const gh = ctx.graph('Height above the ground against time', { xLabel: 'time (s)', yLabel: 'height (m)', series: [{ name: 'Chosen planet', color: '--series-1' }, { name: 'Earth', color: '--series-3', dash: [5, 4] }], includeZero: true });
    const gg = ctx.graph('Field strength g against height above the surface', { xLabel: 'height above surface (km)', yLabel: 'g (m/s²)', series: [{ name: 'g = GM/(R + h)²', color: '--series-2' }], x: [0, 20000], includeZero: true });
    const table = ctx.table(['Planet', 'g (m/s²)', 'Weight of the ball (N)', 'Fall time (s)']);

    function reset() { loop.pause(); st.t = 0; update(); }
    const pos = (gv) => Math.max(0, st.h - 0.5 * gv * st.t * st.t);
    function update() {
      const gv = gs(), b = B(), ga = surfaceG(b.M, b.R, st.alt * 1000), tf = fallTime(st.h, gv), tfE = fallTime(st.h, gE());
      show({ g: gv, w: st.m * gv, tf, vi: impactSpeed(st.h, gv), ga, wa: st.m * ga, gEarth: gE(), tnow: st.t });
      const tmax = Math.max(tf, tfE), pts = (gg_) => { const a = []; for (let i = 0; i <= 40; i++) { const x = (tmax * i) / 40; a.push([x, Math.max(0, st.h - 0.5 * gg_ * x * x)]); } return a; };
      gh.set(0, pts(gv)); gh.set(1, pts(gE())); gh.setMarker(Math.min(st.t, tf), pos(gv));
      const gc = []; for (let k = 0; k <= 20000; k += 500) gc.push([k, surfaceG(b.M, b.R, k * 1000)]); gg.set(0, gc); gg.setMarker(st.alt, ga);
      table.setRows(Object.values(BODIES).map((p) => { const q = surfaceG(p.M, p.R); return [p.name, q, st.m * q, fallTime(st.h, q)]; }), `Ball mass ${st.m} kg, dropped from ${st.h} m.`);
      ctx.observe([`On ${b.name}, g = ${fmt(gv, 2)} m/s², so the ${st.m} kg ball weighs ${fmt(st.m * gv, 1)} N and falls ${st.h} m in ${fmt(tf, 2)} s, landing at ${fmt(impactSpeed(st.h, gv), 1)} m/s.`,
        st.body === 'earth' ? 'Both balls are on Earth, so they land together.' : `On Earth the same drop takes ${fmt(tfE, 2)} s, so the ball on ${b.name} lands ${gv < gE() ? 'later' : 'earlier'}.`,
        `The mass of the ball is ${st.m} kg everywhere; only its weight changes with g.`]);
      ctx.calc(`<div class="stack" style="gap:10px"><div><span class="formula">g = GM/R² = (6.674×10⁻¹¹ × ${b.M.toExponential(3)}) / (${b.R.toExponential(3)})² = <span class="hl">${fmt(gv, 3)} m/s²</span></span></div><div><span class="formula">Weight = m·g = ${st.m} × ${fmt(gv, 2)} = ${fmt(st.m * gv, 1)} N</span></div><div><span class="formula">t = √(2h/g) = √(2 × ${st.h} / ${fmt(gv, 2)}) = ${fmt(tf, 2)} s</span></div><div><span class="formula">v = √(2gh) = ${fmt(impactSpeed(st.h, gv), 2)} m/s</span></div></div>`);
      draw(pos(gv), pos(gE()));
    }
    function draw(hA, hE) {
      const W = view.state.w, H = view.state.h; g.clearRect(0, 0, W, H); const top = 26, ground = H - 34, sc = (ground - top) / st.h;
      [[W * 0.27, hA, B().name, '--series-1', gs()], [W * 0.73, hE, 'Earth', '--series-3', gE()]].forEach(([x, h, name, colr, gv]) => {
        g.strokeStyle = cssVar('--border-strong'); g.lineWidth = 4; g.beginPath(); g.moveTo(x - W * 0.2, ground); g.lineTo(x + W * 0.2, ground); g.stroke();
        g.fillStyle = cssVar('--text-3'); g.font = `11px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText(`${name}  (g = ${fmt(gv, 2)} m/s²)`, x, ground + 20);
        g.strokeStyle = cssVar('--text-3'); g.setLineDash([3, 5]); g.beginPath(); g.moveTo(x - 60, top); g.lineTo(x + 60, top); g.stroke(); g.setLineDash([]); g.fillText(`${st.h} m`, x + 78, top + 4);
        const y = ground - h * sc - 9; g.fillStyle = cssVar(colr); g.beginPath(); g.arc(x, y, 9, 0, 6.283); g.fill(); g.fillStyle = cssVar('--text-2'); g.textAlign = 'left'; g.fillText(`${fmt(h, 1)} m`, x + 16, y + 4);
      });
    }
    canvas.setAttribute('aria-label', 'Two balls dropped from the same height, one on the chosen planet and one on Earth.');
    const onResize = () => { view.fit(); update(); }; window.addEventListener('resize', onResize);
    update();
    return { snapshot: () => ({ inputs: { planet: B().name, 'height m': st.h, 'mass kg': st.m, 'altitude km': st.alt }, outputs: { g: gs(), weight: st.m * gs(), 'fall time': fallTime(st.h, gs()) } }), destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); } };
  },
};
