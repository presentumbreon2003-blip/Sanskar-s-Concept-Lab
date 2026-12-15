// Pure engineering calculations (no DOM): levers, pulleys, gears, beams and logic gates.
export const g = 9.81;

// ---------- Lever ----------
export function leverClass(xf, xl, xe) {
  if ((xl - xf) * (xe - xf) < 0) return 1;           // fulcrum between load and effort
  return Math.abs(xl - xf) < Math.abs(xe - xf) ? 2 : 3; // load nearer the fulcrum = class 2, effort nearer = class 3
}
export const leverMA = (xf, xl, xe) => Math.abs(xe - xf) / Math.abs(xl - xf);
/** Effort force (N) that just balances a load of m kg. */
export const leverEffort = (xf, xl, xe, m) => (m * g * Math.abs(xl - xf)) / Math.abs(xe - xf);
/** Net turning moment (N·m, positive = effort side wins) for an applied effort force F. Directions follow the lever class. */
export function leverTorques(xf, xl, xe, m, F) { const cls = leverClass(xf, xl, xe), load = m * g * Math.abs(xl - xf), eff = F * Math.abs(xe - xf); return { cls, load, effort: eff, net: eff - load }; }

// ---------- Pulley ----------
export const pulleyEffort = (m, n, eff = 1) => (m * g) / (n * eff);
export const ropePulled = (n, lift) => n * lift;
/** Efficiency = useful work out / work in. */
export const efficiency = (m, lift, F, pulled) => (m * g * lift) / (F * pulled);

// ---------- Gears ----------
/** stages: array of [drivingTeeth, drivenTeeth]. Returns overall ratio, output rpm, torque multiplication and direction. */
export function gearTrain(stages, rpmIn, torqueIn, eff = 1) {
  const ratio = stages.reduce((r, [a, b]) => r * (b / a), 1);
  return { ratio, rpmOut: rpmIn / ratio, torqueOut: torqueIn * ratio * Math.pow(eff, stages.length), reversed: stages.length % 2 === 1, powerIn: torqueIn * rpmIn * 2 * Math.PI / 60 };
}
export const gearRadius = (teeth, module_ = 1) => (teeth * module_) / 2;

// ---------- Beam (simply supported, point load) ----------
export const MATERIALS = { steel: { name: 'Steel', E: 200e9, yield: 250e6 }, aluminium: { name: 'Aluminium', E: 70e9, yield: 150e6 }, wood: { name: 'Pine wood', E: 10e9, yield: 40e6 }, plastic: { name: 'Plastic (PVC)', E: 3e9, yield: 40e6 } };
export const inertia = (b, h) => (b * Math.pow(h, 3)) / 12; // rectangle: m⁴
/** Deflection (m, downwards positive) at x for a point load P at a, beam length L. */
export function deflection(x, L, a, P, E, I) {
  const b = L - a;
  if (x <= a) return (P * b * x * (L * L - b * b - x * x)) / (6 * E * I * L);
  return (P * a * (L - x) * (L * L - a * a - (L - x) * (L - x))) / (6 * E * I * L);
}
export function bendingMoment(x, L, a, P) { const R1 = (P * (L - a)) / L; return x <= a ? R1 * x : R1 * x - P * (x - a); }
export function beamAnalysis({ L, a, P, material, b, h }) {
  const mat = MATERIALS[material], I = inertia(b, h), R1 = (P * (L - a)) / L, R2 = (P * a) / L, Mmax = (P * a * (L - a)) / L, sigma = (Mmax * (h / 2)) / I;
  let dmax = 0, xmax = 0; const n = 400; for (let i = 0; i <= n; i++) { const x = (L * i) / n, d = deflection(x, L, a, P, mat.E, I); if (d > dmax) { dmax = d; xmax = x; } }
  return { I, R1, R2, Mmax, sigma, dmax, xmax, safety: mat.yield / sigma, E: mat.E, yield: mat.yield, fails: sigma > mat.yield };
}

// ---------- Logic gates ----------
export const GATES = {
  AND: (a, b) => a & b, OR: (a, b) => a | b, NAND: (a, b) => 1 - (a & b), NOR: (a, b) => 1 - (a | b), XOR: (a, b) => a ^ b, XNOR: (a, b) => 1 - (a ^ b),
};
export const NOT = (a) => 1 - a;
/** Circuits take [A, B] and return named outputs. */
export const CIRCUITS = {
  AND: { name: 'AND gate', outs: ['Q'], f: (a, b) => ({ Q: a & b }), note: 'Q is 1 only when both inputs are 1.' },
  OR: { name: 'OR gate', outs: ['Q'], f: (a, b) => ({ Q: a | b }), note: 'Q is 1 when at least one input is 1.' },
  NOT: { name: 'NOT gate (uses A only)', outs: ['Q'], f: (a) => ({ Q: 1 - a }), note: 'Q is the opposite of A.' },
  NAND: { name: 'NAND gate', outs: ['Q'], f: (a, b) => ({ Q: 1 - (a & b) }), note: 'NAND is AND followed by NOT.' },
  NOR: { name: 'NOR gate', outs: ['Q'], f: (a, b) => ({ Q: 1 - (a | b) }), note: 'NOR is OR followed by NOT.' },
  XOR: { name: 'XOR gate', outs: ['Q'], f: (a, b) => ({ Q: a ^ b }), note: 'Q is 1 when the inputs are different.' },
  HALF: { name: 'Half adder', outs: ['Sum', 'Carry'], f: (a, b) => ({ Sum: a ^ b, Carry: a & b }), note: 'Adds two bits: Sum = A XOR B, Carry = A AND B.' },
};
export function truthTable(key) { const c = CIRCUITS[key], rows = []; for (let a = 0; a <= 1; a++) for (let b = 0; b <= 1; b++) rows.push({ a, b, out: c.f(a, b) }); return key === 'NOT' ? rows.filter((r) => r.b === 0) : rows; }
