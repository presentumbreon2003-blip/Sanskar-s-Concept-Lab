// Mirrors and Ray Diagrams — plane, concave and convex mirrors with the mirror formula.
import { setupCanvas } from './simulation-engine.js';
import { cssVar } from './chart-engine.js';
import { fmt } from './ui.js';
import { mirrorImage, imageNature } from './physics-math.js';

export default {
  title: 'Mirrors and Ray Diagrams',
  level: 10,
  intro: 'Move an object in front of a plane, concave or convex mirror and see where the image forms. Two principal rays are drawn for you, and the position, size and nature of the image are calculated with the mirror formula and checked against the diagram.',
  objectives: [
    'Define <strong>pole, principal axis, principal focus (F) and centre of curvature (C)</strong>; know that <strong>f = R/2</strong>.',
    'Draw and read a <strong>ray diagram</strong> for concave and convex mirrors.',
    'Use the <strong>mirror formula 1/v + 1/u = 1/f</strong> and the <strong>magnification m = −v/u</strong> with the Cartesian sign convention.',
    'Describe the <strong>nature of the image</strong> (real or virtual, erect or inverted, enlarged or diminished) for each object position.',
  ],
  theory: `<p>Spherical mirrors have a <strong>pole P</strong> (centre of the mirror), a <strong>centre of curvature C</strong> and a <strong>principal focus F</strong> halfway between them, so f = R/2. A concave mirror brings parallel rays to a real focus in front of it; a convex mirror spreads them out as if they came from a virtual focus behind it.</p>
    <p>Two rays are enough to locate the image: (1) a ray <strong>parallel to the axis</strong> reflects through (or away from) F; (2) a ray <strong>towards the pole</strong> reflects at the same angle on the other side of the axis. Where the reflected rays meet (or appear to meet) is the image.</p>
    <p><strong>Cartesian sign convention:</strong> distances are measured from the pole; the direction of the incident light is positive. The object is in front of the mirror, so u is negative; the focal length of a concave mirror is negative and that of a convex mirror positive. Then <strong>1/v + 1/u = 1/f</strong> and <strong>m = h′/h = −v/u</strong>. A negative m means an inverted image. In this page the distances you set are positive numbers (in cm); the readouts show the signed values.</p>`,
  formulas: ['f-mirror', 'f-magnification'],
  variables: { independent: ['Type of mirror', 'Focal length f', 'Object distance u', 'Object height h'], dependent: ['Image distance v', 'Magnification m', 'Nature of the image'], controlled: ['Small aperture (paraxial rays)', 'Object on the principal axis'] },
  stageNote: 'Solid lines are real rays; dashed lines are extensions behind the mirror and show where a virtual image appears to be. The pole P is at the mirror, F and C are marked on the axis.',
  observationPrompt: 'With a concave mirror, slide the object from far away towards the mirror. At what distance does the image flip from inverted to erect? Where is the image when the object is at C?',
  explanation: `<p>A concave mirror gives a real, inverted image whenever the object is beyond F; the image is smaller beyond C, the same size at C and larger between F and C. When the object is exactly at F the reflected rays are parallel and the image is at infinity. Inside F the rays spread out, and the image is virtual, erect and enlarged — a shaving or make-up mirror.</p>
    <p>A convex mirror always gives a virtual, erect and diminished image for any object position, which is why it is used for wide-angle views such as vehicle side mirrors. A plane mirror gives a virtual, erect image the same size as the object and as far behind the mirror as the object is in front.</p>`,
  applications: [
    ['Vehicle mirrors', 'Convex mirrors give a wide field of view; concave mirrors are used as headlight reflectors.'],
    ['Dentists and make-up mirrors', 'A concave mirror used close up gives an enlarged, erect image.'],
    ['Telescopes and solar cookers', 'Large concave mirrors collect light or heat and bring it to a focus.'],
  ],
  quiz: [
    { q: 'The focal length of a concave mirror of radius of curvature 30 cm is…', options: ['15 cm', '30 cm', '60 cm', '7.5 cm'], answer: 0, explain: 'f = R/2 = 15 cm.' },
    { q: 'Which mirror always forms a virtual, erect and diminished image?', options: ['Concave', 'Convex', 'Plane', 'None'], answer: 1, explain: 'A convex mirror always gives a smaller virtual image behind it.' },
    { q: 'An object is placed at the centre of curvature of a concave mirror. The image is…', options: ['at F, smaller', 'at C, same size, inverted', 'at infinity', 'virtual and enlarged'], answer: 1, explain: 'For u = 2f, v = 2f and m = −1.' },
    { q: 'A magnification of −0.5 means the image is…', options: ['erect and half size', 'inverted and half size', 'inverted and double size', 'erect and double size'], answer: 1, explain: 'The negative sign means inverted; 0.5 means half the size.' },
  ],

  mount(ctx) {
    const st = { type: 'concave', f: 12, u: 30, h: 4 };
    const canvas = document.createElement('canvas'); ctx.stage.prepend(canvas);
    const view = setupCanvas(canvas, 16 / 8.5, 270); const g = view.ctx;
    const c = ctx.panel('Mirror and object');
    ctx.segmented(c, { label: 'Type of mirror', options: [['concave', 'Concave'], ['convex', 'Convex'], ['plane', 'Plane']], value: st.type, onChange: (v) => { st.type = v; update(); } });
    ctx.slider(c, { key: 'f', label: 'Focal length f', min: 5, max: 30, step: 1, value: st.f, unit: 'cm', hint: 'Not used for a plane mirror.', onChange: (v) => { st.f = v; update(); } });
    ctx.slider(c, { key: 'u', label: 'Object distance u', min: 2, max: 80, step: 1, value: st.u, unit: 'cm', onChange: (v) => { st.u = v; update(); } });
    ctx.slider(c, { key: 'h', label: 'Object height h', min: 1, max: 8, step: 0.5, value: st.h, unit: 'cm', onChange: (v) => { st.h = v; update(); } });
    const show = ctx.readouts(ctx.panel('Live measurements'), [
      { key: 'f', label: 'Focal length f (signed)', unit: 'cm', digits: 1 }, { key: 'R', label: 'Radius of curvature R', unit: 'cm', digits: 1 },
      { key: 'v', label: 'Image distance v (signed)', unit: 'cm', digits: 2, hl: true }, { key: 'm', label: 'Magnification m', unit: '', digits: 2, hl: true },
      { key: 'hi', label: 'Image height h′', unit: 'cm', digits: 2 }, { key: 'nat', label: 'Nature of the image', unit: '', wide: true, hl: true }, { key: 'where', label: 'Position', unit: '', wide: true },
    ]);
    const gv = ctx.graph('Image distance against object distance', { xLabel: 'object distance u (cm)', yLabel: 'image distance v (cm, signed)', series: [{ name: 'object beyond F', color: '--series-1' }, { name: 'object inside F', color: '--series-2' }], x: [0, 80] });
    const gm = ctx.graph('Magnification against object distance', { xLabel: 'object distance u (cm)', yLabel: 'magnification m', series: [{ name: 'object beyond F', color: '--series-1' }, { name: 'object inside F', color: '--series-2' }], x: [0, 80] });
    const table = ctx.table(['Object at', 'u (cm)', 'v (cm)', 'Image']);

    const fSigned = () => (st.type === 'concave' ? -st.f : st.type === 'convex' ? st.f : Infinity);
    function branches(fn) { const a = [], b = []; for (let u = 2; u <= 80; u += 1) { const r = mirrorImage(st.type, st.f, u); if (r.atInfinity) continue; const y = fn(r); if (!Number.isFinite(y) || Math.abs(y) > 120) continue; ((st.type === 'concave' && u < st.f) ? b : a).push([u, y]); } return [a, b]; }
    function update() {
      const r = mirrorImage(st.type, st.f, st.u), nat = imageNature(r), plane = st.type === 'plane';
      show({ f: plane ? '∞' : fSigned(), R: plane ? '∞' : 2 * fSigned(), v: r.atInfinity ? '∞' : r.v, m: r.atInfinity ? '∞' : r.m, hi: r.atInfinity ? '∞' : r.m * st.h, nat, where: r.atInfinity ? 'Reflected rays are parallel' : r.v < 0 ? `${fmt(-r.v, 1)} cm in front of the mirror` : `${fmt(r.v, 1)} cm behind the mirror` });
      const [v1, v2] = branches((q) => q.v), [m1, m2] = branches((q) => q.m); gv.set(0, v1); gv.set(1, v2); gm.set(0, m1); gm.set(1, m2); if (!r.atInfinity && Math.abs(r.v) < 120) gv.setMarker(st.u, r.v); if (!r.atInfinity && Math.abs(r.m) < 120) gm.setMarker(st.u, r.m);
      const rows = plane ? [['any position', st.u, st.u, 'virtual, erect, same size']] : [[ '3F', 3 * st.f], ['2F (at C)', 2 * st.f], ['between F and C', 1.5 * st.f], ['F', st.f], ['inside F', 0.5 * st.f]].map(([n, uu]) => { const q = mirrorImage(st.type, st.f, uu); return [n, uu, q.atInfinity ? '∞' : q.v, imageNature(q)]; });
      table.setRows(rows, 'Computed for the focal length you set.');
      ctx.observe([plane ? `The plane mirror forms a virtual, erect, same-size image ${fmt(st.u, 1)} cm behind the mirror.` : `With u = ${st.u} cm and f = ${st.f} cm the image is ${r.atInfinity ? 'at infinity' : `${nat}, ${fmt(Math.abs(r.v), 1)} cm ${r.v < 0 ? 'in front of' : 'behind'} the mirror`}.`,
        !r.atInfinity ? `The magnification is ${fmt(r.m, 2)}, so the ${fmt(st.h, 1)} cm object has an image ${fmt(Math.abs(r.m * st.h), 2)} cm tall${r.m < 0 ? ' and upside down' : ''}.` : 'The object is at the focus, so no image forms at a finite distance.',
        st.type === 'convex' ? 'A convex mirror always gives a virtual, erect, diminished image.' : st.type === 'concave' && st.u < st.f ? 'The object is inside F, so the concave mirror acts as a magnifier.' : 'Try moving the object across F and C to see the image change.']);
      ctx.calc(plane ? `<div class="stack" style="gap:10px"><div><span class="formula">Plane mirror: v = ${fmt(st.u, 1)} cm behind, m = +1</span></div></div>` : `<div class="stack" style="gap:10px"><div><span class="formula">1/v = 1/f − 1/u = 1/(${fmt(fSigned(), 1)}) − 1/(${fmt(-st.u, 1)})</span></div><div><span class="formula">v = <span class="hl">${r.atInfinity ? '∞' : fmt(r.v, 2) + ' cm'}</span> &nbsp; m = −v/u = <span class="hl">${r.atInfinity ? '∞' : fmt(r.m, 2)}</span></span></div></div>`);
      draw(r);
    }
    function draw(r) {
      const W = view.state.w, H = view.state.h, px = W * 0.64, py = H / 2, sc = (W * 0.6) / 82, f = st.f, u = st.u, h = st.h; g.clearRect(0, 0, W, H);
      const X = (x) => px + x * sc, Y = (y) => py - y * sc, lim = (H / 2 - 8) / sc, line = (x1, y1, x2, y2, colr, dash, w = 2) => { g.strokeStyle = colr; g.lineWidth = w; g.setLineDash(dash ? [5, 4] : []); g.beginPath(); g.moveTo(X(x1), Y(y1)); g.lineTo(X(x2), Y(y2)); g.stroke(); g.setLineDash([]); };
      const arrowAt = (x, h_, colr, dash, label) => { const hh = Math.max(-lim, Math.min(lim, h_)); line(x, 0, x, hh, colr, dash, 3); g.fillStyle = colr; g.beginPath(); const s = Math.sign(hh) || 1; g.moveTo(X(x), Y(hh)); g.lineTo(X(x) - 5, Y(hh) + s * 9); g.lineTo(X(x) + 5, Y(hh) + s * 9); g.fill(); g.font = `600 10px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText(label, X(x), Y(hh) - s * 6 + (s < 0 ? 12 : 0)); };
      line(-82, 0, 45, 0, cssVar('--text-3'), false, 1);
      // mirror
      const a = Math.min(lim, st.type === 'plane' ? lim : 0.9 * 2 * f), R = 2 * f; g.strokeStyle = cssVar('--text'); g.lineWidth = 4; g.beginPath();
      for (let i = -20; i <= 20; i++) { const y = (a * i) / 20, x = st.type === 'plane' ? 0 : st.type === 'concave' ? -(R - Math.sqrt(R * R - y * y)) : R - Math.sqrt(R * R - y * y); i === -20 ? g.moveTo(X(x), Y(y)) : g.lineTo(X(x), Y(y)); } g.stroke();
      g.strokeStyle = cssVar('--text-3'); g.lineWidth = 1; for (let i = -9; i <= 9; i++) { const y = (a * i) / 9.5; g.beginPath(); g.moveTo(X(0) + 2, Y(y)); g.lineTo(X(0) + 11, Y(y) - 6); g.stroke(); }
      g.fillStyle = cssVar('--text-2'); g.font = `600 11px ${cssVar('--font-sans')}`; g.textAlign = 'center'; g.fillText('P', X(0), Y(0) + 16);
      if (st.type !== 'plane') { const sg = st.type === 'concave' ? -1 : 1; [[1, 'F'], [2, 'C']].forEach(([k, lab]) => { g.fillStyle = cssVar('--series-3'); g.beginPath(); g.arc(X(sg * k * f), Y(0), 3, 0, 6.283); g.fill(); g.fillStyle = cssVar('--text-2'); g.fillText(lab, X(sg * k * f), Y(0) + 16); }); }
      // object
      const ob = cssVar('--series-1'), im = cssVar('--series-2'), ray = '#fbbf24'; arrowAt(-u, h, ob, false, 'object');
      const xend = -82;
      if (st.type === 'plane') {
        [0, h * 0.5].forEach((yh) => { line(-u, h, 0, yh, ray, false, 1.5); const dx = -u, dy = yh - h, t = (xend - 0) / dx; line(0, yh, xend, yh + dy * t, ray, false, 1.5); line(0, yh, u, h, ray, true, 1.2); });
        arrowAt(u, h, im, true, 'image');
      } else {
        const fp = st.type === 'concave' ? -f : f; line(-u, h, 0, h, ray, false, 1.5); line(-u, h, 0, 0, ray, false, 1.5);
        const d1 = st.type === 'concave' ? [-f, -h] : [-f, h], t1 = (-xend) / f; line(0, h, xend, h + d1[1] * t1, ray, false, 1.5);
        const t2 = (-xend) / u; line(0, 0, xend, -h * t2, ray, false, 1.5);
        if (!r.atInfinity) { if (!r.real) { line(0, h, r.v, r.m * h, ray, true, 1.2); line(0, 0, r.v, r.m * h, ray, true, 1.2); } arrowAt(r.v, r.m * h, im, !r.real, 'image'); }
        void fp;
      }
      if (!r.atInfinity && Math.abs(r.v) > 82 && st.type !== 'plane') { g.fillStyle = cssVar('--text-3'); g.textAlign = 'left'; g.fillText(`image is ${fmt(Math.abs(r.v), 0)} cm away (off the diagram)`, 12, 20); }
    }
    canvas.setAttribute('aria-label', 'A ray diagram of an object and its image formed by a mirror.');
    const onResize = () => { view.fit(); update(); }; window.addEventListener('resize', onResize);
    update();
    return { snapshot: () => { const r = mirrorImage(st.type, st.f, st.u); return { inputs: { mirror: st.type, 'f cm': st.f, 'u cm': st.u, 'h cm': st.h }, outputs: { 'v cm': r.atInfinity ? 'infinity' : r.v, magnification: r.atInfinity ? 'infinity' : r.m, nature: imageNature(r) } }; }, destroy: () => window.removeEventListener('resize', onResize) };
  },
};
