// Probability Lab — toss coins and roll dice and watch relative frequency settle towards the theoretical probability.
import { setupCanvas, createLoop } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { EXPERIMENTS, theoreticalProbability, outcomeProbability, simulate, rng } from './maths-math.js';

export default {
  title: 'Probability Lab',
  intro: 'Toss a coin, roll a die or roll two dice — a few trials or thousands. Choose an event and compare how often it really happens (relative frequency) with the probability you calculate by counting outcomes. Short runs are bumpy; long runs settle down.',
  objectives: [
    'Calculate the <strong>theoretical probability</strong> of an event by counting equally likely outcomes.',
    'Measure the <strong>experimental probability</strong> (relative frequency) from many trials.',
    'See that experimental probability gets closer to theoretical as the <strong>number of trials grows</strong>.',
    'Understand that probability is always between <strong>0 and 1</strong>, and that the probabilities of all outcomes add up to 1.',
  ],
  theory: `<p>If every outcome of an experiment is equally likely, the <strong>probability of an event</strong> is P(E) = (number of favourable outcomes) / (total number of possible outcomes). For a fair die, P(even number) = 3/6 = 1/2.</p>
    <p>The <strong>experimental probability</strong> (relative frequency) is (number of times the event happened) / (number of trials). It changes from run to run, because chance varies.</p>
    <p>The <strong>law of large numbers</strong> says that as the number of trials increases, the relative frequency tends to get closer to the theoretical probability. It does <em>not</em> mean the counts even out: after 10 heads in a row, the next toss is still 50–50.</p>`,
  formulas: ['f-probability', 'f-rel-freq'],
  variables: {
    independent: ['The experiment (coin, die or two dice)', 'The event being watched', 'Number of trials'],
    dependent: ['Number of times the event happens', 'Relative frequency of the event'],
    controlled: ['Fair coin and dice (every face equally likely)'],
  },
  stageNote: 'Bars show how many times each outcome has occurred. The dashes mark the count you would expect from the theoretical probabilities. Outcomes that belong to your chosen event are coloured cyan.',
  observationPrompt: 'Run 10 trials, then 100, then 1000. How far is the relative frequency from the theoretical probability each time?',
  explanation: `<p>The random numbers in the simulation make each trial independent of the last, just like a real coin. In a short run, chance can easily give a streak that looks “unfair”. Adding more trials dilutes those streaks: a lucky run of ten heads matters far less once there have been a thousand tosses.</p>
    <p>For two dice there are 36 equally likely pairs, but only 11 sums, and they are <em>not</em> equally likely: seven can be made 6 ways (1+6, 2+5, 3+4, …), but twelve only one way (6+6). The tall middle bars show this clearly.</p>
    <p>On the graph, the line wiggles a lot at first and then flattens towards the dashed theoretical value.</p>`,
  applications: [
    ['Weather forecasts', 'A “30% chance of rain” comes from comparing today’s conditions with how often it rained on similar days in the past.'],
    ['Insurance and medicine', 'Companies and doctors use observed frequencies from large groups to estimate risk and test treatments.'],
    ['Games and fair choices', 'Board games, lotteries and sports toss-ups rely on well-understood probabilities.'],
  ],
  quiz: [
    { q: 'A fair die is rolled. P(number greater than 4) is…', options: ['1/6', '1/3', '1/2', '2/3'], answer: 1, explain: 'Favourable outcomes are 5 and 6, so 2/6 = 1/3.' },
    { q: 'A coin is tossed 5 times and lands heads each time. What is the probability of heads on the 6th toss?', options: ['0', '1/2', 'less than 1/2', 'more than 1/2'], answer: 1, explain: 'Tosses are independent, so the coin has no memory: the probability is still 1/2.' },
    { q: 'With two dice, the most likely sum is…', options: ['6', '7', '12', 'all sums are equally likely'], answer: 1, explain: 'Seven can be made in 6 of the 36 ways, more than any other sum.' },
    { q: 'The probability of an event that can never happen is…', options: ['0', '0.5', '1', '−1'], answer: 0, explain: 'Impossible events have probability 0; certain events have probability 1.' },
  ],

  mount(ctx) {
    const st = { key: 'die', ev: 0, batch: 10, perTick: 10, counts: [], n: 0, hits: 0, hist: [], random: rng((Date.now() ^ 0x9e3779b9) >>> 0), playing: false };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 9, 280); const g = view.ctx;

    const c = ctx.panel('Experiment');
    ctx.segmented(c, { label: 'What to do', options: [['coin', 'Toss a coin'], ['die', 'Roll a die'], ['twodice', 'Roll two dice']], value: 'die', onChange: (k) => { st.key = k; st.ev = 0; rebuildEvents(); reset(); } });
    const evHost = document.createElement('div'); c.append(evHost);
    function rebuildEvents() {
      evHost.innerHTML = '';
      ctx.segmented(evHost, { label: 'Event to watch', options: EXPERIMENTS[st.key].events.map(([n], i) => [String(i), n]), value: String(st.ev), onChange: (i) => { st.ev = +i; recount(); } });
    }
    rebuildEvents();
    const r = ctx.panel('Run trials');
    ctx.segmented(r, { label: 'Trials per click', options: [['1', '1'], ['10', '10'], ['100', '100'], ['1000', '1000']], value: '10', onChange: (v) => { st.batch = +v; } });
    ctx.segmented(r, { label: 'Auto-run speed (Play button)', options: [['2', 'Slow'], ['10', 'Medium'], ['100', 'Fast']], value: '10', onChange: (v) => { st.perTick = +v; } });
    const go = document.createElement('button'); go.className = 'btn btn-primary'; go.textContent = 'Run trials'; go.onclick = () => runTrials(st.batch);
    const big = document.createElement('button'); big.className = 'btn'; big.textContent = 'Run 10,000 trials'; big.onclick = () => runTrials(10000);
    const rr = document.createElement('div'); rr.className = 'row'; rr.style.cssText = 'gap:8px;flex-wrap:wrap'; rr.append(go, big); r.append(rr);

    const tr = ctx.transport({ onPlay: () => loop.play(), onPause: () => loop.pause(), onReset: () => reset(), showClock: false, extra: '<span class="small muted">Auto-run adds trials continuously</span>' });
    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'n', label: 'Trials so far', unit: '', digits: 0 }, { key: 'hits', label: 'Event happened', unit: 'times', digits: 0 },
      { key: 'rf', label: 'Rel. frequency', unit: '', digits: 4, hl: true }, { key: 'tp', label: 'Theoretical P(E)', unit: '', digits: 4, hl: true },
      { key: 'diff', label: 'Difference', unit: '', digits: 4 }, { key: 'frac', label: 'P(E) by counting', unit: '', wide: true },
    ]);
    const gr = ctx.graph('Relative frequency settles towards the theoretical probability', { xLabel: 'number of trials', yLabel: 'relative frequency', series: [{ name: 'Relative frequency (your experiment)', color: '--series-1' }, { name: 'Theoretical probability', color: '--series-3', dash: [5, 5] }], y: [0, 1], includeZero: true, minSpanX: 10 });
    const table = ctx.table(['Outcome', 'Count', 'Observed %', 'Theoretical %']);

    const loop = createLoop({ dt: 1 / 20, step: () => { runTrials(st.perTick); }, onState: (p) => { st.playing = p; tr.setPlaying(p); } });
    function reset() { loop.pause(); st.counts = EXPERIMENTS[st.key].outcomes.map(() => 0); st.n = 0; st.hits = 0; st.hist = []; recount(); }
    function runTrials(k) {
      const res = simulate(st.key, st.ev, k, st.random);
      res.counts.forEach((v, i) => { st.counts[i] += v; }); st.n += k; st.hits += res.hits;
      st.hist.push([st.n, st.hits / st.n]); if (st.hist.length > 600) st.hist = st.hist.filter((_, i) => i % 2 === 0 || i > st.hist.length - 100);
      update();
    }
    function recount() { // event changed: recompute hits from stored counts
      const test = EXPERIMENTS[st.key].events[st.ev][1];
      st.hits = st.counts.reduce((s, v, o) => s + (test(o) ? v : 0), 0);
      st.hist = st.n ? [[st.n, st.hits / st.n]] : [];
      update();
    }
    function update() {
      const e = EXPERIMENTS[st.key], th = theoreticalProbability(st.key, st.ev), rf = st.n ? st.hits / st.n : NaN;
      show({ n: st.n, hits: st.hits, rf: st.n ? rf : '—', tp: th.p, diff: st.n ? Math.abs(rf - th.p).toFixed(4) : '—', frac: `${e.events[st.ev][0]}: ${th.favourable} favourable out of ${th.total} equally likely outcomes = ${th.favourable}/${th.total}` });
      gr.set(0, st.hist); gr.set(1, [[0, th.p], [Math.max(st.n, 10), th.p]]);
      table.setRows(e.outcomes.map((name, o) => [name, st.counts[o], st.n ? (st.counts[o] / st.n) * 100 : '—', outcomeProbability(st.key, o) * 100]), st.n ? `After ${st.n} trials. Each outcome's observed percentage should be near its theoretical percentage.` : 'Run some trials to fill the table.');
      draw();
      ctx.observe(st.n ? [
        `After ${st.n} trial${st.n > 1 ? 's' : ''}, “${e.events[st.ev][0].toLowerCase()}” happened ${st.hits} time${st.hits === 1 ? '' : 's'}: relative frequency ${fmt(rf, 4)}.`,
        `The theoretical probability is ${th.favourable}/${th.total} = ${fmt(th.p, 4)}, so the difference is ${fmt(Math.abs(rf - th.p), 4)}.`,
        st.n < 50 ? 'With so few trials the result can be far from the theoretical value just by chance. Try more trials.' : st.n >= 1000 ? 'With this many trials the relative frequency is usually very close to the theoretical probability.' : 'The more trials you run, the smaller this difference tends to become.',
      ] : ['No trials yet. Press “Run trials”, or Play to let them run continuously.']);
      ctx.calc(`<div class="stack" style="gap:10px">
        <div><span class="formula">P(${e.events[st.ev][0].toLowerCase()}) = favourable / total = ${th.favourable} / ${th.total} = <span class="hl">${fmt(th.p, 4)}</span></span></div>
        <div><span class="formula">relative frequency = times it happened / trials = ${st.hits} / ${st.n || 0}${st.n ? ` = <span class="hl">${fmt(rf, 4)}</span>` : ''}</span></div>
        <div><span class="formula">${st.key === 'twodice' ? 'There are 6 × 6 = 36 equally likely pairs of faces; the 11 sums are not equally likely.' : `Every one of the ${e.outcomes.length} outcomes has probability 1/${e.outcomes.length}; together they add up to 1.`}</span></div></div>`);
    }
    function draw() {
      const e = EXPERIMENTS[st.key], W = view.state.w, H = view.state.h, L = 40, B = 34, T = 26, R = 12, k = e.outcomes.length;
      g.clearRect(0, 0, W, H);
      const test = e.events[st.ev][1], expected = e.outcomes.map((_, o) => outcomeProbability(st.key, o) * Math.max(st.n, 1));
      const maxV = Math.max(1, ...st.counts, ...(st.n ? expected : [0])) * 1.15, bw = (W - L - R) / k;
      g.strokeStyle = cssVar('--grid-line'); g.fillStyle = cssVar('--text-3'); g.font = `11px ${cssVar('--font-sans')}`; g.lineWidth = 1; g.textAlign = 'right';
      for (let i = 0; i <= 4; i++) { const v = (maxV * i) / 4, y = T + (H - T - B) * (1 - i / 4); g.beginPath(); g.moveTo(L, Math.round(y) + .5); g.lineTo(W - R, Math.round(y) + .5); g.stroke(); g.fillText(fmt(v, maxV < 8 ? 1 : 0), L - 6, y + 4); }
      e.outcomes.forEach((name, o) => {
        const x = L + o * bw + bw * 0.15, w = bw * 0.7, h = (st.counts[o] / maxV) * (H - T - B), y = H - B - h;
        g.fillStyle = test(o) ? cssVar('--series-1') : cssVar('--series-2'); g.globalAlpha = test(o) ? 1 : 0.55; g.fillRect(x, y, w, h); g.globalAlpha = 1;
        g.fillStyle = cssVar('--text-2'); g.textAlign = 'center'; g.font = `600 12px ${cssVar('--font-sans')}`; g.fillText(name, x + w / 2, H - B + 16);
        if (st.n) { const ey = H - B - (expected[o] / maxV) * (H - T - B); g.strokeStyle = cssVar('--series-3'); g.lineWidth = 2.5; g.setLineDash([5, 3]); g.beginPath(); g.moveTo(x - 3, ey); g.lineTo(x + w + 3, ey); g.stroke(); g.setLineDash([]); }
        if (st.counts[o] && w > 22) { g.fillStyle = cssVar('--text'); g.font = `600 11px ${cssVar('--font-sans')}`; g.fillText(st.counts[o], x + w / 2, Math.max(T + 10, y - 5)); }
      });
      g.fillStyle = cssVar('--text-3'); g.textAlign = 'left'; g.font = `11px ${cssVar('--font-sans')}`; g.fillText('count', 4, 14); g.fillText('dashes = expected count', W - 150, 14);
    }
    canvas.setAttribute('aria-label', 'Bar chart of the number of times each outcome has occurred, with the expected counts marked.');
    const onResize = () => { view.fit(); update(); };
    window.addEventListener('resize', onResize);
    reset();
    return {
      snapshot: () => { const th = theoreticalProbability(st.key, st.ev); return { inputs: { experiment: EXPERIMENTS[st.key].name, event: EXPERIMENTS[st.key].events[st.ev][0], trials: st.n }, outputs: { 'times event happened': st.hits, 'relative frequency': st.n ? st.hits / st.n : '—', 'theoretical probability': th.p } }; },
      destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); },
    };
  },
};
