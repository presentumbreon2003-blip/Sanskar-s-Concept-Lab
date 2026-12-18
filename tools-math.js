// Pure maths behind the Scientific Tools page. No DOM here, so every function can be unit-tested.

/* ---------------- Expression calculator (no eval) ---------------- */
const FUNCS = {
  sin: 'trig', cos: 'trig', tan: 'trig', asin: 'inv', acos: 'inv', atan: 'inv',
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, ln: Math.log, log: Math.log10, log2: Math.log2,
  sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, exp: Math.exp, floor: Math.floor, ceil: Math.ceil, round: Math.round,
};
const CONSTS = { pi: Math.PI, e: Math.E, tau: 2 * Math.PI };
export const CALC_FUNCTIONS = Object.keys(FUNCS);

function tokenize(src) {
  const s = String(src).replace(/×/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/\s+/g, '');
  const out = []; let i = 0;
  while (i < s.length) {
    const c = s[i];
    const num = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i));
    if (num && /[\d.]/.test(c)) { // an "e" only belongs to the number if digits follow it (so 2e is 2 × e)
      out.push({ t: 'num', v: parseFloat(num[0]) }); i += num[0].length; continue;
    }
    const id = /^(log2|[a-z]+)/i.exec(s.slice(i));
    if (id) { out.push({ t: 'id', v: id[0].toLowerCase() }); i += id[0].length; continue; }
    if ('+-*/^()!%'.includes(c)) { out.push({ t: c }); i++; continue; }
    throw new Error(`Unexpected "${c}"`);
  }
  return out;
}

export function evaluate(expr, { angle = 'deg', vars = {}, ans = 0 } = {}) {
  const toks = tokenize(expr); let p = 0;
  if (!toks.length) throw new Error('Type an expression');
  const peek = () => toks[p], eat = (t) => (toks[p] && toks[p].t === t ? toks[p++] : null);
  const rad = (x) => (angle === 'deg' ? (x * Math.PI) / 180 : x), fromRad = (x) => (angle === 'deg' ? (x * 180) / Math.PI : x);
  const clean = (x) => (Math.abs(x) < 1e-12 ? 0 : x);
  function expr_() {
    let v = term();
    for (;;) { if (eat('+')) v += term(); else if (eat('-')) v -= term(); else return v; }
  }
  function term() {
    let v = unary();
    for (;;) {
      if (eat('*')) v *= unary();
      else if (eat('/')) { const d = unary(); if (d === 0) throw new Error('Division by zero'); v /= d; }
      else { const n = peek(); if (n && (n.t === 'num' || n.t === 'id' || n.t === '(')) v *= unary(); else return v; } // implicit multiplication: 2pi, 3(4+1)
    }
  }
  function unary() { if (eat('-')) return -unary(); if (eat('+')) return unary(); return power(); }
  function power() { const b = postfix(); if (eat('^')) { const e = unary(); const r = Math.pow(b, e); if (!Number.isFinite(r)) throw new Error('Result is not a real number'); return r; } return b; }
  function postfix() {
    let v = primary();
    for (;;) {
      if (eat('!')) { if (!Number.isInteger(v) || v < 0 || v > 170) throw new Error('Factorial needs a whole number from 0 to 170'); let f = 1; for (let k = 2; k <= v; k++) f *= k; v = f; }
      else if (eat('%')) v /= 100;
      else return v;
    }
  }
  function primary() {
    const t = toks[p++];
    if (!t) throw new Error('The expression ends too early');
    if (t.t === 'num') return t.v;
    if (t.t === '(') { const v = expr_(); if (!eat(')')) throw new Error('Missing closing bracket )'); return v; }
    if (t.t === 'id') {
      if (t.v in vars) return vars[t.v];
      if (t.v === 'ans') return ans;
      if (t.v in CONSTS && !(peek() && peek().t === '(' && t.v in FUNCS)) return CONSTS[t.v];
      if (t.v in FUNCS) {
        let arg; if (eat('(')) { arg = expr_(); if (!eat(')')) throw new Error('Missing closing bracket )'); } else arg = unary();
        const f = FUNCS[t.v]; let r;
        if (f === 'trig') {
          const a = rad(arg);
          if (t.v === 'tan' && Math.abs(Math.cos(a)) < 1e-12) throw new Error('tan is undefined here');
          r = clean(Math[t.v](a));
        } else if (f === 'inv') {
          if ((t.v === 'asin' || t.v === 'acos') && Math.abs(arg) > 1) throw new Error(`${t.v} needs a value from −1 to 1`);
          r = fromRad(Math[t.v](arg));
        } else {
          if (t.v === 'ln' || t.v === 'log' || t.v === 'log2') { if (arg <= 0) throw new Error('Logarithm needs a positive number'); }
          if (t.v === 'sqrt' && arg < 0) throw new Error('Square root of a negative number is not real');
          r = f(arg);
        }
        if (!Number.isFinite(r)) throw new Error('Result is too large or undefined');
        return r;
      }
      throw new Error(`Unknown name "${t.v}"`);
    }
    throw new Error(`Unexpected "${t.t}"`);
  }
  const v = expr_();
  if (p < toks.length) throw new Error(`Unexpected "${toks[p].t === 'num' ? toks[p].v : toks[p].t === 'id' ? toks[p].v : toks[p].t}"`);
  if (!Number.isFinite(v)) throw new Error('Result is too large or undefined');
  return parseFloat(v.toPrecision(12)); // removes 0.1 + 0.2 style noise
}

