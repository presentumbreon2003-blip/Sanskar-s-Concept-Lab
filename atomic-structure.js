// Atomic Structure — build any of the first 20 elements, change isotopes and ions, and see the electron shells.
import { setupCanvas, createLoop } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { ELEMENTS, atomInfo, shellConfig, valence } from './chem-math.js';

const SHELL = ['K', 'L', 'M', 'N'];

export default {
  title: 'Atomic Structure and the Periodic Table',
  intro: 'Pick any of the first 20 elements and see its protons, neutrons and electrons, with the electrons arranged in shells (the Bohr model). Change the number of neutrons to make an isotope, or add and remove electrons to make an ion, and see the electronic configuration and valency change.',
  objectives: [
    'Describe an atom using <strong>protons, neutrons and electrons</strong>, and define atomic number and mass number.',
    'Write the <strong>electronic configuration</strong> (2, 8, 8, …) of the first 20 elements.',
    'Find the <strong>valency</strong> from the outermost shell and see why noble gases are unreactive.',
    'Explain <strong>isotopes</strong> and how <strong>ions</strong> are formed by gaining or losing electrons.',
  ],
  theory: `<p>An atom has a tiny nucleus containing <strong>protons</strong> (positive) and <strong>neutrons</strong> (no charge), surrounded by <strong>electrons</strong> (negative) in shells. The <strong>atomic number Z</strong> is the number of protons; it identifies the element. The <strong>mass number A</strong> = protons + neutrons. A neutral atom has equal numbers of protons and electrons.</p>
    <p>According to the Bohr model, electrons occupy shells K, L, M, N… holding at most 2, 8, 8 (for the first 20 elements) and then more electrons. The electrons in the outermost shell are the <strong>valence electrons</strong>. The <strong>valency</strong> is the number of electrons an atom gains, loses or shares to get a full outer shell: it equals the valence electrons for 1–4 and 8 minus that number for 5–7. A full outer shell (2 for helium, 8 for the others) makes an atom stable — the <strong>noble gases</strong>.</p>
    <p><strong>Isotopes</strong> are atoms of the same element (same Z) with different numbers of neutrons. An <strong>ion</strong> forms when an atom gains or loses electrons.</p>`,
  formulas: ['f-mass-number', 'f-valency'],
  variables: {
    independent: ['Atomic number Z (which element)', 'Number of neutrons', 'Charge of the ion'],
    dependent: ['Mass number', 'Number of electrons', 'Electronic configuration', 'Valency'],
    controlled: ['Bohr shell rules (2, 8, 8, …)'],
  },
  stageNote: 'Red = protons, grey = neutrons in the nucleus; cyan dots = electrons in shells K, L, M and N. Change the element with the slider or the buttons; use the other sliders for isotopes and ions.',
  observationPrompt: 'Go from lithium (Z = 3) to neon (Z = 10). How does the outer shell change, and what happens to the valency? Compare neon with sodium (Z = 11).',
  explanation: `<p>The number of protons decides which element it is. Adding protons one at a time fills the shells in order: the first shell holds 2 electrons, the second 8, the third 8, so Z = 3 to 10 gives the configurations 2,1 to 2,8. When a shell is complete the next electron starts a new shell, so sodium (Z = 11) is 2,8,1 and behaves like lithium.</p>
    <p>That repeating pattern is the basis of the periodic table: elements with the same number of valence electrons have similar chemistry. The first graph shows the valency rising 1, 2, 3, 4, then falling 3, 2, 1, 0 and repeating.</p>
    <p>If sodium loses one electron it becomes Na⁺ with configuration 2,8 — the same as neon — and a stable full outer shell. Chlorine gains one electron to become Cl⁻ (2,8,8). This is how ionic compounds like sodium chloride form. The second graph shows how the atomic mass increases with atomic number.</p>`,
  applications: [
    ['Predicting chemical behaviour', 'Knowing the outer shell tells chemists which elements will react and what compounds they form.'],
    ['Medicine and energy', 'Radioactive isotopes are used in scans and cancer treatment, and in nuclear power.'],
    ['Materials and electronics', 'The way valence electrons behave decides whether a material is a conductor, insulator or semiconductor like silicon.'],
  ],
  quiz: [
    { q: 'An atom has 11 protons and 12 neutrons. Its mass number is…', options: ['11', '12', '23', '1'], answer: 2, explain: 'Mass number = protons + neutrons = 11 + 12 = 23 (sodium-23).' },
    { q: 'The electronic configuration of chlorine (Z = 17) is…', options: ['2, 8, 7', '2, 8, 8', '2, 7, 8', '2, 8, 1'], answer: 0, explain: '17 electrons fill K (2), L (8) and leave 7 in M: 2, 8, 7. Its valency is 8 − 7 = 1.' },
    { q: 'Which pair are isotopes?', options: ['Same mass number, different Z', 'Same Z, different mass number', 'Same number of neutrons', 'Different elements'], answer: 1, explain: 'Isotopes have the same number of protons (Z) but different numbers of neutrons, hence different mass numbers.' },
    { q: 'Neon is unreactive because…', options: ['it has one electron', 'its outer shell is full', 'it has no neutrons', 'it is a metal'], answer: 1, explain: 'Neon’s outer shell holds 8 electrons — complete — so it has no tendency to gain, lose or share electrons.' },
  ],

  mount(ctx) {
    const st = { z: 11, dn: 0, charge: 0, spin: 0 };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 10, 300); const g = view.ctx;

    const c = ctx.panel('Element');
    const sz = ctx.slider(c, { key: 'z', label: 'Atomic number Z', min: 1, max: 20, step: 1, value: st.z, onChange: (v) => { st.z = Math.round(v); st.dn = 0; st.charge = 0; sn.set(0, false); sc.set(0, false); update(); } });
    const grid = document.createElement('div'); grid.className = 'row'; grid.style.cssText = 'flex-wrap:wrap;gap:5px';
    ELEMENTS.forEach((e) => { const b = document.createElement('button'); b.className = 'btn btn-sm'; b.style.minWidth = '40px'; b.textContent = e.symbol; b.title = e.name; b.setAttribute('aria-label', `${e.name}, atomic number ${e.z}`); b.onclick = () => { st.z = e.z; st.dn = 0; st.charge = 0; sz.set(e.z, false); sn.set(0, false); sc.set(0, false); update(); }; grid.append(b); });
    c.append(grid);
    const v = ctx.panel('Isotope and ion');
    const sn = ctx.slider(v, { key: 'dn', label: 'Extra neutrons (isotope)', min: -2, max: 4, step: 1, value: 0, onChange: (x) => { st.dn = Math.round(x); update(); }, hint: 'Negative values remove neutrons from the most common isotope.' });
    const sc = ctx.slider(v, { key: 'charge', label: 'Charge of the ion', min: -3, max: 3, step: 1, value: 0, onChange: (x) => { st.charge = Math.round(x); update(); }, hint: '+1 means one electron removed; −1 means one added.' });
    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'name', label: 'Element', wide: true, hl: true }, { key: 'p', label: 'Protons', unit: '', digits: 0 }, { key: 'n', label: 'Neutrons', unit: '', digits: 0 }, { key: 'e', label: 'Electrons', unit: '', digits: 0 },
      { key: 'A', label: 'Mass number', unit: '', digits: 0 }, { key: 'conf', label: 'Configuration', unit: '' }, { key: 'val', label: 'Valence electrons', unit: '', digits: 0 }, { key: 'valency', label: 'Valency', unit: '', digits: 0 },
      { key: 'cat', label: 'Type', unit: '' }, { key: 'mass', label: 'Atomic mass', unit: 'u' },
    ]);
    const gv = ctx.graph('Valency of the first 20 elements', { xLabel: 'atomic number Z', yLabel: 'valency', series: [{ name: 'valency', color: '--series-1' }], x: [1, 20], y: [0, 4.5] });
    const gm = ctx.graph('Atomic mass against atomic number', { xLabel: 'atomic number Z', yLabel: 'atomic mass (u)', series: [{ name: 'atomic mass', color: '--series-2' }], x: [1, 20], includeZero: true });
    const table = ctx.table(['Z', 'Element', 'Configuration', 'Valency']);
    gv.set(0, ELEMENTS.map((e) => [e.z, valence(shellConfig(e.z)).valency])); gm.set(0, ELEMENTS.map((e) => [e.z, e.mass]));
    table.setRows(ELEMENTS.map((e) => [e.z, `${e.name} (${e.symbol})`, shellConfig(e.z).join(', '), valence(shellConfig(e.z)).valency]), 'Electronic configuration and valency of the first 20 elements.');

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const loop = createLoop({ dt: 1 / 60, step: (dt) => { st.spin += dt * 0.6; }, render: () => draw() });
    const info = () => { const base = atomInfo(st.z); const neutrons = Math.max(0, base.neutrons + st.dn); const ch = Math.min(st.charge, st.z); return atomInfo(st.z, { charge: ch, neutrons }); };
    function update() {
      const a = info(); const sub = (n) => String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]);
      show({ name: `${a.name}${a.charge ? ` ion (${a.charge > 0 ? '+' : '−'}${Math.abs(a.charge)})` : ''}, mass number ${a.massNumber}`, p: a.protons, n: a.neutrons, e: a.electrons, A: a.massNumber, conf: a.config.join(', ') || '—', val: a.valenceElectrons, valency: a.valency, cat: a.category, mass: a.mass });
      gv.setMarker(st.z, a.valency); gm.setMarker(st.z, a.mass);
      draw();
      const isotope = a.neutrons !== atomInfo(st.z).neutrons;
      ctx.observe([`${a.name} has atomic number ${a.z}: ${a.protons} protons${a.charge ? `, so a neutral atom would have ${a.protons} electrons` : ' and the same number of electrons'}.`,
        `Electronic configuration${a.charge ? ' of this ion' : ''}: ${a.config.join(', ') || 'none'}. The neutral atom has ${a.valenceElectrons} valence electron${a.valenceElectrons === 1 ? '' : 's'}, so its valency is ${a.valency}${a.stable ? ' — a full outer shell, so it is a very stable noble gas' : ''}.`,
        a.charge ? `With charge ${a.charge > 0 ? '+' : '−'}${Math.abs(a.charge)} it has ${a.electrons} electrons${[2, 10, 18].includes(a.electrons) ? ', the same arrangement as a noble gas — a stable ion' : ''}.` : isotope ? `Changing the number of neutrons gives an isotope: same element, mass number ${a.massNumber} instead of ${atomInfo(st.z).massNumber}.` : 'Try adding neutrons (isotope) or changing the charge (ion).']);
      ctx.calc(`<div class="stack" style="gap:10px"><div><span class="formula">protons = Z = <span class="hl">${a.protons}</span></span></div>
        <div><span class="formula">mass number A = protons + neutrons = ${a.protons} + ${a.neutrons} = <span class="hl">${a.massNumber}</span></span></div>
        <div><span class="formula">electrons = Z − charge = ${a.protons} − (${a.charge}) = <span class="hl">${a.electrons}</span></span></div>
        <div><span class="formula">valency = ${a.valenceElectrons <= 4 ? `valence electrons = ${a.valenceElectrons}` : `8 − ${a.valenceElectrons}`}${a.stable ? ' (full shell → 0)' : ''} = <span class="hl">${a.valency}</span></span></div>
        <div><span class="formula">symbol: <sup>${a.massNumber}</sup><sub>${a.protons}</sub>${a.symbol}${a.charge ? `<sup>${Math.abs(a.charge) > 1 ? Math.abs(a.charge) : ''}${a.charge > 0 ? '+' : '−'}</sup>` : ''}</span></div></div>`);
    }
    function draw() {
      const a = info(), W = view.state.w, H = view.state.h, cx = W / 2, cy = H / 2, maxR = Math.min(W, H) * 0.46;
      g.clearRect(0, 0, W, H);
      const shells = Math.max(a.config.length, shellConfig(a.z).length), radii = Array.from({ length: shells }, (_, i) => 46 + ((maxR - 46) * (i + 1)) / Math.max(shells, 1) * 0.95);
      // nucleus
      const nr = Math.min(36, 10 + Math.sqrt(a.protons + a.neutrons) * 4.2);
      for (let i = 0; i < shells; i++) { g.strokeStyle = cssVar('--border-strong'); g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, radii[i] + (nr - 20) * 0.5, 0, Math.PI * 2); g.stroke(); g.fillStyle = cssVar('--text-3'); g.font = `10px ${cssVar('--font-sans')}`; g.textAlign = 'left'; g.fillText(SHELL[i], cx + radii[i] + (nr - 20) * 0.5 + 4, cy - 4); }
      const parts = [...Array(a.protons).fill('p'), ...Array(a.neutrons).fill('n')];
      let seed = 7; const rr = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      parts.sort(() => rr() - 0.5).forEach((t, i) => { const ang = i * 2.399963, rad = Math.sqrt((i + 0.5) / parts.length) * (nr - 3); g.fillStyle = t === 'p' ? '#ef4444' : '#9ca3af'; g.beginPath(); g.arc(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, Math.max(2.2, Math.min(5, nr / Math.sqrt(parts.length + 4))), 0, Math.PI * 2); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 0.6; g.stroke(); });
      a.config.forEach((n, i) => { const R = radii[i] + (nr - 20) * 0.5, sp = reduce ? 0 : st.spin * (1 - i * 0.18); for (let k = 0; k < n; k++) { const ang = (k / n) * Math.PI * 2 + sp + i; g.fillStyle = cssVar('--series-1'); g.beginPath(); g.arc(cx + Math.cos(ang) * R, cy + Math.sin(ang) * R, 5.5, 0, Math.PI * 2); g.fill(); g.strokeStyle = cssVar('--bg'); g.lineWidth = 1.5; g.stroke(); } });
      g.fillStyle = cssVar('--text'); g.font = `700 18px ${cssVar('--font-sans')}`; g.textAlign = 'left'; g.fillText(`${a.symbol}${a.charge ? (Math.abs(a.charge) > 1 ? Math.abs(a.charge) : '') + (a.charge > 0 ? '⁺' : '⁻') : ''}`, 14, 28);
      g.font = `600 11px ${cssVar('--font-sans')}`; g.fillStyle = cssVar('--text-2'); g.fillText(`${a.protons}p  ${a.neutrons}n  ${a.electrons}e`, 14, 46);
      g.fillStyle = '#ef4444'; g.fillText('● proton', W - 150, 20); g.fillStyle = '#9ca3af'; g.fillText('● neutron', W - 150, 36); g.fillStyle = cssVar('--series-1'); g.fillText('● electron', W - 150, 52);
    }
    canvas.setAttribute('aria-label', 'Bohr model of the chosen atom showing its nucleus and electron shells.');
    const onResize = () => { view.fit(); update(); };
    window.addEventListener('resize', onResize);
    update(); if (!reduce) loop.play();
    return {
      snapshot: () => { const a = info(); return { inputs: { element: `${a.name} (Z=${a.z})`, 'extra neutrons': st.dn, charge: st.charge }, outputs: { protons: a.protons, neutrons: a.neutrons, electrons: a.electrons, 'mass number': a.massNumber, configuration: a.config.join(','), valency: a.valency } }; },
      destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); },
    };
  },
};
