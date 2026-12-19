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

// ---------- Moon phases and eclipses ----------
export const SYNODIC = 29.530588, SIDEREAL = 27.321661, MOON_INCLINATION = 5.145, ECLIPSE_LIMIT = 1.4; // days, days, degrees, degrees (simplified limit)
const RAD = Math.PI / 180;
export const PHASE_NAMES = ['New Moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full Moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
/** Elongation (degrees, Sun–Earth–Moon angle measured eastwards) for a day since new moon. */
export const elongation = (day) => (((day / SYNODIC) * 360) % 360 + 360) % 360;
/** Phase from the day of the lunar month. */
export function moonPhase(day) {
  const phi = elongation(day), illum = (1 - Math.cos(phi * RAD)) / 2;
  return { elongation: phi, illum, name: PHASE_NAMES[Math.floor(((phi + 22.5) % 360) / 45)], waxing: phi < 180 };
}
/** Latitude of the Moon above or below the Earth's orbital plane for orbit tilt i and angle u from the ascending node (degrees). */
export const moonLatitude = (incl, u) => Math.asin(Math.sin(incl * RAD) * Math.sin(u * RAD)) / RAD;
/** At new moon (angle uNew from the node) and at the following full moon, is an eclipse possible? */
export function eclipseCheck(incl, uNew, limit = ECLIPSE_LIMIT) {
  const uFull = uNew + (SYNODIC / 2 / SIDEREAL) * 360, latNew = moonLatitude(incl, uNew), latFull = moonLatitude(incl, uFull);
  return { latNew, latFull, solar: Math.abs(latNew) < limit, lunar: Math.abs(latFull) < limit };
}
/** Share of new (or full) moons at which an eclipse is possible, for tilt i. */
export const eclipseFraction = (incl, limit = ECLIPSE_LIMIT) => (incl <= limit ? 1 : (2 * Math.asin(limit / incl)) / Math.PI);

// ---------- Solar system data ----------
// a: AU, d: equatorial-ish mean diameter km, m: mass in Earths, T: orbital period years, g: surface gravity m/s², day: rotation period (hours, negative = retrograde), temp: mean temperature °C
export const PLANET_DATA = [
  { id: 'mercury', name: 'Mercury', type: 'Rocky', a: 0.387, d: 4879, m: 0.0553, T: 0.2408, g: 3.70, day: 1407.6, temp: 167, moons: '0', color: '#9ca3af', note: 'The smallest planet and the closest to the Sun. With almost no atmosphere it swings from very hot days to very cold nights.' },
  { id: 'venus', name: 'Venus', type: 'Rocky', a: 0.723, d: 12104, m: 0.815, T: 0.6152, g: 8.87, day: -5832.5, temp: 464, moons: '0', color: '#fbbf24', note: 'A thick carbon dioxide atmosphere traps heat, so Venus is hotter than Mercury. It spins backwards, very slowly: one day is longer than its year.' },
  { id: 'earth', name: 'Earth', type: 'Rocky', a: 1, d: 12742, m: 1, T: 1, g: 9.80665, day: 23.93, temp: 15, moons: '1', color: '#38bdf8', note: 'The only planet known to have life. Liquid water on the surface is possible because of its distance from the Sun and its atmosphere.' },
  { id: 'mars', name: 'Mars', type: 'Rocky', a: 1.524, d: 6779, m: 0.107, T: 1.8808, g: 3.71, day: 24.62, temp: -65, moons: '2', color: '#f87171', note: 'A cold, dry desert world with the tallest volcano in the solar system. A Mars day is only about 40 minutes longer than ours.' },
  { id: 'jupiter', name: 'Jupiter', type: 'Gas giant', a: 5.203, d: 139820, m: 317.8, T: 11.862, g: 24.79, day: 9.93, temp: -110, moons: 'about 95 (the number grows as more are found)', color: '#fb923c', note: 'The largest planet: all the others would fit inside it. It spins in under 10 hours, so its clouds are stretched into bands.' },
  { id: 'saturn', name: 'Saturn', type: 'Gas giant', a: 9.537, d: 116460, m: 95.16, T: 29.457, g: 10.44, day: 10.66, temp: -140, moons: 'well over 100 (the number grows)', color: '#fcd34d', note: 'Famous for its rings of ice and rock. Its average density is less than water’s.' },
  { id: 'uranus', name: 'Uranus', type: 'Ice giant', a: 19.19, d: 50724, m: 14.54, T: 84.01, g: 8.87, day: -17.24, temp: -195, moons: 'about 28', color: '#67e8f9', note: 'It is tipped on its side, so each pole gets about 42 years of sunlight followed by 42 years of darkness.' },
  { id: 'neptune', name: 'Neptune', type: 'Ice giant', a: 30.07, d: 49244, m: 17.15, T: 164.8, g: 11.15, day: 16.11, temp: -200, moons: 'about 16', color: '#818cf8', note: 'The farthest planet, with the fastest winds measured in the solar system. One Neptune year is almost 165 Earth years.' },
];
export const AU_KM = 149597870.7, C_KM_S = 299792.458;
export const weightOn = (massKg, g) => massKg * g;
export const lightMinutes = (aAU) => (aAU * AU_KM) / C_KM_S / 60;
export const ageOn = (ageYears, periodYears) => ageYears / periodYears;
export const circularSpeed = (aAU) => V_EARTH_ORBIT / Math.sqrt(aAU); // km/s
