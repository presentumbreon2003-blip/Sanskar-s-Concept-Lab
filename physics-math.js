// Pure physics calculations (no DOM) — shared by Physics Lab simulations and unit-tested in /tests.
export const G_EARTH = 9.8;
const DEG = Math.PI / 180;

/* ---------- Kinematics (uniform acceleration, 1-D) ---------- */
export const position = (u, a, t) => u * t + 0.5 * a * t * t;
export const velocity = (u, a, t) => u + a * t;
/** Total path length (distance) travelled in [0, t], accounting for a change of direction. */
export function distanceTravelled(u, a, t) {
  if (a !== 0) {
    const tr = -u / a; // time when v = 0
    if (tr > 0 && tr < t) return Math.abs(position(u, a, tr)) + Math.abs(position(u, a, t) - position(u, a, tr));
  }
  return Math.abs(position(u, a, t));
}
/** Time at which an object starting with u and acceleration a reaches displacement s (first positive root) or null. */
export function timeToReach(u, a, s) {
  if (Math.abs(a) < 1e-12) return u !== 0 && s / u >= 0 ? s / u : null;
  const disc = u * u + 2 * a * s;
  if (disc < 0) return null;
  const r = [(-u + Math.sqrt(disc)) / a, (-u - Math.sqrt(disc)) / a].filter((x) => x >= 0).sort((p, q) => p - q);
  return r.length ? r[0] : null;
}

/* ---------- Newton's second law with simple friction model ---------- */
/**
 * Block on a level surface pushed by applied force F (N, +x direction).
 * Uses one coefficient μ for both static and kinetic friction (school-level model).
 * @returns {{weight:number, normal:number, fMax:number, friction:number, net:number, a:number, moving:boolean}}
 */
export function forceBalance(F, m, mu, v = 0, g = G_EARTH) {
  const weight = m * g, normal = weight, fMax = mu * normal;
  let friction, net;
  if (Math.abs(v) < 1e-9) {
    if (Math.abs(F) <= fMax) { friction = -F; net = 0; }          // static: friction exactly cancels push
    else { friction = -Math.sign(F) * fMax; net = F + friction; }
  } else {
    friction = -Math.sign(v) * fMax; net = F + friction;           // kinetic: opposes motion
  }
  return { weight, normal, fMax, friction, net, a: net / m, moving: Math.abs(v) > 1e-9 || Math.abs(F) > fMax };
}

/* ---------- Pendulum ---------- */
/** One RK4 step of θ'' = −(g/L)·sinθ − b·θ'  (b: damping per second). */
export function pendulumStep(theta, omega, { L, g = G_EARTH, b = 0 }, dt) {
  const f = (th, om) => -(g / L) * Math.sin(th) - b * om;
  const k1t = omega, k1o = f(theta, omega);
  const k2t = omega + 0.5 * dt * k1o, k2o = f(theta + 0.5 * dt * k1t, omega + 0.5 * dt * k1o);
  const k3t = omega + 0.5 * dt * k2o, k3o = f(theta + 0.5 * dt * k2t, omega + 0.5 * dt * k2o);
  const k4t = omega + dt * k3o, k4o = f(theta + dt * k3t, omega + dt * k3o);
  return [theta + (dt / 6) * (k1t + 2 * k2t + 2 * k3t + k4t), omega + (dt / 6) * (k1o + 2 * k2o + 2 * k3o + k4o)];
}
export function pendulumEnergy(theta, omega, { m, L, g = G_EARTH }) {
  const h = L * (1 - Math.cos(theta));
  const v = L * Math.abs(omega);
  const pe = m * g * h, ke = 0.5 * m * v * v;
  return { h, v, pe, ke, total: pe + ke };
}
export const smallAnglePeriod = (L, g = G_EARTH) => 2 * Math.PI * Math.sqrt(L / g);
/** Large-amplitude period using the series expansion (accurate to ~0.1% below 90°). */
export function largeAnglePeriod(L, theta0, g = G_EARTH) {
  const k = Math.sin(theta0 / 2) ** 2;
  return smallAnglePeriod(L, g) * (1 + k / 4 + (9 / 64) * k * k + (25 / 256) * k ** 3);
}

/* ---------- Waves ---------- */
export const wavelength = (v, f) => v / f;
export const period = (f) => 1 / f;
/** Transverse displacement of a travelling sine wave moving in +x. */
export const waveY = (x, t, A, f, v) => A * Math.sin(2 * Math.PI * f * (t - x / v));

