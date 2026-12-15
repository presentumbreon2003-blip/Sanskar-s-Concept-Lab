// Logic Gates — how computers decide with 1s and 0s.
import { setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { CIRCUITS, truthTable } from './eng-math.js';

export default {
  title: 'Logic Gates and a Half Adder',
  level: 10,
  intro: 'Every computer is built from tiny switches called logic gates. Turn the inputs A and B on and off and see what each gate outputs. Check the truth table, and then see how an XOR gate and an AND gate together can add two bits.',
  objectives: [
    'Describe the behaviour of <strong>AND, OR, NOT, NAND, NOR and XOR</strong> gates.',
    'Read and complete a <strong>truth table</strong>.',
    'Explain how a <strong>half adder</strong> adds two binary digits.',
    'Understand why <strong>NAND</strong> is called a universal gate.',
  ],
  theory: `<p>A logic gate takes one or two <strong>binary</strong> inputs (0 = off/low voltage, 1 = on/high voltage) and gives one output according to a fixed rule. A <strong>truth table</strong> lists the output for every possible input combination.</p>
    <p><strong>AND</strong>: 1 only if both inputs are 1. <strong>OR</strong>: 1 if either input is 1. <strong>NOT</strong>: the opposite of the input. <strong>NAND</strong> and <strong>NOR</strong> are AND and OR followed by NOT. <strong>XOR</strong>: 1 when the inputs are different.</p>
    <p>A <strong>half adder</strong> adds two bits. The sum bit is A XOR B and the carry bit is A AND B. For example, 1 + 1 = 10 in binary: the sum is 0 and the carry is 1. Chaining adders gives a circuit that adds whole numbers. Any logic function can be made from NAND gates alone, which is why chips often use only NAND.</p>`,
  formulas: [],
  variables: { independent: ['Input A (0 or 1)', 'Input B (0 or 1)', 'Choice of gate'], dependent: ['Output Q (and Sum and Carry for the adder)'], controlled: ['Ideal gates with no delay'] },
  stageNote: 'Wires are drawn green (logic 1) or grey (logic 0). The gate box shows its type, and the lamp lights when the output is 1. The truth table in the Results section lists every input combination.',
  observationPrompt: 'For each gate, find the one input combination that makes the output different from the others. Which gate gives 1 only when the inputs differ?',
  explanation: `<p>Gates are the building blocks: in a real chip each gate is a few transistors that either let current pass or block it. The outputs of one gate feed the inputs of others to build memory, arithmetic and everything a processor does.</p>
    <p>The half adder shows addition at the lowest level: when both bits are 1 the sum cannot fit in one bit, so the carry bit becomes 1. The 'half' means it cannot accept a carry from a previous column; two half adders and an OR gate make a full adder.</p>`,
  applications: [
    ['Processors and memory', 'Billions of gates make up the processor, the memory and every digital chip in a phone.'],
    ['Alarms and controls', 'An alarm sounds when the door is open AND the system is armed: a simple AND gate.'],
    ['Calculators', 'Adders built from XOR and AND gates do the arithmetic.'],
  ],
  quiz: [
    { q: 'For which inputs does an AND gate output 1?', options: ['Either input is 1', 'Both inputs are 1', 'Both inputs are 0', 'The inputs are different'], answer: 1, explain: 'AND needs both inputs to be 1.' },
    { q: 'A XOR B = 1 when…', options: ['A and B are the same', 'A and B are different', 'both are 1', 'both are 0'], answer: 1, explain: 'XOR is 1 when exactly one of the inputs is 1.' },
    { q: 'In a half adder, what are the Sum and Carry for 1 + 1?', options: ['Sum 1, Carry 1', 'Sum 0, Carry 1', 'Sum 1, Carry 0', 'Sum 0, Carry 0'], answer: 1, explain: '1 + 1 = 10 in binary: sum 0 and carry 1.' },
    { q: 'A NAND gate gives 0 only when…', options: ['both inputs are 0', 'both inputs are 1', 'either input is 1', 'the inputs differ'], answer: 1, explain: 'NAND is AND followed by NOT, so it gives 0 only when both inputs are 1.' },
  ],

  mount(ctx) {
    const st = { gate: 'AND', A: 0, B: 0, hist: [] };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 8, 240); const g2 = view.ctx;
    const c = ctx.panel('Gate and inputs');
    ctx.segmented(c, { label: 'Circuit', options: Object.keys(CIRCUITS).map((k) => [k, k === 'HALF' ? 'Half adder' : k]), value: st.gate, onChange: (k) => { st.gate = k; st.hist = []; update(); } });
    ctx.toggle(c, { label: 'Input A is 1', value: false, onChange: (v) => { st.A = v ? 1 : 0; update(true); } });
    const tb = ctx.toggle(c, { label: 'Input B is 1', value: false, onChange: (v) => { st.B = v ? 1 : 0; update(true); } });
    const show = ctx.readouts(ctx.panel('Live outputs'), [{ key: 'A', label: 'Input A', unit: '', digits: 0 }, { key: 'B', label: 'Input B', unit: '', digits: 0 }, { key: 'Q', label: 'Output Q', unit: '', digits: 0, hl: true }, { key: 'S', label: 'Carry (adder only)', unit: '', digits: 0 }]);
    const gt = ctx.graph('Timing diagram: inputs and output over time', { xLabel: 'change number', yLabel: 'level (0 or 1)', series: [{ name: 'A', color: '--series-1' }, { name: 'B', color: '--series-2' }, { name: 'Q / Sum', color: '--series-3' }], x: [0, 10], y: [-0.2, 1.4] });
    const table = ctx.table(['A', 'B', 'Output']);
    const out = () => (st.gate === 'NOT' ? CIRCUITS.NOT.f(st.A) : CIRCUITS[st.gate].f(st.A, st.B));

    function update(changed) {
      const o = out(), key = Object.keys(o), q = o[key[0]];
      show({ A: st.A, B: st.gate === 'NOT' ? '–' : st.B, Q: q, S: key[1] ? o[key[1]] : '–' });
      if (changed || !st.hist.length) { st.hist.push([st.A, st.gate === 'NOT' ? 0 : st.B, q]); if (st.hist.length > 11) st.hist.shift(); }
      const steps = (i) => st.hist.flatMap((h, k) => (k === 0 ? [[0, h[i]]] : [[k, st.hist[k - 1][i]], [k, h[i]]])); const last = st.hist.length - 1;
      [0, 1, 2].forEach((i) => gt.set(i, [...steps(i), [last + 1, st.hist[last][i]]].map(([x, y]) => [x, y + i * 0.0001])));
      const rows = truthTable(st.gate);
      table.setRows(rows.map((r) => [r.a, st.gate === 'NOT' ? '–' : r.b, key.length === 1 ? r.out[key[0]] : key.map((k) => `${k} = ${r.out[k]}`).join(', ')]), `${CIRCUITS[st.gate].name}: ${CIRCUITS[st.gate].note}`);
      ctx.observe([`${CIRCUITS[st.gate].name}: ${CIRCUITS[st.gate].note}`, st.gate === 'NOT' ? `A = ${st.A}, so Q = ${q}.` : `A = ${st.A} and B = ${st.B} gives ${key.map((k) => `${k} = ${o[k]}`).join(' and ')}.`, st.gate === 'HALF' ? `In binary ${st.A} + ${st.B} = ${o.Carry}${o.Sum} (carry ${o.Carry}, sum ${o.Sum}).` : 'Click the switches to try all four input combinations.']);
      ctx.calc(`<div class="stack" style="gap:8px"><div class="muted small">${CIRCUITS[st.gate].note}</div><div><span class="formula">${st.gate === 'HALF' ? `Sum = A XOR B = ${st.A} XOR ${st.B} = ${o.Sum}` : `Q = ${st.gate}(${st.gate === 'NOT' ? st.A : st.A + ', ' + st.B}) = <span class="hl">${q}</span>`}</span></div>${st.gate === 'HALF' ? `<div><span class="formula">Carry = A AND B = ${st.A} AND ${st.B} = ${o.Carry}</span></div>` : ''}</div>`);
      draw(o);
    }
    function wire(x1, y1, x2, y2, on) { g2.strokeStyle = on ? '#34d399' : cssVar('--text-3'); g2.lineWidth = on ? 4 : 3; g2.beginPath(); g2.moveTo(x1, y1); g2.lineTo(x2, y2); g2.stroke(); }
    function box(x, y, w, h, label, on) { g2.fillStyle = cssVar('--surface-2'); g2.strokeStyle = cssVar('--border-strong'); g2.lineWidth = 2; g2.beginPath(); g2.roundRect(x, y, w, h, 8); g2.fill(); g2.stroke(); g2.fillStyle = cssVar('--text'); g2.font = `700 14px ${cssVar('--font-mono')}`; g2.textAlign = 'center'; g2.fillText(label, x + w / 2, y + h / 2 + 5); }
    function bulb(x, y, on, label) { g2.fillStyle = on ? '#fbbf24' : cssVar('--surface-2'); g2.strokeStyle = on ? '#f59e0b' : cssVar('--border-strong'); g2.lineWidth = 2; g2.beginPath(); g2.arc(x, y, 15, 0, 6.283); g2.fill(); g2.stroke(); g2.fillStyle = cssVar('--text'); g2.font = `700 11px ${cssVar('--font-sans')}`; g2.textAlign = 'center'; g2.fillText(`${label} = ${on ? 1 : 0}`, x, y + 32); }
    function draw(o) {
      const W = view.state.w, H = view.state.h; g2.clearRect(0, 0, W, H); const cy = H / 2, bx = W / 2 - 55, notGate = st.gate === 'NOT', half = st.gate === 'HALF', keys = Object.keys(o);
      g2.fillStyle = cssVar('--text'); g2.font = `700 12px ${cssVar('--font-sans')}`; g2.textAlign = 'right';
      if (half) {
        const yA = cy - 88, yB = cy + 88, xa = bx - 24, xb = bx - 10;
        wire(50, yA, xa, yA, st.A); wire(xa, yA, xa, cy + 22, st.A); wire(xa, cy - 58, bx, cy - 58, st.A); wire(xa, cy + 22, bx, cy + 22, st.A);
        wire(50, yB, xb, yB, st.B); wire(xb, yB, xb, cy - 22, st.B); wire(xb, cy + 58, bx, cy + 58, st.B); wire(xb, cy - 22, bx, cy - 22, st.B);
        g2.fillText(`A = ${st.A}`, 46, yA + 4); g2.fillText(`B = ${st.B}`, 46, yB + 4);
      } else {
        const yA = notGate ? cy : cy - 22, yB = cy + 22;
        wire(50, yA, bx, yA, st.A); g2.fillText(`A = ${st.A}`, 46, yA + 4);
        if (!notGate) { wire(50, yB, bx, yB, st.B); g2.fillText(`B = ${st.B}`, 46, yB + 4); }
      }
      if (half) { box(bx, cy - 66, 110, 52, 'XOR', o.Sum); box(bx, cy + 14, 110, 52, 'AND', o.Carry); wire(bx + 110, cy - 40, W - 120, cy - 40, o.Sum); wire(bx + 110, cy + 40, W - 120, cy + 40, o.Carry); bulb(W - 100, cy - 40, o.Sum, 'Sum'); bulb(W - 100, cy + 40, o.Carry, 'Carry'); }
      else { box(bx, cy - 40, 110, 80, st.gate, o.Q); wire(bx + 110, cy, W - 120, cy, o.Q); bulb(W - 100, cy, o.Q, 'Q'); }
    }
    canvas.setAttribute('aria-label', 'A logic gate with two switches on the left and a lamp on the right.');
    const onResize = () => { view.fit(); update(); }; window.addEventListener('resize', onResize);
    update();
    return { snapshot: () => { const o = out(); return { inputs: { gate: st.gate, A: st.A, B: st.B }, outputs: o }; }, destroy: () => window.removeEventListener('resize', onResize) };
  },
};
