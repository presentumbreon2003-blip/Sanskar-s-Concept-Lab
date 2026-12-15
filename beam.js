// Beams and Bridges — bending, stress and deflection of a simply supported beam.
import { setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { MATERIALS, beamAnalysis, deflection, bendingMoment } from './eng-math.js';

export default {
  title: 'Beams and Bridges',
  level: 11,
  intro: 'A beam rests on two supports and carries a load. Choose the material, the size of the cross-section, the length and where the load sits, and see how much the beam bends, how much stress is in the material and whether it is safe.',
  objectives: [
    'Calculate the <strong>support reactions</strong> and the <strong>bending moment</strong> of a beam.',
    'Explain how <strong>stress and deflection</strong> depend on length, depth and material.',
    'Compare materials using <strong>Young’s modulus</strong> (stiffness) and <strong>yield stress</strong> (strength).',
    'Calculate a <strong>safety factor</strong> = yield stress ÷ actual stress.',
  ],
  theory: `<p>For a simply supported beam of length L with a point load P at distance a from the left support, the reactions are R₁ = P(L − a)/L and R₂ = Pa/L. The <strong>bending moment</strong> is largest under the load: M = P·a(L − a)/L.</p>
    <p>For a rectangular section of width b and depth h, the <strong>second moment of area</strong> is I = b·h³/12. The greatest stress in the surface is <strong>σ = M·(h/2)/I</strong>. The <strong>deflection</strong> depends on the stiffness E·I of the section: a deeper beam is much stiffer because I grows with the <em>cube</em> of the depth.</p>
    <p>The beam is safe while σ is below the material’s yield stress. The <strong>safety factor</strong> is yield ÷ σ; designers usually want at least 1.5 to 3. This model uses a point load, a uniform rectangular section, and ignores the beam’s own weight, shear and buckling, so it is for learning and is not a design tool.</p>`,
  formulas: ['f-beam-stress', 'f-beam-inertia'],
  variables: { independent: ['Material', 'Length L', 'Width b and depth h', 'Load P and its position'], dependent: ['Reactions', 'Bending moment', 'Stress', 'Deflection', 'Safety factor'], controlled: ['Simple supports at the ends', 'One point load', 'Rectangular section'] },
  stageNote: 'The beam is drawn bending, exaggerated so that you can see the shape. The load arrow shows where the force acts; the colour of the beam shows the stress level (green safe, amber close, red failed).',
  observationPrompt: 'Double the depth of the beam. How does the deflection change? Then double the length. Which change matters more? Try wood and steel with the same size.',
  explanation: `<p>Doubling the depth makes the section 8 times stiffer (h³) and the stress 4 times smaller (stress ∝ 1/h²), so a deeper beam is far better than a wider one. Doubling the length makes the bending moment twice as large and the deflection eight times as large (L³).</p>
    <p>Stiffness (E) and strength (yield) are different: steel is both stiff and strong, wood is strong for its weight but less stiff, and plastic bends a lot. That is why bridge beams are I-shaped: the material is placed far from the middle, where it adds the most to I.</p>`,
  applications: [
    ['Bridges and buildings', 'Engineers check stress and deflection of every beam and girder against safe limits.'],
    ['Furniture and shelves', 'A thin shelf sags because the depth is small. A deeper shelf supports much more.'],
    ['Aircraft wings', 'A wing is a beam; its design balances strength, stiffness and low weight.'],
  ],
  quiz: [
    { q: 'If the depth of a rectangular beam doubles, its stiffness (I) becomes…', options: ['2 times', '4 times', '8 times', '16 times'], answer: 2, explain: 'I = bh³/12, so doubling h makes I 2³ = 8 times larger.' },
    { q: 'A safety factor of 0.8 means…', options: ['the beam is very safe', 'the stress is below the yield', 'the beam yields (fails)', 'the load is zero'], answer: 2, explain: 'A safety factor below 1 means the stress exceeds the yield stress.' },
    { q: 'Where is the bending moment greatest for a point load?', options: ['At the supports', 'Under the load', 'At the left end only', 'It is the same everywhere'], answer: 1, explain: 'It reaches its maximum under the point load and is zero at the supports.' },
    { q: 'Which material bends the most under the same load and size?', options: ['Steel', 'Aluminium', 'Pine wood', 'Plastic (PVC)'], answer: 3, explain: 'PVC has the lowest Young’s modulus (3 GPa) here, so it deflects the most.' },
  ],

  mount(ctx) {
    const st = { L: 2, a: 1, P: 2000, material: 'steel', b: 40, h: 40 };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 8, 250); const g2 = view.ctx;
    const c = ctx.panel('Beam design');
    ctx.segmented(c, { label: 'Material', options: Object.entries(MATERIALS).map(([k, m]) => [k, m.name.split(' ')[0]]), value: st.material, onChange: (k) => { st.material = k; update(); } });
    ctx.slider(c, { key: 'L', label: 'Length L', min: 0.5, max: 6, step: 0.1, value: st.L, unit: 'm', onChange: (v) => { st.L = v; if (st.a > v) st.a = v; sa.set(Math.min(st.a, v), false); update(); } });
    const sa = ctx.slider(c, { key: 'a', label: 'Load position (from the left)', min: 0.1, max: 6, step: 0.05, value: st.a, unit: 'm', onChange: (v) => { st.a = Math.min(v, st.L - 0.05); update(); } });
    ctx.slider(c, { key: 'P', label: 'Load P', min: 100, max: 20000, step: 100, value: st.P, unit: 'N', onChange: (v) => { st.P = v; update(); } });
    ctx.slider(c, { key: 'b', label: 'Width b', min: 10, max: 150, step: 1, value: st.b, unit: 'mm', onChange: (v) => { st.b = v; update(); } });
    ctx.slider(c, { key: 'h', label: 'Depth h', min: 10, max: 200, step: 1, value: st.h, unit: 'mm', onChange: (v) => { st.h = v; update(); } });
    const show = ctx.readouts(ctx.panel('Live measurements'), [{ key: 'R1', label: 'Left support reaction', unit: 'N', digits: 0 }, { key: 'R2', label: 'Right support reaction', unit: 'N', digits: 0 }, { key: 'M', label: 'Greatest bending moment', unit: 'N·m', digits: 0 }, { key: 'sig', label: 'Greatest stress', unit: 'MPa', digits: 1, hl: true }, { key: 'dmax', label: 'Greatest deflection', unit: 'mm', digits: 2, hl: true }, { key: 'sf', label: 'Safety factor', unit: '', digits: 2, hl: true }, { key: 'res', label: 'Verdict', unit: '', wide: true }]);
    const gd = ctx.graph('Deflection along the beam', { xLabel: 'position (m)', yLabel: 'deflection (mm)', series: [{ name: 'deflection', color: '--series-1' }], includeZero: true });
    const gm = ctx.graph('Bending moment along the beam', { xLabel: 'position (m)', yLabel: 'moment (N·m)', series: [{ name: 'bending moment', color: '--series-2' }], includeZero: true });
    const table = ctx.table(['Material', 'E (GPa)', 'Yield (MPa)', 'Deflection (mm)', 'Safety factor']);
    const an = () => beamAnalysis({ L: st.L, a: Math.min(st.a, st.L - 0.01), P: st.P, material: st.material, b: st.b / 1000, h: st.h / 1000 });

    function update() {
      const a = Math.min(st.a, st.L - 0.01), r = an();
      show({ R1: r.R1, R2: r.R2, M: r.Mmax, sig: r.sigma / 1e6, dmax: r.dmax * 1000, sf: r.safety, res: r.fails ? 'FAILS: stress is above the yield stress' : r.safety < 1.5 ? 'Safe but close to the limit' : r.dmax / st.L > 1 / 250 ? 'Strong enough but it sags more than L/250' : 'Safe' });
      const dp = [], mp = []; for (let i = 0; i <= 60; i++) { const x = (st.L * i) / 60; dp.push([x, deflection(x, st.L, a, st.P, r.E, r.I) * 1000]); mp.push([x, bendingMoment(x, st.L, a, st.P)]); } gd.set(0, dp); gm.set(0, mp); gm.setMarker(a, r.Mmax); gd.setMarker(r.xmax, r.dmax * 1000);
      table.setRows(Object.entries(MATERIALS).map(([k, m]) => { const q = beamAnalysis({ L: st.L, a, P: st.P, material: k, b: st.b / 1000, h: st.h / 1000 }); return [m.name, m.E / 1e9, m.yield / 1e6, q.dmax * 1000, q.safety]; }), 'The same beam size, length and load in each material.');
      ctx.observe([`The beam carries ${fmt(st.P, 0)} N at ${fmt(a, 2)} m from the left: the supports push up with ${fmt(r.R1, 0)} N and ${fmt(r.R2, 0)} N.`, `The greatest stress is ${fmt(r.sigma / 1e6, 1)} MPa against a yield of ${fmt(r.yield / 1e6, 0)} MPa for ${MATERIALS[st.material].name.toLowerCase()}: a safety factor of ${fmt(r.safety, 2)}${r.fails ? ', so the beam would fail (it bends permanently or breaks)' : ''}.`, `It bends down by up to ${fmt(r.dmax * 1000, 2)} mm, which is ${fmt(st.L * 1000 / Math.max(1e-9, r.dmax * 1000), 0)} times smaller than its length.`]);
      ctx.calc(`<div class="stack" style="gap:10px"><div><span class="formula">R₁ = P(L − a)/L = ${fmt(st.P, 0)} × ${fmt(st.L - a, 2)} / ${fmt(st.L, 2)} = ${fmt(r.R1, 0)} N</span></div><div><span class="formula">M = P a (L − a)/L = <span class="hl">${fmt(r.Mmax, 0)} N·m</span></span></div><div><span class="formula">I = b h³/12 = ${fmt(st.b, 0)} × ${fmt(st.h, 0)}³ / 12 = ${fmt(r.I * 1e12, 0)} mm⁴</span></div><div><span class="formula">σ = M (h/2) / I = <span class="hl">${fmt(r.sigma / 1e6, 1)} MPa</span> &nbsp; Safety factor = ${fmt(r.yield / 1e6, 0)} / ${fmt(r.sigma / 1e6, 1)} = ${fmt(r.safety, 2)}</span></div></div>`);
      draw(r, a);
    }
    function draw(r, a) {
      const W = view.state.w, H = view.state.h; g2.clearRect(0, 0, W, H); const x0 = 50, x1 = W - 50, sc = (x1 - x0) / st.L, y0 = H * 0.5, th = Math.max(8, Math.min(40, st.h * 0.3));
      const exag = Math.min(400, (H * 0.18) / Math.max(1e-9, r.dmax)), Y = (x) => y0 + deflection(x, st.L, a, st.P, r.E, r.I) * exag;
      const ratio = r.sigma / r.yield, col = ratio > 1 ? '#ef4444' : ratio > 0.6 ? '#f59e0b' : '#34d399';
      g2.fillStyle = col; g2.globalAlpha = 0.9; g2.beginPath(); for (let i = 0; i <= 80; i++) { const x = (st.L * i) / 80; i ? g2.lineTo(x0 + x * sc, Y(x) - th / 2) : g2.moveTo(x0 + x * sc, Y(x) - th / 2); } for (let i = 80; i >= 0; i--) { const x = (st.L * i) / 80; g2.lineTo(x0 + x * sc, Y(x) + th / 2); } g2.closePath(); g2.fill(); g2.globalAlpha = 1;
      g2.fillStyle = cssVar('--text-3'); [x0, x1].forEach((x) => { g2.beginPath(); g2.moveTo(x, y0 + th / 2 + 2); g2.lineTo(x - 16, y0 + th / 2 + 36); g2.lineTo(x + 16, y0 + th / 2 + 36); g2.fill(); });
      const lx = x0 + a * sc, ly = Y(a) - th / 2; g2.strokeStyle = '#ff6b6b'; g2.fillStyle = '#ff6b6b'; g2.lineWidth = 3; g2.beginPath(); g2.moveTo(lx, ly - 70); g2.lineTo(lx, ly - 8); g2.stroke(); g2.beginPath(); g2.moveTo(lx, ly - 1); g2.lineTo(lx - 7, ly - 13); g2.lineTo(lx + 7, ly - 13); g2.fill();
      g2.fillStyle = cssVar('--text'); g2.font = `700 11px ${cssVar('--font-sans')}`; g2.textAlign = 'center'; g2.fillText(`${fmt(st.P, 0)} N`, lx, Math.max(14, ly - 76));
      g2.fillStyle = cssVar('--text-3'); g2.font = `10px ${cssVar('--font-sans')}`; g2.fillText(`L = ${fmt(st.L, 1)} m`, W / 2, H - 8); g2.textAlign = 'left'; g2.fillText(`bending shown ×${fmt(exag, 0)}`, 10, 16);
    }
    canvas.setAttribute('aria-label', 'A beam on two supports bending under a point load, coloured by stress level.');
    const onResize = () => { view.fit(); update(); }; window.addEventListener('resize', onResize);
    update();
    return { snapshot: () => { const r = an(); return { inputs: { material: st.material, 'L m': st.L, 'a m': st.a, 'P N': st.P, 'b mm': st.b, 'h mm': st.h }, outputs: { 'stress MPa': r.sigma / 1e6, 'deflection mm': r.dmax * 1000, 'safety factor': r.safety } }; }, destroy: () => window.removeEventListener('resize', onResize) };
  },
};
