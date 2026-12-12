// Refraction & Snell's law — with partial reflection and total internal reflection.
import { setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { snell, reflectance, speedInMedium } from './physics-math.js';

const DEG = Math.PI / 180;
const MEDIA = [['1', 'Air'], ['1.33', 'Water'], ['1.5', 'Glass'], ['2.42', 'Diamond']];
const nameOf = (n) => (MEDIA.find(([v]) => +v === n) || [, `n = ${n}`])[1];

export default {
  title: 'Refraction & Snell’s Law',
  intro: 'A ray of light strikes the boundary between two transparent materials. Change the angle of incidence and the materials, and see how much the ray bends — and when it cannot escape at all. Drag the light source or use the slider.',
  objectives: [
    'Measure angles of incidence and refraction from the <strong>normal</strong>.',
    'Verify <strong>Snell’s law</strong>: n₁ sin i = n₂ sin r (the ratio sin i / sin r is constant).',
    'Predict whether light bends towards or away from the normal.',
    'Find the <strong>critical angle</strong> and observe <strong>total internal reflection</strong>.',
  ],
  theory: `<p>Light travels at different speeds in different materials. The <strong>refractive index</strong> n = c / v tells you how much slower: glass (n ≈ 1.5) slows light to about 2 × 10⁸ m/s.</p>
    <p>When light crosses a boundary at an angle, the change of speed makes it change direction — <strong>refraction</strong>. Going into a denser medium (higher n) it bends <em>towards</em> the normal; going into a rarer medium it bends <em>away</em>.</p>
    <p>Some light is always reflected, obeying the <strong>law of reflection</strong> (angle of incidence = angle of reflection). From a denser to a rarer medium, beyond the <strong>critical angle</strong> C (sin C = n₂/n₁), no light escapes: <strong>total internal reflection</strong>.</p>`,
  formulas: ['f-snell', 'f-refr-index', 'f-critical'],
  variables: {
    independent: ['Angle of incidence i (°)', 'Medium 1 and medium 2 (refractive indices)'],
    dependent: ['Angle of refraction r (°)', 'Fraction of light reflected', 'Critical angle C (°)'],
    controlled: ['Single wavelength (monochromatic) light', 'Flat, smooth boundary'],
  },
  stageNote: 'Brightness of the reflected and refracted rays follows the Fresnel equations for unpolarised light. Angles are measured from the dashed normal.',
  observationPrompt: 'Record i and r for at least four angles. Is sin i / sin r the same each time?',
  explanation: `<p>Imagine a column of soldiers marching from a road onto sand at an angle: the side that reaches the sand first slows down first, so the whole column swings round. Light does the same at a boundary. Snell’s law, n₁ sin i = n₂ sin r, describes exactly how much it turns.</p>
    <p>Going from a rarer to a denser medium there is always a refracted ray. Going the other way, sin r = (n₁/n₂) sin i can exceed 1 when i is large — that is impossible for a real angle, so there is no refracted ray and all the light reflects. That happens beyond the critical angle.</p>
    <p>Notice that more light reflects at grazing angles, even without total internal reflection — that is why a lake looks like a mirror when you view it at a shallow angle.</p>`,
  applications: [
    ['Optical fibres', 'Light is trapped inside glass fibres by total internal reflection, carrying internet data across oceans.'],
    ['Diamonds sparkle', 'Diamond’s high refractive index gives a small critical angle (≈ 24°), so light reflects many times inside before escaping.'],
    ['Apparent depth', 'A swimming pool looks shallower than it is, because light from the bottom bends away from the normal as it leaves the water.'],
  ],
  quiz: [
    { q: 'Light passes from air into glass. It bends…', options: ['away from the normal', 'towards the normal', 'not at all at any angle', 'back into the air'], answer: 1, explain: 'Glass has a higher refractive index, so light slows down and bends towards the normal.' },
    { q: 'Light enters water (n = 1.33) from air at 0° (along the normal). The angle of refraction is…', options: ['0°', '33°', '45°', '90°'], answer: 0, explain: 'At normal incidence sin r = 0, so there is no bending.' },
    { q: 'Total internal reflection can happen when light travels from…', options: ['air to glass', 'air to water', 'glass to air', 'any medium to any medium'], answer: 2, explain: 'It requires going from a denser to a rarer medium and an angle above the critical angle.' },
    { q: 'The critical angle for glass (n = 1.5) to air is about…', options: ['19°', '30°', '42°', '60°'], answer: 2, explain: 'sin C = 1/1.5 = 0.667, so C ≈ 41.8°.' },
  ],

  mount(ctx) {
    const st = { n1: 1, n2: 1.5, i: 40 };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 10, 300); const g = view.ctx;

    const c = ctx.panel('Experiment controls');
    const sI = ctx.slider(c, { key: 'i', label: 'Angle of incidence i', min: 0, max: 89, step: 0.5, value: st.i, unit: '°', onChange: (v) => { st.i = v; update(); } });
    ctx.segmented(c, { label: 'Medium 1 (top, where light starts)', options: MEDIA, value: '1', onChange: (v) => { st.n1 = +v; refresh(); } });
    ctx.segmented(c, { label: 'Medium 2 (bottom)', options: MEDIA, value: '1.5', onChange: (v) => { st.n2 = +v; refresh(); } });
    const sw = document.createElement('button'); sw.className = 'btn btn-sm'; sw.textContent = 'Swap media (light goes the other way)';
    sw.onclick = () => { [st.n1, st.n2] = [st.n2, st.n1]; m1.set(String(st.n1), false); m2.set(String(st.n2), false); refresh(); };
    const [m1, m2] = [...c.querySelectorAll('.seg')].map((seg) => ({ set: (v) => seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v)) }));
    c.append(sw);

    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'i', label: 'Incidence i', unit: '°' }, { key: 'r', label: 'Refraction r', unit: '°', hl: true },
      { key: 'refl', label: 'Reflected', unit: '%' }, { key: 'C', label: 'Critical angle', unit: '°' },
      { key: 'ratio', label: 'sin i / sin r', unit: '' }, { key: 'nr', label: 'n₂ / n₁', unit: '' },
      { key: 'v2', label: 'Light speed in medium 2', unit: '×10⁸ m/s', wide: true },
    ]);
    const ri = ctx.graph('Angle of refraction vs incidence', { xLabel: 'angle of incidence i (°)', yLabel: 'angle of refraction r (°)', series: [{ name: 'r (Snell’s law)', color: '--series-1' }, { name: 'No bending (r = i)', color: '--text-3', dash: [4, 5] }], x: [0, 90], y: [0, 90] });
    const rf = ctx.graph('Reflected fraction vs incidence', { xLabel: 'angle of incidence i (°)', yLabel: 'reflected (%)', series: [{ name: 'Reflected light', color: '--series-3' }], x: [0, 90], y: [0, 100] });
    const table = ctx.table(['i (°)', 'r (°)', 'sin i', 'sin r', 'sin i / sin r', 'reflected (%)']);

    function refresh() {
      const pts = [], rp = [];
      for (let a = 0; a <= 89.5; a += 0.5) { const s = snell(st.n1, st.n2, a); if (!s.tir) pts.push([a, s.r]); rp.push([a, reflectance(st.n1, st.n2, a) * 100]); }
      ri.set(0, pts); ri.set(1, [[0, 0], [90, 90]]); rf.set(0, rp);
      table.setRows([0, 10, 20, 30, 40, 50, 60, 70, 80].map((a) => { const s = snell(st.n1, st.n2, a); return [a, s.tir ? 'TIR' : s.r, Math.sin(a * DEG), s.tir ? '—' : Math.sin(s.r * DEG), a === 0 || s.tir ? '—' : Math.sin(a * DEG) / Math.sin(s.r * DEG), reflectance(st.n1, st.n2, a) * 100]; }),
        `${nameOf(st.n1)} → ${nameOf(st.n2)}. Wherever a refracted ray exists, sin i / sin r = n₂ / n₁ = ${fmt(st.n2 / st.n1, 3)}.`);
      update();
    }

    function update() {
      const s = snell(st.n1, st.n2, st.i), R = reflectance(st.n1, st.n2, st.i);
      show({ i: st.i, r: s.tir ? 'none (TIR)' : s.r, refl: R * 100, C: s.critical ?? 'none', ratio: !s.tir && st.i > 0 ? Math.sin(st.i * DEG) / Math.sin(s.r * DEG) : '—', nr: st.n2 / st.n1, v2: speedInMedium(st.n2) / 1e8 });
      if (!s.tir) ri.setMarker(st.i, s.r); else ri.setMarker(st.i, 90);
      rf.setMarker(st.i, R * 100);
      draw(s, R);
      ctx.observe([
        st.n1 === st.n2 ? 'Both media are the same, so the light does not bend at all.' : st.n2 > st.n1 ? `Light enters a denser medium (${nameOf(st.n2)}), slows down and bends <strong>towards</strong> the normal.` : `Light enters a rarer medium (${nameOf(st.n2)}), speeds up and bends <strong>away from</strong> the normal.`,
        s.critical != null ? (s.tir ? `i = ${fmt(st.i, 1)}° is above the critical angle ${fmt(s.critical, 1)}°: <strong>total internal reflection</strong> — no light escapes.` : `Increase i beyond ${fmt(s.critical, 1)}° to see total internal reflection.`) : 'No critical angle exists here: some light always passes into the denser medium.',
        `The reflected ray makes the same angle (${fmt(st.i, 1)}°) with the normal as the incident ray, and carries ${fmt(R * 100, 1)}% of the light.`,
      ]);
      ctx.calc(`<div class="stack" style="gap:10px">
        <div><span class="formula">n₁ sin i = n₂ sin r → sin r = (${fmt(st.n1, 2)} × sin ${fmt(st.i, 1)}°) / ${fmt(st.n2, 2)} = ${fmt((st.n1 * Math.sin(st.i * DEG)) / st.n2, 4)}</span></div>
        <div><span class="formula">${s.tir ? 'sin r > 1 → no refracted ray: <span class="hl">total internal reflection</span>' : `r = sin⁻¹(${fmt((st.n1 * Math.sin(st.i * DEG)) / st.n2, 4)}) = <span class="hl">${fmt(s.r, 2)}°</span>`}</span></div>
        ${s.critical != null ? `<div><span class="formula">sin C = n₂ / n₁ = ${fmt(st.n2, 2)} / ${fmt(st.n1, 2)} → C = <span class="hl">${fmt(s.critical, 2)}°</span></span></div>` : ''}
        <div><span class="formula">speed in medium 2: v = c / n = 3.00×10⁸ / ${fmt(st.n2, 2)} = ${fmt(speedInMedium(st.n2) / 1e8, 3)}×10⁸ m/s</span></div></div>`);
    }

    let geo = null;
    function draw(s, R) {
      const W = view.state.w, H = view.state.h, ox = W / 2, oy = H / 2, len = Math.min(W, H) * 0.46;
      geo = { ox, oy };
      g.clearRect(0, 0, W, H);
      const tint = (n) => `rgba(96,165,250,${Math.min(0.35, (n - 1) * 0.22)})`;
      g.fillStyle = tint(st.n1); g.fillRect(0, 0, W, oy); g.fillStyle = tint(st.n2); g.fillRect(0, oy, W, H - oy);
      g.fillStyle = cssVar('--text-2'); g.font = `600 13px ${cssVar('--font-sans')}`; g.textAlign = 'left';
      g.fillText(`${nameOf(st.n1)} (n₁ = ${st.n1})`, 14, 22); g.fillText(`${nameOf(st.n2)} (n₂ = ${st.n2})`, 14, H - 14);
      g.strokeStyle = cssVar('--border-strong'); g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, oy); g.lineTo(W, oy); g.stroke();
      g.setLineDash([6, 6]); g.beginPath(); g.moveTo(ox, oy - len); g.lineTo(ox, oy + len); g.stroke(); g.setLineDash([]);
      g.fillStyle = cssVar('--text-3'); g.font = `11px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText('normal', ox, oy - len - 6);
      const a = st.i * DEG, ray = cssVar('--series-3');
      const sx = ox - Math.sin(a) * len, sy = oy - Math.cos(a) * len;
      const beam = (x1, y1, x2, y2, alpha, w = 4) => { g.globalAlpha = Math.max(0.08, alpha); g.strokeStyle = ray; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.globalAlpha = 1; };
      beam(sx, sy, ox, oy, 1);
      // direction chevron on incident ray
      const mx = (sx + ox) / 2, my = (sy + oy) / 2; g.fillStyle = ray; g.save(); g.translate(mx, my); g.rotate(Math.atan2(oy - sy, ox - sx)); g.beginPath(); g.moveTo(8, 0); g.lineTo(-6, -7); g.lineTo(-6, 7); g.closePath(); g.fill(); g.restore();
      beam(ox, oy, ox + Math.sin(a) * len, oy - Math.cos(a) * len, R);
      if (!s.tir) { const r = s.r * DEG; beam(ox, oy, ox + Math.sin(r) * len, oy + Math.cos(r) * len, 1 - R); }
      // angle arcs
      g.lineWidth = 1.5; g.strokeStyle = cssVar('--series-1'); g.beginPath(); g.arc(ox, oy, 46, -Math.PI / 2 - a, -Math.PI / 2); g.stroke();
      g.fillStyle = cssVar('--series-1'); g.font = `600 12px ${cssVar('--font-sans')}`; g.fillText(`i = ${fmt(st.i, 1)}°`, ox - Math.sin(a / 2) * 70, oy - Math.cos(a / 2) * 70);
      if (!s.tir) { const r = s.r * DEG; g.strokeStyle = cssVar('--series-2'); g.beginPath(); g.arc(ox, oy, 46, Math.PI / 2 - r, Math.PI / 2); g.stroke(); g.fillStyle = cssVar('--series-2'); g.fillText(`r = ${fmt(s.r, 1)}°`, ox + Math.sin(r / 2) * 72, oy + Math.cos(r / 2) * 72 + 4); }
      else { g.fillStyle = '#f87171'; g.font = `700 14px ${cssVar('--font-sans')}`; g.fillText('Total internal reflection', ox + len * 0.45, oy + 34); }
      // light source (draggable)
      g.fillStyle = cssVar('--text'); g.beginPath(); g.arc(sx, sy, 9, 0, Math.PI * 2); g.fill(); g.strokeStyle = ray; g.lineWidth = 3; g.stroke();
    }

    let dragging = false;
    canvas.addEventListener('pointerdown', (e) => { dragging = true; canvas.setPointerCapture(e.pointerId); move(e); });
    canvas.addEventListener('pointermove', (e) => dragging && move(e));
    canvas.addEventListener('pointerup', () => { dragging = false; });
    function move(e) {
      const r = canvas.getBoundingClientRect(); const x = e.clientX - r.left - geo.ox, y = geo.oy - (e.clientY - r.top);
      if (y <= 0) return;
      st.i = Math.min(89, Math.round(Math.abs(Math.atan2(x, y)) / DEG * 2) / 2); sI.set(st.i, false); update();
    }
    canvas.setAttribute('aria-label', 'Refraction diagram. Drag above the boundary to aim the light, or use the angle slider.');
    const onResize = () => { view.fit(); update(); };
    window.addEventListener('resize', onResize);
    refresh();
    return {
      snapshot: () => { const s = snell(st.n1, st.n2, st.i); return { inputs: { 'n₁': st.n1, 'n₂': st.n2, 'i (°)': st.i }, outputs: { 'r (°)': s.tir ? 'TIR' : s.r, 'reflected (%)': reflectance(st.n1, st.n2, st.i) * 100, 'critical angle (°)': s.critical ?? '—' } }; },
      destroy: () => window.removeEventListener('resize', onResize),
    };
  },
};
