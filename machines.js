// Levers and Pulleys — simple machines that trade force for distance.
import { setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { g, leverClass, leverMA, leverEffort, leverTorques, pulleyEffort, ropePulled } from './eng-math.js';

export default {
  title: 'Levers and Pulleys',
  level: 9,
  intro: 'Simple machines let a small force lift a heavy load. Move the fulcrum, the load and the effort on a lever, or add rope strands to a pulley system, and see how the force you need and the distance you must move change.',
  objectives: [
    'Calculate the <strong>mechanical advantage</strong> of a lever and of a pulley system.',
    'Identify <strong>first, second and third class levers</strong>.',
    'Use the <strong>principle of moments</strong> to balance a lever.',
    'Explain why a machine that multiplies force must make you move further (<strong>work in = work out</strong>).',
  ],
  theory: `<p>A <strong>lever</strong> turns about a fulcrum. It balances when the clockwise and anticlockwise moments are equal: <strong>load × load arm = effort × effort arm</strong>. The mechanical advantage is MA = load ÷ effort = effort arm ÷ load arm.</p>
    <p>In a <strong>first class</strong> lever the fulcrum is between the load and the effort (a seesaw). In a <strong>second class</strong> lever the load is between the fulcrum and the effort (a wheelbarrow): MA is always above 1. In a <strong>third class</strong> lever the effort is between the fulcrum and the load (tweezers): MA is below 1, but the load moves further and faster.</p>
    <p>In a <strong>pulley system</strong> with n rope strands supporting the load, the effort is about mg/n (ideal). To raise the load by h you must pull n × h of rope. Friction makes the real effort bigger, and the efficiency is (useful work out) ÷ (work in). No machine gives more work out than the work put in.</p>`,
  formulas: ['f-lever', 'f-pulley', 'f-work'],
  variables: { independent: ['Fulcrum, load and effort positions', 'Load mass', 'Number of strands', 'Efficiency'], dependent: ['Effort needed', 'Mechanical advantage', 'Rope pulled', 'Work in and work out'], controlled: ['Gravity g = 9.81 m/s²', 'Rigid, weightless lever and rope'] },
  stageNote: 'Lever: the bar tilts to show who wins the moment contest. Pulley: the red rope is the one you pull; count the strands holding the load.',
  observationPrompt: 'In lever mode, move the effort away from the fulcrum. What happens to the force needed? In pulley mode, add strands. What happens to the length of rope you pull?',
  explanation: `<p>A longer effort arm gives a larger turning moment for the same force, so a smaller effort balances the load. The price is distance: the effort end moves through a bigger arc than the load end. The same trade happens in a pulley: n strands share the weight, so the effort is n times smaller, but you pull n times as much rope.</p>
    <p>Work in equals work out for an ideal machine. With friction the work in is larger, and the efficiency tells how much of it ends up lifting the load.</p>`,
  applications: [
    ['Crowbars and wheelbarrows', 'Long handles give a large mechanical advantage to move heavy things.'],
    ['Cranes and lifts', 'Pulley systems let a small motor lift a heavy load.'],
    ['Scissors and tweezers', 'These levers trade force for precision and speed.'],
  ],
  quiz: [
    { q: 'A lever has a load arm of 0.5 m and an effort arm of 2 m. Its mechanical advantage is…', options: ['0.25', '1', '4', '2.5'], answer: 2, explain: 'MA = effort arm ÷ load arm = 2 ÷ 0.5 = 4.' },
    { q: 'A wheelbarrow is…', options: ['a first class lever', 'a second class lever', 'a third class lever', 'not a lever'], answer: 1, explain: 'The load is between the wheel (fulcrum) and the handles (effort).' },
    { q: 'A pulley system with 4 strands lifts a 40 kg load. The ideal effort is about…', options: ['98 N', '196 N', '392 N', '1570 N'], answer: 0, explain: 'Weight = 40 × 9.81 = 392 N; effort = 392 ÷ 4 = 98 N.' },
    { q: 'To lift a load 1 m with a 5-strand pulley you pull…', options: ['0.2 m of rope', '1 m of rope', '5 m of rope', '25 m of rope'], answer: 2, explain: 'Rope pulled = n × distance lifted = 5 m.' },
  ],

  mount(ctx) {
    const st = { mode: 'lever', xf: 0, xl: -0.4, xe: 1.2, m: 20, pm: 40, F: 80, n: 4, eff: 0.85, lift: 1 };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 9, 280); const g2 = view.ctx;
    ctx.segmented(ctx.panel('Machine'), { label: 'Choose a machine', options: [['lever', 'Lever'], ['pulley', 'Pulley system']], value: st.mode, onChange: (k) => { st.mode = k; update(); } });
    const pl = ctx.panel('Lever'), pp = ctx.panel('Pulley system');
    ctx.slider(pl, { key: 'xf', label: 'Fulcrum position', min: -1, max: 1, step: 0.05, value: st.xf, unit: 'm', hint: 'The pivot', onChange: (v) => { st.xf = v; update(); } });
    ctx.slider(pl, { key: 'xl', label: 'Load position', min: -1.5, max: 1.5, step: 0.05, value: st.xl, unit: 'm', onChange: (v) => { st.xl = v; update(); } });
    ctx.slider(pl, { key: 'xe', label: 'Effort position', min: -1.5, max: 1.5, step: 0.05, value: st.xe, unit: 'm', onChange: (v) => { st.xe = v; update(); } });
    ctx.slider(pl, { key: 'm', label: 'Load mass', min: 1, max: 100, step: 1, value: st.m, unit: 'kg', onChange: (v) => { st.m = v; update(); } });
    ctx.slider(pl, { key: 'F', label: 'Effort force you apply', min: 0, max: 1000, step: 5, value: st.F, unit: 'N', onChange: (v) => { st.F = v; update(); } });
    ctx.slider(pp, { key: 'n', label: 'Strands supporting the load', min: 1, max: 6, step: 1, value: st.n, unit: '', digits: 0, onChange: (v) => { st.n = Math.round(v); update(); } });
    ctx.slider(pp, { key: 'pm', label: 'Mass of the load', min: 1, max: 200, step: 1, value: st.pm, unit: 'kg', onChange: (v) => { st.pm = v; update(); } });
    ctx.slider(pp, { key: 'eff', label: 'Efficiency', min: 0.4, max: 1, step: 0.01, value: st.eff, unit: '', hint: '1 = no friction', onChange: (v) => { st.eff = v; update(); } });
    ctx.slider(pp, { key: 'lift', label: 'Distance to lift the load', min: 0.2, max: 3, step: 0.1, value: st.lift, unit: 'm', onChange: (v) => { st.lift = v; update(); } });
    const rl = ctx.panel('Lever measurements'), rp = ctx.panel('Pulley measurements');
    const showL = ctx.readouts(rl, [{ key: 'cls', label: 'Lever class', unit: '', digits: 0, hl: true }, { key: 'ma', label: 'Mechanical advantage', unit: '', digits: 2, hl: true }, { key: 'bal', label: 'Effort to balance', unit: 'N', digits: 1 }, { key: 'load', label: 'Load moment', unit: 'N·m', digits: 1 }, { key: 'eff', label: 'Effort moment', unit: 'N·m', digits: 1 }, { key: 'res', label: 'Result', unit: '', wide: true }]);
    const showP = ctx.readouts(rp, [{ key: 'ideal', label: 'Ideal effort', unit: 'N', digits: 1, hl: true }, { key: 'real', label: 'Real effort', unit: 'N', digits: 1, hl: true }, { key: 'ma', label: 'Pulley MA (load ÷ effort)', unit: '', digits: 2 }, { key: 'rope', label: 'Rope pulled', unit: 'm', digits: 2 }, { key: 'wout', label: 'Work out (useful)', unit: 'J', digits: 0 }, { key: 'win', label: 'Work in', unit: 'J', digits: 0 }]);
    const grid = document.getElementById('graphs');
    const gl = ctx.graph('Lever: effort needed against effort arm', { xLabel: 'effort arm (m)', yLabel: 'effort (N)', series: [{ name: 'effort to balance', color: '--series-1' }], includeZero: true }); const cardL = grid.lastElementChild;
    const gp = ctx.graph('Pulley: effort against strands', { xLabel: 'strands n', yLabel: 'effort (N)', series: [{ name: 'real effort', color: '--series-2' }, { name: 'ideal effort', color: '--series-3', dash: [5, 4] }], includeZero: true }); const cardP = grid.lastElementChild;
    const table = ctx.table(['n', 'Ideal effort (N)', 'Rope for the lift (m)']);

    function update() {
      const lev = st.mode === 'lever'; pl.hidden = !lev; rl.hidden = !lev; pp.hidden = lev; rp.hidden = lev; cardL.hidden = !lev; cardP.hidden = lev;
      if (lev) {
        const d = Math.abs(st.xl - st.xf), e = Math.abs(st.xe - st.xf), ok = d > 0.04 && e > 0.04;
        if (!ok) { showL({ cls: '–', ma: '–', bal: '–', load: '–', eff: '–', res: 'Move the load and effort away from the fulcrum' }); ctx.observe(['The load or the effort is on the fulcrum, so it has no turning effect. Move them apart.']); ctx.calc('<span class="muted">Move the load and effort away from the fulcrum to calculate.</span>'); draw(); return; }
        const t = leverTorques(st.xf, st.xl, st.xe, st.m, st.F), bal = leverEffort(st.xf, st.xl, st.xe, st.m), ma = leverMA(st.xf, st.xl, st.xe), cls = leverClass(st.xf, st.xl, st.xe);
        showL({ cls: cls, ma, bal, load: t.load, eff: t.effort, res: Math.abs(t.net) < 0.02 * t.load ? 'Balanced' : t.net > 0 ? 'Effort wins: the load rises' : 'Load wins: the effort end rises' });
        gl.set(0, Array.from({ length: 25 }, (_, i) => { const x = 0.1 + i * 0.1; return [x, (st.m * g * d) / x]; })); gl.setMarker(e, bal);
        ctx.observe([`This is a class ${cls} lever (${cls === 1 ? 'fulcrum between load and effort' : cls === 2 ? 'load between fulcrum and effort' : 'effort between fulcrum and load'}) with a mechanical advantage of ${fmt(ma, 2)}.`, `To balance a ${st.m} kg load you need ${fmt(bal, 1)} N; you apply ${st.F} N, so ${Math.abs(t.net) < 0.02 * t.load ? 'the lever is balanced' : t.net > 0 ? 'the effort wins' : 'the load wins'}.`, ma < 1 ? 'MA is below 1: you need more force than the weight, but the load moves further than your hand.' : 'MA above 1: a smaller force than the weight is enough, but your hand moves further than the load.']);
        ctx.calc(`<div class="stack" style="gap:10px"><div><span class="formula">Load moment = m g × load arm = ${st.m} × 9.81 × ${fmt(d, 2)} = <span class="hl">${fmt(t.load, 1)} N·m</span></span></div><div><span class="formula">Effort to balance = ${fmt(t.load, 1)} ÷ ${fmt(e, 2)} = <span class="hl">${fmt(bal, 1)} N</span></span></div><div><span class="formula">MA = effort arm ÷ load arm = ${fmt(e, 2)} ÷ ${fmt(d, 2)} = ${fmt(ma, 2)}</span></div></div>`);
      } else {
        const ideal = pulleyEffort(st.pm, st.n, 1), real = pulleyEffort(st.pm, st.n, st.eff), rope = ropePulled(st.n, st.lift), wout = st.pm * g * st.lift, win = real * rope;
        showP({ ideal, real, ma: (st.pm * g) / real, rope, wout, win });
        gp.set(0, [1, 2, 3, 4, 5, 6].map((n) => [n, pulleyEffort(st.pm, n, st.eff)])); gp.set(1, [1, 2, 3, 4, 5, 6].map((n) => [n, pulleyEffort(st.pm, n, 1)])); gp.setMarker(st.n, real);
        table.setRows([1, 2, 3, 4, 5, 6].map((n) => [n, pulleyEffort(st.pm, n, 1), ropePulled(n, st.lift)]), `For a ${st.pm} kg load lifted ${fmt(st.lift, 1)} m.`);
        ctx.observe([`With ${st.n} strand${st.n > 1 ? 's' : ''} the ideal effort is ${fmt(ideal, 1)} N; with efficiency ${fmt(st.eff, 2)} you pull with ${fmt(real, 1)} N.`, `You must pull ${fmt(rope, 2)} m of rope to raise the load ${fmt(st.lift, 1)} m.`, `Work in is ${fmt(win, 0)} J but the useful work is ${fmt(wout, 0)} J; ${fmt(win - wout, 0)} J is lost as heat.`]);
        ctx.calc(`<div class="stack" style="gap:10px"><div><span class="formula">Ideal effort = m g ÷ n = ${st.pm} × 9.81 ÷ ${st.n} = <span class="hl">${fmt(ideal, 1)} N</span></span></div><div><span class="formula">Real effort = ideal ÷ efficiency = ${fmt(ideal, 1)} ÷ ${fmt(st.eff, 2)} = ${fmt(real, 1)} N</span></div><div><span class="formula">Rope pulled = n × h = ${st.n} × ${fmt(st.lift, 1)} = ${fmt(rope, 2)} m</span></div><div><span class="formula">Efficiency = work out ÷ work in = ${fmt(wout, 0)} ÷ ${fmt(win, 0)} = ${fmt(wout / win, 2)}</span></div></div>`);
      }
      draw();
    }
    function draw() {
      const W = view.state.w, H = view.state.h; g2.clearRect(0, 0, W, H); g2.font = `600 11px ${cssVar('--font-sans')}`; g2.textAlign = 'center';
      if (st.mode === 'lever') {
        const sc = (W - 80) / 3.2, X = (x) => W / 2 + x * sc, py = H * 0.62, ok = Math.abs(st.xl - st.xf) > 0.04 && Math.abs(st.xe - st.xf) > 0.04;
        const t = ok ? leverTorques(st.xf, st.xl, st.xe, st.m, st.F) : { net: 0, load: 1 }, cls = ok ? leverClass(st.xf, st.xl, st.xe) : 1;
        let ang = Math.max(-0.22, Math.min(0.22, (t.net / Math.max(1, t.load)) * 0.3)); // positive = effort side moves down for class 1
        const dirE = Math.sign(st.xe - st.xf) || 1; // effort side direction on screen
        const rot = ok ? (cls === 1 ? ang * dirE : -ang * dirE) : 0; // the effort end goes down (class 1) or up (2, 3) when it wins
        const P = (x) => [X(st.xf) + (x - st.xf) * sc * Math.cos(rot), py - (x - st.xf) * sc * Math.sin(rot) * -1];
        const lo = Math.min(st.xl, st.xe, st.xf) - 0.15, hi = Math.max(st.xl, st.xe, st.xf) + 0.15, [ax, ay] = P(lo), [bx, by] = P(hi);
        g2.strokeStyle = cssVar('--text-2'); g2.lineWidth = 7; g2.lineCap = 'round'; g2.beginPath(); g2.moveTo(ax, ay); g2.lineTo(bx, by); g2.stroke();
        g2.fillStyle = cssVar('--text-3'); g2.beginPath(); g2.moveTo(X(st.xf), py + 4); g2.lineTo(X(st.xf) - 18, py + 44); g2.lineTo(X(st.xf) + 18, py + 44); g2.fill(); g2.fillText('fulcrum', X(st.xf), py + 58);
        const [lx, ly] = P(st.xl), [ex, ey] = P(st.xe), bw = Math.max(34, 18 + st.m * 0.3); g2.fillStyle = '#fbbf24'; g2.fillRect(lx - bw / 2, ly - 6 - bw, bw, bw); g2.fillStyle = '#111'; g2.fillText(`${st.m} kg`, lx, ly - 10 - bw / 2 + 4);
        const down = cls === 1, len = 14 + Math.min(70, st.F / 14); g2.strokeStyle = '#ff6b6b'; g2.fillStyle = '#ff6b6b'; g2.lineWidth = 3;
        const y0 = down ? ey - len : ey + len, y1 = ey, sg = down ? 1 : -1; // arrow from y0 to y1 (down: pushes down onto the bar; up: lifts the bar)
        g2.beginPath(); g2.moveTo(ex, y0); g2.lineTo(ex, y1 - sg * 6); g2.stroke(); g2.beginPath(); g2.moveTo(ex, y1); g2.lineTo(ex - 6, y1 - sg * 11); g2.lineTo(ex + 6, y1 - sg * 11); g2.fill();
        g2.fillText(`effort ${st.F} N`, ex, down ? ey - len - 8 : ey + len + 16);
        g2.fillStyle = cssVar('--text-3'); g2.fillText(ok ? `class ${cls} lever` : '', W / 2, 20);
        g2.strokeStyle = cssVar('--text-3'); g2.lineWidth = 1; g2.setLineDash([3, 3]); g2.beginPath(); g2.moveTo(X(st.xf), py - 70); g2.lineTo(X(st.xf), py + 4); g2.stroke(); g2.setLineDash([]);
      } else {
        const cx = W / 2, top = 26, n = st.n, lift = st.lift, hLoad = H - 70 - (lift / 3) * 0, bw = 22 + st.pm * 0.18;
        g2.strokeStyle = cssVar('--text-3'); g2.lineWidth = 6; g2.beginPath(); g2.moveTo(cx - 110, top - 12); g2.lineTo(cx + 110, top - 12); g2.stroke();
        const yb = top + 62; g2.fillStyle = cssVar('--text-2'); g2.beginPath(); g2.arc(cx - 30, top + 12, 12, 0, 6.283); g2.arc(cx + 30, top + 12, 12, 0, 6.283); g2.fill();
        const yl = H - 30 - bw; g2.fillStyle = cssVar('--text-2'); g2.beginPath(); g2.arc(cx - 30, yb + 30, 11, 0, 6.283); g2.arc(cx + 30, yb + 30, 11, 0, 6.283); g2.fill();
        g2.strokeStyle = '#60a5fa'; g2.lineWidth = 2.5;
        const xs = [cx - 41, cx - 19, cx + 19, cx + 41, cx - 41 - 4, cx + 41 + 4]; for (let i = 0; i < n; i++) { const x = xs[i] || cx; g2.beginPath(); g2.moveTo(x, top + 12); g2.lineTo(x, yb + 30); g2.stroke(); }
        g2.fillStyle = '#fbbf24'; g2.fillRect(cx - bw / 2, yl, bw, bw); g2.fillStyle = '#111'; g2.fillText(`${st.pm} kg`, cx, yl + bw / 2 + 4);
        g2.strokeStyle = '#60a5fa'; g2.beginPath(); g2.moveTo(cx, yb + 40); g2.lineTo(cx, yl); g2.stroke();
        g2.strokeStyle = '#ff6b6b'; g2.fillStyle = '#ff6b6b'; g2.lineWidth = 3; g2.beginPath(); g2.moveTo(cx + 51, top + 12); g2.lineTo(cx + 51, H - 50); g2.stroke(); g2.beginPath(); g2.moveTo(cx + 51, H - 36); g2.lineTo(cx + 45, H - 50); g2.lineTo(cx + 57, H - 50); g2.fill(); g2.fillText(`pull ${fmt(pulleyEffort(st.pm, n, st.eff), 0)} N`, cx + 100, H - 44);
        g2.fillStyle = cssVar('--text-3'); g2.fillText(`${n} supporting strand${n > 1 ? 's' : ''}`, cx - 110, top + 40);
      }
    }
    canvas.setAttribute('aria-label', 'A lever with a fulcrum, load and effort, or a pulley system lifting a load.');
    const onResize = () => { view.fit(); draw(); }; window.addEventListener('resize', onResize);
    update();
    return { snapshot: () => st.mode === 'lever' ? { inputs: { mode: 'lever', fulcrum: st.xf, load: st.xl, effort: st.xe, 'mass kg': st.m, 'force N': st.F }, outputs: { 'MA': leverMA(st.xf, st.xl, st.xe), 'balancing effort N': leverEffort(st.xf, st.xl, st.xe, st.m) } } : { inputs: { mode: 'pulley', strands: st.n, 'mass kg': st.pm, efficiency: st.eff }, outputs: { 'real effort N': pulleyEffort(st.pm, st.n, st.eff), 'rope m': ropePulled(st.n, st.lift) } }, destroy: () => window.removeEventListener('resize', onResize) };
  },
};
