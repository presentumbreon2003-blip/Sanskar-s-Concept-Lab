// Osmosis — an animal cell or a plant cell in solutions of different concentration.
import { setupCanvas, createLoop } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { osmosisEquilibrium, osmosisVolume, tonicity, LYSIS_VOLUME, WALL_LIMIT } from './bio-math.js';

const TMAX = 120, TAU = 20;
const status = (kind, v, burst) => (kind === 'animal' ? (burst ? 'burst (lysed)' : v < 0.8 ? 'shrunken (crenated)' : v > 1.1 ? 'swollen' : 'normal') : v >= 1.08 ? 'turgid (firm)' : v < 0.85 ? 'plasmolysed (flaccid)' : 'normal');

export default {
  title: 'Osmosis in Animal and Plant Cells',
  intro: 'Put a red blood cell or a plant cell into water or salt solutions of different strengths. Water moves through the cell membrane towards the more concentrated side. Watch the cell swell, shrink, burst or become firm, and see why a plant cell and an animal cell behave differently.',
  objectives: [
    'Define <strong>osmosis</strong> and use the words <strong>hypotonic, isotonic and hypertonic</strong>.',
    'Predict the direction of <strong>net water movement</strong> from the two concentrations.',
    'Explain why an animal cell can <strong>burst</strong> in pure water but a plant cell becomes <strong>turgid</strong>.',
    'Describe <strong>plasmolysis</strong> and explain why wilted plants recover when watered.',
  ],
  theory: `<p><strong>Osmosis</strong> is the net movement of water through a partially permeable membrane from a region of lower solute concentration to a region of higher solute concentration. The membrane lets water through but not the dissolved solute.</p>
    <p>A solution <strong>more dilute</strong> than the cell is <strong>hypotonic</strong> (water enters), <strong>more concentrated</strong> is <strong>hypertonic</strong> (water leaves) and the <strong>same</strong> concentration is <strong>isotonic</strong> (no net movement).</p>
    <p>An animal cell has only a thin membrane, so too much water makes it burst (lysis) and too little makes it shrivel (crenation). A plant cell has a strong cell wall: in a dilute solution it becomes <strong>turgid</strong> (firm) and the wall stops it bursting; in a strong solution the cell membrane pulls away from the wall (<strong>plasmolysis</strong>).</p>
    <p>In this model the amount of solute in the cell is fixed, so the final relative volume is (inside concentration) ÷ (outside concentration), limited by the cell wall or by bursting. The approach to that volume is shown as a smooth curve with a time constant of 20 s.</p>`,
  formulas: ['f-osmosis-volume'],
  variables: {
    independent: ['Type of cell (animal or plant)', 'Concentration inside the cell', 'Concentration of the outside solution', 'Time'],
    dependent: ['Relative volume of the cell', 'Direction of net water movement', 'State of the cell'],
    controlled: ['Temperature', 'Amount of solute inside the cell', 'Permeability of the membrane'],
  },
  stageNote: 'The cell sits in a beaker; the arrows show the net movement of water. Dots are solute particles (more dots = more concentrated). The relative volume is 1.00 at the start.',
  observationPrompt: 'Start with the defaults (0.9 inside, 0.6 outside) and press Play: the animal cell swells. Now set the outside to 0.30. What happens to the animal cell? Then choose the plant cell with the same settings. What is different?',
  explanation: `<p>Water moves towards the more concentrated side. With a hypotonic solution outside, water enters; the cell swells until the concentrations match or until something stops it: the wall for a plant cell, nothing for an animal cell, which bursts.</p>
    <p>With a hypertonic solution outside, water leaves. An animal cell shrinks (crenation); a plant cell shrinks inside its wall and the membrane pulls away from it (plasmolysis), which is why plants wilt when over-fertilised or short of water.</p>
    <p>The concentration inside the cell changes as water enters or leaves: when the cell swells, the solute inside is diluted. Equilibrium is reached when the inside and outside concentrations are equal.</p>`,
  applications: [
    ['Preserving food', 'Salt and sugar draw water out of bacteria by osmosis, so salted fish and jam last longer.'],
    ['Drips and medical fluids', 'Saline drips are made isotonic (0.9% salt) so blood cells do not swell or shrink.'],
    ['Watering and wilting', 'Roots take in water by osmosis; plants wilt when the soil is too salty or dry and recover when watered.'],
  ],
  quiz: [
    { q: 'A red blood cell is placed in pure water. It will…', options: ['shrink', 'stay the same', 'swell and may burst', 'make more salt'], answer: 2, explain: 'Water enters by osmosis. With no cell wall, the animal cell can burst.' },
    { q: 'A solution with a higher solute concentration than the cell is called…', options: ['hypotonic', 'isotonic', 'hypertonic', 'neutral'], answer: 2, explain: 'Hyper means more: more concentrated than the cell, so water leaves the cell.' },
    { q: 'Why does a plant cell not burst in pure water?', options: ['It has no membrane', 'Its cell wall resists the swelling', 'It stores salt', 'Water cannot enter it'], answer: 1, explain: 'The rigid cell wall pushes back, making the cell turgid instead of bursting.' },
    { q: 'Osmosis is the movement of…', options: ['solute from high to low concentration', 'water through a partially permeable membrane', 'oxygen into the blood', 'ions using energy'], answer: 1, explain: 'Osmosis is the net movement of water molecules through a partially permeable membrane.' },
  ],

  mount(ctx) {
    const st = { kind: 'animal', Cin: 0.9, Cout: 0.6, t: 0 };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 10, 300); const g = view.ctx;
    let seed = 3; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const out = Array.from({ length: 90 }, () => ({ x: rnd(), y: rnd() })), inn = Array.from({ length: 60 }, () => ({ a: rnd() * 6.28, d: Math.sqrt(rnd()) }));

    const c = ctx.panel('Cell and solutions');
    ctx.segmented(c, { label: 'Type of cell', options: [['animal', 'Animal (red blood cell)'], ['plant', 'Plant cell']], value: 'animal', onChange: (k) => { st.kind = k; restart(); } });
    ctx.slider(c, { key: 'Cin', label: 'Concentration inside the cell', min: 0.3, max: 2, step: 0.05, value: st.Cin, unit: 'g/100 mL', onChange: (v) => { st.Cin = v; restart(); } });
    ctx.slider(c, { key: 'Cout', label: 'Concentration outside (solution)', min: 0.05, max: 2, step: 0.05, value: st.Cout, unit: 'g/100 mL', hint: '0.9 g/100 mL salt solution is isotonic to a red blood cell.', onChange: (v) => { st.Cout = v; restart(); } });
    const tm = ctx.panel('Time');
    const tSlider = ctx.slider(tm, { key: 't', label: 'Time', min: 0, max: TMAX, step: 1, value: 0, unit: 's', onChange: (v) => { st.t = v; loop.time = v; update(); } });
    const tr = ctx.transport({ onPlay: () => { if (st.t >= TMAX) { st.t = 0; loop.time = 0; } loop.play(); }, onPause: () => loop.pause(), onReset: () => restart(), showClock: false, extra: '<span class="small muted">Press Play to watch water move</span>' });
    const loop = createLoop({ dt: 1 / 60, onState: (p) => tr.setPlaying(p), step: (dt) => { st.t = Math.min(TMAX, st.t + dt * 2); tSlider.set(st.t, false); if (st.t >= TMAX) return false; }, render: () => update(true) });
    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'ton', label: 'Solution outside is', unit: '', hl: true }, { key: 'flow', label: 'Net water movement', unit: '', hl: true, wide: true },
      { key: 'v', label: 'Relative volume now', unit: '', digits: 3 }, { key: 'veq', label: 'Equilibrium volume', unit: '', digits: 3 },
      { key: 'chg', label: 'Volume change', unit: '%', digits: 1 }, { key: 'cnow', label: 'Concentration inside now', unit: 'g/100 mL', digits: 2 }, { key: 'state', label: 'State of the cell', unit: '', wide: true },
    ]);
    const gEq = ctx.graph('Final volume against outside concentration', { xLabel: 'outside concentration (g/100 mL)', yLabel: 'final relative volume', series: [{ name: 'Animal cell (bursts above 1.6)', color: '--series-3' }, { name: 'Plant cell (wall limits at 1.12)', color: '--series-1' }], x: [0.05, 2], y: [0, 2.2] });
    const gT = ctx.graph('Cell volume over time', { xLabel: 'time (s)', yLabel: 'relative volume', series: [{ name: 'your cell', color: '--series-2' }], x: [0, TMAX], includeZero: true });
    const table = ctx.table(['Time (s)', 'Relative volume', 'Concentration inside (g/100 mL)']);

    function state(t = st.t) { const r = osmosisVolume(st.Cin, st.Cout, st.kind, t, TAU); return r; }
    function restart() { loop.pause(); st.t = 0; loop.time = 0; tSlider.set(0, false); update(); }
    function update(fromLoop) {
      const { v, burst } = state(), veq = osmosisEquilibrium(st.Cin, st.Cout, st.kind), ton = tonicity(st.Cin, st.Cout), cnow = st.Cin / v;
      show({ ton, flow: ton === 'isotonic' ? 'No net movement of water' : ton === 'hypotonic' ? 'Water moves INTO the cell' : 'Water moves OUT of the cell', v, veq, chg: 100 * (v - 1), cnow, state: status(st.kind, v, burst) });
      if (!fromLoop || !loop.running || Math.round(st.t * 60) % 6 === 0) {
        const a = [], p = []; for (let x = 0.05; x <= 2.001; x += 0.05) { a.push([x, Math.min(2.2, osmosisEquilibrium(st.Cin, x, 'animal'))]); p.push([x, osmosisEquilibrium(st.Cin, x, 'plant')]); }
        gEq.set(0, a); gEq.set(1, p); gEq.setMarker(st.Cout, Math.min(2.2, veq));
        const tt = []; for (let x = 0; x <= TMAX; x += 2) { const r = osmosisVolume(st.Cin, st.Cout, st.kind, x, TAU); tt.push([x, r.v]); if (r.burst) break; } gT.set(0, tt); gT.setMarker(st.t, v);
        table.setRows([0, 10, 20, 40, 60, 120].map((x) => { const r = osmosisVolume(st.Cin, st.Cout, st.kind, x, TAU); return [x, r.v, st.Cin / r.v]; }), burst ? 'The animal cell has burst — values after bursting are not meaningful.' : 'Relative volume 1 = starting volume.');
        ctx.observe([`The solution outside (${fmt(st.Cout, 2)}) is ${ton} to the cell inside (${fmt(st.Cin, 2)}): ${ton === 'isotonic' ? 'no net movement of water' : ton === 'hypotonic' ? 'water moves into the cell' : 'water moves out of the cell'}.`,
          `After ${fmt(st.t, 0)} s the ${st.kind} cell has a relative volume of ${fmt(v, 3)} (${fmt(100 * (v - 1), 1)}% change) and is ${status(st.kind, v, burst)}.`,
          st.kind === 'plant' && veq >= WALL_LIMIT - 1e-9 ? 'The cell wall has stopped further swelling: the cell is firm, not burst.' : st.kind === 'animal' && burst ? `The cell reached ${LYSIS_VOLUME}× its volume and burst, because an animal cell has no wall.` : 'The cell is moving towards its equilibrium volume.']);
        ctx.calc(`<div class="stack" style="gap:10px"><div><span class="formula">Equilibrium volume = C<sub>in</sub> / C<sub>out</sub> = ${fmt(st.Cin, 2)} / ${fmt(st.Cout, 2)} = ${fmt(st.Cin / st.Cout, 3)}${st.kind === 'plant' && st.Cin / st.Cout > WALL_LIMIT ? ` → limited by the wall to ${WALL_LIMIT}` : ''}</span></div>
          <div><span class="formula">Volume now = V<sub>eq</sub> + (1 − V<sub>eq</sub>) e^(−t/20) = <span class="hl">${fmt(v, 3)}</span></span></div><div><span class="formula">Concentration inside now = C<sub>in</sub> / V = <span class="hl">${fmt(cnow, 2)} g/100 mL</span></span></div></div>`);
      }
      draw(v, burst, veq);
    }
    function draw(v, burst, veq) {
      const W = view.state.w, H = view.state.h; g.clearRect(0, 0, W, H);
      const bx = 14, by = 14, bw = W - 28, bh = H - 28, sol = Math.min(1, st.Cout / 2);
      g.fillStyle = `rgba(80,150,255,${0.1 + 0.18 * (1 - sol)})`; g.fillRect(bx, by, bw, bh); g.strokeStyle = cssVar('--border-strong'); g.lineWidth = 2; g.strokeRect(bx, by, bw, bh);
      const nOut = Math.round(90 * Math.min(1, st.Cout / 2)); g.fillStyle = cssVar('--series-3'); out.slice(0, nOut).forEach((d) => { g.beginPath(); g.arc(bx + 8 + d.x * (bw - 16), by + 8 + d.y * (bh - 16), 3, 0, 6.28); g.fill(); });
      const cx = W / 2, cy = H / 2, base = Math.min(W, H) * 0.2;
      if (st.kind === 'animal') {
        if (burst) { g.strokeStyle = '#ff6b6b'; g.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28, r1 = base * 1.1, r2 = base * 1.5; g.beginPath(); g.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.lineTo(cx + Math.cos(a + 0.12) * r2, cy + Math.sin(a + 0.12) * r2); g.stroke(); } g.fillStyle = '#ff6b6b'; g.font = `700 16px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText('Burst!', cx, cy + 5); }
        else { const r = base * Math.sqrt(v); g.fillStyle = 'rgba(255,107,107,.35)'; g.strokeStyle = '#ff6b6b'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r, 0, 6.28); g.fill(); g.stroke(); drawInside(cx, cy, r, v); }
      } else {
        const wall = base * 1.9, inner = wall * 0.84, s0 = inner / Math.sqrt(WALL_LIMIT), s = s0 * Math.sqrt(v);
        g.strokeStyle = '#34d399'; g.lineWidth = 7; g.strokeRect(cx - wall / 2, cy - wall / 2, wall, wall);
        g.fillStyle = 'rgba(52,211,153,.28)'; g.strokeStyle = '#34d399'; g.lineWidth = 2; g.fillRect(cx - s / 2, cy - s / 2, s, s); g.strokeRect(cx - s / 2, cy - s / 2, s, s); drawInside(cx, cy, s / 2, v, true);
      }
      // water arrows
      const ton = tonicity(st.Cin, st.Cout), left = Math.min(1, Math.abs(1 - v / veq) * 3 + (burst ? 0 : 0)); if (ton !== 'isotonic' && !burst) { const into = ton === 'hypotonic', R = base * 1.55; g.strokeStyle = `rgba(120,200,255,${0.3 + 0.6 * Math.min(1, left + 0.15)})`; g.fillStyle = g.strokeStyle; g.lineWidth = 3; for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.28 + 0.78, x1 = cx + Math.cos(a) * (R + 34), y1 = cy + Math.sin(a) * (R + 34), x2 = cx + Math.cos(a) * R, y2 = cy + Math.sin(a) * R, [sx, sy, ex, ey] = into ? [x1, y1, x2, y2] : [x2, y2, x1, y1]; g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke(); const ang = Math.atan2(ey - sy, ex - sx); g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex - 9 * Math.cos(ang - 0.45), ey - 9 * Math.sin(ang - 0.45)); g.lineTo(ex - 9 * Math.cos(ang + 0.45), ey - 9 * Math.sin(ang + 0.45)); g.fill(); } }
      g.fillStyle = cssVar('--text-2'); g.font = `600 12px ${cssVar('--font-sans')}`; g.textAlign = 'left'; g.fillText(`Outside: ${fmt(st.Cout, 2)} g/100 mL`, bx + 8, by + bh - 10); g.textAlign = 'right'; g.fillText(`Volume ${fmt(v, 2)} × start`, bx + bw - 8, by + bh - 10);
    }
    function drawInside(cx, cy, r, v, square) { const n = Math.round(Math.min(60, 60 * (st.Cin / v) / 2)); g.fillStyle = cssVar('--series-3'); inn.slice(0, n).forEach((d) => { const x = square ? cx + Math.cos(d.a) * d.d * r * 0.9 : cx + Math.cos(d.a) * d.d * r * 0.85, y = cy + Math.sin(d.a * 1.7) * d.d * r * 0.85; g.beginPath(); g.arc(x, y, 2.5, 0, 6.28); g.fill(); }); }
    canvas.setAttribute('aria-label', 'A cell in a beaker of solution with arrows showing the net movement of water.');
    const onResize = () => { view.fit(); update(); };
    window.addEventListener('resize', onResize);
    update();
    return {
      snapshot: () => { const { v, burst } = state(); return { inputs: { cell: st.kind, 'inside g/100mL': st.Cin, 'outside g/100mL': st.Cout, 'time (s)': st.t }, outputs: { tonicity: tonicity(st.Cin, st.Cout), 'relative volume': v, state: status(st.kind, v, burst) } }; },
      destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); },
    };
  },
};
