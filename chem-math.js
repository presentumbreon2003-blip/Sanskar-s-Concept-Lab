// Pure chemistry calculations (no DOM) — used by the Chemistry Lab simulations and unit-tested in /tests.
export const KW = 1e-14;          // ionic product of water at 25 °C
export const R_GAS = 8.314;       // J / (mol·K)
export const R_KPA = 8.314;       // L·kPa / (mol·K)  (same number: 1 J = 1 L·kPa)

/* ---------- Elements 1–20 (plus a few common ones for equations) ---------- */
// [Z, symbol, name, atomic mass (u), most common mass number, category]
const E20 = [
  [1, 'H', 'Hydrogen', 1.008, 1, 'Non-metal'], [2, 'He', 'Helium', 4.003, 4, 'Noble gas'], [3, 'Li', 'Lithium', 6.94, 7, 'Metal'], [4, 'Be', 'Beryllium', 9.012, 9, 'Metal'],
  [5, 'B', 'Boron', 10.81, 11, 'Metalloid'], [6, 'C', 'Carbon', 12.011, 12, 'Non-metal'], [7, 'N', 'Nitrogen', 14.007, 14, 'Non-metal'], [8, 'O', 'Oxygen', 15.999, 16, 'Non-metal'],
  [9, 'F', 'Fluorine', 18.998, 19, 'Non-metal'], [10, 'Ne', 'Neon', 20.18, 20, 'Noble gas'], [11, 'Na', 'Sodium', 22.99, 23, 'Metal'], [12, 'Mg', 'Magnesium', 24.305, 24, 'Metal'],
  [13, 'Al', 'Aluminium', 26.982, 27, 'Metal'], [14, 'Si', 'Silicon', 28.085, 28, 'Metalloid'], [15, 'P', 'Phosphorus', 30.974, 31, 'Non-metal'], [16, 'S', 'Sulphur', 32.06, 32, 'Non-metal'],
  [17, 'Cl', 'Chlorine', 35.45, 35, 'Non-metal'], [18, 'Ar', 'Argon', 39.948, 40, 'Noble gas'], [19, 'K', 'Potassium', 39.098, 39, 'Metal'], [20, 'Ca', 'Calcium', 40.078, 40, 'Metal'],
];
export const ELEMENTS = E20.map(([z, symbol, name, mass, A, category]) => ({ z, symbol, name, mass, A, category }));
const EXTRA_MASS = { Fe: 55.845, Cu: 63.546, Zn: 65.38, Ag: 107.868, Pb: 207.2 };
export const ATOMIC_MASS = { ...Object.fromEntries(ELEMENTS.map((e) => [e.symbol, e.mass])), ...EXTRA_MASS };

/** Distribute electrons into shells K, L, M, N using the school rule: 2, 8, 8, then 2 (for the first 20 elements). */
export function shellConfig(electrons) {
  const caps = [2, 8, 8, 18]; const out = []; let left = Math.max(0, electrons);
  for (const c of caps) { if (left <= 0) break; const k = Math.min(c, left); out.push(k); left -= k; }
  // Elements 19 and 20 put their last electrons in the N shell, not in M (M holds 8 before N starts for Z ≤ 20).
  return out;
}
/** Valence electrons and valency (combining capacity) from a shell configuration. */
export function valence(config) {
  const outer = config.length ? config[config.length - 1] : 0, full = config.length === 1 ? outer === 2 : outer === 8;
  const valency = full ? 0 : outer <= 4 ? outer : 8 - outer;
  return { valenceElectrons: outer, valency, stable: full };
}
/** Properties of an atom/ion with `charge` (+ for cation, − for anion) and `neutrons`. */
export function atomInfo(z, { charge = 0, neutrons } = {}) {
  const el = ELEMENTS[z - 1], n = neutrons ?? el.A - z, electrons = z - charge;
  const config = shellConfig(electrons);
  return { ...el, protons: z, neutrons: n, electrons, charge, massNumber: z + n, config, ...valence(shellConfig(z)), ionConfig: config };
}

