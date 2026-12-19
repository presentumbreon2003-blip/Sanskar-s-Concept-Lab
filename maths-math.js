// Pure mathematics calculations (no DOM) — shared by the Mathematics Lab simulations and unit-tested in /tests.
const DEG = Math.PI / 180;

/* ---------- Linear and quadratic functions ---------- */
/**
 * Analyse y = a·x² + b·x + c. When a = 0 the function is linear (y = b·x + c).
 * @returns {{kind:'quadratic'|'linear'|'constant', D:number|null, roots:number[], vertex:{x:number,y:number}|null, axis:number|null, yIntercept:number, opens:'up'|'down'|null, rootNature:string}}
 */
export function analyseQuadratic(a, b, c) {
  const eps = 1e-12;
  if (Math.abs(a) < eps) {
    if (Math.abs(b) < eps) return { kind: 'constant', D: null, roots: [], vertex: null, axis: null, yIntercept: c, opens: null, rootNature: Math.abs(c) < eps ? 'every x is a root' : 'no roots' };
    return { kind: 'linear', D: null, roots: [-c / b], vertex: null, axis: null, yIntercept: c, opens: null, rootNature: 'one root' };
  }
  const D = b * b - 4 * a * c;
  const axis = -b / (2 * a);
  const vertex = { x: axis, y: a * axis * axis + b * axis + c };
  let roots = [], rootNature;
  if (Math.abs(D) < eps) { roots = [axis]; rootNature = 'two equal (repeated) real roots'; }
  else if (D > 0) { const s = Math.sqrt(D); roots = [(-b - s) / (2 * a), (-b + s) / (2 * a)].sort((p, q) => p - q); rootNature = 'two distinct real roots'; }
  else rootNature = 'no real roots (the graph never touches the x-axis)';
  return { kind: 'quadratic', D, roots, vertex, axis, yIntercept: c, opens: a > 0 ? 'up' : 'down', rootNature };
}
export const evalQuadratic = (a, b, c, x) => a * x * x + b * x + c;

/* ---------- Trigonometry ---------- */
/** Sine, cosine and tangent of an angle in degrees. Tangent is null where it is undefined (90°, 270°, …). */
export function trig(deg) {
  const r = deg * DEG;
  const cos = Math.cos(r), sin = Math.sin(r);
  const cosZero = Math.abs(cos) < 1e-9;
  const norm = ((deg % 360) + 360) % 360;
  const quadrant = norm === 0 || norm === 90 || norm === 180 || norm === 270 ? 0 : norm < 90 ? 1 : norm < 180 ? 2 : norm < 270 ? 3 : 4;
  let ref = norm <= 90 ? norm : norm <= 180 ? 180 - norm : norm <= 270 ? norm - 180 : 360 - norm;
  return { sin: Math.abs(sin) < 1e-12 ? 0 : sin, cos: cosZero ? 0 : cos, tan: cosZero ? null : sin / cos, quadrant, reference: ref, normalised: norm };
}
/** Right triangle from hypotenuse h and acute angle θ (degrees): opposite and adjacent sides. */
export const rightTriangle = (h, thetaDeg) => ({ opposite: h * Math.sin(thetaDeg * DEG), adjacent: h * Math.cos(thetaDeg * DEG) });

