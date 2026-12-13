// Population growth — exponential growth without limits versus logistic growth towards a carrying capacity.
import { setupCanvas, createLoop } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { exponentialGrowth, logisticGrowth, doublingTime, timeToHalfK, maxGrowthRate } from './bio-math.js';

const TMAX = 60;
export default {
  title: 'Population Growth: Exponential and Logistic',
  intro: 'Start a population of rabbits, bacteria or any other organism in a habitat. With unlimited food it grows exponentially; with limited space and food it levels off at the carrying capacity. Change the starting size, the growth rate and the carrying capacity and compare the two curves.',
  objectives: [
    'Describe <strong>exponential growth</strong> and calculate the <strong>doubling time</strong>.',
    'Explain why real populations follow <strong>logistic growth</strong> and level off at the <strong>carrying capacity (K)</strong>.',
    'Identify the point where the population grows <strong>fastest</strong> (K/2).',
    'Name factors that limit populations: <strong>food, space, predators, disease</strong>.',
  ],
  theory: `<p>If a population has unlimited resources, the number added each time unit is proportional to its size, so it grows <strong>exponentially</strong>: N = N₀e<sup>rt</sup>, where r is the growth rate per time unit. The time to double is ln 2 / r.</p>
    <p>In a real habitat, resources run out. The <strong>logistic model</strong> slows growth as the population N approaches the <strong>carrying capacity K</strong>, the largest population the habitat can support: N = K / (1 + ((K − N₀)/N₀)e<sup>−rt</sup>). The growth rate dN/dt = rN(1 − N/K) is highest when N = K/2.</p>
    <p>This model is a simplification: it ignores predators, disease and changes in the habitat, and it assumes a smooth curve rather than random births and deaths.</p>`,
  formulas: ['f-exp-growth', 'f-doubling', 'f-logistic'],
  variables: {
    independent: ['Starting population N₀', 'Growth rate r', 'Carrying capacity K', 'Time'],
    dependent: ['Population size (exponential and logistic)', 'Growth rate dN/dt'],
    controlled: ['No migration', 'Constant r and K over time'],
  },
  stageNote: 'Each dot in the habitat stands for a group of organisms (the scale is shown). The bars below compare the unlimited (exponential) population, the logistic population and the carrying capacity.',
  observationPrompt: 'Press Play with the default settings. When does the logistic curve start to separate from the exponential curve? When is the population growing fastest?',
  explanation: `<p>At first, with plenty of food and space, the two curves are almost the same. As the logistic population fills the habitat, competition slows growth: the curve bends over (an S shape) and levels off at K. The exponential curve keeps rising without limit — something no real habitat can allow.</p>
    <p>The second graph shows the growth rate against population size. It is a hump: growth is slow when the population is tiny (few parents) and slow again near K (little room), and highest at K/2, where the rate equals rK/4.</p>
    <p>Real populations often overshoot and oscillate around K because of delays in the effects of crowding.</p>`,
  applications: [
    ['Wildlife and fisheries management', 'Quotas are set near K/2, where the population renews itself fastest, so harvesting does not harm the stock.'],
    ['Bacteria and disease', 'Bacterial infections can double every 20 minutes, which is why early treatment is important.'],
    ['Human population studies', 'Demographers use growth models to plan for food, housing and schools.'],
  ],
  quiz: [
    { q: 'A population doubles every 3 days. If it starts at 50, how many after 9 days?', options: ['150', '200', '400', '450'], answer: 2, explain: '9 days is 3 doubling times: 50 × 2 × 2 × 2 = 400.' },
    { q: 'What does the carrying capacity K mean?', options: ['The fastest growth rate', 'The largest population a habitat can support', 'The starting population', 'The number of births per year'], answer: 1, explain: 'K is the maximum sustainable population for the habitat.' },
    { q: 'In logistic growth the population grows fastest when it is…', options: ['very small', 'at half the carrying capacity', 'equal to the carrying capacity', 'above the carrying capacity'], answer: 1, explain: 'dN/dt = rN(1 − N/K) is largest at N = K/2.' },
    { q: 'Which is NOT a factor that limits population growth?', options: ['Shortage of food', 'Disease', 'Predators', 'Unlimited space'], answer: 3, explain: 'Unlimited space would not limit growth.' },
  ],

  mount(ctx) {
    const st = { N0: 10, r: 0.25, K: 500, t: 0 };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 9, 280); const g = view.ctx;
    let seed = 99; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const dots = Array.from({ length: 220 }, () => ({ x: rnd(), y: rnd() }));

    const c = ctx.panel('Population settings');
    ctx.slider(c, { key: 'N0', label: 'Starting population N₀', min: 2, max: 100, step: 1, value: st.N0, unit: '', onChange: (v) => { st.N0 = v; update(); } });
    ctx.slider(c, { key: 'r', label: 'Growth rate r', min: 0.05, max: 0.6, step: 0.01, value: st.r, unit: 'per day', onChange: (v) => { st.r = v; update(); } });
    ctx.slider(c, { key: 'K', label: 'Carrying capacity K', min: 100, max: 1000, step: 10, value: st.K, unit: '', onChange: (v) => { st.K = v; update(); } });
    const tm = ctx.panel('Time');
    const tSlider = ctx.slider(tm, { key: 't', label: 'Time t', min: 0, max: TMAX, step: 0.5, value: 0, unit: 'days', onChange: (v) => { st.t = v; loop.time = v; update(); } });
    const tr = ctx.transport({ onPlay: () => { if (st.t >= TMAX) { st.t = 0; loop.time = 0; } loop.play(); }, onPause: () => loop.pause(), onReset: () => { loop.reset(); st.t = 0; tSlider.set(0, false); update(); }, showClock: false, extra: '<span class="small muted">Press Play to run time forward</span>' });
    const loop = createLoop({ dt: 1 / 60, onState: (p) => tr.setPlaying(p), step: (dt) => { st.t = Math.min(TMAX, st.t + dt * 3); tSlider.set(st.t, false); if (st.t >= TMAX) return false; }, render: () => update(true) });
    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'nl', label: 'Logistic population', unit: '', hl: true, digits: 1 }, { key: 'ne', label: 'Exponential population', unit: '', hl: true, digits: 1 },
      { key: 'rate', label: 'Growth now (dN/dt)', unit: '/day', digits: 2 }, { key: 'maxr', label: 'Fastest growth (rK/4)', unit: '/day', digits: 2 },
      { key: 'dbl', label: 'Doubling time', unit: 'days', digits: 2 }, { key: 'half', label: 'Time to reach K/2', unit: 'days', digits: 1 },
    ]);
    const gN = ctx.graph('Population against time', { xLabel: 'time (days)', yLabel: 'population size', series: [{ name: 'Exponential (no limits)', color: '--series-3', dash: [5, 4] }, { name: 'Logistic (with limits)', color: '--series-1' }], x: [0, TMAX], includeZero: true });
    const gR = ctx.graph('Growth rate against population size (logistic)', { xLabel: 'population N', yLabel: 'growth rate dN/dt (per day)', series: [{ name: 'rN(1 − N/K)', color: '--series-2' }], includeZero: true });
    const table = ctx.table(['Time (days)', 'Exponential N', 'Logistic N']);

    function update(fromLoop) {
      const { N0, r, K } = st, t = st.t, nl = logisticGrowth(N0, r, K, t), ne = exponentialGrowth(N0, r, t), rate = r * nl * (1 - nl / K);
      show({ nl, ne, rate, maxr: maxGrowthRate(r, K), dbl: doublingTime(r), half: timeToHalfK(N0, r, K) });
      if (!fromLoop || !loop.running || Math.round(t * 60) % 6 === 0) {
        const e = [], l = []; for (let x = 0; x <= TMAX; x += 1) { const v = exponentialGrowth(N0, r, x); if (v <= 1.6 * K) e.push([x, v]); l.push([x, logisticGrowth(N0, r, K, x)]); }
        gN.set(0, e); gN.set(1, l); gN.setMarker(t, nl);
        const rr = []; for (let n = 0; n <= K; n += K / 40) rr.push([n, r * n * (1 - n / K)]); gR.set(0, rr); gR.setMarker(nl, rate);
        table.setRows([0, 10, 20, 30, 40, 50, 60].map((x) => [x, exponentialGrowth(N0, r, x), logisticGrowth(N0, r, K, x)]), 'Exponential values grow without any limit.');
        ctx.observe([`At t = ${fmt(t, 1)} days the logistic population is ${fmt(nl, 0)}, the exponential population would be ${fmt(ne, 0)}, and the carrying capacity is ${fmt(K, 0)}.`,
          nl >= 0.95 * K ? 'The logistic population is within 5% of K: growth has almost stopped.' : nl > K / 2 ? 'The population is past K/2, so it is now growing more slowly each day.' : 'The population is below K/2 and still speeding up.',
          ne > 1.5 * nl ? 'The exponential population is far above the logistic one: limits are holding the real population back.' : 'The two populations are still similar because resources are not limiting yet.']);
        ctx.calc(`<div class="stack" style="gap:10px"><div><span class="formula">Doubling time = ln 2 / r = 0.693 / ${fmt(r, 2)} = ${fmt(doublingTime(r), 2)} days</span></div><div><span class="formula">Exponential: N = ${fmt(N0, 0)} × e^(${fmt(r, 2)} × ${fmt(t, 1)}) = <span class="hl">${fmt(ne, 1)}</span></span></div><div><span class="formula">Logistic: N = K / (1 + ((K − N₀)/N₀) e^(−rt)) = <span class="hl">${fmt(nl, 1)}</span></span></div><div><span class="formula">Fastest growth = rK/4 = ${fmt(r, 2)} × ${fmt(K, 0)} / 4 = ${fmt(maxGrowthRate(r, K), 2)} per day</span></div></div>`);
      }
      draw(nl, ne);
    }
    function draw(nl, ne) {
      const W = view.state.w, H = view.state.h, K = st.K; g.clearRect(0, 0, W, H);
      const hx = 10, hy = 10, hw = W - 20, hh = H * 0.56; g.strokeStyle = cssVar('--border-strong'); g.lineWidth = 2; g.strokeRect(hx, hy, hw, hh); g.fillStyle = 'rgba(52,211,153,.07)'; g.fillRect(hx, hy, hw, hh);
      const per = K / 200, nd = Math.min(220, Math.round(nl / per)); g.fillStyle = cssVar('--series-1');
      for (let i = 0; i < nd; i++) { g.beginPath(); g.arc(hx + 10 + dots[i].x * (hw - 20), hy + 10 + dots[i].y * (hh - 20), 4, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = cssVar('--text-3'); g.font = `11px ${cssVar('--font-sans')}`; g.textAlign = 'left'; g.fillText(`Habitat — each dot ≈ ${fmt(per, 1)} organisms`, hx + 6, hy + hh + 15);
      const bars = [['Exponential', ne, '--series-3'], ['Logistic', nl, '--series-1'], ['Carrying capacity', K, '--series-2']], by = hy + hh + 26, bh = (H - by - 8) / 3, scale = Math.max(K, ne, 1);
      bars.forEach(([name, v, colr], i) => { const y = by + i * bh, w = Math.min(1, v / scale) * (hw - 150); g.fillStyle = cssVar('--text-2'); g.font = `600 11px ${cssVar('--font-sans')}`; g.fillText(name, hx, y + bh * 0.62); g.fillStyle = cssVar(colr); g.globalAlpha = 0.85; g.fillRect(hx + 110, y + 3, Math.max(2, w), bh - 8); g.globalAlpha = 1; g.fillStyle = cssVar('--text-2'); g.font = `11px ${cssVar('--font-mono')}`; g.fillText(fmt(v, 0), hx + 116 + Math.max(2, w), y + bh * 0.62); });
    }
    canvas.setAttribute('aria-label', 'A habitat full of dots for the population, with bars comparing exponential, logistic and carrying capacity.');
    const onResize = () => { view.fit(); update(); };
    window.addEventListener('resize', onResize);
    update();
    return {
      snapshot: () => ({ inputs: { 'N0': st.N0, 'r': st.r, 'K': st.K, 'time (days)': st.t }, outputs: { 'logistic N': logisticGrowth(st.N0, st.r, st.K, st.t), 'exponential N': exponentialGrowth(st.N0, st.r, st.t), 'doubling time': doublingTime(st.r) } }),
      destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); },
    };
  },
};