/* ---------- Chemical formulas and equations ---------- */
/** Count atoms in a formula such as "Ca(OH)2" or "Al2(SO4)3". Returns an object {Ca: 1, O: 2, H: 2}. Throws on bad input. */
export function parseFormula(formula) {
  const s = String(formula).replace(/\s+/g, '');
  if (!s) throw new Error('Empty formula');
  let i = 0;
  function group(closing) {
    const counts = {};
    while (i < s.length) {
      const ch = s[i];
      if (ch === '(') { i++; const inner = group(true); const n = number(); for (const k in inner) counts[k] = (counts[k] || 0) + inner[k] * n; }
      else if (ch === ')') { if (!closing) throw new Error('Unmatched )'); i++; return counts; }
      else if (/[A-Z]/.test(ch)) { let sym = ch; i++; if (i < s.length && /[a-z]/.test(s[i])) sym += s[i++]; if (!(sym in ATOMIC_MASS)) throw new Error('Unknown element ' + sym); counts[sym] = (counts[sym] || 0) + number(); }
      else throw new Error('Unexpected "' + ch + '"');
    }
    if (closing) throw new Error('Missing )');
    return counts;
  }
  function number() { let d = ''; while (i < s.length && /[0-9]/.test(s[i])) d += s[i++]; return d ? parseInt(d, 10) : 1; }
  return group(false);
}
export const molarMass = (formula) => Object.entries(parseFormula(formula)).reduce((m, [el, n]) => m + ATOMIC_MASS[el] * n, 0);

/** Atoms of each element on one side given coefficients. */
export function countSide(species, coeffs) {
  const t = {}; species.forEach((f, i) => { const a = parseFormula(f); for (const el in a) t[el] = (t[el] || 0) + a[el] * coeffs[i]; });
  return t;
}
/** Check an equation. Returns per-element counts, whether it is balanced and the masses of each side. */
export function checkEquation(reactants, products, rc, pc) {
  const L = countSide(reactants, rc), Rr = countSide(products, pc), els = [...new Set([...Object.keys(L), ...Object.keys(Rr)])];
  const rows = els.map((el) => ({ el, left: L[el] || 0, right: Rr[el] || 0, ok: (L[el] || 0) === (Rr[el] || 0) }));
  const mass = (sp, c) => sp.reduce((m, f, i) => m + molarMass(f) * c[i], 0);
  return { rows, balanced: rows.every((r) => r.ok) && rc.every((c) => c > 0) && pc.every((c) => c > 0), massLeft: mass(reactants, rc), massRight: mass(products, pc) };
}

// small exact fractions so the balancing algorithm has no rounding error
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const frac = (n, d = 1) => { const g = gcd(n, d) * (d < 0 ? -1 : 1); return [n / g, d / g]; };
const fmul = (a, b) => frac(a[0] * b[0], a[1] * b[1]), fsub = (a, b) => frac(a[0] * b[1] - b[0] * a[1], a[1] * b[1]), fdiv = (a, b) => frac(a[0] * b[1], a[1] * b[0]);
/** Find the smallest whole-number coefficients that balance the equation, or null if there is not exactly one solution. */
export function balance(reactants, products) {
  const species = [...reactants, ...products], n = species.length;
  const atoms = species.map(parseFormula), els = [...new Set(atoms.flatMap((a) => Object.keys(a)))];
  let M = els.map((el) => atoms.map((a, j) => frac((a[el] || 0) * (j < reactants.length ? 1 : -1))));
  const pivots = []; let row = 0;
  for (let col = 0; col < n && row < M.length; col++) {
    let p = row; while (p < M.length && M[p][col][0] === 0) p++;
    if (p === M.length) continue;
    [M[row], M[p]] = [M[p], M[row]];
    const pv = M[row][col]; M[row] = M[row].map((v) => fdiv(v, pv));
    for (let r = 0; r < M.length; r++) if (r !== row && M[r][col][0] !== 0) { const f = M[r][col]; M[r] = M[r].map((v, c) => fsub(v, fmul(f, M[row][c]))); }
    pivots.push(col); row++;
  }
  const free = [...Array(n).keys()].filter((c) => !pivots.includes(c));
  if (free.length !== 1) return null;
  const f = free[0], sol = Array(n).fill(null).map(() => frac(0)); sol[f] = frac(1);
  pivots.forEach((pc, r) => { sol[pc] = frac(-M[r][f][0], M[r][f][1]); });
  const lcm = sol.reduce((l, v) => (l * v[1]) / gcd(l, v[1]), 1);
  let ints = sol.map((v) => (v[0] * lcm) / v[1]);
  const g = ints.reduce((a, b) => gcd(a, b), 0); ints = ints.map((v) => v / g);
  if (ints.every((v) => v < 0)) ints = ints.map((v) => -v);
  return ints.every((v) => v > 0) ? ints : null;
}

