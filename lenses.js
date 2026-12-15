// Lenses and Image Formation — convex and concave thin lenses with ray diagrams and the lens formula.
import { setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { lensImage, imageNature } from './physics-math.js';

export default {
  title: 'Lenses and Image Formation',
  level: 10,
  intro: 'Place an object in front of a convex or a concave lens. Two principal rays are drawn, and the image distance, magnification and nature of the image are calculated with the lens formula. Find out when a convex lens makes a projector image and when it works as a magnifying glass.',
  objectives: [
    'Name the <strong>optical centre, principal axis, principal focus F and focal length f</strong> of a lens.',
    'Draw ray diagrams for <strong>convex and concave lenses</strong> using two principal rays.',
    'Use the <strong>lens formula 1/v − 1/u = 1/f</strong> and the <strong>magnification m = v/u</strong> with the Cartesian sign convention.',
    'Describe how the image changes as the object moves, and explain the <strong>power of a lens P = 1/f</strong> in dioptres.',
  ],
  theory: `<p>A <strong>convex (converging) lens</strong> bends parallel rays to meet at its principal focus F on the far side; its focal length is positive. A <strong>concave (diverging) lens</strong> spreads parallel rays out as if from a virtual focus on the near side; its focal length is negative.</p>
    <p>Two rays locate the image: (1) a ray <strong>parallel to the axis</strong> bends through the far focus (convex) or away from the near focus (concave); (2) a ray through the <strong>optical centre</strong> goes straight on. The image is where the refracted rays meet, or appear to meet.</p>
    <p><strong>Cartesian sign convention:</strong> distances are measured from the optical centre; the direction of the incident light is positive. The object is on the left, so u is negative. Then <strong>1/v − 1/u = 1/f</strong> and <strong>m = h′/h = v/u</strong>. Power <strong>P = 1/f</strong> with f in metres is measured in dioptres (D). In this page the distances you set are positive numbers (cm); the readouts show the signed values.</p>`,
  formulas: ['f-lens', 'f-magnification'],
  variables: { independent: ['Type of lens', 'Focal length f', 'Object distance u', 'Object height h'], dependent: ['Image distance v', 'Magnification m', 'Nature of the image', 'Power of the lens'], controlled: ['Thin lens, paraxial rays', 'Object on the principal axis'] },
  stageNote: 'Solid lines are real rays; dashed lines are extensions that show where a virtual image appears to be. F is marked on both sides of the lens at distance f, and 2F at 2f.',
  observationPrompt: 'Use a convex lens with f = 12 cm. Move the object from 60 cm towards the lens. When does the image change from real to virtual? What happens at u = f?',
  explanation: `<p>A convex lens gives a real, inverted image when the object is beyond F: diminished beyond 2F, the same size at 2F, enlarged between F and 2F. At F the refracted rays are parallel and no image forms. Inside F the rays still diverge after the lens, so the image is virtual, erect and enlarged — the <strong>magnifying glass</strong>.</p>
    <p>A concave lens always makes a virtual, erect, diminished image between the object and the lens, whatever the object distance, which is why it is used in spectacles for short sight.</p>`,
  applications: [
    ['Spectacles', 'Convex lenses (positive power) correct long sight; concave lenses (negative power) correct short sight.'],
    ['Cameras and projectors', 'A convex lens forms a real inverted image on a sensor, film or screen.'],
    ['Microscopes and magnifying glasses', 'Convex lenses used with the object inside F give an enlarged virtual image.'],
  ],
  quiz: [
    { q: 'The power of a lens with focal length +25 cm is…', options: ['+4 D', '+0.25 D', '−4 D', '+25 D'], answer: 0, explain: 'P = 1/f = 1/0.25 m = +4 D.' },
    { q: 'Which lens always forms a virtual, erect, diminished image?', options: ['Convex', 'Concave', 'Both', 'Neither'], answer: 1, explain: 'A concave lens always gives a smaller virtual image on the same side as the object.' },
    { q: 'An object is placed at 2F of a convex lens. The image is…', options: ['at 2F on the other side, same size, inverted', 'at F, smaller', 'virtual and enlarged', 'at infinity'], answer: 0, explain: 'For u = 2f, v = 2f and m = −1.' },
    { q: 'A convex lens is used as a magnifying glass. The object is placed…', options: ['beyond 2F', 'at 2F', 'between F and 2F', 'between F and the lens'], answer: 3, explain: 'Inside F the image is virtual, erect and enlarged.' },
  ],

  mount(ctx) {
    const st = { type: 'convex', f: 12, u: 30, h: 4 };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 8.5, 270); const g = view.ctx;
    const c = ctx.panel('Lens and object');
    ctx.segmented(c, { label: 'Type of lens', options: [['convex', 'Convex (converging)'], ['concave', 'Concave (diverging)']], value: st.type, onChange: (v) => { st.type = v; update(); } });
    ctx.slider(c, { key: 'f', label: 'Focal length f', min: 5, max: 30, step: 1, value: st.f, unit: 'cm', onChange: (v) => { st.f = v; update(); } });
    ctx.slider(c, { key: 'u', label: 'Object distance u', min: 2, max: 80, step: 1, value: st.u, unit: 'cm', onChange: (v) => { st.u = v; update(); } });
    ctx.slider(c, { key: 'h', label: 'Object height h', min: 1, max: 8, step: 0.5, value: st.h, unit: 'cm', onChange: (v) => { st.h = v; update(); } });
    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'f', label: 'Focal length f (signed)', unit: 'cm', digits: 1 }, { key: 'P', label: 'Power of the lens', unit: 'D', digits: 2 },
      { key: 'v', label: 'Image distance v (signed)', unit: 'cm', digits: 2, hl: true }, { key: 'm', label: 'Magnification m', unit: '', digits: 2, hl: true },
      { key: 'hi', label: 'Image height h′', unit: 'cm', digits: 2 }, { key: 'nat', label: 'Nature of the image', unit: '', wide: true, hl: true }, { key: 'where', label: 'Position', unit: '', wide: true },
    ]);
    const gv = ctx.graph('Image distance against object distance', { xLabel: 'object distance u (cm)', yLabel: 'image distance v (cm, signed)', series: [{ name: 'object beyond F', color: '--series-1' }, { name: 'object inside F', color: '--series-2' }], x: [0, 80] });
    const gm = ctx.graph('Magnification against object distance', { xLabel: 'object distance u (cm)', yLabel: 'magnification m', series: [{ name: 'object beyond F', color: '--series-1' }, { name: 'object inside F', color: '--series-2' }], x: [0, 80] });
    const table = ctx.table(['Object at', 'u (cm)', 'v (cm)', 'Image']);
    const fS = () => (st.type === 'convex' ? st.f : -st.f);
    function branches(fn) { const a = [], b = []; for (let u = 2; u <= 80; u += 1) { const r = lensImage(st.type, st.f, u); if (r.atInfinity) continue; const y = fn(r); if (!Number.isFinite(y) || Math.abs(y) > 120) continue; ((st.type === 'convex' && u < st.f) ? b : a).push([u, y]); } return [a, b]; }
    function update() {
      const r = lensImage(st.type, st.f, st.u), nat = imageNature(r);
      show({ f: fS(), P: 100 / fS(), v: r.atInfinity ? '∞' : r.v, m: r.atInfinity ? '∞' : r.m, hi: r.atInfinity ? '∞' : r.m * st.h, nat, where: r.atInfinity ? 'Refracted rays are parallel' : r.v > 0 ? `${fmt(r.v, 1)} cm on the far side of the lens` : `${fmt(-r.v, 1)} cm on the same side as the object` });
      const [v1, v2] = branches((q) => q.v), [m1, m2] = branches((q) => q.m); gv.set(0, v1); gv.set(1, v2); gm.set(0, m1); gm.set(1, m2); if (!r.atInfinity && Math.abs(r.v) < 120) gv.setMarker(st.u, r.v); if (!r.atInfinity && Math.abs(r.m) < 120) gm.setMarker(st.u, r.m);
      table.setRows([['3F', 3 * st.f], ['2F', 2 * st.f], ['between F and 2F', 1.5 * st.f], ['F', st.f], ['inside F', 0.5 * st.f]].map(([n, uu]) => { const q = lensImage(st.type, st.f, uu); return [n, uu, q.atInfinity ? '∞' : q.v, imageNature(q)]; }), 'Computed for the focal length you set.');
      ctx.observe([`With u = ${st.u} cm and f = ${fS()} cm the image is ${r.atInfinity ? 'at infinity' : `${nat}, ${fmt(Math.abs(r.v), 1)} cm ${r.v > 0 ? 'beyond' : 'in front of'} the lens`}.`,
        !r.atInfinity ? `Magnification ${fmt(r.m, 2)}: the ${fmt(st.h, 1)} cm object has an image ${fmt(Math.abs(r.m * st.h), 2)} cm tall${r.m < 0 ? ' and upside down' : ''}.` : 'At F the lens sends the rays out parallel, so no image forms.',
        st.type === 'concave' ? 'A concave lens always gives a virtual, erect, diminished image.' : st.u < st.f ? 'The object is inside F: the convex lens works as a magnifying glass.' : 'Move the object across F and 2F to see the image change.']);
      ctx.calc(`<div class="stack" style="gap:10px"><div><span class="formula">1/v = 1/f + 1/u = 1/(${fmt(fS(), 1)}) + 1/(${fmt(-st.u, 1)})</span></div><div><span class="formula">v = <span class="hl">${r.atInfinity ? '∞' : fmt(r.v, 2) + ' cm'}</span> &nbsp; m = v/u = <span class="hl">${r.atInfinity ? '∞' : fmt(r.m, 2)}</span></span></div><div><span class="formula">P = 1/f = 1/${fmt(fS() / 100, 3)} m = ${fmt(100 / fS(), 2)} D</span></div></div>`);
      draw(r);
    }
    function draw(r) {
      const W = view.state.w, H = view.state.h, px = W * 0.44, py = H / 2, sc = (W * 0.42) / 82, f = st.f, u = st.u, h = st.h; g.clearRect(0, 0, W, H);
      const X = (x) => px + x * sc, Y = (y) => py - y * sc, lim = (H / 2 - 8) / sc, line = (x1, y1, x2, y2, colr, dash, w = 2) => { g.strokeStyle = colr; g.lineWidth = w; g.setLineDash(dash ? [5, 4] : []); g.beginPath(); g.moveTo(X(x1), Y(y1)); g.lineTo(X(x2), Y(y2)); g.stroke(); g.setLineDash([]); };
      const arrowAt = (x, h_, colr, dash, label) => { const hh = Math.max(-lim, Math.min(lim, h_)); line(x, 0, x, hh, colr, dash, 3); g.fillStyle = colr; const s = Math.sign(hh) || 1; g.beginPath(); g.moveTo(X(x), Y(hh)); g.lineTo(X(x) - 5, Y(hh) + s * 9); g.lineTo(X(x) + 5, Y(hh) + s * 9); g.fill(); g.font = `600 10px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText(label, X(x), Y(hh) - s * 6 + (s < 0 ? 12 : 0)); };
      const xr = (W - px) / sc - 3; line(-(px / sc) + 2, 0, xr, 0, cssVar('--text-3'), false, 1);
      // lens
      const a = lim * 0.92; g.strokeStyle = cssVar('--text'); g.lineWidth = 3; line(0, -a, 0, a, cssVar('--text'), false, 3);
      const tip = (y) => { const dy = (y > 0 ? 10 : -10) * (st.type === 'convex' ? 1 : -1); g.strokeStyle = cssVar('--text'); g.lineWidth = 3; g.beginPath(); g.moveTo(X(0) - 7, Y(y) + dy); g.lineTo(X(0), Y(y)); g.lineTo(X(0) + 7, Y(y) + dy); g.stroke(); };
      tip(a); tip(-a);
      g.fillStyle = cssVar('--series-3'); g.font = `600 11px ${cssVar('--font-sans')}`; g.textAlign = 'center'; [[-f, 'F'], [f, 'F'], [-2 * f, '2F'], [2 * f, '2F']].forEach(([x, l]) => { g.fillStyle = cssVar('--series-3'); g.beginPath(); g.arc(X(x), Y(0), 3, 0, 6.283); g.fill(); g.fillStyle = cssVar('--text-2'); g.fillText(l, X(x), Y(0) + 16); }); g.fillText('O', X(0), Y(0) + 16);
      const ob = cssVar('--series-1'), im = cssVar('--series-2'), ray = '#fbbf24'; arrowAt(-u, h, ob, false, 'object');
      line(-u, h, 0, h, ray, false, 1.5); line(-u, h, 0, 0, ray, false, 1.5);
      const d1 = st.type === 'convex' ? [f, -h] : [f, h], t1 = xr / f; line(0, h, xr, h + d1[1] * t1, ray, false, 1.5);
      const t2 = xr / u; line(0, 0, xr, -h * t2, ray, false, 1.5);
      if (!r.atInfinity) { if (!r.real) { line(0, h, r.v, r.m * h, ray, true, 1.2); line(0, 0, r.v, r.m * h, ray, true, 1.2); } arrowAt(r.v, r.m * h, im, !r.real, 'image'); }
      if (!r.atInfinity && r.v > xr) { g.fillStyle = cssVar('--text-3'); g.textAlign = 'left'; g.fillText(`image is ${fmt(r.v, 0)} cm away (off the diagram)`, 12, 20); }
    }
    canvas.setAttribute('aria-label', 'A ray diagram of an object and its image formed by a lens.');
    const onResize = () => { view.fit(); update(); }; window.addEventListener('resize', onResize);
    update();
    return { snapshot: () => { const r = lensImage(st.type, st.f, st.u); return { inputs: { lens: st.type, 'f cm': st.f, 'u cm': st.u, 'h cm': st.h }, outputs: { 'v cm': r.atInfinity ? 'infinity' : r.v, magnification: r.atInfinity ? 'infinity' : r.m, nature: imageNature(r), 'power D': 100 / (st.type === 'convex' ? st.f : -st.f) } }; }, destroy: () => window.removeEventListener('resize', onResize) };
  },
};