/* ---------- Refraction ---------- */
/** Snell's law. i in degrees. Returns {r (deg) | null, tir, critical (deg) | null}. */
export function snell(n1, n2, i) {
  const s = (n1 / n2) * Math.sin(i * DEG);
  const critical = n1 > n2 ? Math.asin(n2 / n1) / DEG : null;
  if (Math.abs(s) > 1) return { r: null, tir: true, critical };
  return { r: Math.asin(s) / DEG, tir: false, critical };
}
/** Unpolarised Fresnel reflectance (fraction of light reflected). */
export function reflectance(n1, n2, i) {
  const { r, tir } = snell(n1, n2, i);
  if (tir) return 1;
  const ci = Math.cos(i * DEG), ct = Math.cos(r * DEG);
  const rs = ((n1 * ci - n2 * ct) / (n1 * ci + n2 * ct)) ** 2;
  const rp = ((n1 * ct - n2 * ci) / (n1 * ct + n2 * ci)) ** 2;
  return (rs + rp) / 2;
}
export const speedInMedium = (n) => 299792458 / n;

/* ---------- Electricity ---------- */
export const ohmCurrent = (V, R) => (R > 0 ? V / R : Infinity);
export const power = (V, I) => V * I;
export const seriesR = (rs) => rs.reduce((a, r) => a + r, 0);
export const parallelR = (rs) => { const live = rs.filter((r) => r > 0 && Number.isFinite(r)); return live.length ? 1 / live.reduce((a, r) => a + 1 / r, 0) : Infinity; };

/**
 * Solve a battery (emf V, internal resistance r) driving loads in series or parallel.
 * loads: [{R, on}] — an "off" load is an open switch.
 * Series: any open switch breaks the whole circuit. Parallel: open branch just carries no current.
 */
export function solveCircuit(mode, V, loads, r = 0) {
  const on = loads.map((l) => l.on);
  if (mode === 'series') {
    const complete = on.every(Boolean);
    const Req = seriesR(loads.map((l) => l.R));
    const I = complete ? V / (Req + r) : 0;
    return { complete, Req, I, terminalV: V - I * r, loads: loads.map((l) => ({ I, V: I * l.R, P: I * I * l.R })) };
  }
  const active = loads.filter((l) => l.on);
  const complete = active.length > 0;
  const Req = complete ? parallelR(active.map((l) => l.R)) : Infinity;
  const I = complete ? V / (Req + r) : 0;
  const Vt = V - I * r;
  return { complete, Req, I, terminalV: Vt, loads: loads.map((l) => (l.on ? { I: Vt / l.R, V: Vt, P: (Vt * Vt) / l.R } : { I: 0, V: 0, P: 0 })) };
}

// ================= Phase 4 additions =================
// ---------- Collisions (1-D) ----------
/** Velocities after a 1-D collision. e = coefficient of restitution (0 = stick together, 1 = perfectly elastic). */
export function collide(m1, u1, m2, u2, e) {
  const M = m1 + m2, p = m1 * u1 + m2 * u2;
  return { v1: (p - m2 * e * (u1 - u2)) / M, v2: (p + m1 * e * (u1 - u2)) / M };
}
export const momentum = (m, v) => m * v;
export const kinetic = (m, v) => 0.5 * m * v * v;

// ---------- Gravitation ----------
export const G_CONST = 6.674e-11;
export const BODIES = {
  mercury: { name: 'Mercury', M: 3.301e23, R: 2.4397e6 }, moon: { name: 'Moon', M: 7.342e22, R: 1.7374e6 }, mars: { name: 'Mars', M: 6.417e23, R: 3.3895e6 },
  earth: { name: 'Earth', M: 5.972e24, R: 6.371e6 }, jupiter: { name: 'Jupiter', M: 1.898e27, R: 6.9911e7 },
};
/** Gravitational field strength (m/s²) at height h above the surface. */
export const surfaceG = (M, R, h = 0) => (G_CONST * M) / Math.pow(R + h, 2);
export const gravForce = (m1, m2, r) => (G_CONST * m1 * m2) / (r * r);
export const fallTime = (h, g) => Math.sqrt((2 * h) / g);
export const impactSpeed = (h, g) => Math.sqrt(2 * g * h);

// ---------- Circular motion ----------
export const centripetalAcc = (v, r) => (v * v) / r;
export const centripetalForce = (m, v, r) => (m * v * v) / r;
export const circPeriod = (v, r) => (2 * Math.PI * r) / v;

// ---------- Work and power on a pulled box ----------
/** A box pulled from rest along rough ground by force F at angle theta (degrees above horizontal) over distance s. */
export function pullBox({ F, theta, m, mu, s, g = G_EARTH }) {
  const th = (theta * Math.PI) / 180, normal = Math.max(0, m * g - F * Math.sin(th)), friction = mu * normal;
  const wApplied = F * Math.cos(th) * s, wFriction = friction * s, wNet = wApplied - wFriction;
  const moves = F * Math.cos(th) > friction, a = moves ? (F * Math.cos(th) - friction) / m : 0;
  const t = moves && s > 0 ? Math.sqrt((2 * s) / a) : 0, v = moves ? Math.sqrt(2 * a * s) : 0;
  return { normal, friction, wApplied, wFriction, wNet, moves, a, t, v, power: t > 0 ? wApplied / t : 0, ke: moves ? 0.5 * m * v * v : 0 };
}

