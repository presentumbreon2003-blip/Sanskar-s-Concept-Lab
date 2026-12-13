// Enzymes — rate of an enzyme-catalysed reaction against substrate concentration, temperature and pH.
import { setupCanvas, createLoop } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { ENZYMES, VMAX, enzymeRate, tempFactor } from './bio-math.js';

export default {
  title: 'Enzymes: Temperature, pH and Substrate',
  intro: 'Enzymes are biological catalysts. Choose an enzyme and change the temperature, the pH and the amount of substrate to see how fast it works. Watch the active site change shape when the enzyme is too hot or the pH is wrong, and see the rate level off when every enzyme is busy.',
  objectives: [
    'Explain the <strong>lock and key</strong> model of enzyme action using the active site.',
    'Describe how <strong>temperature</strong> and <strong>pH</strong> change enzyme activity and define <strong>optimum</strong> and <strong>denaturation</strong>.',
    'Explain why the rate <strong>levels off</strong> at high substrate concentration (saturation).',
    'Compare enzymes from different places (stomach, intestine, hot springs) that have different optimum conditions.',
  ],
  theory: `<p><strong>Enzymes</strong> are proteins that speed up chemical reactions in living things without being used up. A <strong>substrate</strong> fits the enzyme’s <strong>active site</strong> like a key in a lock; the enzyme turns it into <strong>products</strong>.</p>
    <p><strong>Temperature:</strong> warming speeds up molecules, so the rate roughly doubles for each 10 °C rise up to the optimum. Above it, the enzyme’s shape changes (<strong>denaturation</strong>), the substrate no longer fits and the rate falls rapidly to zero. <strong>pH:</strong> each enzyme has an optimum pH; away from it the shape changes and activity drops.</p>
    <p><strong>Substrate concentration:</strong> the rate rises with more substrate and then levels off at a maximum (V<sub>max</sub>) when all enzyme molecules are working. This is described by the <strong>Michaelis–Menten</strong> equation v = V<sub>max</sub>·S / (K<sub>m</sub> + S), where K<sub>m</sub> is the substrate concentration giving half the maximum rate.</p>
    <p>This is a simplified model: the temperature and pH factors are smooth curves chosen to show the typical shapes, and the rate is in arbitrary units (100 = V<sub>max</sub> under ideal conditions).</p>`,
  formulas: ['f-michaelis'],
  variables: {
    independent: ['Which enzyme', 'Substrate concentration', 'Temperature', 'pH'],
    dependent: ['Rate of the reaction (arbitrary units)', 'Shape of the active site'],
    controlled: ['Amount of enzyme', 'Volume of the mixture'],
  },
  stageNote: 'The large shape is the enzyme with its active site. Squares are substrate molecules and circles are products. When the enzyme is too hot or at the wrong pH, the active site is distorted and the substrate no longer fits.',
  observationPrompt: 'Keep the substrate at 10 mM and raise the temperature from 20 °C to 60 °C for amylase. At what temperature is the rate highest? What happens after that?',
  explanation: `<p>The first graph shows saturation: at low substrate concentration the rate rises almost in proportion, and at high concentration it levels out near the maximum. The substrate concentration that gives half the maximum rate is K<sub>m</sub>.</p>
    <p>The temperature graph rises, peaks at the optimum and then drops sharply because the enzyme is denatured — unlike most chemical reactions, whose rate keeps increasing with temperature. The pH graph is a hump centred on the enzyme’s optimum pH: pepsin in the acidic stomach likes about pH 2, while trypsin in the alkaline intestine likes pH 8.</p>
    <p>Taq polymerase, from bacteria that live in hot springs, has an optimum near 72 °C; this property makes it useful in the PCR test.</p>`,
  applications: [
    ['Digestion', 'Amylase, pepsin and trypsin break down starch and protein; each works in the part of the gut where the pH suits it.'],
    ['Washing powders and food industry', 'Biological detergents and cheese-making use enzymes that work at moderate temperatures.'],
    ['PCR and medicine', 'Heat-stable Taq polymerase copies DNA at high temperature in medical and forensic tests.'],
  ],
  quiz: [
    { q: 'An enzyme works best at 37 °C. At 80 °C it stops working because…', options: ['it has used up its substrate', 'it has been denatured', 'it has become a substrate', 'the pH has fallen'], answer: 1, explain: 'High temperature changes the enzyme’s shape, so the active site no longer fits the substrate.' },
    { q: 'Why does the rate level off at high substrate concentration?', options: ['The enzyme is denatured', 'All active sites are occupied', 'The substrate runs out', 'The temperature falls'], answer: 1, explain: 'When every enzyme molecule is working at full speed, extra substrate cannot raise the rate.' },
    { q: 'Which enzyme would you expect to work best at pH 2?', options: ['Salivary amylase', 'Trypsin', 'Pepsin', 'Taq polymerase'], answer: 2, explain: 'Pepsin works in the acidic stomach.' },
    { q: 'An enzyme’s active site is…', options: ['where heat is stored', 'the region where the substrate binds', 'the nucleus of the cell', 'a type of product'], answer: 1, explain: 'The substrate fits into the active site, where the reaction takes place.' },
  ],

  mount(ctx) {
    const st = { key: 'amylase', S: 10, T: 37, pH: 6.8, product: 0, parts: [], subs: [], carry: 0, seed: 11 };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 10, 300); const g = view.ctx;
    const rnd = () => { st.seed = (st.seed * 1664525 + 1013904223) >>> 0; return st.seed / 4294967296; };
    for (let i = 0; i < 24; i++) st.subs.push({ x: rnd(), y: rnd(), a: rnd() * 6.28 });

    const c = ctx.panel('Enzyme');
    ctx.segmented(c, { label: 'Choose an enzyme', options: Object.entries(ENZYMES).map(([k, e]) => [k, e.name.split(' (')[0]]), value: st.key, onChange: (k) => { st.key = k; const e = ENZYMES[k]; st.T = e.T; st.pH = e.pH; sT.set(e.T, false); sP.set(e.pH, false); update(); } });
    const info = document.createElement('div'); info.className = 'small muted'; c.append(info);
    const cc = ctx.panel('Conditions');
    const sS = ctx.slider(cc, { key: 'S', label: 'Substrate concentration', min: 0, max: 20, step: 0.5, value: st.S, unit: 'mM', onChange: (v) => { st.S = v; update(); } });
    const sT = ctx.slider(cc, { key: 'T', label: 'Temperature', min: 0, max: 100, step: 1, value: st.T, unit: '°C', onChange: (v) => { st.T = v; update(); } });
    const sP = ctx.slider(cc, { key: 'pH', label: 'pH', min: 0, max: 14, step: 0.1, value: st.pH, unit: '', onChange: (v) => { st.pH = v; update(); } });
    void sS;
    const clr = document.createElement('button'); clr.className = 'btn'; clr.textContent = 'Clear product count'; clr.onclick = () => { st.product = 0; update(); }; cc.append(clr);
    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'rate', label: 'Rate of reaction', unit: 'units', hl: true }, { key: 'pct', label: 'Of the maximum (100)', unit: '%', digits: 0, hl: true },
      { key: 'sat', label: 'Active sites busy', unit: '%', digits: 0 }, { key: 'fT', label: 'Temperature factor', unit: '', digits: 2 }, { key: 'fp', label: 'pH factor', unit: '', digits: 2 }, { key: 'prod', label: 'Product made so far', unit: 'units', digits: 0 },
    ]);
    const gS = ctx.graph('Rate against substrate concentration', { xLabel: 'substrate (mM)', yLabel: 'rate (units)', series: [{ name: 'rate', color: '--series-1' }, { name: 'Vmax at these conditions', color: '--series-3', dash: [5, 4] }], x: [0, 20], includeZero: true });
    const gT = ctx.graph('Rate against temperature', { xLabel: 'temperature (°C)', yLabel: 'rate (units)', series: [{ name: 'rate', color: '--series-2' }], x: [0, 100], includeZero: true });
    const gP = ctx.graph('Rate against pH', { xLabel: 'pH', yLabel: 'rate (units)', series: [{ name: 'rate', color: '--series-4' }], x: [0, 14], includeZero: true });
    const table = ctx.table(['Factor', 'Value', 'Effect on the rate']);

    const loop = createLoop({
      dt: 1 / 60,
      step: (dt) => {
        const r = enzymeRate(st.key, st).rate; st.product += r * dt / 6; st.carry += (r / 10) * dt;
        st.subs.forEach((s) => { s.a += (rnd() - 0.5) * 0.4; s.x += Math.cos(s.a) * 0.05 * dt * 10; s.y += Math.sin(s.a) * 0.05 * dt * 10; if (s.x < 0.02 || s.x > 0.98) { s.a = Math.PI - s.a; s.x = Math.min(0.98, Math.max(0.02, s.x)); } if (s.y < 0.02 || s.y > 0.98) { s.a = -s.a; s.y = Math.min(0.98, Math.max(0.02, s.y)); } });
        while (st.carry >= 1) { st.carry -= 1; st.parts.push({ t: 0 }); }
        st.parts.forEach((p) => { p.t += dt; }); st.parts = st.parts.filter((p) => p.t < 1.4).slice(-30);
      },
      render: () => draw(),
    });
    function update() {
      const e = ENZYMES[st.key], r = enzymeRate(st.key, st);
      info.textContent = `${e.name}: acts on ${e.substrate}; optimum ${e.T} °C and pH ${e.pH}; Kₘ = ${e.Km} mM.`;
      const z = (x) => (x < 0.005 ? 0 : x);
      show({ rate: z(r.rate), pct: z((100 * r.rate) / VMAX), sat: 100 * r.sat, fT: z(r.fT), fp: z(r.fpH), prod: st.product });
      const a = [], b = []; for (let S = 0; S <= 20; S += 0.5) { const x = enzymeRate(st.key, { S, T: st.T, pH: st.pH }); a.push([S, x.rate]); b.push([S, x.rateCap]); }
      gS.set(0, a); gS.set(1, b); gS.setMarker(st.S, r.rate);
      const tt = []; for (let T = 0; T <= 100; T += 2) tt.push([T, enzymeRate(st.key, { S: st.S, T, pH: st.pH }).rate]); gT.set(0, tt); gT.setMarker(st.T, r.rate);
      const pp = []; for (let p = 0; p <= 14; p += 0.25) pp.push([p, enzymeRate(st.key, { S: st.S, T: st.T, pH: p }).rate]); gP.set(0, pp); gP.setMarker(st.pH, r.rate);
      const word = (f) => (f > 0.9 ? 'near its best' : f > 0.5 ? 'reduced' : f > 0.05 ? 'strongly reduced' : 'enzyme not working');
      table.setRows([['Substrate', `${fmt(st.S, 1)} mM`, `${fmt(100 * r.sat, 0)} % of active sites busy`], ['Temperature', `${fmt(st.T, 0)} °C (optimum ${e.T})`, word(r.fT)], ['pH', `${fmt(st.pH, 1)} (optimum ${e.pH})`, word(r.fpH)]], 'The rate is Vmax × saturation × temperature factor × pH factor.');
      ctx.observe([`The rate is ${fmt(r.rate, 1)} units, which is ${fmt((100 * r.rate) / VMAX, 0)}% of the maximum possible.`,
        r.fT < 0.05 ? (st.T > e.T ? 'The enzyme is denatured by the heat: the active site has lost its shape.' : 'It is too cold: molecules move too slowly for many reactions to happen.') : r.fpH < 0.3 ? 'The pH is far from the optimum, so the active site is distorted and activity is low.' : r.sat > 0.9 ? 'Almost every active site is occupied, so adding more substrate would hardly help.' : 'Adding more substrate would still increase the rate.']);
      ctx.calc(`<div class="stack" style="gap:10px"><div><span class="formula">Saturation = S / (Kₘ + S) = ${fmt(st.S, 1)} / (${e.Km} + ${fmt(st.S, 1)}) = ${fmt(r.sat, 3)}</span></div><div><span class="formula">Temperature factor = ${fmt(r.fT, 3)} &nbsp; pH factor = ${fmt(r.fpH, 3)}</span></div><div><span class="formula">Rate = 100 × ${fmt(r.sat, 3)} × ${fmt(r.fT, 3)} × ${fmt(r.fpH, 3)} = <span class="hl">${fmt(r.rate, 1)} units</span></span></div></div>`);
      if (!loop.running) loop.play(); else draw();
    }
    function draw() {
      const W = view.state.w, H = view.state.h; g.clearRect(0, 0, W, H);
      const e = ENZYMES[st.key], r = enzymeRate(st.key, st), hotLoss = st.T > e.T ? 1 - tempFactor(st.T, e.T, e.width) : 0, d = Math.max(hotLoss, 1 - r.fpH), act = r.fT * r.fpH;
      const x0 = 12, y0 = 12, w = W * 0.66, h = H - 24; g.strokeStyle = cssVar('--border-strong'); g.lineWidth = 2; g.strokeRect(x0, y0, w, h);
      const ex = x0 + w * 0.5, ey = y0 + h * 0.58, R = Math.min(w, h) * 0.2;
      // enzyme (blob with a notch); distortion by d
      g.fillStyle = `rgba(167,139,250,${0.35 + 0.2 * (1 - d)})`; g.strokeStyle = cssVar('--series-2'); g.lineWidth = 3; g.beginPath();
      for (let i = 0; i <= 60; i++) { const a = (i / 60) * 6.283, wob = 1 + 0.16 * d * Math.sin(a * 5 + 1) + 0.1 * d * Math.sin(a * 3); let rr = R * wob; const da = Math.atan2(Math.sin(a + 1.5708), Math.cos(a + 1.5708)); if (Math.abs(da) < 0.5) rr -= R * 0.42 * (1 - Math.abs(da) / 0.5) * (1 - 0.8 * d); const x = ex + Math.cos(a) * rr * 1.25, y = ey + Math.sin(a) * rr; i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.closePath(); g.fill(); g.stroke();
      g.fillStyle = cssVar('--text-3'); g.font = `11px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText('enzyme', ex, ey + R + 18); g.textAlign = 'right'; g.fillText('active site →', ex - 22, ey - R * 0.55); g.textAlign = 'center';
      // substrate molecules
      const ns = Math.max(0, Math.round((st.S / 20) * 24)); g.fillStyle = cssVar('--series-1');
      for (let i = 0; i < ns; i++) { const s = st.subs[i]; const sx = x0 + 8 + s.x * (w - 16), sy = y0 + 8 + s.y * (h * 0.4); g.fillRect(sx - 5, sy - 5, 10, 10); }
      // products leaving
      g.fillStyle = cssVar('--series-4'); st.parts.forEach((p) => { const k = p.t / 1.4; [-1, 1].forEach((sg) => { g.globalAlpha = 1 - k; g.beginPath(); g.arc(ex + sg * (14 + 60 * k), ey - R * 0.7 - 70 * k, 5, 0, 6.28); g.fill(); }); g.globalAlpha = 1; });
      // substrate at active site when working
      g.fillStyle = cssVar('--series-1'); g.globalAlpha = Math.min(1, act * 2); g.fillRect(ex - 6, ey - R * 0.62, 12, 12); g.globalAlpha = 1;
      if (act < 0.05) { g.fillStyle = '#ff6b6b'; g.font = `700 13px ${cssVar('--font-sans')}`; g.fillText(hotLoss > 0.5 ? 'DENATURED (too hot)' : r.fpH < 0.1 ? 'WRONG pH' : 'TOO COLD', ex, y0 + 22); }
      // side panel: rate bar
      const bx = x0 + w + 20, bw = W - bx - 14, by = y0 + 30, bh = h - 70; g.strokeStyle = cssVar('--text-2'); g.lineWidth = 2; g.strokeRect(bx, by, bw, bh);
      g.fillStyle = cssVar('--series-1'); const f = Math.min(1, r.rate / VMAX); g.fillRect(bx + 2, by + bh - bh * f, bw - 4, bh * f);
      g.fillStyle = cssVar('--text-2'); g.textAlign = 'center'; g.font = `600 11px ${cssVar('--font-sans')}`; g.fillText('RATE', bx + bw / 2, by - 10); g.font = `700 13px ${cssVar('--font-mono')}`; g.fillText(fmt(r.rate, 1), bx + bw / 2, by + bh + 18);
    }
    canvas.setAttribute('aria-label', 'An enzyme with an active site, substrate molecules and products, and a bar showing the rate of reaction.');
    const onResize = () => { view.fit(); draw(); };
    window.addEventListener('resize', onResize);
    update();
    return {
      snapshot: () => { const r = enzymeRate(st.key, st); return { inputs: { enzyme: ENZYMES[st.key].name, 'substrate mM': st.S, 'temperature °C': st.T, pH: st.pH }, outputs: { rate: r.rate, 'temperature factor': r.fT, 'pH factor': r.fpH } }; },
      destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); },
    };
  },
};