/* ---------------- Unit conversion ---------------- */
export const UNITS = {
  length: { name: 'Length', units: { m: 1, km: 1000, cm: 0.01, mm: 0.001, 'µm': 1e-6, nm: 1e-9, inch: 0.0254, ft: 0.3048, yd: 0.9144, mile: 1609.344, AU: 1.495978707e11, 'light-year': 9.4607304725808e15 } },
  mass: { name: 'Mass', units: { kg: 1, g: 0.001, mg: 1e-6, tonne: 1000, lb: 0.45359237, oz: 0.028349523125 } },
  time: { name: 'Time', units: { s: 1, ms: 0.001, min: 60, h: 3600, day: 86400, week: 604800, year: 31557600 } },
  area: { name: 'Area', units: { 'm²': 1, 'km²': 1e6, 'cm²': 1e-4, hectare: 1e4, acre: 4046.8564224, 'ft²': 0.09290304, 'in²': 6.4516e-4 } },
  volume: { name: 'Volume', units: { 'm³': 1, litre: 1e-3, mL: 1e-6, 'cm³': 1e-6, 'gallon (US)': 3.785411784e-3, 'ft³': 0.028316846592 } },
  speed: { name: 'Speed', units: { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704, knot: 1852 / 3600, 'ft/s': 0.3048, 'speed of light': 299792458 } },
  acceleration: { name: 'Acceleration', units: { 'm/s²': 1, 'cm/s²': 0.01, 'ft/s²': 0.3048, g: 9.80665 } },
  force: { name: 'Force', units: { N: 1, kN: 1000, dyne: 1e-5, kgf: 9.80665, lbf: 4.4482216152605 } },
  pressure: { name: 'Pressure', units: { Pa: 1, kPa: 1000, bar: 1e5, atm: 101325, mmHg: 133.322387415, psi: 6894.757293168 } },
  energy: { name: 'Energy', units: { J: 1, kJ: 1000, cal: 4.184, kcal: 4184, eV: 1.602176634e-19, Wh: 3600, kWh: 3.6e6, BTU: 1055.05585262 } },
  power: { name: 'Power', units: { W: 1, kW: 1000, MW: 1e6, hp: 745.69987158227 } },
  temperature: { name: 'Temperature', units: { '°C': 0, K: 0, '°F': 0 } },
};
const toKelvin = { '°C': (v) => v + 273.15, K: (v) => v, '°F': (v) => ((v - 32) * 5) / 9 + 273.15 };
const fromKelvin = { '°C': (k) => k - 273.15, K: (k) => k, '°F': (k) => ((k - 273.15) * 9) / 5 + 32 };

