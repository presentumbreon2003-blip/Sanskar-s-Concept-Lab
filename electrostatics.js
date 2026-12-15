// Electric Charge and Fields — Coulomb's law, field lines, and a "release" test of attraction and repulsion.
import { createLoop, setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { coulomb, fieldAt } from './physics-math.js';

const XW = 1.25;
export default {
  title: 'Electric Charge and Fields',
  level: 10,
  intro: 'Place two point charges and see how they push or pull each other. Coulomb’s law is calculated for the force, the electric field lines are traced from the real field of both charges, and you can release the charges to watch them accelerate apart or together.',
  objectives: [
    'State that <strong>like charges repel and unlike charges attract</strong>.',
    'Use <strong>Coulomb’s law F = kq₁q₂/r²</strong> and show that the force follows an <strong>inverse-square law</strong>.',
    'Describe <strong>electric field lines</strong>: they start on positive charges, end on negative charges and never cross; they are closer together where the field is stronger.',
    'Explain that the force on a charge is <strong>F = qE</strong>.',
  ],
  theory: `<p>Electric charge comes in two kinds, positive and negative. <strong>Like charges repel; unlike charges attract.</strong> For two small charged objects a distance r apart, the size of the force is given by <strong>Coulomb’s law: F = k·q₁·q₂ / r²</strong>, where k = 8.99×10⁹ N·m²/C². Doubling the distance reduces the force to one quarter.</p>
    <p>A charge creates an <strong>electric field</strong> around it. The field E at a point is the force per unit positive charge placed there (E = F/q), and its direction is the direction a positive test charge would be pushed. Field lines show the direction of E; they leave positive charges, enter negative charges, and are closest together where the field is strongest.</p>
    <p>The charges here are in microcoulombs (1 µC = 10⁻⁶ C), which are large for a classroom electrostatics experiment but make the forces easy to see. The charges move only along the line joining them in this simulation.</p>`,
  formulas: ['f-coulomb'],
  variables: { independent: ['Charge q₁', 'Charge q₂', 'Separation r', 'Mass of each charge (for the release)'], dependent: ['Force between the charges', 'Electric field at the midpoint', 'Motion after release'], controlled: ['Point charges in a vacuum', 'Motion along the line of centres only'] },
  stageNote: 'Field lines are drawn by following the real field of both charges. Arrows on the charges show the force on each (length grows with the force). Use Play to release the charges.',
  observationPrompt: 'Make both charges positive and double their separation. How does the force change? Now make one charge negative and press Play. What happens?',
  explanation: `<p>Because F ∝ 1/r², doubling the separation cuts the force to a quarter and tripling it cuts the force to a ninth. Because F ∝ q₁q₂, doubling one charge doubles the force. The force on each charge is equal and opposite — Newton’s third law again.</p>
    <p>The field lines around two like charges bend away from each other, with a point exactly between equal charges where the field is zero. Between unlike charges the lines run from the positive charge to the negative charge, and the field between them is strong. After release, like charges speed up as they move apart (electric potential energy becomes kinetic energy); unlike charges accelerate towards each other until they touch.</p>`,
  applications: [
    ['Photocopiers and laser printers', 'Charged drums attract toner powder in exactly the pattern of the image.'],
    ['Lightning conductors and dust filters', 'Electric fields and charges guide sparks and remove charged dust from smoke.'],
    ['Atoms and chemistry', 'The attraction between the nucleus and electrons, and between ions, is an electric force.'],
  ],
  quiz: [
    { q: 'Two charges repel each other. They must be…', options: ['both positive or both negative', 'one positive, one negative', 'neutral', 'only both positive'], answer: 0, explain: 'Like charges (both + or both −) repel.' },
    { q: 'The distance between two charges is tripled. The force becomes…', options: ['1/3', '1/6', '1/9', '9 times'], answer: 2, explain: 'F ∝ 1/r², so tripling r gives 1/9 of the force.' },
    { q: 'Electric field lines point…', options: ['from negative to positive', 'from positive to negative', 'in circles', 'randomly'], answer: 1, explain: 'By convention they show the force on a positive test charge: away from + and towards −.' },
    { q: 'Charge q₁ is doubled and q₂ is halved at the same distance. The force…', options: ['doubles', 'halves', 'stays the same', 'quadruples'], answer: 2, explain: 'F ∝ q₁q₂ and 2 × ½ = 1.' },
  ],

  mount(ctx) {
    const st = { q1: 4, q2: -4, d: 0.8, m: 0.1, x1: -0.4, x2: 0.4, v1: 0, v2: 0, t: 0, played: false };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 9, 270); const g = view.ctx;
    const c = ctx.panel('Charges');
    ctx.slider(c, { key: 'q1', label: 'Charge q₁ (left)', min: -10, max: 10, step: 0.5, value: st.q1, unit: 'µC', onChange: (v) => { st.q1 = v; fresh(); } });
    ctx.slider(c, { key: 'q2', label: 'Charge q₂ (right)', min: -10, max: 10, step: 0.5, value: st.q2, unit: 'µC', onChange: (v) => { st.q2 = v; fresh(); } });
    ctx.slider(c, { key: 'd', label: 'Separation r', min: 0.2, max: 1.6, step: 0.05, value: st.d, unit: 'm', onChange: (v) => { st.d = v; fresh(); } });
    ctx.slider(c, { key: 'm', label: 'Mass of each charge', min: 0.02, max: 0.5, step: 0.01, value: st.m, unit: 'kg', hint: 'Only used when you press Play.', onChange: (v) => { st.m = v; fresh(); } });
    const tr = ctx.transport({ onPlay: () => { if (st.played && (Math.abs(st.x2 - st.x1) <= 0.07 || Math.abs(st.x1) > XW || Math.abs(st.x2) > XW)) fresh(); st.played = true; loop.play(); }, onPause: () => loop.pause(), onReset: () => fresh(), showClock: false, extra: '' });
    const loop = createLoop({ dt: 1 / 240, onState: (p) => tr.setPlaying(p), step: (dt) => {
      const sep = st.x2 - st.x1, F = coulomb(st.q1 * 1e-6, st.q2 * 1e-6, Math.max(sep, 0.05)); st.v1 += (-F / st.m) * dt; st.v2 += (F / st.m) * dt; st.x1 += st.v1 * dt; st.x2 += st.v2 * dt; st.t += dt;
      if (st.x2 - st.x1 <= 0.07 || Math.abs(st.x1) > XW || Math.abs(st.x2) > XW) return false;
    }, render: () => update(true) });
    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'F', label: 'Force on each charge', unit: 'N', digits: 3, hl: true }, { key: 'nat', label: 'The charges', unit: '', hl: true, wide: true },
      { key: 'r', label: 'Separation', unit: 'm', digits: 3 }, { key: 'Em', label: 'Field at the midpoint', unit: 'N/C', digits: 0 }, { key: 'U', label: 'Potential energy', unit: 'J', digits: 3 }, { key: 'v', label: 'Speed of each charge', unit: 'm/s', digits: 2 },
    ]);
    const gf = ctx.graph('Force against separation (inverse-square law)', { xLabel: 'separation r (m)', yLabel: 'force |F| (N)', series: [{ name: '|F| = k|q₁q₂|/r²', color: '--series-1' }], x: [0.1, 1.6], includeZero: true });
    const gq = ctx.graph('Force against q₁ (your q₂ and r)', { xLabel: 'q₁ (µC)', yLabel: 'force (N, + = repulsion)', series: [{ name: 'F', color: '--series-2' }], x: [-10, 10] });
    const table = ctx.table(['Separation', 'Force (N)', 'Compared with r']);

    const sep = () => st.x2 - st.x1;
    function fresh() { loop.pause(); Object.assign(st, { x1: -st.d / 2, x2: st.d / 2, v1: 0, v2: 0, t: 0, played: false }); update(); }
    function update() {
      const r = sep(), F = coulomb(st.q1 * 1e-6, st.q2 * 1e-6, r), ch = [{ q: st.q1 * 1e-6, x: st.x1, y: 0 }, { q: st.q2 * 1e-6, x: st.x2, y: 0 }], mid = fieldAt(ch, (st.x1 + st.x2) / 2, 0.0), prod = st.q1 * st.q2;
      show({ F: Math.abs(F), nat: prod === 0 ? 'No force (one charge is zero)' : prod > 0 ? 'Repel (like charges)' : 'Attract (unlike charges)', r, Em: mid.ex, U: coulomb(st.q1 * 1e-6, st.q2 * 1e-6, r) * r, v: Math.abs(st.v2) });
      const a = []; for (let x = 0.1; x <= 1.601; x += 0.05) a.push([x, Math.abs(coulomb(st.q1 * 1e-6, st.q2 * 1e-6, x))]); gf.set(0, a); gf.setMarker(Math.min(1.6, Math.max(0.1, r)), Math.abs(F));
      const b = []; for (let q = -10; q <= 10; q += 1) b.push([q, coulomb(q * 1e-6, st.q2 * 1e-6, r)]); gq.set(0, b); gq.setMarker(st.q1, F);
      const F0 = Math.abs(coulomb(st.q1 * 1e-6, st.q2 * 1e-6, st.d)); table.setRows([[st.d, F0, 'r'], [2 * st.d, F0 / 4, '2r → F ÷ 4'], [3 * st.d, F0 / 9, '3r → F ÷ 9'], [st.d / 2, F0 * 4, 'r/2 → F × 4']].map((q) => [`${fmt(q[0], 2)} m`, q[1], q[2]]), 'Computed from Coulomb’s law with your charges.');
      ctx.observe([prod === 0 ? 'One of the charges is zero, so there is no electric force.' : `The ${fmt(Math.abs(st.q1), 1)} µC and ${fmt(Math.abs(st.q2), 1)} µC charges ${prod > 0 ? 'repel' : 'attract'} with a force of ${fmt(Math.abs(F), 3)} N on each, at a separation of ${fmt(r, 2)} m.`,
        mid.mag < 1 && prod !== 0 ? 'The field is zero at the midpoint because the two charges are equal and have the same sign.' : `The field at the midpoint is ${fmt(Math.abs(mid.ex), 0)} N/C ${mid.ex > 0 ? 'pointing right' : mid.ex < 0 ? 'pointing left' : ''}.`,
        st.played ? `Since release: speed ${fmt(Math.abs(st.v2), 2)} m/s each ${Math.abs(st.v1 + st.v2) < 1e-6 || st.m ? '(equal and opposite momentum)' : ''}.` : 'Press Play to release the charges.']);
      ctx.calc(`<div class="stack" style="gap:10px"><div><span class="formula">F = k q₁ q₂ / r² = 8.99×10⁹ × (${fmt(st.q1, 1)}×10⁻⁶)(${fmt(st.q2, 1)}×10⁻⁶) / ${fmt(r, 3)}² = <span class="hl">${fmt(F, 4)} N</span></span></div><div><span class="formula">Acceleration of each = F/m = ${fmt(Math.abs(F), 4)} / ${fmt(st.m, 2)} = ${fmt(Math.abs(F) / st.m, 3)} m/s²</span></div></div>`);
      draw(F);
    }
    function trace(ch, x0, y0, dir, sc, W, H, cx, cy) {
      const pts = [[x0, y0]]; let x = x0, y = y0; for (let i = 0; i < 700; i++) { const e = fieldAt(ch, x, y); if (e.mag < 1e-6) break; x += (dir * e.ex / e.mag) * 0.02; y += (dir * e.ey / e.mag) * 0.02; pts.push([x, y]); const px = cx + x * sc, py = cy - y * sc; if (px < 0 || px > W || py < 0 || py > H) break; if (ch.some((c_) => Math.hypot(x - c_.x, y - c_.y) < 0.05 && (c_.q * dir < 0))) break; } return pts;
    }
    function draw(F) {
      const W = view.state.w, H = view.state.h, sc = W / (2 * XW), cx = W / 2, cy = H / 2; g.clearRect(0, 0, W, H);
      const ch = [{ q: st.q1 * 1e-6, x: st.x1, y: 0 }, { q: st.q2 * 1e-6, x: st.x2, y: 0 }], qmax = Math.max(Math.abs(st.q1), Math.abs(st.q2), 1e-9);
      g.strokeStyle = 'rgba(160,190,255,.75)'; g.lineWidth = 1.3;
      const sources = ch.filter((c_) => c_.q > 0), dir = sources.length ? 1 : -1, from = sources.length ? sources : ch.filter((c_) => c_.q < 0);
      from.forEach((c_) => { const n = Math.max(6, Math.round((16 * Math.abs(c_.q * 1e6)) / qmax)); for (let k = 0; k < n; k++) { const a = (k / n) * 6.283 + 0.2, pts = trace(ch, c_.x + 0.05 * Math.cos(a), c_.y + 0.05 * Math.sin(a), dir, sc, W, H, cx, cy); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(cx + x * sc, cy - y * sc) : g.moveTo(cx + x * sc, cy - y * sc))); g.stroke();
        const mi = Math.floor(pts.length * 0.35); if (mi > 1 && mi < pts.length - 1) { const [ax, ay] = pts[mi - 1], [bx, by] = pts[mi], ang = Math.atan2(-(by - ay), bx - ax) + (dir > 0 ? 0 : Math.PI), px = cx + bx * sc, py = cy - by * sc; g.fillStyle = 'rgba(160,190,255,.9)'; g.beginPath(); g.moveTo(px, py); g.lineTo(px - 8 * Math.cos(ang - 0.4), py - 8 * Math.sin(ang - 0.4)); g.lineTo(px - 8 * Math.cos(ang + 0.4), py - 8 * Math.sin(ang + 0.4)); g.fill(); } } });
      ch.forEach((c_, i) => { const x = cx + c_.x * sc, y = cy, r = 11 + Math.min(10, Math.abs(c_.q * 1e6)); g.fillStyle = c_.q > 0 ? '#ff6b6b' : c_.q < 0 ? '#60a5fa' : '#9ca3af'; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); g.fillStyle = '#fff'; g.font = `700 14px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText(c_.q > 0 ? '+' : c_.q < 0 ? '−' : '0', x, y + 5); g.fillStyle = cssVar('--text-2'); g.font = `10px ${cssVar('--font-mono')}`; g.fillText(`q${i + 1} = ${fmt(i ? st.q2 : st.q1, 1)} µC`, x, y + r + 14); });
      if (Math.abs(F) > 1e-9) { const len = Math.min(110, 18 + 26 * Math.log10(1 + Math.abs(F) / 0.005)), rep = F > 0; [[ch[0], rep ? -1 : 1], [ch[1], rep ? 1 : -1]].forEach(([c_, sg]) => { const x0 = cx + c_.x * sc, y0 = cy - 34, x1 = x0 + sg * len; g.strokeStyle = g.fillStyle = '#fbbf24'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); g.stroke(); g.beginPath(); g.moveTo(x1, y0); g.lineTo(x1 - sg * 9, y0 - 5); g.lineTo(x1 - sg * 9, y0 + 5); g.fill(); }); g.fillStyle = '#fbbf24'; g.font = `600 11px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText(`F = ${fmt(Math.abs(F), 3)} N`, cx, cy - 46 - 4); }
    }
    canvas.setAttribute('aria-label', 'Two point charges with electric field lines and force arrows.');
    const onResize = () => { view.fit(); draw(coulomb(st.q1 * 1e-6, st.q2 * 1e-6, sep())); }; window.addEventListener('resize', onResize);
    fresh();
    return { snapshot: () => ({ inputs: { 'q1 µC': st.q1, 'q2 µC': st.q2, 'r m': st.d }, outputs: { 'force N': coulomb(st.q1 * 1e-6, st.q2 * 1e-6, st.d), nature: st.q1 * st.q2 > 0 ? 'repulsion' : st.q1 * st.q2 < 0 ? 'attraction' : 'none' } }), destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); } };
  },
};