/* ---------- Statistics ---------- */
export const sum = (xs) => xs.reduce((a, b) => a + b, 0);
export const mean = (xs) => (xs.length ? sum(xs) / xs.length : NaN);
export function median(xs) {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
/** All modes (values with the highest frequency). Returns [] when every value occurs once. */
export function modes(xs) {
  const f = new Map(); xs.forEach((x) => f.set(x, (f.get(x) || 0) + 1));
  const top = Math.max(0, ...f.values());
  if (top <= 1) return [];
  return [...f.entries()].filter(([, n]) => n === top).map(([x]) => x).sort((a, b) => a - b);
}
/** Quartiles by the median-of-halves method (the middle value is left out of both halves when n is odd). */
export function quartiles(xs) {
  const s = [...xs].sort((a, b) => a - b), n = s.length;
  if (n < 2) return { q1: NaN, q2: median(s), q3: NaN, iqr: NaN };
  const lower = s.slice(0, n >> 1), upper = s.slice(n % 2 ? (n >> 1) + 1 : n >> 1);
  const q1 = median(lower), q3 = median(upper);
  return { q1, q2: median(s), q3, iqr: q3 - q1 };
}
/** Population variance and standard deviation (divide by n), as used in school statistics. */
export function spread(xs) {
  const m = mean(xs), variance = mean(xs.map((x) => (x - m) ** 2));
  return { variance, sd: Math.sqrt(variance) };
}
/** Summary of a data set. */
export function describe(xs) {
  const s = [...xs].sort((a, b) => a - b), q = quartiles(s), sp = spread(s);
  const lo = q.q1 - 1.5 * q.iqr, hi = q.q3 + 1.5 * q.iqr;
  return {
    n: s.length, mean: mean(s), median: median(s), modes: modes(s), min: s[0], max: s[s.length - 1], range: s[s.length - 1] - s[0],
    ...q, variance: sp.variance, sd: sp.sd, outliers: Number.isFinite(q.iqr) ? s.filter((x) => x < lo || x > hi) : [],
  };
}
/** Parse numbers typed as "4, 8 15;16 23" (commas, spaces, semicolons or new lines). Returns {values, bad}. */
export function parseNumbers(text) {
  const parts = String(text).split(/[\s,;]+/).filter(Boolean);
  const values = [], bad = [];
  parts.forEach((p) => { const v = Number(p); if (Number.isFinite(v)) values.push(v); else bad.push(p); });
  return { values, bad };
}

/* ---------- Probability ---------- */
/** Small seeded random generator (mulberry32) so simulations can be repeated and unit-tested. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Experiments: sample space outcomes with the number of equally likely ways each can happen. */
export const EXPERIMENTS = {
  coin: { name: 'Toss a coin', outcomes: ['Heads', 'Tails'], roll: (r) => (r() < 0.5 ? 0 : 1), events: [['Heads', (o) => o === 0], ['Tails', (o) => o === 1]], size: 2 },
  die: { name: 'Roll a die', outcomes: ['1', '2', '3', '4', '5', '6'], roll: (r) => Math.floor(r() * 6), events: [['A six', (o) => o === 5], ['An even number', (o) => o % 2 === 1], ['More than 4', (o) => o >= 4]], size: 6 },
  twodice: { name: 'Roll two dice (sum)', outcomes: ['2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'], roll: (r) => Math.floor(r() * 6) + Math.floor(r() * 6), events: [['Sum is 7', (o) => o + 2 === 7], ['Sum is 12', (o) => o + 2 === 12], ['Sum is at least 10', (o) => o + 2 >= 10]], size: 36 },
};
/** Probability of a single outcome (index into EXPERIMENTS[key].outcomes). */
export function outcomeProbability(key, o) {
  if (key === 'twodice') return (6 - Math.abs(o + 2 - 7)) / 36;
  return 1 / EXPERIMENTS[key].outcomes.length;
}
/** Exact probability of event k of experiment `key` by counting equally likely outcomes. */
export function theoreticalProbability(key, eventIndex) {
  const e = EXPERIMENTS[key], test = e.events[eventIndex][1];
  if (key === 'twodice') { let fav = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (test(a + b - 2)) fav++; return { favourable: fav, total: 36, p: fav / 36 }; }
  let fav = 0; for (let o = 0; o < e.outcomes.length; o++) if (test(o)) fav++;
  return { favourable: fav, total: e.outcomes.length, p: fav / e.outcomes.length };
}
/** Run n trials. Returns counts for each outcome and the running relative frequency of the chosen event. */
export function simulate(key, eventIndex, n, random) {
  const e = EXPERIMENTS[key], test = e.events[eventIndex][1];
  const counts = e.outcomes.map(() => 0); let hits = 0;
  for (let i = 0; i < n; i++) { const o = e.roll(random); counts[o]++; if (test(o)) hits++; }
  return { counts, hits };
}

/* ---------- Quadrilaterals ---------- */
const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
/** Area of a simple polygon by the shoelace formula (always positive). */
export function polygonArea(pts) {
  let s = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; s += p[0] * q[1] - q[0] * p[1]; });
  return Math.abs(s) / 2;
}
/** Interior angle in degrees at vertex i of a polygon with vertices in order. */
export function interiorAngle(pts, i) {
  const n = pts.length, p = pts[(i + n - 1) % n], v = pts[i], q = pts[(i + 1) % n];
  const a1 = Math.atan2(p[1] - v[1], p[0] - v[0]), a2 = Math.atan2(q[1] - v[1], q[0] - v[0]);
  let d = Math.abs(a1 - a2) / DEG; if (d > 180) d = 360 - d;
  // For a reflex (concave) vertex the interior angle is 360° minus the geometric angle.
  const orient = Math.sign(polygonSigned(pts));
  const turn = Math.sign(cross(p, v, q));
  return turn !== 0 && turn !== orient ? 360 - d : d;
}
const polygonSigned = (pts) => pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
/** True when sides AB and CD (or BC and DA) cross, i.e. the four points do not form a simple quadrilateral. */
export function isSelfIntersecting(pts) {
  const seg = (a, b, c, d) => cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0;
  return seg(pts[0], pts[1], pts[2], pts[3]) || seg(pts[1], pts[2], pts[3], pts[0]);
}
/** All measurements of quadrilateral ABCD (vertices in order). */
export function measureQuad(pts) {
  const [A, B, C, D] = pts;
  const sides = [dist(A, B), dist(B, C), dist(C, D), dist(D, A)];
  const angles = [0, 1, 2, 3].map((i) => interiorAngle(pts, i));
  return { sides, angles, angleSum: angles.reduce((a, b) => a + b, 0), diagonals: [dist(A, C), dist(B, D)], perimeter: sum(sides), area: polygonArea(pts), selfIntersecting: isSelfIntersecting(pts), convex: pts.every((_, i) => cross(pts[i], pts[(i + 1) % 4], pts[(i + 2) % 4]) >= 0) || pts.every((_, i) => cross(pts[i], pts[(i + 1) % 4], pts[(i + 2) % 4]) <= 0) };
}
/** Midpoints of the four sides, joined in order (Varignon parallelogram). */
export const midpointQuad = (pts) => pts.map((p, i) => { const q = pts[(i + 1) % 4]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; });
/**
 * Name the most specific shape. `tol` is a relative tolerance on lengths and the sine/cosine tolerance on angles.
 * @returns {{name:string, reasons:string[]}}
 */
