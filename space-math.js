// Pure space and orbit calculations (no DOM).
export const G = 6.674e-11, G0 = 9.80665, R_EARTH = 6.371e6, M_EARTH = 5.972e24, GM_EARTH = 3.986004418e14;
export const V_EARTH_ORBIT = 29.78; // km/s: circular speed at 1 AU around 1 solar mass

/** Solve Kepler's equation M = E − e·sin E for the eccentric anomaly E. */
export function keplerE(M, e) {
  const m = ((M % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  let E = e < 0.8 ? m : Math.PI;
  for (let i = 0; i < 60; i++) { const d = (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E)); E -= d; if (Math.abs(d) < 1e-13) break; }
  return E;
}
/** Orbital period in years for semi-major axis a (AU) around a star of mass M (solar masses): T² = a³ / M. */
export const period = (a, M = 1) => Math.sqrt((a * a * a) / M);
/** Position (AU) at time t (years) with the focus (star) at the origin; perihelion lies on the +x axis. */
export function orbitPosition(a, e, M, t) {
  const T = period(a, M), E = keplerE((2 * Math.PI * t) / T, e);
  const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E), r = a * (1 - e * Math.cos(E));
  return { x, y, r, E, theta: Math.atan2(y, x) };
}
/** Orbital speed (km/s) at distance r (AU): the vis-viva equation. */
export const visViva = (a, r, M = 1) => V_EARTH_ORBIT * Math.sqrt(M * (2 / r - 1 / a));
export const perihelion = (a, e) => a * (1 - e);
export const aphelion = (a, e) => a * (1 + e);
/** Area swept per year (AU² per year): constant, = π·a·b / T (Kepler's second law). */
export const arealVelocity = (a, e, M = 1) => (Math.PI * a * a * Math.sqrt(1 - e * e)) / period(a, M);
export const PLANETS = {
  mercury: { name: 'Mercury', a: 0.387, e: 0.206 }, venus: { name: 'Venus', a: 0.723, e: 0.007 }, earth: { name: 'Earth', a: 1, e: 0.017 },
  mars: { name: 'Mars', a: 1.524, e: 0.093 }, jupiter: { name: 'Jupiter', a: 5.203, e: 0.049 }, halley: { name: 'Halley’s Comet', a: 17.8, e: 0.967 },
};

// ---------- Rocket ----------
export const tsiolkovsky = (ve, m0, mf) => ve * Math.log(m0 / mf);
/** Vertical launch with constant thrust, no drag; gravity falls off with height. Returns the flight sampled every `step` seconds. */
export function launchRocket({ dry, fuel, ve, mdot, gravity = true, dt = 0.02, step = 1, tMax = 3000 }) {
  const m0 = dry + fuel, thrust = ve * mdot, burnTime = fuel / mdot;
  let t = 0, h = 0, v = 0, m = m0, next = 0; const pts = [];
  const g = (hh) => (gravity ? GM_EARTH / Math.pow(R_EARTH + hh, 2) : 0);
  const acc = (hh, vv, mm, burning) => (burning ? thrust / mm : 0) - g(hh);
  let burnout = null, apogee = null, liftoff = thrust / m0 > g(0);
  while (t < tMax) {
    const burning = t < burnTime - 1e-12; const dtt = burning ? Math.min(dt, burnTime - t) : dt;
    if (t >= next - 1e-9) { pts.push({ t, h, v, m, a: acc(h, v, m, burning) }); next += step; }
    // RK2 (midpoint) step; mass changes linearly while burning
    const mm = burning ? m - mdot * dtt / 2 : m;
    const a1 = acc(h, v, m, burning), hm = h + v * dtt / 2, vm = v + a1 * dtt / 2, a2 = acc(hm, vm, mm, burning);
    h += vm * dtt; v += a2 * dtt; if (burning) m -= mdot * dtt; t += dtt;
    if (!burning && burnout === null) burnout = { t, h, v, m };
    if (!liftoff && h <= 0) { h = 0; if (v < 0) v = 0; }
    if (burnout && v <= 0 && apogee === null) { apogee = { t, h }; pts.push({ t, h, v, m, a: acc(h, v, m, false) }); break; }
    if (h < 0 && t > 1) { apogee = { t, h: 0 }; break; }
  }
  if (!burnout) burnout = { t, h, v, m };
  return { pts, burnout, apogee, m0, mf: dry, thrust, burnTime, liftoff, twr: thrust / (m0 * G0), ideal: tsiolkovsky(ve, m0, dry) };
}
/** Height above the ground at the top of a coast with no drag, from height h0 and speed v0 (energy conservation). */
export function coastApogee(h0, v0) {
  const k = 1 / (R_EARTH + h0) - (v0 * v0) / (2 * GM_EARTH);
  return k <= 0 ? Infinity : 1 / k - R_EARTH;
}
export const escapeVelocity = (h = 0) => Math.sqrt((2 * GM_EARTH) / (R_EARTH + h));
export const circularVelocity = (h = 0) => Math.sqrt(GM_EARTH / (R_EARTH + h));