/* ---------- Acids, bases and titration ---------- */
export const pHFromH = (h) => -Math.log10(h);
/** pH of a strong acid of concentration c (mol/L), including water's own ions. */
export function strongAcidPH(c) { const h = (c + Math.sqrt(c * c + 4 * KW)) / 2; return pHFromH(h); }
export function strongBasePH(c) { const oh = (c + Math.sqrt(c * c + 4 * KW)) / 2; return 14 - pHFromH(oh) * 1; }
/**
 * pH during titration of `Va` mL of acid (conc Ca, mol/L) with base (conc Cb) when Vb mL has been added.
 * Strong acid if Ka is null/undefined, otherwise a weak monoprotic acid with acid constant Ka. Solves the exact charge balance.
 */
export function titrationPH({ Ca, Va, Cb, Vb, Ka = null }) {
  const V = (Va + Vb) / 1000, nA = (Ca * Va) / 1000, nB = (Cb * Vb) / 1000;
  if (Ka == null) { const net = (nA - nB) / V; const h = (net + Math.sqrt(net * net + 4 * KW)) / 2; return pHFromH(h); }
  const ct = nA / V, na = nB / V;
  const f = (h) => h + na - (ct * Ka) / (Ka + h) - KW / h;     // charge balance: [H+] + [Na+] − [A−] − [OH−] = 0
  let lo = 1e-14, hi = 1; for (let i = 0; i < 200; i++) { const mid = Math.sqrt(lo * hi); (f(mid) > 0 ? (hi = mid) : (lo = mid)); }
  return pHFromH(Math.sqrt(lo * hi));
}
export const equivalenceVolume = ({ Ca, Va, Cb }) => (Ca * Va) / Cb;
export const INDICATORS = {
  phenolphthalein: { name: 'Phenolphthalein', low: 8.2, high: 10.0, acidColour: '#e5e7eb', baseColour: '#ec4899', acidName: 'colourless', baseName: 'pink' },
  methylOrange: { name: 'Methyl orange', low: 3.1, high: 4.4, acidColour: '#ef4444', baseColour: '#facc15', acidName: 'red', baseName: 'yellow' },
  litmus: { name: 'Litmus', low: 5.0, high: 8.0, acidColour: '#ef4444', baseColour: '#3b82f6', acidName: 'red', baseName: 'blue' },
};
export function indicatorState(key, pH) {
  const ind = INDICATORS[key]; const t = Math.min(1, Math.max(0, (pH - ind.low) / (ind.high - ind.low)));
  return { t, colourName: t < 0.15 ? ind.acidName : t > 0.85 ? ind.baseName : 'in between (changing)', changing: t >= 0.15 && t <= 0.85 };
}
export const phNature = (pH) => (pH < 6.95 ? 'acidic' : pH > 7.05 ? 'basic (alkaline)' : 'neutral');

/* ---------- Gases ---------- */
/** Ideal gas PV = nRT with P in kPa, V in litres, n in mol, T in kelvin. Solve for the variable named `find`. */
export function idealGas({ P, V, n, T }, find) {
  switch (find) {
    case 'P': return (n * R_KPA * T) / V;
    case 'V': return (n * R_KPA * T) / P;
    case 'n': return (P * V) / (R_KPA * T);
    case 'T': return (P * V) / (n * R_KPA);
    default: throw new Error('find must be P, V, n or T');
  }
}
export const celsiusToKelvin = (c) => c + 273.15;
/** Root-mean-square speed of gas molecules, m/s, for molar mass M (g/mol) at T kelvin. */
export const rmsSpeed = (M, T) => Math.sqrt((3 * R_GAS * T) / (M / 1000));

/* ---------- Reaction rates ---------- */
/** Arrhenius equation: rate constant k = A·exp(−Ea / RT) with Ea in kJ/mol. */
export const arrhenius = (A, EaKJ, T) => A * Math.exp((-EaKJ * 1000) / (R_GAS * T));
/** First-order decay of concentration. */
export const firstOrder = (c0, k, t) => c0 * Math.exp(-k * t);
export const halfLife = (k) => Math.LN2 / k;