export function classifyQuad(pts, tol = 0.01) {
  const m = measureQuad(pts);
  if (m.selfIntersecting) return { name: 'Not a quadrilateral (sides cross)', reasons: ['Two sides cross each other, so ABCD is not a simple quadrilateral.'] };
  if (m.area < 1e-9) return { name: 'Degenerate (zero area)', reasons: ['The four points lie on one line.'] };
  const [A, B, C, D] = pts;
  const eq = (x, y) => Math.abs(x - y) <= tol * Math.max(x, y, 1e-9);
  const par = (p1, p2, q1, q2) => { const u = [p2[0] - p1[0], p2[1] - p1[1]], v = [q2[0] - q1[0], q2[1] - q1[1]]; return Math.abs(u[0] * v[1] - u[1] * v[0]) <= tol * Math.hypot(...u) * Math.hypot(...v); };
  const right = (i) => Math.abs(Math.cos(m.angles[i] * DEG)) <= tol;
  const [ab, bc, cd, da] = m.sides;
  const allSides = eq(ab, bc) && eq(bc, cd) && eq(cd, da);
  const allRight = [0, 1, 2, 3].every(right);
  const pAB_DC = par(A, B, D, C), pBC_AD = par(B, C, A, D);
  const oppEq = eq(ab, cd) && eq(bc, da);
  const para = pAB_DC && pBC_AD;
  if (allSides && allRight) return { name: 'Square', reasons: ['All four sides are equal.', 'All four angles are 90°.'] };
  if (allSides && para) return { name: 'Rhombus', reasons: ['All four sides are equal.', 'Opposite sides are parallel.'] };
  if (para && allRight) return { name: 'Rectangle', reasons: ['Opposite sides are parallel and equal.', 'All four angles are 90°.'] };
  if (para && oppEq) return { name: 'Parallelogram', reasons: ['Both pairs of opposite sides are parallel.', 'Opposite sides are equal.'] };
  const kite = (eq(ab, da) && eq(bc, cd)) || (eq(ab, bc) && eq(cd, da));
  if (kite && m.convex) return { name: 'Kite', reasons: ['Two pairs of adjacent sides are equal.'] };
  if (pAB_DC || pBC_AD) return { name: 'Trapezium', reasons: ['Exactly one pair of opposite sides is parallel.'] };
  return { name: m.convex ? 'General quadrilateral' : 'General (concave) quadrilateral', reasons: ['No special pair of sides is parallel or equal.'] };
}

// ---------- Pythagoras ----------
export const hypotenuse = (a, b) => Math.sqrt(a * a + b * b);
/** Missing leg when the hypotenuse c and one leg a are known (null when c is not longer than a). */
export const missingLeg = (c, a) => (c > a ? Math.sqrt(c * c - a * a) : null);
/** Classify a triangle from its three sides: invalid, right, acute or obtuse (tolerance for decimals). */
export function classifyTriangle(x, y, z, tol = 1e-9) {
  const [a, b, c] = [x, y, z].sort((p, q) => p - q);
  if (!(a > 0) || a + b <= c) return { kind: 'invalid', a, b, c };
  const diff = a * a + b * b - c * c;
  return { kind: Math.abs(diff) <= tol * c * c ? 'right' : diff > 0 ? 'acute' : 'obtuse', a, b, c, diff };
}
export const gcd = (a, b) => (b ? gcd(b, a % b) : a);
/** All Pythagorean triples (a < b < c ≤ limit) with whole numbers; primitive = no common factor. */
export function pythagoreanTriples(limit) {
  const out = [];
  for (let a = 3; a < limit; a++) for (let b = a + 1; b < limit; b++) { const c2 = a * a + b * b, c = Math.round(Math.sqrt(c2)); if (c <= limit && c * c === c2) out.push({ a, b, c, primitive: gcd(gcd(a, b), c) === 1 }); }
  return out.sort((p, q) => p.c - q.c || p.a - q.a);
}
