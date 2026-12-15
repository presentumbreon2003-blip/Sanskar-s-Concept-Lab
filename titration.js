// Acid–Base Titration — add NaOH from a burette to an acid, watch the indicator and the pH curve.
import { setupCanvas, createLoop } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { titrationPH, equivalenceVolume, indicatorState, INDICATORS, phNature } from './chem-math.js';

const KA_ACETIC = 1.8e-5, VMAX = 60;
const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const x = hexToRgb(a), y = hexToRgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`; };

export default {
  title: 'Acid–Base Titration and pH',
  intro: 'Run a titration like in a school laboratory. Sodium hydroxide (the base) drips from the burette into a flask of acid with a few drops of indicator. Watch the pH, the indicator colour and the titration curve. The steep jump marks the equivalence point, where the acid is exactly neutralised.',
  objectives: [
    'Explain what <strong>pH</strong> measures and classify solutions as acidic, neutral or basic.',
    'Use a <strong>titration curve</strong> to find the equivalence point.',
    'Apply <strong>M₁V₁ = M₂V₂</strong> for a strong acid and a strong base.',
    'Compare a <strong>strong acid</strong> with a <strong>weak acid</strong> and choose a suitable <strong>indicator</strong>.',
  ],
  theory: `<p>The <strong>pH</strong> of a solution is −log₁₀[H⁺]. Pure water at 25 °C has pH 7 (neutral); pH below 7 is acidic and above 7 is basic. Each unit of pH is a factor of ten in hydrogen-ion concentration.</p>
    <p>In a <strong>neutralisation</strong>, an acid and a base react to form a salt and water: HCl + NaOH → NaCl + H₂O. In a <strong>titration</strong> we add a base of known concentration until the acid is exactly used up. At the <strong>equivalence point</strong> moles of base added = moles of acid present, so for a 1 : 1 reaction M<sub>a</sub>V<sub>a</sub> = M<sub>b</sub>V<sub>b</sub>.</p>
    <p>A <strong>strong acid</strong> such as HCl ionises completely; a <strong>weak acid</strong> such as acetic acid (ethanoic acid) ionises only slightly, so its solution has a higher starting pH and its equivalence point is above pH 7. An <strong>indicator</strong> changes colour over a narrow pH range, so it should change near the equivalence point.</p>`,
  formulas: ['f-ph', 'f-neutralisation'],
  variables: {
    independent: ['Volume of base added', 'Concentrations of acid and base', 'Volume of acid in the flask', 'Type of acid (strong or weak)'],
    dependent: ['pH of the mixture', 'Indicator colour'],
    controlled: ['Temperature (25 °C)', 'One-to-one reaction between acid and base'],
  },
  stageNote: 'The burette (left) shows how much base has been added; the flask (right) changes colour with the indicator. The pH meter reads the exact calculated pH. Use the slider for fine control, or press Play to add base steadily.',
  observationPrompt: 'Add base slowly near the equivalence volume. How much does the pH change between 24 mL and 26 mL, compared with between 5 mL and 15 mL?',
  explanation: `<p>At the start the flask contains only acid, so the pH is low. As base is added, H⁺ ions are used up and the pH climbs slowly, because there is still plenty of acid left to resist the change. Close to the equivalence point there is almost no acid left, so one more drop of base changes the pH enormously — the steep part of the curve.</p>
    <p>Beyond the equivalence point there is excess OH⁻, and the pH levels off in the basic region. The pH shown is calculated exactly from the amounts of acid and base (not estimated from colour).</p>
    <p>With the weak acid, the curve starts higher, rises more gently and the equivalence point is above 7 because the salt formed (sodium acetate) is slightly basic. Half-way to equivalence the pH equals the acid's pKa (about 4.74 for acetic acid).</p>`,
  applications: [
    ['Food and drink', 'Vinegar strength and the acidity of fruit juices are measured by titration.'],
    ['Medicine and swimming pools', 'Antacid tablets neutralise stomach acid; pool water pH is kept near 7.4 for comfort and safe chlorine action.'],
    ['Soil and water testing', 'Farmers and water authorities use pH to decide whether soil needs lime or water needs treatment.'],
  ],
  quiz: [
    { q: 'A solution has pH 3. Compared with pH 5, its hydrogen-ion concentration is…', options: ['2 times higher', '10 times higher', '100 times higher', '100 times lower'], answer: 2, explain: 'Each pH unit is a factor of 10, so two units lower means 10 × 10 = 100 times more H⁺.' },
    { q: '25 mL of 0.10 M HCl needs how much 0.10 M NaOH to be neutralised?', options: ['12.5 mL', '25 mL', '50 mL', '2.5 mL'], answer: 1, explain: 'M₁V₁ = M₂V₂ with equal concentrations gives equal volumes: 25 mL.' },
    { q: 'At the equivalence point of a strong acid with a strong base the pH is…', options: ['0', '7', '14', 'about 3'], answer: 1, explain: 'The salt formed (NaCl) is neutral, so the solution is neutral: pH 7.' },
    { q: 'Which indicator suits a weak acid titrated with a strong base (equivalence point near pH 8.7)?', options: ['Methyl orange', 'Phenolphthalein', 'Neither can be used', 'Both are equally good'], answer: 1, explain: 'Phenolphthalein changes colour between pH 8.2 and 10, close to the equivalence point.' },
  ],

  mount(ctx) {
    const st = { weak: false, Ca: 0.1, Va: 25, Cb: 0.1, Vb: 0, ind: 'phenolphthalein' };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 10, 300); const g = view.ctx;

    const c = ctx.panel('The flask (acid)');
    ctx.segmented(c, { label: 'Acid', options: [['strong', 'Strong: HCl'], ['weak', 'Weak: acetic acid']], value: 'strong', onChange: (k) => { st.weak = k === 'weak'; update(); } });
    ctx.slider(c, { key: 'Ca', label: 'Acid concentration', min: 0.05, max: 0.5, step: 0.01, value: st.Ca, unit: 'mol/L', onChange: (v) => { st.Ca = v; update(); } });
    ctx.slider(c, { key: 'Va', label: 'Volume of acid in flask', min: 10, max: 50, step: 1, value: st.Va, unit: 'mL', onChange: (v) => { st.Va = v; update(); } });
    ctx.segmented(c, { label: 'Indicator', options: Object.entries(INDICATORS).map(([k, i]) => [k, i.name]), value: st.ind, onChange: (k) => { st.ind = k; update(); } });
    const b = ctx.panel('The burette (NaOH)');
    ctx.slider(b, { key: 'Cb', label: 'Base concentration', min: 0.05, max: 0.5, step: 0.01, value: st.Cb, unit: 'mol/L', onChange: (v) => { st.Cb = v; update(); } });
    const sv = ctx.slider(b, { key: 'Vb', label: 'Base added', min: 0, max: VMAX, step: 0.1, value: 0, unit: 'mL', onChange: (v) => { st.Vb = v; update(); } });
    const tr = ctx.transport({ onPlay: () => loop.play(), onPause: () => loop.pause(), onReset: () => { loop.pause(); st.Vb = 0; sv.set(0, false); update(); }, showClock: false, extra: '<span class="small muted">Play adds base at 1.5 mL per second</span>' });
    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'pH', label: 'pH', unit: '', digits: 2, hl: true }, { key: 'nature', label: 'Solution is', unit: '' },
      { key: 'ind', label: 'Indicator looks', unit: '' }, { key: 'eq', label: 'Equivalence volume', unit: 'mL' },
      { key: 'molA', label: 'Acid present', unit: 'mol', digits: 4 }, { key: 'molB', label: 'Base added', unit: 'mol', digits: 4 },
    ]);
    const gr = ctx.graph('Titration curve: pH against volume of base added', { xLabel: 'base added (mL)', yLabel: 'pH', series: [{ name: 'pH of the mixture', color: '--series-1' }, { name: 'neutral pH 7', color: '--text-3', dash: [4, 5] }], x: [0, VMAX], y: [0, 14] });
    const table = ctx.table(['Base added (mL)', 'pH', 'Mixture is']);

    const loop = createLoop({ dt: 1 / 30, step: (dt) => { st.Vb = Math.min(VMAX, st.Vb + 1.5 * dt); sv.set(st.Vb, false); update(); return st.Vb < VMAX; }, onState: (p) => tr.setPlaying(p) });
    const pHAt = (Vb) => titrationPH({ Ca: st.Ca, Va: st.Va, Cb: st.Cb, Vb, Ka: st.weak ? KA_ACETIC : null });

    function update() {
      const pH = pHAt(st.Vb), eq = equivalenceVolume({ Ca: st.Ca, Va: st.Va, Cb: st.Cb }), is = indicatorState(st.ind, pH);
      const nA = (st.Ca * st.Va) / 1000, nB = (st.Cb * st.Vb) / 1000;
      show({ pH, nature: phNature(pH), ind: is.colourName, eq, molA: nA, molB: nB });
      const pts = []; for (let v = 0; v <= VMAX + 1e-9; v += v > eq - 3 && v < eq + 3 ? 0.1 : 0.5) pts.push([v, pHAt(v)]);
      gr.set(0, pts); gr.set(1, [[0, 7], [VMAX, 7]]); gr.setMarker(st.Vb, pH);
      const rows = [0, 0.5, 0.9, 1, 1.01, 1.1, 1.5].map((f) => f * eq).filter((v) => v <= VMAX).map((v) => [fmt(v, 1), pHAt(v), phNature(pHAt(v))]);
      table.setRows(rows, `Selected points on the curve for your settings (equivalence point at ${fmt(eq, 1)} mL).`);
      draw(pH, is, eq);
      const near = Math.abs(st.Vb - eq) < 0.5;
      ctx.observe([
        `With ${fmt(st.Vb, 1)} mL of base added the mixture has pH ${fmt(pH, 2)} — it is ${phNature(pH)}. The ${INDICATORS[st.ind].name.toLowerCase()} looks ${is.colourName}.`,
        st.Vb < eq - 0.5 ? `${fmt(eq - st.Vb, 1)} mL more base is needed to reach the equivalence point (${fmt(eq, 1)} mL).` : near ? 'You are at the equivalence point: the acid has been exactly neutralised. A tiny extra amount of base now changes the pH a lot.' : `You are ${fmt(st.Vb - eq, 1)} mL past the equivalence point: there is excess base.`,
        st.weak ? 'The weak acid starts at a higher pH and its equivalence point is above 7.' : 'For a strong acid and strong base the equivalence point is exactly pH 7.',
      ]);
      ctx.calc(`<div class="stack" style="gap:10px">
        <div><span class="formula">moles of acid = C × V = ${fmt(st.Ca, 2)} × ${fmt(st.Va / 1000, 3)} = <span class="hl">${fmt(nA, 4)} mol</span></span></div>
        <div><span class="formula">equivalence: C<sub>a</sub>V<sub>a</sub> = C<sub>b</sub>V<sub>b</sub> → V<sub>b</sub> = ${fmt(st.Ca, 2)} × ${fmt(st.Va, 0)} / ${fmt(st.Cb, 2)} = <span class="hl">${fmt(eq, 2)} mL</span></span></div>
        <div><span class="formula">${st.Vb < eq - 1e-9 ? `acid left = ${fmt(nA - nB, 5)} mol in ${fmt(st.Va + st.Vb, 1)} mL` : `base in excess = ${fmt(Math.max(0, nB - nA), 5)} mol in ${fmt(st.Va + st.Vb, 1)} mL`}</span></div>
        <div><span class="formula">pH = −log₁₀[H⁺] = <span class="hl">${fmt(pH, 3)}</span></span></div></div>`);
    }

    function draw(pH, is, eq) {
      const W = view.state.w, H = view.state.h;
      g.clearRect(0, 0, W, H);
      const bx = W * 0.24, top = 24, bot = H * 0.56, bw = 26;
      // burette
      g.strokeStyle = cssVar('--text-2'); g.lineWidth = 2; g.strokeRect(bx - bw / 2, top, bw, bot - top);
      const lvl = 1 - st.Vb / VMAX; g.fillStyle = 'rgba(147,197,253,.75)'; g.fillRect(bx - bw / 2 + 1, top + (bot - top) * (1 - lvl), bw - 2, (bot - top) * lvl);
      g.fillStyle = cssVar('--text-3'); g.font = `10px ${cssVar('--font-sans')}`; g.textAlign = 'left';
      for (let v = 0; v <= VMAX; v += 10) { const y = top + (bot - top) * (v / VMAX) ; g.beginPath(); g.moveTo(bx + bw / 2, y); g.lineTo(bx + bw / 2 + 6, y); g.strokeStyle = cssVar('--text-3'); g.lineWidth = 1; g.stroke(); g.fillText(v, bx + bw / 2 + 9, y + 3); }
      g.fillStyle = cssVar('--text-2'); g.font = `600 11px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText(`NaOH ${fmt(st.Cb, 2)} M`, bx, 14);
      g.strokeStyle = cssVar('--text-2'); g.lineWidth = 3; g.beginPath(); g.moveTo(bx, bot); g.lineTo(bx, bot + 14); g.stroke();
      if (loop.running) { g.fillStyle = 'rgba(147,197,253,.9)'; g.beginPath(); g.arc(bx, bot + 22 + ((performance.now() / 6) % 40), 3, 0, Math.PI * 2); g.fill(); }
      // flask
      const fx = W * 0.5 + 10, fy = H - 30, fw = Math.min(150, W * 0.3), neck = 30, fh = H * 0.32;
      g.beginPath(); g.moveTo(fx - neck / 2, fy - fh - 40); g.lineTo(fx - neck / 2, fy - fh); g.lineTo(fx - fw / 2, fy); g.lineTo(fx + fw / 2, fy); g.lineTo(fx + neck / 2, fy - fh); g.lineTo(fx + neck / 2, fy - fh - 40);
      g.save(); g.clip(); const vol = Math.min(1, (st.Va + st.Vb) / 110); const colour = mix(INDICATORS[st.ind].acidColour, INDICATORS[st.ind].baseColour, is.t);
      g.fillStyle = colour; g.globalAlpha = 0.85; g.fillRect(fx - fw, fy - (fh + 20) * (0.25 + 0.7 * vol) - 4, fw * 2, fh * 2); g.globalAlpha = 1; g.restore();
      g.strokeStyle = cssVar('--text-2'); g.lineWidth = 2.5; g.stroke();
      g.fillStyle = cssVar('--text-2'); g.font = `600 11px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText(`${st.weak ? 'Acetic acid' : 'HCl'} ${fmt(st.Ca, 2)} M, ${fmt(st.Va, 0)} mL`, fx, fy + 16);
      // pH meter
      const mx = W - Math.min(150, W * 0.28) - 10, my = 30, mw = Math.min(140, W * 0.27);
      g.fillStyle = cssVar('--surface-2') || '#111'; g.strokeStyle = cssVar('--border-strong'); g.lineWidth = 1.5; g.beginPath(); g.roundRect(mx, my, mw, 74, 10); g.fill(); g.stroke();
      g.fillStyle = cssVar('--text-3'); g.font = `600 10px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText('pH METER', mx + mw / 2, my + 16);
      g.fillStyle = cssVar('--series-1'); g.font = `700 28px ${cssVar('--font-mono')}`; g.fillText(fmt(pH, 2), mx + mw / 2, my + 50);
      for (let i = 0; i <= 14; i++) { g.fillStyle = `hsl(${i < 7 ? i * 5 : 35 + (i - 7) * 30}, 80%, 55%)`; g.fillRect(mx + 8 + (i * (mw - 16)) / 15, my + 60, (mw - 16) / 15 - 1, 8); }
      g.fillStyle = cssVar('--text'); g.beginPath(); const mk = mx + 8 + (pH / 14) * (mw - 16); g.moveTo(mk, my + 58); g.lineTo(mk - 4, my + 52); g.lineTo(mk + 4, my + 52); g.fill();
      g.fillStyle = cssVar('--text-2'); g.font = `600 12px ${cssVar('--font-sans')}`; g.fillText(is.colourName.startsWith('in between') ? 'indicator changing…' : `indicator: ${is.colourName}`, mx + mw / 2, my + 96);
    }
    canvas.setAttribute('aria-label', 'Burette and flask for the titration. The flask colour shows the indicator and a meter shows the pH.');
    const onResize = () => { view.fit(); update(); };
    window.addEventListener('resize', onResize);
    update();
    return {
      snapshot: () => { const pH = pHAt(st.Vb); return { inputs: { acid: st.weak ? 'weak (acetic)' : 'strong (HCl)', 'acid conc (M)': st.Ca, 'acid volume (mL)': st.Va, 'base conc (M)': st.Cb, 'base added (mL)': st.Vb }, outputs: { pH, 'equivalence volume (mL)': equivalenceVolume({ Ca: st.Ca, Va: st.Va, Cb: st.Cb }) } }; },
      destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); },
    };
  },
};
