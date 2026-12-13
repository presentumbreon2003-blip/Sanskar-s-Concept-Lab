// Balancing Chemical Equations — set the coefficients and check that atoms and mass are conserved.
import { setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { checkEquation, balance, parseFormula } from './chem-math.js';

const SUB = '₀₁₂₃₄₅₆₇₈₉';
const pretty = (f) => f.replace(/\d/g, (d) => SUB[+d]);
const EQUATIONS = [
  ['Hydrogen burns in oxygen', ['H2', 'O2'], ['H2O']],
  ['Rusting of iron', ['Fe', 'O2'], ['Fe2O3']],
  ['Burning methane (natural gas)', ['CH4', 'O2'], ['CO2', 'H2O']],
  ['Burning propane (LPG)', ['C3H8', 'O2'], ['CO2', 'H2O']],
  ['Sodium in water', ['Na', 'H2O'], ['NaOH', 'H2']],
  ['Aluminium in hydrochloric acid', ['Al', 'HCl'], ['AlCl3', 'H2']],
  ['Decomposition of potassium chlorate', ['KClO3'], ['KCl', 'O2']],
  ['Neutralisation by lime water', ['Ca(OH)2', 'HCl'], ['CaCl2', 'H2O']],
  ['Iron and steam', ['Fe', 'H2O'], ['Fe3O4', 'H2']],
  ['Alumina and sulphuric acid', ['Al2O3', 'H2SO4'], ['Al2(SO4)3', 'H2O']],
];
const COLOURS = { H: '#e5e7eb', C: '#9ca3af', O: '#f87171', N: '#60a5fa', Na: '#a78bfa', Cl: '#34d399', Fe: '#fb923c', Al: '#cbd5e1', K: '#c084fc', Ca: '#fbbf24', S: '#facc15' };
const colourOf = (el) => COLOURS[el] || '#22d3ee';

export default {
  title: 'Balancing Chemical Equations',
  intro: 'A chemical reaction rearranges atoms but never creates or destroys them. Choose a reaction, then change the numbers in front of each formula (the coefficients) until every kind of atom is the same on both sides. The balance scale shows when the mass matches too.',
  objectives: [
    'Apply the <strong>law of conservation of mass</strong> to a chemical reaction.',
    'Write a <strong>balanced equation</strong> by adjusting coefficients, never subscripts.',
    'Count atoms of each element on both sides of an equation.',
    'Calculate the <strong>molar mass</strong> of reactants and products and show that mass is conserved.',
  ],
  theory: `<p>The <strong>law of conservation of mass</strong> (Lavoisier) says that in a chemical reaction the total mass of the reactants equals the total mass of the products. This is because the same atoms are only rearranged into new substances.</p>
    <p>A <strong>chemical equation</strong> shows reactants on the left and products on the right. To <strong>balance</strong> it we put whole-number <strong>coefficients</strong> in front of formulas so that each element has the same number of atoms on both sides. We never change the small <strong>subscripts</strong> inside a formula, because that would change the substance itself.</p>
    <p>Subscripts and brackets are multiplied by the coefficient: in 2 Ca(OH)₂ there are 2 Ca, 4 O and 4 H atoms.</p>`,
  formulas: ['f-moles', 'f-molar-mass'],
  variables: {
    independent: ['The coefficient in front of each substance'],
    dependent: ['Number of atoms of each element on each side', 'Total mass on each side'],
    controlled: ['The formulas (subscripts) of the substances'],
  },
  stageNote: 'Each coloured dot is one atom. Atoms of the same element have the same colour. The table lists the counts; when every row matches and both masses agree, the equation is balanced.',
  observationPrompt: 'Start with every coefficient at 1. Which element is unbalanced first? Change one coefficient at a time and watch how the counts change.',
  explanation: `<p>Changing a coefficient multiplies <em>every</em> atom in that formula. That is why balancing is a little like solving a puzzle: fixing one element may unbalance another, so you adjust again. Starting with the element that appears in only one substance on each side, and leaving elements that occur in several substances (like oxygen) until last, usually works best.</p>
    <p>When the equation is balanced, the number of atoms of each element matches, and the total mass matches too — the balance scale levels. The “Show a solution” button uses linear algebra (solving equations for the coefficients) to find the smallest whole numbers that work. There is only ever one smallest solution for these reactions.</p>
    <p>The graph records each of your attempts: it plots the mass on the left against the mass on the right. A correct equation lies on the line where they are equal.</p>`,
  applications: [
    ['Industry and fuels', 'Engineers use balanced equations to calculate how much fuel and oxygen a furnace or engine needs.'],
    ['Medicine and fertilisers', 'Makers of drugs and fertilisers calculate exact amounts of each substance to avoid waste.'],
    ['Cooking and baking', 'Baking soda reacting with acid releases carbon dioxide; balanced equations tell us how much gas to expect.'],
  ],
  quiz: [
    { q: 'In the equation 2 H₂ + O₂ → 2 H₂O, how many hydrogen atoms are on the left?', options: ['2', '4', '6', '1'], answer: 1, explain: 'The coefficient 2 multiplies H₂, giving 2 × 2 = 4 hydrogen atoms.' },
    { q: 'When balancing, you may change…', options: ['the subscripts', 'the coefficients', 'both', 'neither'], answer: 1, explain: 'Changing subscripts would change the substance; only coefficients can be changed.' },
    { q: 'Which law is shown by a balanced equation?', options: ['Boyle’s law', 'Law of conservation of mass', 'Ohm’s law', 'Law of gravitation'], answer: 1, explain: 'A balanced equation shows that atoms (and so mass) are conserved.' },
    { q: 'How many oxygen atoms are in 3 Ca(OH)₂?', options: ['2', '3', '6', '9'], answer: 2, explain: 'Each Ca(OH)₂ has 2 O atoms; 3 × 2 = 6.' },
  ],

  mount(ctx) {
    const st = { idx: 0, co: [], hist: [] };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 8, 260); const g = view.ctx;

    const c = ctx.panel('Choose a reaction');
    const sel = document.createElement('div'); sel.className = 'row'; sel.style.cssText = 'flex-wrap:wrap;gap:8px';
    EQUATIONS.forEach(([name], i) => { const b = document.createElement('button'); b.className = 'btn btn-sm'; b.textContent = name; b.dataset.i = i; b.onclick = () => load(i); sel.append(b); });
    c.append(sel);
    const coHost = ctx.panel('Coefficients');
    const acts = ctx.panel('Helpers');
    const row = document.createElement('div'); row.className = 'row'; row.style.cssText = 'gap:8px;flex-wrap:wrap';
    const bSolve = document.createElement('button'); bSolve.className = 'btn btn-primary'; bSolve.textContent = 'Show a solution'; bSolve.onclick = () => { const s = balance(spec()[1], spec()[2]); if (s) { st.co = s; sync(); record(); } };
    const bOne = document.createElement('button'); bOne.className = 'btn'; bOne.textContent = 'Reset to 1'; bOne.onclick = () => { st.co = st.co.map(() => 1); sync(); };
    row.append(bSolve, bOne); acts.append(row);
    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'eq', label: 'Your equation', wide: true, hl: true }, { key: 'status', label: 'Status', unit: '' }, { key: 'atoms', label: 'Elements balanced', unit: '' },
      { key: 'mL', label: 'Mass of reactants', unit: 'g/mol' }, { key: 'mR', label: 'Mass of products', unit: 'g/mol' },
    ]);
    const gr = ctx.graph('Your attempts: mass of reactants against mass of products', { xLabel: 'mass of reactants (g per mole of reaction)', yLabel: 'mass of products', series: [{ name: 'balanced when equal', color: '--text-3', dash: [4, 5] }, { name: 'your attempts', color: '--series-1', type: 'scatter' }], includeZero: true });
    const table = ctx.table(['Element', 'Atoms on the left', 'Atoms on the right', 'Balanced?']);
    const spec = () => { const [name, r, p] = EQUATIONS[st.idx]; return [name, r, p]; };
    const sliders = [];

    function load(i) {
      st.idx = i; const [, r, p] = spec(); st.co = [...r, ...p].map(() => 1); st.hist = [];
      sel.querySelectorAll('button').forEach((b) => b.classList.toggle('btn-primary', +b.dataset.i === i));
      coHost.querySelectorAll('.ctrl').forEach((e) => e.remove()); sliders.length = 0;
      [...r, ...p].forEach((f, j) => sliders.push(ctx.slider(coHost, { key: 'c' + j, label: `Coefficient of ${pretty(f)}  (${j < r.length ? 'reactant' : 'product'})`, min: 1, max: 12, step: 1, value: 1, onChange: (v) => { st.co[j] = Math.round(v); update(); } })));
      update();
    }
    function sync() { sliders.forEach((s, j) => s.set(st.co[j], false)); update(); }
    function record() { const [, r, p] = spec(), ck = checkEquation(r, p, st.co.slice(0, r.length), st.co.slice(r.length)); st.hist.push([ck.massLeft, ck.massRight]); if (st.hist.length > 60) st.hist.shift(); }
    function update() {
      const [name, r, p] = spec(), rc = st.co.slice(0, r.length), pc = st.co.slice(r.length), ck = checkEquation(r, p, rc, pc);
      const side = (sp, co) => sp.map((f, i) => `${co[i] > 1 ? co[i] + ' ' : ''}${pretty(f)}`).join(' + ');
      const ok = ck.rows.filter((x) => x.ok).length;
      show({ eq: `${side(r, rc)}  →  ${side(p, pc)}`, status: ck.balanced ? 'Balanced' : 'Not balanced yet', atoms: `${ok} of ${ck.rows.length}`, mL: ck.massLeft, mR: ck.massRight });
      table.setRows(ck.rows.map((x) => [x.el, x.left, x.right, x.ok ? '✓ yes' : '✗ no']), name + '.');
      gr.set(0, [[0, 0], [Math.max(ck.massLeft, ck.massRight, 10) * 1.1, Math.max(ck.massLeft, ck.massRight, 10) * 1.1]]);
      gr.set(1, [...st.hist]); gr.marker = null;
      clearTimeout(st._t); st._t = setTimeout(() => { if (st.hist.length === 0 || st.hist[st.hist.length - 1][0] !== ck.massLeft || st.hist[st.hist.length - 1][1] !== ck.massRight) { record(); gr.set(1, [...st.hist]); } }, 500);
      draw(ck, rc, pc);
      const bad = ck.rows.filter((x) => !x.ok);
      ctx.observe([ck.balanced ? 'Every element has the same number of atoms on both sides, and the masses are equal: the equation is balanced.' : `Not balanced yet: ${bad.map((x) => `${x.el} has ${x.left} on the left but ${x.right} on the right`).join('; ')}.`,
        `Mass of reactants = ${fmt(ck.massLeft, 3)} g/mol, mass of products = ${fmt(ck.massRight, 3)} g/mol${Math.abs(ck.massLeft - ck.massRight) < 1e-6 ? ' — equal, so mass is conserved.' : '.'}`]);
      ctx.calc(`<div class="stack" style="gap:10px">${r.map((f, i) => `<div><span class="formula">${rc[i]} × M(${pretty(f)}) = ${rc[i]} × ${fmt(checkEquation([f], [f], [1], [1]).massLeft, 3)} = ${fmt(rc[i] * checkEquation([f], [f], [1], [1]).massLeft, 3)} g/mol</span></div>`).join('')}
        <div><span class="formula">Total reactants = <span class="hl">${fmt(ck.massLeft, 3)}</span> g/mol</span></div>
        ${p.map((f, i) => `<div><span class="formula">${pc[i]} × M(${pretty(f)}) = ${fmt(pc[i] * checkEquation([f], [f], [1], [1]).massLeft, 3)} g/mol</span></div>`).join('')}
        <div><span class="formula">Total products = <span class="hl">${fmt(ck.massRight, 3)}</span> g/mol</span></div></div>`);
    }
    function draw(ck, rc, pc) {
      const [, r, p] = spec(), W = view.state.w, H = view.state.h; g.clearRect(0, 0, W, H);
      const dot = 7, gap = 3;
      const sideDraw = (sp, co, x0, x1) => {
        let x = x0 + 8, y = 34, rowH = 0; g.textAlign = 'left';
        sp.forEach((f, i) => {
          const atoms = []; const a = parseFormula(f); for (const el in a) for (let k = 0; k < a[el]; k++) atoms.push(el);
          for (let m = 0; m < co[i]; m++) {
            const cols = Math.min(atoms.length, 4), rows = Math.ceil(atoms.length / cols), w = cols * (dot * 2 + gap) + 8, h = rows * (dot * 2 + gap) + 8;
            if (x + w > x1) { x = x0 + 8; y += rowH + 8; rowH = 0; }
            g.strokeStyle = cssVar('--border-strong'); g.lineWidth = 1; g.beginPath(); g.roundRect(x, y, w, h, 8); g.stroke();
            atoms.forEach((el, k) => { g.fillStyle = colourOf(el); g.beginPath(); g.arc(x + 4 + dot + (k % cols) * (dot * 2 + gap), y + 4 + dot + Math.floor(k / cols) * (dot * 2 + gap), dot, 0, Math.PI * 2); g.fill(); });
            x += w + 6; rowH = Math.max(rowH, h);
          }
          x += 6;
        });
      };
      const mid = W * 0.5; g.strokeStyle = cssVar('--border'); g.lineWidth = 1; g.beginPath(); g.moveTo(mid, 10); g.lineTo(mid, H - 10); g.stroke();
      g.fillStyle = cssVar('--text-3'); g.font = `700 11px ${cssVar('--font-sans')}`; g.fillText('REACTANTS', 12, 20); g.textAlign = 'right'; g.fillText('PRODUCTS', W - 12, 20);
      sideDraw(r, rc, 0, mid - 6); sideDraw(p, pc, mid, W - 6);
      g.fillStyle = cssVar('--text'); g.font = `700 22px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText('→', mid, H / 2 + 8);
      // legend of elements and balance scale
      const els = ck.rows.map((x) => x.el); g.font = `600 11px ${cssVar('--font-sans')}`; g.textAlign = 'left';
      els.forEach((el, i) => { g.fillStyle = colourOf(el); g.beginPath(); g.arc(14 + i * 52, H - 16, 6, 0, Math.PI * 2); g.fill(); g.fillStyle = cssVar('--text-2'); g.fillText(el, 24 + i * 52, H - 12); });
      const diff = ck.massLeft - ck.massRight, tilt = Math.max(-1, Math.min(1, diff / Math.max(ck.massLeft, ck.massRight, 1) * 3)) * 0.35, bx = W - 70, by = H - 26;
      g.strokeStyle = cssVar('--text-2'); g.lineWidth = 3; g.beginPath(); g.moveTo(bx - 32 * Math.cos(tilt), by - 32 * Math.sin(tilt)); g.lineTo(bx + 32 * Math.cos(tilt), by + 32 * Math.sin(tilt)); g.stroke();
      g.beginPath(); g.moveTo(bx, by); g.lineTo(bx, by + 12); g.stroke(); g.fillStyle = ck.balanced ? '#34d399' : '#f87171'; g.beginPath(); g.arc(bx, by, 5, 0, Math.PI * 2); g.fill();
    }
    canvas.setAttribute('aria-label', 'Atoms on the reactant and product sides of the equation, and a balance scale for the masses.');
    const onResize = () => { view.fit(); update(); };
    window.addEventListener('resize', onResize);
    load(0);
    return {
      snapshot: () => { const [name, r, p] = spec(), ck = checkEquation(r, p, st.co.slice(0, r.length), st.co.slice(r.length)); return { inputs: { reaction: name, coefficients: st.co.join(', ') }, outputs: { balanced: ck.balanced ? 'yes' : 'no', 'mass reactants': ck.massLeft, 'mass products': ck.massRight } }; },
      destroy: () => { clearTimeout(st._t); window.removeEventListener('resize', onResize); },
    };
  },
};
