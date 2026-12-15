// Newton's Third Law and Momentum — two carts on an air track, with adjustable elasticity.
import { createLoop, setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { collide, momentum, kinetic } from './physics-math.js';

const TRACK = 10, W = 0.8, TAU = 0.05;
export default {
  title: 'Newton’s Third Law and Momentum',
  level: 9,
  intro: 'Two carts glide on a nearly frictionless air track and collide. Change the masses, the starting velocities and how bouncy the collision is, then watch the total momentum stay constant while the forces on the two carts turn out equal and opposite.',
  objectives: [
    'State <strong>Newton’s third law</strong>: the forces two objects exert on each other are equal in size and opposite in direction.',
    'Calculate <strong>momentum (p = m·v)</strong> and show that the <strong>total momentum is conserved</strong> in a collision.',
    'Distinguish <strong>elastic</strong> collisions (kinetic energy conserved) from <strong>inelastic</strong> ones (some kinetic energy is lost).',
    'Link force and momentum change through <strong>impulse (F·Δt = Δp)</strong>.',
  ],
  theory: `<p>Momentum is mass × velocity (p = mv), and it has a direction. When two carts collide, cart A pushes on cart B and cart B pushes back on cart A with an <strong>equal and opposite force</strong> for the same time, so the impulses are equal and opposite and the carts’ momentum changes cancel: the <strong>total momentum before = total momentum after</strong>.</p>
    <p>The <strong>coefficient of restitution e</strong> describes how bouncy the collision is: e = 1 is perfectly elastic (kinetic energy is also conserved), e = 0 is perfectly inelastic (the carts stick and move together). In between, some kinetic energy is changed to heat and sound.</p>
    <p>In this simulation the contact is assumed to last 0.05 s with a smooth push (a half-sine force), so the force graph is an illustration of Δp = F·Δt, not a measurement of a real cart.</p>`,
  formulas: ['f-momentum', 'f-ke'],
  variables: { independent: ['Mass of each cart', 'Starting velocity of each cart', 'Elasticity e'], dependent: ['Velocities after the collision', 'Total momentum', 'Kinetic energy lost'], controlled: ['No friction or air resistance', 'One-dimensional motion'] },
  stageNote: 'Arrow lengths show velocity. The bars show momentum of each cart and the total. Press Play to release the carts.',
  observationPrompt: 'Make the masses equal and e = 1. What happens to the velocities? Now set e = 0. What is different about the kinetic energy?',
  explanation: `<p>Whatever the masses, the momentum gained by one cart equals the momentum lost by the other, so the total never changes. That is why the “total momentum” line on the graph is flat even while each cart’s line steps.</p>
    <p>With e = 1 the carts bounce apart and the kinetic energy afterwards equals the kinetic energy before. With e = 0 they stick together, moving with the speed of the centre of mass, and the missing kinetic energy has become heat, sound and deformation. A light cart hitting a heavy one bounces back; a heavy cart hitting a light one carries on.</p>`,
  applications: [
    ['Car safety', 'Crumple zones lengthen the collision time, so the same change in momentum needs a smaller force.'],
    ['Rockets and jets', 'Gas is pushed backwards and the rocket is pushed forwards by the equal and opposite force.'],
    ['Sports', 'The recoil of a gun, the rebound of a ball from a bat and a billiard break all follow momentum conservation.'],
  ],
  quiz: [
    { q: 'A 2 kg cart moving at 3 m/s hits a 1 kg cart at rest and they stick together. Their common velocity is…', options: ['1 m/s', '2 m/s', '3 m/s', '6 m/s'], answer: 1, explain: 'p = 2×3 = 6 kg·m/s; 6 / (2 + 1) = 2 m/s.' },
    { q: 'In any collision between two objects, the forces they exert on each other are…', options: ['equal and in the same direction', 'equal and opposite', 'larger on the heavier object', 'zero'], answer: 1, explain: 'This is Newton’s third law.' },
    { q: 'Which quantity is conserved in every collision (with no external forces)?', options: ['Kinetic energy', 'Total momentum', 'Speed of each object', 'Velocity of each object'], answer: 1, explain: 'Total momentum is always conserved; kinetic energy only in elastic collisions.' },
    { q: 'A perfectly inelastic collision is one in which…', options: ['objects bounce apart', 'the objects stick together', 'no force acts', 'momentum is lost'], answer: 1, explain: 'e = 0: the objects move together afterwards, and kinetic energy is lost.' },
  ],

  mount(ctx) {
    const st = { m1: 2, u1: 3, m2: 1, u2: 0, e: 1, x1: 2, x2: 6, v1: 3, v2: 0, t: 0, hit: false, hist: [], next: 0, done: false };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 8, 240); const g = view.ctx;
    const c = ctx.panel('Carts');
    const rs = () => { reset(); };
    ctx.slider(c, { key: 'm1', label: 'Mass of cart A', min: 0.5, max: 5, step: 0.1, value: st.m1, unit: 'kg', onChange: (v) => { st.m1 = v; rs(); } });
    ctx.slider(c, { key: 'u1', label: 'Velocity of A', min: -4, max: 4, step: 0.1, value: st.u1, unit: 'm/s', onChange: (v) => { st.u1 = v; rs(); } });
    ctx.slider(c, { key: 'm2', label: 'Mass of cart B', min: 0.5, max: 5, step: 0.1, value: st.m2, unit: 'kg', onChange: (v) => { st.m2 = v; rs(); } });
    ctx.slider(c, { key: 'u2', label: 'Velocity of B', min: -4, max: 4, step: 0.1, value: st.u2, unit: 'm/s', onChange: (v) => { st.u2 = v; rs(); } });
    ctx.slider(c, { key: 'e', label: 'Elasticity e', min: 0, max: 1, step: 0.05, value: st.e, unit: '', hint: '1 = perfectly elastic, 0 = the carts stick together', onChange: (v) => { st.e = v; rs(); } });
    const tr = ctx.transport({ onPlay: () => { if (st.done) reset(); loop.play(); }, onPause: () => loop.pause(), onReset: () => reset(), showClock: false, extra: '' });
    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'p1', label: 'Momentum of A', unit: 'kg·m/s', digits: 2 }, { key: 'p2', label: 'Momentum of B', unit: 'kg·m/s', digits: 2 }, { key: 'pt', label: 'Total momentum', unit: 'kg·m/s', digits: 2, hl: true },
      { key: 'ke', label: 'Total kinetic energy', unit: 'J', digits: 2, hl: true }, { key: 'v1a', label: 'A after collision', unit: 'm/s', digits: 2 }, { key: 'v2a', label: 'B after collision', unit: 'm/s', digits: 2 },
      { key: 'lost', label: 'Kinetic energy lost', unit: 'J', digits: 2 }, { key: 'imp', label: 'Impulse on B', unit: 'N·s', digits: 2 },
    ]);
    const gp = ctx.graph('Momentum against time', { xLabel: 'time (s)', yLabel: 'momentum (kg·m/s)', series: [{ name: 'Cart A', color: '--series-1' }, { name: 'Cart B', color: '--series-2' }, { name: 'Total', color: '--series-3', dash: [5, 4] }], includeZero: true });
    const gf = ctx.graph('Contact forces during the collision (assumed 0.05 s)', { xLabel: 'time (s)', yLabel: 'force (N)', series: [{ name: 'Force on A', color: '--series-1' }, { name: 'Force on B', color: '--series-2' }], x: [0, TAU] });
    const table = ctx.table(['', 'Cart A', 'Cart B', 'Total']);

    const willHit = () => st.u1 > st.u2;
    function reset() { loop.pause(); Object.assign(st, { x1: 2, x2: 6, v1: st.u1, v2: st.u2, t: 0, hit: false, hist: [], next: 0, done: false }); update(); }
    const loop = createLoop({
      dt: 1 / 120, onState: (p) => tr.setPlaying(p),
      step: (dt) => {
        st.t += dt; st.x1 += st.v1 * dt; st.x2 += st.v2 * dt;
        if (!st.hit && st.x1 + W / 2 >= st.x2 - W / 2 && st.v1 > st.v2) { const r = collide(st.m1, st.v1, st.m2, st.v2, st.e); st.v1 = r.v1; st.v2 = r.v2; st.hit = true; }
        if (st.t >= st.next) { st.hist.push([st.t, momentum(st.m1, st.v1), momentum(st.m2, st.v2)]); st.next += 0.05; }
        if (st.x1 < 0.4 || st.x2 > TRACK - 0.4 || st.t > 8) { st.done = true; return false; }
      },
      render: () => update(),
    });
    function update() {
      const after = willHit() ? collide(st.m1, st.u1, st.m2, st.u2, st.e) : { v1: st.u1, v2: st.u2 };
      const k0 = kinetic(st.m1, st.u1) + kinetic(st.m2, st.u2), k1 = kinetic(st.m1, after.v1) + kinetic(st.m2, after.v2), impB = st.m2 * (after.v2 - st.u2);
      show({ p1: momentum(st.m1, st.v1), p2: momentum(st.m2, st.v2), pt: momentum(st.m1, st.v1) + momentum(st.m2, st.v2), ke: kinetic(st.m1, st.v1) + kinetic(st.m2, st.v2), v1a: after.v1, v2a: after.v2, lost: k0 - k1, imp: impB });
      const h = st.hist; gp.set(0, h.map((q) => [q[0], q[1]])); gp.set(1, h.map((q) => [q[0], q[2]])); gp.set(2, h.map((q) => [q[0], q[1] + q[2]]));
      const peak = (Math.PI * impB) / (2 * TAU), fa = [], fb = []; for (let i = 0; i <= 40; i++) { const tt = (TAU * i) / 40, f = Math.abs(peak) * Math.sin((Math.PI * tt) / TAU) * (willHit() ? 1 : 0); fb.push([tt, f * Math.sign(impB || 1)]); fa.push([tt, -f * Math.sign(impB || 1)]); }
      gf.set(0, fa); gf.set(1, fb);
      const p1a = st.m1 * after.v1, p2a = st.m2 * after.v2;
      table.setRows([['Momentum before (kg·m/s)', st.m1 * st.u1, st.m2 * st.u2, st.m1 * st.u1 + st.m2 * st.u2], ['Momentum after (kg·m/s)', p1a, p2a, p1a + p2a], ['Kinetic energy before (J)', kinetic(st.m1, st.u1), kinetic(st.m2, st.u2), k0], ['Kinetic energy after (J)', kinetic(st.m1, after.v1), kinetic(st.m2, after.v2), k1]], willHit() ? 'Total momentum before and after are equal.' : 'The carts never meet with these velocities.');
      ctx.observe([willHit() ? `After the collision A moves at ${fmt(after.v1, 2)} m/s and B at ${fmt(after.v2, 2)} m/s.` : 'Cart A is not faster than cart B, so they will not collide.',
        willHit() ? `Total momentum is ${fmt(st.m1 * st.u1 + st.m2 * st.u2, 2)} kg·m/s before and ${fmt(p1a + p2a, 2)} after: conserved.` : 'No collision, so nothing changes.',
        k0 - k1 > 0.005 ? `${fmt(k0 - k1, 2)} J of kinetic energy (${fmt(100 * (k0 - k1) / (k0 || 1), 1)}%) is lost as heat and sound.` : 'Kinetic energy is conserved: an elastic collision.']);
      ctx.calc(`<div class="stack" style="gap:10px"><div><span class="formula">v<sub>A</sub>′ = [m<sub>A</sub>u<sub>A</sub> + m<sub>B</sub>u<sub>B</sub> − m<sub>B</sub>e(u<sub>A</sub> − u<sub>B</sub>)] / (m<sub>A</sub> + m<sub>B</sub>) = <span class="hl">${fmt(after.v1, 3)} m/s</span></span></div><div><span class="formula">v<sub>B</sub>′ = [m<sub>A</sub>u<sub>A</sub> + m<sub>B</sub>u<sub>B</sub> + m<sub>A</sub>e(u<sub>A</sub> − u<sub>B</sub>)] / (m<sub>A</sub> + m<sub>B</sub>) = <span class="hl">${fmt(after.v2, 3)} m/s</span></span></div><div><span class="formula">Impulse on B = Δp = ${fmt(st.m2, 1)} × (${fmt(after.v2, 2)} − ${fmt(st.u2, 2)}) = ${fmt(impB, 3)} N·s; on A: ${fmt(-impB, 3)} N·s</span></div></div>`);
      draw();
    }
    function draw() {
      const Wd = view.state.w, H = view.state.h, sx = (Wd - 40) / TRACK, ty = H * 0.55; g.clearRect(0, 0, Wd, H);
      g.strokeStyle = cssVar('--border-strong'); g.lineWidth = 4; g.beginPath(); g.moveTo(20, ty + 24); g.lineTo(Wd - 20, ty + 24); g.stroke();
      const cart = (x, m, v, colr, label) => { const w = W * sx, h = 26 + m * 4, px = 20 + x * sx - w / 2; g.fillStyle = cssVar(colr); g.globalAlpha = 0.85; g.fillRect(px, ty + 24 - h - 4, w, h); g.globalAlpha = 1; g.fillStyle = '#fff'; g.font = `700 12px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText(`${label} ${fmt(m, 1)} kg`, px + w / 2, ty + 24 - h / 2 - 2);
        if (Math.abs(v) > 0.01) { const len = v * sx * 0.6, y = ty - 50; g.strokeStyle = cssVar(colr); g.lineWidth = 3; g.beginPath(); g.moveTo(px + w / 2, y); g.lineTo(px + w / 2 + len, y); g.stroke(); const d = Math.sign(len); g.beginPath(); g.moveTo(px + w / 2 + len, y); g.lineTo(px + w / 2 + len - 8 * d, y - 5); g.lineTo(px + w / 2 + len - 8 * d, y + 5); g.closePath(); g.fillStyle = cssVar(colr); g.fill(); g.fillStyle = cssVar('--text-2'); g.font = `11px ${cssVar('--font-mono')}`; g.fillText(`${fmt(v, 2)} m/s`, px + w / 2 + len / 2, y - 10); } };
      cart(st.x1, st.m1, st.v1, '--series-1', 'A'); cart(st.x2, st.m2, st.v2, '--series-2', 'B');
      // momentum bars
      const by = H - 30, bs = 8, pA = st.m1 * st.v1, pB = st.m2 * st.v2, cx = Wd / 2; g.fillStyle = cssVar('--text-3'); g.font = `11px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText('momentum  ←  0  →', cx, by - 20);
      [[pA, '--series-1', -10], [pB, '--series-2', 2], [pA + pB, '--series-3', 14]].forEach(([p, colr, dy]) => { g.fillStyle = cssVar(colr); g.fillRect(p >= 0 ? cx : cx + p * 10, by + dy - 8, Math.abs(p) * 10, 8); }); g.strokeStyle = cssVar('--text-2'); g.beginPath(); g.moveTo(cx, by - 18); g.lineTo(cx, by + 14); g.stroke(); void bs;
    }
    canvas.setAttribute('aria-label', 'Two carts on an air track with velocity arrows and momentum bars.');
    const onResize = () => { view.fit(); draw(); }; window.addEventListener('resize', onResize);
    reset();
    return { snapshot: () => ({ inputs: { 'mass A': st.m1, 'velocity A': st.u1, 'mass B': st.m2, 'velocity B': st.u2, e: st.e }, outputs: { 'total momentum': st.m1 * st.u1 + st.m2 * st.u2, 'v after A': collide(st.m1, st.u1, st.m2, st.u2, st.e).v1, 'v after B': collide(st.m1, st.u1, st.m2, st.u2, st.e).v2 } }), destroy: () => { loop.destroy(); window.removeEventListener('resize', onResize); } };
  },
};