export function convert(value, from, to, category) {
  const cat = UNITS[category];
  if (!cat) throw new Error('Unknown category');
  if (!(from in cat.units) || !(to in cat.units)) throw new Error('Unknown unit');
  if (category === 'temperature') {
    const k = toKelvin[from](value);
    if (k < -1e-9) throw new Error('That is below absolute zero');
    return fromKelvin[to](k);
  }
  return (value * cat.units[from]) / cat.units[to];
}

/* ---------------- Significant figures and scientific notation ---------------- */
// Parses "1.5e3", "1.5 x 10^3", "1.5×10^-3" or a plain number.
export function parseNumber(str) {
  const s = String(str).trim().replace(/,/g, '').replace(/[−–]/g, '-').replace(/\s+/g, '');
  const m = /^([+-]?(?:\d+\.?\d*|\.\d+))(?:[x×*]10\^?([+-]?\d+))$/i.exec(s);
  if (m) return parseFloat(m[1]) * Math.pow(10, parseInt(m[2], 10));
  if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s)) return NaN;
  return parseFloat(s);
}

export function countSigFigs(str) {
  let s = String(str).trim().replace(/,/g, '').replace(/^[+-]/, '');
  const sci = /^([\d.]+)(?:e[+-]?\d+|[x×*]10\^?[+-]?\d+)$/i.exec(s.replace(/\s+/g, ''));
  if (sci) s = sci[1];
  if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
  if (!s.includes('.')) { const t = s.replace(/^0+/, '').replace(/0+$/, ''); return t.length || 1; } // trailing zeros of a whole number are not counted
  const digits = s.replace('.', '').replace(/^0+/, '');
  return digits.length || 1; // trailing zeros after the point count; leading zeros never do
}

export function decimalPlaces(str) {
  let s = String(str).trim().replace(/,/g, '').replace(/^[+-]/, '').replace(/e[+-]?\d+$/i, '');
  if (s.includes('.')) return s.split('.')[1].length;
  const z = /0+$/.exec(s); return z && s.replace(/0+$/, '') !== '' ? -z[0].length : 0;
}

export function roundSig(x, n) { if (x === 0 || !Number.isFinite(x)) return x; return Number(x.toPrecision(Math.max(1, Math.min(21, n)))); }

export function formatSig(x, n) {
  if (!Number.isFinite(x)) return String(x);
  if (x === 0) return n > 1 ? '0.' + '0'.repeat(n - 1) : '0';
  const r = Number(x.toPrecision(n)), e = Math.floor(Math.log10(Math.abs(r))), dec = n - 1 - e;
  if (dec >= 0) return r.toFixed(Math.min(100, dec));
  return String(Math.round(r)); // e.g. 1200 rounded to 2 sig figs; the scientific form removes any doubt
}

export function toScientific(x, digits = 3) {
  if (x === 0) return { mantissa: '0', exponent: 0, text: '0' };
  const [m, e] = x.toExponential(Math.max(0, Math.min(20, digits))).split('e'); const exp = parseInt(e, 10);
  return { mantissa: m, exponent: exp, text: `${m} × 10^${exp}` };
}

// Add/subtract: keep the fewest decimal places. Multiply/divide: keep the fewest significant figures.
export function sigFigArithmetic(aStr, bStr, op) {
  const a = parseNumber(aStr), b = parseNumber(bStr);
  if (Number.isNaN(a) || Number.isNaN(b)) throw new Error('Enter two valid numbers');
  if (op === '/' && b === 0) throw new Error('Division by zero');
  const raw = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : a / b;
  if (op === '+' || op === '-') {
    const dp = Math.min(decimalPlaces(aStr), decimalPlaces(bStr)), f = Math.pow(10, dp);
    const r = Math.round(raw * f) / f;
    return { raw, rule: 'decimal places', keep: dp, result: dp >= 0 ? r.toFixed(dp) : String(r), value: r };
  }
  const n = Math.min(countSigFigs(aStr), countSigFigs(bStr));
  return { raw, rule: 'significant figures', keep: n, result: formatSig(raw, n), value: roundSig(raw, n) };
}

