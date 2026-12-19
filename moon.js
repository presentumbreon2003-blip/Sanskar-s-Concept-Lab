// Moon Phases and Eclipses — why the Moon changes shape, and why eclipses are rare.
import { createLoop, setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { moonPhase, eclipseCheck, eclipseFraction, moonLatitude, SYNODIC, MOON_INCLINATION, ECLIPSE_LIMIT } from './space-math.js';

export default {
  title: 'Moon Phases and Eclipses',
  level: 9,
  intro: 'The Moon is always half lit by the Sun. What changes is how much of the lit half we can see from Earth. Move the Moon round its orbit to see the phase, then tilt its orbit to find out why we do not get an eclipse every month.',
  objectives: [
    'Explain that the <strong>phases depend on the Moon’s position</strong> in its orbit, not on Earth’s shadow.',
    'Name the <strong>eight phases</strong> and say how long the cycle takes.',
    'Explain why a <strong>solar eclipse</strong> happens at new moon and a <strong>lunar eclipse</strong> at full moon.',
    'Explain why there is <strong>not an eclipse every month</strong>: the Moon’s orbit is tilted.',
  ],
  theory: `<p>The Sun always lights up half of the Moon. As the Moon goes round the Earth, we look at that lit half from changing angles. The angle between the Sun and the Moon, as seen from Earth, is called the <strong>elongation φ</strong>. The fraction of the disc we see lit is <strong>(1 − cos φ) ÷ 2</strong>: 0 at new moon (φ = 0°), 50% at the quarters (φ = 90° and 270°) and 100% at full moon (φ = 180°).</p>
    <p>The cycle from new moon to new moon takes about <strong>29.5 days</strong> (the synodic month). This is longer than the 27.3 days the Moon takes to go once round the Earth against the stars, because the Earth has also moved along its orbit around the Sun.</p>
    <p>At <strong>new moon</strong> the Moon can pass in front of the Sun (solar eclipse) and at <strong>full moon</strong> it can pass through Earth’s shadow (lunar eclipse). But the Moon’s orbit is tilted by about <strong>5.1°</strong> to the Earth’s orbit around the Sun. Most months the Moon passes above or below the line between the Sun and Earth. An eclipse is only possible when new or full moon happens close to one of the two places where the orbits cross (the nodes).</p>
    <p>This model uses a circular Moon orbit, treats the eclipse limit as a Moon latitude of ${ECLIPSE_LIMIT}° (a simplification: the real limit depends on the distances of the Sun and Moon) and does not include the slow movement of the nodes.</p>`,
  formulas: ['f-moon-illum'],
  variables: { independent: ['Day of the Moon’s month', 'Tilt of the Moon’s orbit', 'Where the Moon crosses the Earth’s orbit plane'], dependent: ['Phase and the fraction lit', 'Moon’s height above or below the plane', 'Whether an eclipse is possible'], controlled: ['Month of 29.53 days', 'Circular orbit'] },
  stageNote: 'Left: the view from above the Earth’s north pole (not to scale: the Moon is drawn much closer and larger). Sunlight comes from the left, so half of the Earth and half of the Moon are always lit. Right: the Moon as seen from the Earth in the northern hemisphere.',
  observationPrompt: 'Find the day when exactly half of the Moon looks lit. Where is the Moon in its orbit then? Next set the tilt to 0°. What happens to the eclipse results? Set it back to 5.1° and try different node angles.',
  explanation: `<p>At new moon the Moon is between the Earth and the Sun, so the side facing us is the unlit side. A week later, at first quarter, we see half of the lit side. At full moon the Earth is between the Sun and Moon and we see the whole lit side. The Earth’s shadow is not what makes the phases; it only matters in a lunar eclipse.</p>
    <p>If the Moon’s orbit were in the same plane as the Earth’s orbit, every new moon would block the Sun and every full moon would pass through Earth’s shadow. Because of the tilt, the Moon is usually too high or too low, so eclipses are rarer: in this model only about ${fmt(eclipseFraction(MOON_INCLINATION) * 100, 0)}% of new moons can give a solar eclipse.</p>`,
  applications: [
    ['Calendars', 'Many traditional calendars, including the Hindu and Islamic ones, are based on the Moon’s 29.5 day cycle. Festivals such as Diwali and Eid follow the phases.'],
    ['Tides', 'The highest tides (spring tides) come at new and full moon, when the Sun, Moon and Earth are lined up.'],
    ['Navigation and farming', 'People have used the Moon’s phase to plan travel at night and to time planting and harvests for thousands of years.'],
  ],
  quiz: [
    { q: 'At new moon, the Moon is…', options: ['on the opposite side of the Earth from the Sun', 'between the Earth and the Sun', 'in the Earth’s shadow', 'closest to Earth'], answer: 1, explain: 'At new moon the Moon is on the same side as the Sun, so the face toward us is unlit.' },
    { q: 'What fraction of the Moon’s disc looks lit at first quarter?', options: ['none', 'one quarter', 'one half', 'all'], answer: 2, explain: 'At first quarter the elongation is 90°, so (1 − cos 90°) ÷ 2 = 0.5: half of the disc looks lit.' },
    { q: 'Why is there not a solar eclipse every new moon?', options: ['The Moon is too small', 'The Moon’s orbit is tilted to the Earth’s orbit', 'The Earth’s shadow is too short', 'The Sun is too far away'], answer: 1, explain: 'The Moon’s orbit is tilted by about 5°, so the Moon usually passes above or below the Sun–Earth line.' },
    { q: 'A lunar eclipse can only happen at…', options: ['new moon', 'first quarter', 'full moon', 'last quarter'], answer: 2, explain: 'The Moon can only enter the Earth’s shadow when the Earth is between the Sun and the Moon, which is at full moon.' },
  ],

  mount(ctx) {
    const st = { day: 0, tilt: MOON_INCLINATION, node: 90 };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 8, 240); const g2 = view.ctx;
    const c = ctx.panel('The Moon’s orbit');
    ctx.slider(c, { key: 'day', label: 'Day of the lunar month (0 = new moon)', min: 0, max: 29.5, step: 0.1, value: st.day, unit: 'days', digits: 1, onChange: (v) => { st.day = v; update(); } });
    const c2 = ctx.panel('Eclipses');
    ctx.slider(c2, { key: 'tilt', label: 'Tilt of the Moon’s orbit (the real value is 5.1°)', min: 0, max: 10, step: 0.1, value: st.tilt, unit: '°', digits: 1, onChange: (v) => { st.tilt = v; update(); } });
    ctx.slider(c2, { key: 'node', label: 'Moon’s angle from the crossing point (node) at this new moon', min: 0, max: 360, step: 1, value: st.node, unit: '°', digits: 0, onChange: (v) => { st.node = v; update(); } });
    const tr = ctx.transport({ onPlay: () => loop.play(), onPause: () => loop.pause(), onReset: () => { st.day = 0; loop.pause(); update(); }, showClock: false, extra: '<span class="small muted">Plays about 3 days every second. The slider above shows the day.</span>' });
    const loop = createLoop({ dt: 1 / 60, onState: (p) => tr.setPlaying(p), step: (dt) => { st.day = (st.day + dt * 3) % SYNODIC; }, render: () => { draw(); } });
    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'name', label: 'Phase', unit: '', hl: true }, { key: 'lit', label: 'Fraction of the disc lit', unit: '%', digits: 1, hl: true }, { key: 'el', label: 'Angle Sun–Earth–Moon', unit: '°', digits: 0 },
      { key: 'latN', label: 'Moon’s height at new moon', unit: '°', digits: 2 }, { key: 'latF', label: 'Moon’s height at full moon', unit: '°', digits: 2 }, { key: 'sol', label: 'Solar eclipse this new moon?', unit: '', hl: true }, { key: 'lun', label: 'Lunar eclipse this full moon?', unit: '', hl: true }, { key: 'frac', label: 'Share of months with an eclipse', unit: '%', digits: 0 }]);
    const gt = ctx.graph('Fraction of the Moon lit through the month (your input)', { xLabel: 'day of the lunar month', yLabel: 'fraction lit (%)', series: [{ name: 'fraction lit', color: '--series-1' }], includeZero: true });
    const table = ctx.table(['Phase', 'Day', 'Angle', 'Fraction lit']);
    const rows = [0, 3.7, 7.4, 11.1, 14.8, 18.4, 22.1, 25.8].map((d) => { const p = moonPhase(d); return [p.name, fmt(d, 1), `${fmt(p.elongation, 0)}°`, `${fmt(p.illum * 100, 0)}%`]; });
    table.setRows(rows, 'Phases are a smooth change through the month, not eight separate shapes. The names mark the main stages.');

    function update() {
      const p = moonPhase(st.day), e = eclipseCheck(st.tilt, st.node), frac = eclipseFraction(st.tilt);
      show({ name: p.name, lit: p.illum * 100, el: p.elongation, latN: e.latNew, latF: e.latFull, sol: e.solar ? 'Yes' : 'No', lun: e.lunar ? 'Yes' : 'No', frac: frac * 100 });
      const pts = []; for (let d = 0; d <= 29.5; d += 0.5) pts.push([d, moonPhase(d).illum * 100]); gt.set(0, pts); gt.setMarker(st.day, p.illum * 100);
      ctx.observe([`On day ${fmt(st.day, 1)} the Moon is at ${fmt(p.elongation, 0)}° from the Sun in the sky and ${fmt(p.illum * 100, 1)}% of its disc is lit: ${p.name.toLowerCase()}.`, st.tilt === 0 ? 'With no tilt, the Moon is exactly in line at every new and full moon, so every month has a solar and a lunar eclipse.' : `At this new moon the Moon is ${fmt(Math.abs(e.latNew), 2)}° ${e.latNew >= 0 ? 'above' : 'below'} the Sun–Earth line, ${e.solar ? 'close enough for a solar eclipse' : 'too far away for a solar eclipse'} (limit about ${ECLIPSE_LIMIT}° in this model).`, `At the full moon two weeks later it is ${fmt(Math.abs(e.latFull), 2)}° ${e.latFull >= 0 ? 'above' : 'below'} the line: ${e.lunar ? 'a lunar eclipse is possible' : 'no lunar eclipse'}.`, `With a tilt of ${fmt(st.tilt, 1)}°, an eclipse is possible at only ${fmt(frac * 100, 0)}% of the new moons in this model.`]);
      ctx.calc(`<div class="stack" style="gap:10px"><div><span class="formula">φ = 360° × day ÷ 29.53 = 360 × ${fmt(st.day, 1)} ÷ 29.53 = ${fmt(p.elongation, 1)}°</span></div><div><span class="formula">Fraction lit = (1 − cos φ) ÷ 2 = (1 − ${fmt(Math.cos(p.elongation * Math.PI / 180), 3)}) ÷ 2 = <span class="hl">${fmt(p.illum * 100, 1)}%</span></span></div><div><span class="formula">Moon’s height at new moon = sin⁻¹(sin ${fmt(st.tilt, 1)}° × sin ${st.node}°) = <span class="hl">${fmt(e.latNew, 2)}°</span></span></div><div><span class="formula">Eclipse possible when |height| &lt; ${ECLIPSE_LIMIT}°: ${fmt(Math.abs(e.latNew), 2)}° → solar eclipse <span class="hl">${e.solar ? 'possible' : 'not possible'}</span></span></div></div>`);
      draw();
    }
    function drawMoonFace(cx, cy, R, p) {
      g2.save(); g2.translate(cx, cy);
      g2.fillStyle = '#1e293b'; g2.beginPath(); g2.arc(0, 0, R, 0, 6.2832); g2.fill();
      const k = Math.cos(p.elongation * Math.PI / 180); if (!p.waxing) g2.scale(-1, 1);
      g2.fillStyle = '#f1f5f9'; g2.beginPath(); g2.arc(0, 0, R, -Math.PI / 2, Math.PI / 2, false);
      if (Math.abs(k) < 1e-6) g2.lineTo(0, -R); else g2.ellipse(0, 0, Math.abs(k) * R, R, 0, Math.PI / 2, -Math.PI / 2, k > 0);
      g2.closePath(); g2.fill();
      g2.strokeStyle = cssVar('--border-strong'); g2.lineWidth = 1.5; g2.beginPath(); g2.arc(0, 0, R, 0, 6.2832); g2.stroke(); g2.restore();
    }
    function draw() {
      const W = view.state.w, H = view.state.h; g2.clearRect(0, 0, W, H);
      const p = moonPhase(st.day), split = W * 0.64, left = 58, cy = H / 2, R = Math.max(30, Math.min((split - left - 28) / 2, H * 0.36)), cx = Math.max(left + R + 18, (left + split) / 2), er = Math.min(24, R * 0.28);
      // Sun
      g2.fillStyle = '#fbbf24'; g2.beginPath(); g2.arc(26, cy, 20, 0, 6.2832); g2.fill(); g2.fillStyle = cssVar('--text-2'); g2.font = `600 11px ${cssVar('--font-sans')}`; g2.textAlign = 'center'; g2.fillText('Sun', 26, cy + 38);
      g2.strokeStyle = 'rgba(251,191,36,.55)'; g2.lineWidth = 2; for (let i = -2; i <= 2; i++) { const y = cy + i * 24; g2.beginPath(); g2.moveTo(54, y); g2.lineTo(cx - R - 18, y); g2.stroke(); }
      // orbit and Earth
      g2.strokeStyle = cssVar('--border-strong'); g2.setLineDash([4, 5]); g2.lineWidth = 1.5; g2.beginPath(); g2.arc(cx, cy, R, 0, 6.2832); g2.stroke(); g2.setLineDash([]);
      g2.fillStyle = '#1e3a5f'; g2.beginPath(); g2.arc(cx, cy, er, 0, 6.2832); g2.fill(); g2.fillStyle = '#38bdf8'; g2.beginPath(); g2.arc(cx, cy, er, Math.PI / 2, Math.PI * 1.5, false); g2.fill();
      g2.fillStyle = cssVar('--text-2'); g2.textAlign = 'center'; g2.fillText('Earth', cx, cy + er + 14);
      // moon
      const phi = p.elongation * Math.PI / 180, mx = cx - R * Math.cos(phi), my = cy + R * Math.sin(phi), mr = Math.max(8, R * 0.13);
      g2.strokeStyle = 'rgba(148,163,184,.5)'; g2.lineWidth = 1; g2.beginPath(); g2.moveTo(cx, cy); g2.lineTo(mx, my); g2.stroke();
      g2.fillStyle = '#334155'; g2.beginPath(); g2.arc(mx, my, mr, 0, 6.2832); g2.fill(); g2.fillStyle = '#f1f5f9'; g2.beginPath(); g2.arc(mx, my, mr, Math.PI / 2, Math.PI * 1.5, false); g2.fill();
      g2.fillStyle = cssVar('--text'); g2.textAlign = 'center'; g2.fillText('Moon', mx, my + (my > cy ? mr + 14 : -mr - 6));
      g2.fillStyle = cssVar('--text-3'); g2.fillText('sunlight →', (54 + cx - R - 18) / 2, cy - 64);
      // face from Earth
      const fx = split + (W - split) / 2, fr = Math.min((W - split) * 0.32, H * 0.3);
      drawMoonFace(fx, cy - 6, fr, p);
      g2.fillStyle = cssVar('--text'); g2.textAlign = 'center'; g2.font = `700 13px ${cssVar('--font-sans')}`; g2.fillText(p.name, fx, cy + fr + 22); g2.font = `11px ${cssVar('--font-sans')}`; g2.fillStyle = cssVar('--text-3'); g2.fillText('as seen from Earth', fx, cy + fr + 38);
    }
    canvas.setAttribute('aria-label', 'Top view of the Sun, the Earth and the Moon in its orbit, and the shape of the lit part of the Moon as seen from Earth.');
    const onResize = () => { view.fit(); draw(); }; window.addEventListener('resize', onResize);
    update();
    return { snapshot: () => { const p = moonPhase(st.day), e = eclipseCheck(st.tilt, st.node); return { inputs: { 'day': st.day, 'tilt (°)': st.tilt, 'node angle (°)': st.node }, outputs: { phase: p.name, 'fraction lit (%)': p.illum * 100, 'solar eclipse possible': e.solar ? 'yes' : 'no', 'lunar eclipse possible': e.lunar ? 'yes' : 'no' } }; }, destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); } };
  },
};
