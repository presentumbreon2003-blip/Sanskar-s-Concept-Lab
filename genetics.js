// Genetics — Punnett squares for one or two traits, with simulated offspring compared to the expected ratio.
import { setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { punnett, simulateOffspring, rng, TRAITS } from './bio-math.js';

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const ratioStr = (obj) => { const e = Object.entries(obj), g = e.reduce((a, [, c]) => gcd(a, c), 0) || 1; return e.map(([k, c]) => `${c / g} ${k}`).join(' : '); };
const COLORS = ['--series-1', '--series-2', '--series-3', '--series-4'];

export default {
  title: 'Genetics: Punnett Squares and Inheritance',
  intro: 'Choose the genotypes of two parent pea plants and see every possible combination of their gametes in a Punnett square. Work with one trait (height) or two traits (height and seed shape), then “breed” hundreds of simulated offspring and compare what actually appears with what the square predicts.',
  objectives: [
    'Define <strong>gene, allele, dominant, recessive, genotype and phenotype</strong>.',
    'Fill in a <strong>Punnett square</strong> and read the genotype and phenotype ratios from it.',
    'Recognise the classic ratios: <strong>3 : 1</strong> (Tt × Tt), <strong>1 : 1</strong> (test cross) and <strong>9 : 3 : 3 : 1</strong> (dihybrid).',
    'Explain why small families vary from the expected ratio but large numbers of offspring come close to it.',
  ],
  theory: `<p>Gregor Mendel found that each parent gives <strong>one allele</strong> of each gene to an offspring, chosen at random. A <strong>dominant</strong> allele (capital letter, T) shows in the phenotype whenever it is present; a <strong>recessive</strong> allele (small letter, t) shows only when there are two copies (tt).</p>
    <p>The <strong>genotype</strong> is the pair of alleles (TT, Tt or tt). The <strong>phenotype</strong> is the visible trait (Tall or Dwarf). A Punnett square lists every gamete combination; because the gametes are equally likely, the proportion of boxes gives the probability of each outcome.</p>
    <p>For <strong>two genes on different chromosomes</strong>, the genes are inherited independently (Mendel’s law of independent assortment), so a cross between two TtRr plants gives a 9 : 3 : 3 : 1 phenotype ratio.</p>`,
  formulas: ['f-probability'],
  variables: {
    independent: ['Genotype of parent 1', 'Genotype of parent 2', 'Number of offspring bred'],
    dependent: ['Genotype and phenotype ratios', 'Fraction of offspring showing the dominant trait'],
    controlled: ['Complete dominance (T over t, R over r)', 'Genes on different chromosomes', 'Every gamete equally likely'],
  },
  stageNote: 'The grid is the Punnett square; each box is coloured by its phenotype. The bars show the expected fraction (outline) and the fraction among your simulated offspring (filled).',
  observationPrompt: 'Cross Tt × Tt and breed 10 offspring, then 100, then 1000. How close to 75% tall do you get each time?',
  explanation: `<p>The Punnett square counts possibilities, so it predicts the <em>probability</em> for each offspring, not the exact numbers in a real family. Each simulated offspring picks one gamete from each parent at random, exactly as in nature, so small families can look very different from 3 : 1 while large ones settle close to it.</p>
    <p>Crossing a tall plant of unknown genotype with a dwarf (tt) one is called a <strong>test cross</strong>: if any dwarf offspring appear, the tall parent must have been Tt; if all are tall, it was almost certainly TT.</p>
    <p>In the dihybrid cross the 16 boxes split into four phenotypes in the ratio 9 : 3 : 3 : 1. Notice that new combinations (for example tall and wrinkled) can appear that neither parent showed.</p>`,
  applications: [
    ['Crop and animal breeding', 'Breeders choose parents to raise the chance of useful traits such as disease resistance or high yield.'],
    ['Genetic counselling', 'Counsellors use the same probability reasoning to explain the chance that a child inherits a family condition.'],
    ['Understanding family traits', 'Blood groups and many other inherited features follow similar patterns of dominant and recessive alleles.'],
  ],
  quiz: [
    { q: 'Two heterozygous tall plants (Tt × Tt) are crossed. What fraction of offspring are expected to be dwarf?', options: ['0', '1/4', '1/2', '3/4'], answer: 1, explain: 'Only tt is dwarf, and tt occupies 1 of the 4 boxes: 1/4.' },
    { q: 'Which genotype is homozygous recessive?', options: ['TT', 'Tt', 'tt', 'tT'], answer: 2, explain: 'Homozygous means two identical alleles; recessive means they are the small letters: tt.' },
    { q: 'A TtRr × TtRr cross gives offspring in the phenotype ratio…', options: ['3 : 1', '1 : 1 : 1 : 1', '9 : 3 : 3 : 1', '1 : 2 : 1'], answer: 2, explain: 'Two independent 3 : 1 ratios combine to give 9 : 3 : 3 : 1.' },
    { q: 'A tall plant is crossed with a dwarf plant and half the offspring are dwarf. The tall parent was…', options: ['TT', 'Tt', 'tt', 'cannot tell'], answer: 1, explain: 'A Tt × tt test cross gives 1 tall : 1 dwarf. TT × tt would give only tall offspring.' },
  ],

  mount(ctx) {
    const st = { mode: 'mono', p1: ['Tt', 'Rr'], p2: ['Tt', 'Rr'], sim: null, n: 0, hist: [], random: rng((Date.now() ^ 0x51ed270b) >>> 0) };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const narrow = (ctx.stage.clientWidth || window.innerWidth) < 620;
    const view = setupCanvas(canvas, narrow ? 0.95 : 16 / 10, narrow ? 360 : 300); const g = view.ctx;
    const geno = (p) => (st.mode === 'mono' ? p[0] : p[0] + p[1]);

    const c = ctx.panel('Cross type');
    ctx.segmented(c, { label: 'Traits followed', options: [['mono', 'One trait'], ['di', 'Two traits']], value: 'mono', onChange: (v) => { st.mode = v; g2a.hidden = g2b.hidden = v === 'mono'; resetSim(); } });
    const pp = ctx.panel('Parents');
    const mk = (parent, who, gi, arr) => { const L = TRAITS[gi].letter, l = L.toLowerCase(); const host = document.createElement('div'); parent.append(host); ctx.segmented(host, { label: `${who}: ${TRAITS[gi].name} (${L}/${l})`, options: [[L + L, L + L], [L + l, L + l], [l + l, l + l]], value: arr[gi], onChange: (v) => { arr[gi] = v; resetSim(); } }); return host; };
    mk(pp, 'Parent 1', 0, st.p1); const g2a = mk(pp, 'Parent 1', 1, st.p1); mk(pp, 'Parent 2', 0, st.p2); const g2b = mk(pp, 'Parent 2', 1, st.p2); g2a.hidden = g2b.hidden = true;
    const br = ctx.panel('Breed offspring');
    const row = document.createElement('div'); row.className = 'row'; row.style.cssText = 'gap:8px;flex-wrap:wrap';
    const mkBtn = (txt, n, primary) => { const b = document.createElement('button'); b.className = 'btn' + (primary ? ' btn-primary' : ''); b.textContent = txt; b.onclick = () => breed(n); row.append(b); };
    mkBtn('Breed 10', 10, true); mkBtn('Breed 100', 100); mkBtn('Breed 1000', 1000);
    const rb = document.createElement('button'); rb.className = 'btn'; rb.textContent = 'Clear offspring'; rb.onclick = () => resetSim(); row.append(rb); br.append(row);
    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'gt', label: 'Genotype ratio', unit: '', hl: true, wide: true }, { key: 'ph', label: 'Phenotype ratio', unit: '', hl: true, wide: true },
      { key: 'pd', label: 'P(dominant trait 1)', unit: '', digits: 3 }, { key: 'pr', label: 'P(recessive trait 1)', unit: '', digits: 3 },
      { key: 'n', label: 'Offspring bred', unit: '', digits: 0 }, { key: 'sd', label: 'Dominant among bred', unit: '', digits: 3 },
    ]);
    const gr = ctx.graph('Fraction of bred offspring showing the dominant trait 1', { xLabel: 'number of offspring bred', yLabel: 'fraction dominant (trait 1)', series: [{ name: 'Expected from the Punnett square', color: '--series-3', dash: [5, 4] }, { name: 'Your simulated offspring', color: '--series-1' }], y: [0, 1] });
    const table = ctx.table(['Genotype', 'Boxes in the square', 'Expected %', 'Bred', 'Bred %']);

    function analysis() { return punnett(geno(st.p1), geno(st.p2)); }
    function resetSim() { st.sim = null; st.n = 0; st.hist = []; update(); }
    function breed(n) {
      const p = analysis(); const s = simulateOffspring(geno(st.p1), geno(st.p2), n, st.random);
      if (!st.sim) st.sim = { genotypes: {}, phenotypes: {} };
      for (const k in s.genotypes) st.sim.genotypes[k] = (st.sim.genotypes[k] || 0) + s.genotypes[k];
      for (const k in s.phenotypes) st.sim.phenotypes[k] = (st.sim.phenotypes[k] || 0) + s.phenotypes[k];
      st.n += n; const dom = domCount(st.sim.phenotypes) / st.n; st.hist.push([st.n, dom]); update(p);
    }
    const domCount = (ph) => Object.entries(ph).filter(([k]) => k.startsWith(TRAITS[0].dominant)).reduce((a, [, v]) => a + v, 0);

    function update() {
      const p = analysis(), pd = domCount(p.phenotypes) / p.total, simDom = st.n ? domCount(st.sim.phenotypes) / st.n : null;
      show({ gt: ratioStr(p.genotypes), ph: ratioStr(p.phenotypes), pd, pr: 1 - pd, n: st.n, sd: simDom == null ? '—' : simDom });
      const xmax = Math.max(10, st.n);
      gr.set(0, [[0, pd], [xmax, pd]]); gr.set(1, st.hist.length ? [[0, st.hist[0][1]], ...st.hist].slice(1) : []);
      table.setRows(Object.entries(p.genotypes).map(([k, v]) => [k, v, `${fmt((100 * v) / p.total, 1)} %`, st.sim?.genotypes[k] || 0, st.n ? `${fmt((100 * (st.sim.genotypes[k] || 0)) / st.n, 1)} %` : '—']), `Total boxes: ${p.total}.`);
      ctx.observe([
        `Parents ${geno(st.p1)} × ${geno(st.p2)}: genotype ratio ${ratioStr(p.genotypes)}; phenotype ratio ${ratioStr(p.phenotypes)}.`,
        st.n ? `Among ${st.n} bred offspring, ${fmt(100 * simDom, 1)}% show the dominant trait ${TRAITS[0].dominant}; the Punnett square predicts ${fmt(100 * pd, 1)}%. The difference is ${fmt(100 * Math.abs(simDom - pd), 1)} percentage points.` : 'No offspring have been bred yet. Press “Breed 10” to start.',
        pd === 1 ? 'Every offspring is expected to show the dominant trait — recessive plants can only appear if both parents carry the recessive allele.' : pd === 0 ? 'No offspring can show the dominant trait because neither parent has the dominant allele.' : 'Both traits appear because at least one parent carries the recessive allele.',
      ]);
      ctx.calc(`<div class="stack" style="gap:10px"><div><span class="formula">Parent 1 gametes: ${p.gam1.join(', ')} &nbsp;|&nbsp; Parent 2 gametes: ${p.gam2.join(', ')}</span></div>
        <div><span class="formula">Boxes = ${p.gam1.length} × ${p.gam2.length} = ${p.total}</span></div>
        <div><span class="formula">P(${TRAITS[0].dominant}) = ${domCount(p.phenotypes)} / ${p.total} = <span class="hl">${fmt(pd, 3)}</span></span></div></div>`);
      draw(p);
    }
    function draw(p = analysis()) {
      const W = view.state.w, H = view.state.h, rows = p.gam1.length, cols = p.gam2.length; g.clearRect(0, 0, W, H);
      const phKeys = Object.keys(p.phenotypes), col = (ph) => cssVar(COLORS[phKeys.indexOf(ph) % 4]);
      const gridArea = narrow ? { x: 8, y: 8, w: W - 16, h: H * 0.58 } : { x: 8, y: 8, w: W * 0.56, h: H - 16 };
      const hdr = 30, cs = Math.max(26, Math.min(74, (gridArea.w - hdr) / cols, (gridArea.h - hdr) / rows)), gx = gridArea.x + hdr + Math.max(0, (gridArea.w - hdr - cs * cols) / 2), gy = gridArea.y + hdr;
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 13px ${cssVar('--font-mono')}`;
      g.fillStyle = cssVar('--text-2'); p.gam2.forEach((x, j) => g.fillText(x, gx + cs * (j + 0.5), gy - 14)); p.gam1.forEach((x, i) => g.fillText(x, gx - 16, gy + cs * (i + 0.5)));
      g.font = `600 10px ${cssVar('--font-sans')}`; g.fillStyle = cssVar('--text-3'); g.fillText('Parent 2 gametes', gx + (cs * cols) / 2, gy - 28); g.save(); g.translate(gx - 30, gy + (cs * rows) / 2); g.rotate(-Math.PI / 2); g.fillText('Parent 1 gametes', 0, 0); g.restore();
      g.font = `700 ${cs > 45 ? 13 : 10}px ${cssVar('--font-mono')}`;
      for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const gt = p.grid[i][j], ph = Object.keys(p.phenotypes).find((k) => k); const phen = phenOf(gt, p); g.globalAlpha = 0.28; g.fillStyle = col(phen); g.fillRect(gx + j * cs + 1, gy + i * cs + 1, cs - 2, cs - 2); g.globalAlpha = 1; g.strokeStyle = col(phen); g.lineWidth = 1.5; g.strokeRect(gx + j * cs + 1, gy + i * cs + 1, cs - 2, cs - 2); g.fillStyle = cssVar('--text'); g.fillText(gt, gx + cs * (j + 0.5), gy + cs * (i + 0.5)); void ph; }
      // bars
      const bx = narrow ? 12 : gridArea.w + 28, by = narrow ? gridArea.h + 28 : 20, bw = narrow ? W - 24 : W - bx - 12, bh = narrow ? H - by - 8 : H - 40, n = phKeys.length, slot = bh / n;
      g.textAlign = 'left'; g.font = `600 11px ${cssVar('--font-sans')}`; g.fillStyle = cssVar('--text-2'); g.fillText('Expected (outline) and bred (filled)', bx, by - 12);
      phKeys.forEach((k, i) => { const y = by + i * slot + 4, bhh = Math.min(18, slot * 0.4), exp = p.phenotypes[k] / p.total, got = st.n ? (st.sim.phenotypes[k] || 0) / st.n : 0, maxw = bw - 6;
        g.fillStyle = cssVar('--text-2'); g.font = `11px ${cssVar('--font-sans')}`; g.fillText(`${k}`, bx, y + 8);
        g.fillStyle = col(k); g.globalAlpha = 0.9; g.fillRect(bx, y + 16, maxw * got, bhh); g.globalAlpha = 1; g.strokeStyle = col(k); g.lineWidth = 1.5; g.strokeRect(bx, y + 16, Math.max(2, maxw * exp), bhh + 0);
        g.fillStyle = cssVar('--text-3'); g.font = `10px ${cssVar('--font-mono')}`; g.fillText(`${fmt(100 * exp, 1)}%${st.n ? ` / ${fmt(100 * got, 1)}%` : ''}`, bx + Math.max(2, maxw * Math.max(exp, got)) + 6, y + 16 + bhh / 2 + 1); });
    }
    function phenOf(gt, p) { for (const k of Object.keys(p.phenotypes)) { if (matches(gt, k)) return k; } return Object.keys(p.phenotypes)[0]; }
    function matches(gt, ph) { const parts = ph.split(', '); return parts.every((word, i) => { const pair = gt.slice(i * 2, i * 2 + 2), dom = pair[0] === pair[0].toUpperCase() || pair[1] === pair[1].toUpperCase(); return word === (dom ? TRAITS[i].dominant : TRAITS[i].recessive); }); }
    canvas.setAttribute('aria-label', 'A Punnett square with coloured boxes, and bars comparing expected and simulated offspring.');
    const onResize = () => { view.fit(); draw(); };
    window.addEventListener('resize', onResize);
    update();
    return {
      snapshot: () => { const p = analysis(); return { inputs: { cross: st.mode === 'mono' ? 'one trait' : 'two traits', 'parent 1': geno(st.p1), 'parent 2': geno(st.p2), 'offspring bred': st.n }, outputs: { 'genotype ratio': ratioStr(p.genotypes), 'phenotype ratio': ratioStr(p.phenotypes), 'P(dominant)': domCount(p.phenotypes) / p.total } }; },
      destroy: () => window.removeEventListener('resize', onResize),
    };
  },
};
