// Rate of Reaction — particles react at a rate set by temperature, activation energy and a catalyst.
import { setupCanvas, createLoop } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { arrhenius, firstOrder, halfLife } from './chem-math.js';

const A_FACTOR = 2e8;       // pre-exponential factor, per minute (chosen so that the reactions finish in minutes)
const N0 = 240, CAT_DROP = 15;
const fmtTime = (min) => (min >= 120 ? `${fmt(min / 60, 1)} h` : min >= 1 ? `${fmt(min, 1)} min` : `${fmt(min * 60, 1)} s`);

export default {
  title: 'Rate of Reaction: Temperature and Catalysts',
  intro: 'Reactant particles (blue) turn into product particles (green) at a rate that depends on the temperature and on the activation energy. Raise the temperature or add a catalyst and see how much faster the reaction goes. The curve you measure from the particles follows the theoretical exponential decay.',
  objectives: [
    'Explain how <strong>temperature</strong> changes the rate of a reaction using <strong>collision theory</strong>.',
    'Describe the effect of a <strong>catalyst</strong> on activation energy and rate.',
    'Use the <strong>half-life</strong> of a first-order reaction.',
    'Read a <strong>concentration–time graph</strong> and relate its steepness to the rate.',
  ],
  theory: `<p>For molecules to react they must collide with at least a minimum energy, the <strong>activation energy</strong> E<sub>a</sub>. At higher temperature more molecules have enough energy, so the <strong>rate constant k</strong> rises sharply. This is the <strong>Arrhenius equation</strong>: k = A·e<sup>−E<sub>a</sub>/RT</sup>.</p>
    <p>A <strong>catalyst</strong> provides a different pathway with a lower activation energy. It speeds up the reaction without being used up and does not change the final amount of product.</p>
    <p>For a <strong>first-order</strong> reaction the amount of reactant falls exponentially: [A] = [A]₀ e<sup>−kt</sup>. The <strong>half-life</strong>, t½ = ln 2 / k, is the time for half of the reactant to react, and it is the same at every stage.</p>`,
  formulas: ['f-arrhenius', 'f-first-order', 'f-half-life'],
  variables: {
    independent: ['Temperature', 'Activation energy', 'Presence of a catalyst'],
    dependent: ['Rate constant k', 'Half-life', 'Number of reactant particles remaining'],
    controlled: ['Starting number of particles (240)', 'First-order kinetics', 'Pre-exponential factor A'],
  },
  stageNote: 'Each blue particle has a small chance of reacting in every moment of time, calculated from k. The playback speed is adjusted so that one half-life takes about four seconds on screen; the real time is shown in the readouts.',
  observationPrompt: 'Note the half-life at 300 K. Raise the temperature by 10 K — how many times shorter does it become? Then add a catalyst at 300 K.',
  explanation: `<p>The simulation is a real random process: in each small time step every reactant particle reacts with probability 1 − e<sup>−kΔt</sup>, with k from the Arrhenius equation. Run it twice and the counts differ slightly, but the average follows the smooth theoretical curve. With many particles the two agree closely; with few particles the randomness is more visible.</p>
    <p>A small rise in temperature increases k a lot because the fraction of energetic collisions depends exponentially on E<sub>a</sub>/RT. Around room temperature, a 10 K rise roughly doubles the rate for a typical reaction (E<sub>a</sub> ≈ 50 kJ/mol).</p>
    <p>A catalyst lowers E<sub>a</sub> (here by ${CAT_DROP} kJ/mol), which has the same kind of exponential effect: a much larger k without any extra heating.</p>`,
  applications: [
    ['Cooking and food storage', 'Food cooks faster in a pressure cooker (higher temperature) and spoils slower in a fridge (lower temperature).'],
    ['Catalytic converters', 'A platinum catalyst in a car’s exhaust speeds up the conversion of harmful gases to harmless ones.'],
    ['Enzymes in the body', 'Enzymes are biological catalysts that let reactions happen quickly at body temperature.'],
  ],
  quiz: [
    { q: 'What does a catalyst do to a reaction?', options: ['Raises the activation energy', 'Lowers the activation energy', 'Increases the amount of product formed', 'Is used up completely'], answer: 1, explain: 'A catalyst offers an alternative pathway with a lower activation energy; it is not used up and does not change the final yield.' },
    { q: 'Why does a higher temperature make a reaction faster?', options: ['Molecules become larger', 'More collisions have at least the activation energy', 'The activation energy disappears', 'Products form without collisions'], answer: 1, explain: 'Faster molecules collide more often and with more energy, so a larger fraction of collisions are successful.' },
    { q: 'The half-life of a first-order reaction is 10 min. How much reactant remains after 30 min?', options: ['1/2', '1/4', '1/8', '1/16'], answer: 2, explain: '30 min is three half-lives: (1/2)³ = 1/8 remains.' },
    { q: 'A steeper concentration–time curve means the reaction is…', options: ['slower', 'faster', 'finished', 'not happening'], answer: 1, explain: 'The slope of the curve is the rate: steeper means a faster change.' },
  ],

  mount(ctx) {
    const st = { T: 300, Ea: 50, cat: false, ps: [], t: 0, history: [], seed: (Date.now() >>> 0) || 1, remaining: N0 };
    const rnd = () => { st.seed = (st.seed * 1664525 + 1013904223) >>> 0; return st.seed / 4294967296; };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 9, 280); const g = view.ctx;
    const k = () => arrhenius(A_FACTOR, st.Ea - (st.cat ? CAT_DROP : 0), st.T);   // per minute

    const c = ctx.panel('Conditions');
    ctx.slider(c, { key: 'T', label: 'Temperature', min: 280, max: 360, step: 1, value: st.T, unit: 'K', onChange: (v) => { st.T = v; restart(); }, hint: '300 K is about 27 °C.' });
    ctx.slider(c, { key: 'Ea', label: 'Activation energy Eₐ', min: 40, max: 65, step: 1, value: st.Ea, unit: 'kJ/mol', onChange: (v) => { st.Ea = v; restart(); } });
    ctx.toggle(c, { label: `Add a catalyst (lowers Eₐ by ${CAT_DROP} kJ/mol)`, value: false, onChange: (v) => { st.cat = v; restart(); } });
    const tr = ctx.transport({ onPlay: () => loop.play(), onPause: () => loop.pause(), onReset: () => restart(), showClock: false, extra: '<span class="small muted">Press Play to run the reaction</span>' });
    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'k', label: 'Rate constant k', unit: '/min', hl: true }, { key: 'half', label: 'Half-life', unit: '', hl: true },
      { key: 'time', label: 'Reaction time', unit: '' }, { key: 'left', label: 'Reactant left', unit: 'particles', digits: 0 },
      { key: 'theory', label: 'Theory predicts', unit: 'particles', digits: 1 }, { key: 'frac', label: 'Fraction reacted', unit: '', digits: 3 },
    ]);
    const gr = ctx.graph('Reactant remaining over time', { xLabel: 'reaction time (min)', yLabel: 'particles of reactant left', series: [{ name: 'Theory: N₀·e^(−kt)', color: '--series-3', dash: [5, 4] }, { name: 'Your simulation', color: '--series-1' }], includeZero: true });
    const gk = ctx.graph('Rate constant against temperature (Arrhenius)', { xLabel: 'temperature (K)', yLabel: 'rate constant k (per min)', series: [{ name: 'with your Eₐ', color: '--series-1' }, { name: 'with catalyst', color: '--series-2' }], x: [280, 360], includeZero: true });
    const table = ctx.table(['Temperature (K)', 'k without catalyst (/min)', 'Half-life without catalyst']);

    function reset() { st.t = 0; st.remaining = N0; st.history = [[0, N0]]; st.ps = Array.from({ length: N0 }, () => ({ x: rnd(), y: rnd(), a: rnd() * Math.PI * 2, done: false })); }
    function restart() { loop.pause(); reset(); update(); }
    // playback: one half-life lasts about 4 seconds on screen
    const loop = createLoop({
      dt: 1 / 60,
      step: (dt) => {
        const scale = halfLife(k()) / 4;                // minutes of reaction time per second of playback
        const dtm = dt * scale, p = 1 - Math.exp(-k() * dtm), sp = Math.sqrt(st.T / 300) * 0.35;
        st.ps.forEach((q) => { q.x += Math.cos(q.a) * sp * dt; q.y += Math.sin(q.a) * sp * dt; if (q.x < 0 || q.x > 1) { q.a = Math.PI - q.a; q.x = Math.min(1, Math.max(0, q.x)); } if (q.y < 0 || q.y > 1) { q.a = -q.a; q.y = Math.min(1, Math.max(0, q.y)); } if (!q.done && rnd() < p) { q.done = true; st.remaining--; } });
        st.t += dtm;
        if (!st.history.length || st.t - st.history[st.history.length - 1][0] >= halfLife(k()) / 60) st.history.push([st.t, st.remaining]);
        update(true);
        return st.t < 6 * halfLife(k());
      },
      render: () => draw(), onState: (p) => tr.setPlaying(p),
    });

    function update(fromLoop) {
      const kk = k(), th = firstOrder(N0, kk, st.t);
      show({ k: kk, half: fmtTime(halfLife(kk)), time: fmtTime(st.t), left: st.remaining, theory: th, frac: 1 - st.remaining / N0 });
      const th0 = [], tmax = 6 * halfLife(kk); for (let i = 0; i <= 60; i++) { const tt = (tmax * i) / 60; th0.push([tt, firstOrder(N0, kk, tt)]); }
      gr.set(0, th0); gr.set(1, st.history);
      const a = [], b = []; for (let T = 280; T <= 360; T += 4) { a.push([T, arrhenius(A_FACTOR, st.Ea, T)]); b.push([T, arrhenius(A_FACTOR, st.Ea - CAT_DROP, T)]); }
      gk.set(0, a); gk.set(1, b); gk.setMarker(st.T, kk);
      table.setRows([280, 290, 300, 310, 320, 340, 360].map((T) => [T, arrhenius(A_FACTOR, st.Ea, T), fmtTime(halfLife(arrhenius(A_FACTOR, st.Ea, T)))]), `Eₐ = ${st.Ea} kJ/mol. Compare each row with the one before: k grows by a factor that is the same for each 10 K step only approximately.`);
      draw();
      if (!fromLoop) {
        const k310 = arrhenius(A_FACTOR, st.Ea - (st.cat ? CAT_DROP : 0), st.T + 10) / kk;
        ctx.observe([`At ${fmt(st.T, 0)} K${st.cat ? ' with the catalyst' : ''} the rate constant is ${fmt(kk, 4)} per minute, so the half-life is ${fmtTime(halfLife(kk))}.`, `A 10 K rise would multiply k by about ${fmt(k310, 2)}.`,
          st.cat ? `The catalyst lowered Eₐ from ${st.Ea} to ${st.Ea - CAT_DROP} kJ/mol, making the reaction ${fmt(arrhenius(A_FACTOR, st.Ea - CAT_DROP, st.T) / arrhenius(A_FACTOR, st.Ea, st.T), 0)} times faster at this temperature.` : 'Add a catalyst to see how much it speeds the reaction up at this temperature.']);
        ctx.calc(`<div class="stack" style="gap:10px"><div><span class="formula">k = A·e^(−Eₐ/RT) = ${A_FACTOR.toExponential(1)} × e^(−${fmt((st.Ea - (st.cat ? CAT_DROP : 0)) * 1000, 0)} / (8.314 × ${fmt(st.T, 0)})) = <span class="hl">${fmt(kk, 4)} /min</span></span></div>
          <div><span class="formula">t½ = ln 2 / k = 0.693 / ${fmt(kk, 4)} = <span class="hl">${fmtTime(halfLife(kk))}</span></span></div>
          <div><span class="formula">N(t) = N₀ e^(−kt) = ${N0} × e^(−${fmt(kk, 4)} × ${fmt(st.t, 2)}) = ${fmt(firstOrder(N0, kk, st.t), 1)}</span></div></div>`);
      }
    }
    function draw() {
      const W = view.state.w, H = view.state.h, bx = 16, by = 16, bw = W - 32, bh = H - 32;
      g.clearRect(0, 0, W, H); g.strokeStyle = cssVar('--border-strong'); g.lineWidth = 2; g.strokeRect(bx, by, bw, bh);
      g.fillStyle = `rgba(${st.cat ? '167,139,250' : '34,211,238'},0.06)`; g.fillRect(bx, by, bw, bh);
      st.ps.forEach((q) => { g.fillStyle = q.done ? cssVar('--series-4') || '#34d399' : cssVar('--series-1'); g.beginPath(); g.arc(bx + 8 + q.x * (bw - 16), by + 8 + q.y * (bh - 16), q.done ? 4 : 5, 0, Math.PI * 2); g.fill(); });
      g.fillStyle = cssVar('--text'); g.font = `700 13px ${cssVar('--font-sans')}`; g.textAlign = 'left'; g.fillText(`reactant ${st.remaining}  ·  product ${N0 - st.remaining}${st.cat ? '  ·  catalyst present' : ''}`, bx + 8, by + 18);
    }
    canvas.setAttribute('aria-label', 'A box of reactant and product particles. Reactant particles gradually turn into product particles.');
    const onResize = () => { view.fit(); update(); };
    window.addEventListener('resize', onResize);
    reset(); update();
    return {
      snapshot: () => ({ inputs: { 'T (K)': st.T, 'Ea (kJ/mol)': st.Ea, catalyst: st.cat ? 'yes' : 'no' }, outputs: { 'k (/min)': k(), 'half-life (min)': halfLife(k()), 'reacted so far': N0 - st.remaining } }),
      destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); },
    };
  },
};
