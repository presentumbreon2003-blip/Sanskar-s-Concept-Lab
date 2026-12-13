// Photosynthesis — pondweed in water; light, carbon dioxide and temperature set the rate, and the scarcest one limits it.
import { setupCanvas, createLoop } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { photosynthesis, tempFactor } from './bio-math.js';

export default {
  title: 'Photosynthesis and Limiting Factors',
  intro: 'A piece of pondweed in water gives off oxygen bubbles while it photosynthesises. Change the light intensity, the carbon dioxide available and the temperature, and see which factor is holding the rate back. This is the famous “counting bubbles” experiment, with the numbers calculated for you.',
  objectives: [
    'Write the <strong>word and symbol equation</strong> for photosynthesis.',
    'Describe how <strong>light, carbon dioxide and temperature</strong> affect the rate.',
    'Identify the <strong>limiting factor</strong> from a graph or from the conditions.',
    'Explain why the rate falls at high temperature (enzymes <strong>denature</strong>).',
  ],
  theory: `<p><strong>Photosynthesis</strong> is the process by which green plants make glucose from carbon dioxide and water, using light energy absorbed by chlorophyll, and release oxygen: <strong>6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂</strong>.</p>
    <p>According to <strong>Blackman’s law of limiting factors</strong>, when several factors can limit a process, the rate is set by the one that is in shortest supply. If you increase that factor the rate rises; if you increase a factor that is not limiting, nothing changes.</p>
    <p>This simulation is a simplified model: the rate is the smallest of three limits — one from light, one from carbon dioxide and one from temperature. Real plants show smoother curves, but the idea is the same. The rate is shown in bubbles per minute, so the numbers are relative rather than real measurements.</p>`,
  formulas: ['f-photosynthesis'],
  variables: {
    independent: ['Light intensity', 'Carbon dioxide concentration', 'Temperature of the water'],
    dependent: ['Rate of photosynthesis (bubbles of oxygen per minute)', 'Which factor is limiting'],
    controlled: ['Same pondweed and same length of stem', 'Water volume', 'Counting time'],
  },
  stageNote: 'Bubbles of oxygen rise from the weed; the faster the rate, the more bubbles. The lamp glows brighter with more light, and the water colour changes with temperature.',
  observationPrompt: 'Set light to 100% with the carbon dioxide low. Does raising the light again help? Now raise the carbon dioxide. Which factor was limiting first?',
  explanation: `<p>At low light, light is limiting: more light means a proportionally higher rate. Once the plant has as much light as it can use, the rate levels off because carbon dioxide (or temperature) has become the shortest supply. The graphs show this: each curve rises and then flattens at a ceiling set by another factor.</p>
    <p>Temperature affects the speed of the enzyme-controlled reactions, so warming helps up to about 30 °C in this model. Above that the enzymes begin to denature and the rate falls to zero at 45 °C.</p>
    <p>The bubbles are oxygen, a by-product of the light-dependent reactions; counting them is a simple way to estimate the rate.</p>`,
  applications: [
    ['Greenhouses', 'Growers add carbon dioxide, extra light and warmth to raise crop yield, but only the limiting factor is worth increasing.'],
    ['Crop spacing and irrigation', 'Plants need enough light and carbon dioxide, so spacing and watering affect how much food a field produces.'],
    ['Oxygen and climate', 'Photosynthesis in plants and algae produces most of the oxygen we breathe and removes carbon dioxide from the air.'],
  ],
  quiz: [
    { q: 'In photosynthesis, the gas released as a by-product is…', options: ['carbon dioxide', 'nitrogen', 'oxygen', 'hydrogen'], answer: 2, explain: 'Carbon dioxide is used; oxygen is released.' },
    { q: 'A plant is in bright light at 25 °C but the air has very little CO₂. Raising the light intensity further will…', options: ['increase the rate a lot', 'not change the rate', 'stop photosynthesis', 'make the plant release CO₂'], answer: 1, explain: 'CO₂ is the limiting factor, so adding more of another factor does not increase the rate.' },
    { q: 'Why does the rate of photosynthesis fall at very high temperatures?', options: ['Water freezes', 'Enzymes denature', 'Chlorophyll turns into glucose', 'The plant makes more CO₂'], answer: 1, explain: 'Heat changes the shape of the enzymes so they no longer work.' },
    { q: 'Which pigment absorbs light for photosynthesis?', options: ['Haemoglobin', 'Melanin', 'Chlorophyll', 'Keratin'], answer: 2, explain: 'Chlorophyll in chloroplasts absorbs light, mainly red and blue.' },
  ],

  mount(ctx) {
    const st = { I: 50, C: 0.04, T: 25, bubbles: [], carry: 0, seed: 7 };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 10, 300); const g = view.ctx;
    const rnd = () => { st.seed = (st.seed * 1664525 + 1013904223) >>> 0; return st.seed / 4294967296; };

    const c = ctx.panel('Conditions');
    ctx.slider(c, { key: 'I', label: 'Light intensity', min: 0, max: 100, step: 1, value: st.I, unit: '%', onChange: (v) => { st.I = v; update(); } });
    ctx.slider(c, { key: 'C', label: 'Carbon dioxide', min: 0, max: 0.1, step: 0.005, value: st.C, unit: '%', hint: 'Normal air has about 0.04 % carbon dioxide.', onChange: (v) => { st.C = v; update(); } });
    ctx.slider(c, { key: 'T', label: 'Temperature', min: 0, max: 50, step: 1, value: st.T, unit: '°C', onChange: (v) => { st.T = v; update(); } });
    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'rate', label: 'Rate', unit: '/min', hl: true }, { key: 'lim', label: 'Limiting factor', unit: '', hl: true },
      { key: 'light', label: 'Light limit', unit: '/min' }, { key: 'co2', label: 'CO₂ limit', unit: '/min' }, { key: 'temp', label: 'Temp. limit', unit: '/min' }, { key: 'pct', label: 'Of maximum', unit: '%', digits: 0 },
    ]);
    const gl = ctx.graph('Rate against light intensity (three CO₂ levels)', { xLabel: 'light intensity (%)', yLabel: 'rate (bubbles per minute)', series: [{ name: 'CO₂ 0.02 %', color: '--series-3' }, { name: 'CO₂ 0.04 %', color: '--series-1' }, { name: 'CO₂ 0.08 %', color: '--series-2' }], x: [0, 100], includeZero: true });
    const gt = ctx.graph('Rate against temperature (your light and CO₂)', { xLabel: 'temperature (°C)', yLabel: 'rate (bubbles per minute)', series: [{ name: 'rate', color: '--series-1' }], x: [0, 50], includeZero: true });
    const table = ctx.table(['Factor', 'Your value', 'Highest rate it allows (per min)']);

    const loop = createLoop({
      dt: 1 / 60,
      step: (dt) => {
        const r = photosynthesis(st).rate; st.carry += (r / 8) * dt; // bubbles per second on screen
        while (st.carry >= 1) { st.carry -= 1; st.bubbles.push({ x: 0.5 + (rnd() - 0.5) * 0.18, y: 0.62, v: 0.18 + rnd() * 0.08, r: 2.5 + rnd() * 2 }); }
        st.bubbles.forEach((b) => { b.y -= b.v * dt; b.x += Math.sin(b.y * 40 + b.r) * 0.0008; });
        st.bubbles = st.bubbles.filter((b) => b.y > 0.14).slice(-160);
      },
      render: () => draw(),
    });
    function update() {
      const p = photosynthesis(st), max = 60;
      show({ rate: p.rate, lim: p.limiting, light: p.light, co2: p.co2, temp: p.temp, pct: (100 * p.rate) / max });
      const curve = (C) => { const a = []; for (let I = 0; I <= 100; I += 5) a.push([I, photosynthesis({ I, C, T: st.T }).rate]); return a; };
      gl.set(0, curve(0.02)); gl.set(1, curve(0.04)); gl.set(2, curve(0.08)); gl.setMarker(st.I, p.rate);
      const tc = []; for (let T = 0; T <= 50; T += 1) tc.push([T, photosynthesis({ I: st.I, C: st.C, T }).rate]); gt.set(0, tc); gt.setMarker(st.T, p.rate);
      table.setRows([['Light intensity', `${fmt(st.I, 0)} %`, p.light], ['Carbon dioxide', `${fmt(st.C, 3)} %`, p.co2], ['Temperature', `${fmt(st.T, 0)} °C`, p.temp]], 'The rate is the smallest of the three values (Blackman’s law).');
      ctx.observe([`The rate is ${fmt(p.rate, 1)} bubbles per minute and the limiting factor is ${p.limiting}.`,
        p.rate === 0 ? 'No photosynthesis is happening: one of the factors is at zero, or the water is too cold or too hot.' : `Raising ${p.limiting} would raise the rate; raising either of the other two factors would change nothing until ${p.limiting} is no longer the smallest.`,
        st.T > 40 ? 'At this temperature the enzymes are starting to denature, so the temperature limit has become very low.' : `The temperature factor is ${fmt(tempFactor(st.T), 2)} of its best value.`]);
      ctx.calc(`<div class="stack" style="gap:10px"><div><span class="formula">Light limit = 0.6 × ${fmt(st.I, 0)} = ${fmt(p.light, 1)}</span></div><div><span class="formula">CO₂ limit = 1000 × ${fmt(st.C, 3)} = ${fmt(p.co2, 1)}</span></div><div><span class="formula">Temperature limit = 60 × ${fmt(tempFactor(st.T), 3)} = ${fmt(p.temp, 1)}</span></div><div><span class="formula">Rate = smallest of the three = <span class="hl">${fmt(p.rate, 1)} per minute</span></span></div></div>`);
      if (!loop.running) loop.play(); else draw();
    }
    function draw() {
      const W = view.state.w, H = view.state.h; g.clearRect(0, 0, W, H);
      const p = photosynthesis(st), bx = W * 0.34, bw = W * 0.34, by = H * 0.1, bh = H * 0.78;
      // lamp
      const lx = W * 0.14, ly = H * 0.38, glow = st.I / 100;
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI - Math.PI / 2; g.strokeStyle = `rgba(255,214,90,${0.1 + 0.7 * glow})`; g.lineWidth = 2; g.beginPath(); g.moveTo(lx + Math.cos(a) * 26, ly + Math.sin(a) * 26); g.lineTo(lx + Math.cos(a) * (28 + 40 * glow + 10), ly + Math.sin(a) * (28 + 40 * glow + 10)); g.stroke(); }
      g.fillStyle = `rgba(255,214,90,${0.25 + 0.75 * glow})`; g.beginPath(); g.arc(lx, ly, 20, 0, Math.PI * 2); g.fill(); g.strokeStyle = cssVar('--text-2'); g.lineWidth = 2; g.stroke();
      g.fillStyle = cssVar('--text-3'); g.font = `11px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText(`Lamp ${fmt(st.I, 0)} %`, lx, ly + 78);
      // beaker + water
      const hot = Math.min(1, Math.max(0, (st.T - 10) / 40)); g.fillStyle = `rgba(${Math.round(70 + 160 * hot)},${Math.round(160 - 40 * hot)},${Math.round(240 - 150 * hot)},.22)`; g.fillRect(bx, by + 24, bw, bh - 24);
      g.strokeStyle = cssVar('--text-2'); g.lineWidth = 3; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx, by + bh); g.lineTo(bx + bw, by + bh); g.lineTo(bx + bw, by); g.stroke();
      // plant
      g.strokeStyle = '#34d399'; g.lineWidth = 3; g.lineCap = 'round';
      for (let k = 0; k < 5; k++) { const x0 = bx + bw * (0.38 + k * 0.06); g.beginPath(); g.moveTo(x0, by + bh); g.bezierCurveTo(x0 - 10, by + bh * 0.8, x0 + 12, by + bh * 0.7, x0 + (k - 2) * 6, by + bh * 0.58); g.stroke(); for (let j = 0; j < 3; j++) { const yy = by + bh * (0.9 - j * 0.1); g.beginPath(); g.moveTo(x0 + (k - 2) * 2, yy); g.lineTo(x0 + 14 + j * 2, yy - 8); g.stroke(); } }
      // bubbles
      g.fillStyle = 'rgba(210,240,255,.55)'; g.strokeStyle = 'rgba(210,240,255,.95)'; g.lineWidth = 1;
      st.bubbles.forEach((b) => { const x = bx + bw * b.x, y = by + bh * b.y; g.beginPath(); g.arc(x, y, b.r, 0, Math.PI * 2); g.fill(); g.stroke(); });
      // right-hand labels
      const rx = bx + bw + 24; g.textAlign = 'left'; g.fillStyle = cssVar('--text-2'); g.font = `600 12px ${cssVar('--font-sans')}`;
      g.fillText(`Water ${fmt(st.T, 0)} °C`, rx, by + 18); g.fillText(`CO₂ ${fmt(st.C, 3)} %`, rx, by + 40);
      g.fillStyle = cssVar('--series-1'); g.font = `700 14px ${cssVar('--font-mono')}`; g.fillText(`${fmt(p.rate, 1)} bubbles/min`, rx, by + 72);
      g.fillStyle = cssVar('--text-3'); g.font = `11px ${cssVar('--font-sans')}`; g.fillText(`limited by ${p.limiting}`, rx, by + 92);
      g.fillStyle = cssVar('--text-3'); g.fillText('pondweed', bx + bw / 2 - 22, by + bh + 14);
    }
    canvas.setAttribute('aria-label', 'A beaker of pondweed with a lamp; oxygen bubbles rise at a rate set by light, carbon dioxide and temperature.');
    const onResize = () => { view.fit(); draw(); };
    window.addEventListener('resize', onResize);
    update();
    return {
      snapshot: () => { const p = photosynthesis(st); return { inputs: { 'light %': st.I, 'CO2 %': st.C, 'temperature °C': st.T }, outputs: { 'rate (bubbles/min)': p.rate, 'limiting factor': p.limiting } }; },
      destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); },
    };
  },
};