// ---------- Mirrors and lenses (Cartesian sign convention) ----------
/** Mirror: object distance u (cm, positive = in front of the mirror). Returns v (negative = in front), magnification m. */
export function mirrorImage(type, fAbs, u) {
  if (type === 'plane') return { v: u, m: 1, real: false, inverted: false, atInfinity: false };
  const f = type === 'concave' ? -fAbs : fAbs, U = -u;
  if (Math.abs(U - f) < 1e-9) return { v: Infinity, m: Infinity, real: true, inverted: true, atInfinity: true };
  const v = 1 / (1 / f - 1 / U), m = -v / U;
  return { v, m, real: v < 0, inverted: m < 0, atInfinity: false };
}
/** Thin lens: u positive = object in front. v positive = image on the far side (real). */
export function lensImage(type, fAbs, u) {
  const f = type === 'convex' ? fAbs : -fAbs, U = -u;
  if (Math.abs(U + f) < 1e-9) return { v: Infinity, m: Infinity, real: true, inverted: true, atInfinity: true };
  const v = 1 / (1 / f + 1 / U), m = v / U;
  return { v, m, real: v > 0, inverted: m < 0, atInfinity: false };
}
export function imageNature({ m, real, inverted, atInfinity }) {
  if (atInfinity) return 'at infinity';
  const size = Math.abs(m) > 1.005 ? 'enlarged' : Math.abs(m) < 0.995 ? 'diminished' : 'same size';
  return `${real ? 'real' : 'virtual'}, ${inverted ? 'inverted' : 'erect'}, ${size}`;
}

// ---------- Electrostatics ----------
export const K_COULOMB = 8.9875e9;
/** Force between two point charges (N); positive = repulsion. q in coulombs. */
export const coulomb = (q1, q2, r) => (K_COULOMB * q1 * q2) / (r * r);
/** Electric field vector (N/C) at (x, y) from a list of charges [{q, x, y}]. */
export function fieldAt(charges, x, y) {
  let ex = 0, ey = 0;
  for (const c of charges) { const dx = x - c.x, dy = y - c.y, r2 = dx * dx + dy * dy, r = Math.sqrt(r2); if (r < 1e-9) continue; const k = (K_COULOMB * c.q) / (r2 * r); ex += k * dx; ey += k * dy; }
  return { ex, ey, mag: Math.hypot(ex, ey) };
}

// ---------- Circuit builder (fixed topologies of three resistors) ----------
export const TOPOLOGIES = {
  series: 'All three in series',
  parallel: 'All three in parallel',
  r1ThenPar: 'R1 in series with (R2 ∥ R3)',
  parThenR3: '(R1 ∥ R2) in series with R3',
};
/** closed[i] = switch on resistor i is closed. Returns per-resistor V, I, P and the totals. */
export function solveBuilder(topology, V, R, closed) {
  const out = R.map((r, i) => ({ r, on: closed[i], V: 0, I: 0, P: 0 }));
  const finish = (I, Req) => { out.forEach((o) => { o.P = o.V * o.I; }); return { parts: out, I, Req, P: V * I }; };
  const par = (idx) => { const act = idx.filter((i) => closed[i]); if (!act.length) return { open: true, R: Infinity, act }; return { open: false, R: 1 / act.reduce((a, i) => a + 1 / R[i], 0), act }; };
  if (topology === 'series') {
    if (closed.some((c) => !c)) return finish(0, Infinity);
    const Req = R[0] + R[1] + R[2], I = V / Req; out.forEach((o) => { o.I = I; o.V = I * o.r; }); return finish(I, Req);
  }
  if (topology === 'parallel') {
    const g = par([0, 1, 2]); if (g.open) return finish(0, Infinity);
    g.act.forEach((i) => { out[i].V = V; out[i].I = V / R[i]; }); return finish(V / g.R, g.R);
  }
  const single = topology === 'r1ThenPar' ? 0 : 2, pair = topology === 'r1ThenPar' ? [1, 2] : [0, 1], g = par(pair);
  if (!closed[single] || g.open) return finish(0, Infinity);
  const Req = R[single] + g.R, I = V / Req; out[single].I = I; out[single].V = I * R[single]; const Vp = I * g.R; g.act.forEach((i) => { out[i].V = Vp; out[i].I = Vp / R[i]; }); return finish(I, Req);
}