/* ---------------- Percent, ratio, proportion, triple solvers ---------------- */
export const percentOf = (p, x) => (p / 100) * x;
export const whatPercent = (a, b) => { if (b === 0) throw new Error('The total cannot be zero'); return (a / b) * 100; };
export const percentChange = (from, to) => { if (from === 0) throw new Error('The starting value cannot be zero'); return ((to - from) / Math.abs(from)) * 100; };
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export function simplifyRatio(a, b) {
  const dec = Math.max(decimalPlaces(String(a)), decimalPlaces(String(b)), 0), f = Math.pow(10, Math.min(dec, 6));
  const x = Math.round(a * f), y = Math.round(b * f);
  if (!Number.isFinite(x) || !Number.isFinite(y) || (x === 0 && y === 0)) throw new Error('Enter two numbers that are not both zero');
  const g = gcd(x, y) || 1; return { a: x / g, b: y / g, decimal: y === 0 ? Infinity : x / y };
}
// a / b = c / x  →  x = b c / a
export function solveProportion(a, b, c) { if (a === 0) throw new Error('The first number cannot be zero'); return (b * c) / a; }
// For q = n / d (density = mass / volume, speed = distance / time): leave exactly one value blank (null).
export function solveTriple({ q = null, n = null, d = null }) {
  const blanks = [q, n, d].filter((v) => v === null || Number.isNaN(v)).length;
  if (blanks !== 1) throw new Error('Leave exactly one box empty');
  if (q === null || Number.isNaN(q)) { if (d === 0) throw new Error('Cannot divide by zero'); return { q: n / d }; }
  if (n === null || Number.isNaN(n)) return { n: q * d };
  if (q === 0) throw new Error('The ratio cannot be zero when solving for the bottom value'); return { d: n / q };
}

/* ---------------- Graph helpers ---------------- */
export function sampleFunction(expr, xmin, xmax, n = 400, angle = 'rad') {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const x = xmin + ((xmax - xmin) * i) / n;
    try { pts.push([x, evaluate(expr, { angle, vars: { x } })]); } catch { pts.push([x, NaN]); }
  }
  return pts;
}
export function linearFit(pts) {
  const n = pts.length; if (n < 2) throw new Error('Need at least two points');
  const sx = pts.reduce((a, p) => a + p[0], 0), sy = pts.reduce((a, p) => a + p[1], 0), sxx = pts.reduce((a, p) => a + p[0] * p[0], 0), sxy = pts.reduce((a, p) => a + p[0] * p[1], 0);
  const den = n * sxx - sx * sx; if (Math.abs(den) < 1e-300) throw new Error('All x values are the same');
  const m = (n * sxy - sx * sy) / den, c = (sy - m * sx) / n, my = sy / n;
  const ssTot = pts.reduce((a, p) => a + (p[1] - my) ** 2, 0), ssRes = pts.reduce((a, p) => a + (p[1] - (m * p[0] + c)) ** 2, 0);
  return { m, c, r2: ssTot === 0 ? 1 : 1 - ssRes / ssTot };
}
export function niceTicks(min, max, count = 6) {
  if (!(max > min)) { max = min + 1; }
  const raw = (max - min) / count, mag = Math.pow(10, Math.floor(Math.log10(raw))), norm = raw / mag;
  const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag, out = [];
  for (let t = Math.ceil(min / step - 1e-9) * step; t <= max + step * 1e-9; t += step) out.push(parseFloat(t.toPrecision(12)));
  return out;
}
export function parseList(str) {
  return String(str).split(/[\s,;]+/).filter(Boolean).map(Number);
}
