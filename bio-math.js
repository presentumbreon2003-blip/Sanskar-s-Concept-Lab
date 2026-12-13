// Pure biology calculations (no DOM) so they can be unit-tested in Node.

/** Small seeded random generator (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------- Genetics (Mendelian, complete dominance) ----------
/** Genes are written as pairs of letters, e.g. 'Tt' or 'TtRr'. Gene 1 is height (T), gene 2 is seed shape (R). */
export const TRAITS = [
  { letter: 'T', dominant: 'Tall', recessive: 'Dwarf', name: 'Plant height' },
  { letter: 'R', dominant: 'Round', recessive: 'Wrinkled', name: 'Seed shape' },
];
export function genesOf(genotype) {
  if (typeof genotype !== 'string' || genotype.length % 2 !== 0 || genotype.length === 0) throw new Error('Genotype must be pairs of letters');
  const genes = [];
  for (let i = 0; i < genotype.length; i += 2) genes.push([genotype[i], genotype[i + 1]]);
  genes.forEach(([x, y], i) => { const L = TRAITS[i]?.letter; if (!L || x.toUpperCase() !== L || y.toUpperCase() !== L) throw new Error('Unexpected allele in ' + genotype); });
  return genes;
}
/** Gametes as in a textbook Punnett square: each parent gives 2^(heterozygous or homozygous genes) boxes, duplicates kept. */
export function gametes(genotype) {
  const genes = genesOf(genotype);
  let out = [''];
  for (const [x, y] of genes) out = out.flatMap((g) => [g + x, g + y]);
  return out;
}
const sortPair = (a, b) => (a === a.toUpperCase() && b !== b.toUpperCase() ? a + b : b === b.toUpperCase() && a !== a.toUpperCase() ? b + a : a + b);
export function combine(g1, g2) { let s = ''; for (let i = 0; i < g1.length; i++) s += sortPair(g1[i], g2[i]); return s; }
export function phenotype(genotype) {
  return genesOf(genotype).map(([x, y], i) => (x === x.toUpperCase() || y === y.toUpperCase() ? TRAITS[i].dominant : TRAITS[i].recessive)).join(', ');
}
/** Full Punnett analysis for two parent genotypes. */
export function punnett(p1, p2) {
  if (genesOf(p1).length !== genesOf(p2).length) throw new Error('Parents must have the same number of genes');
  const gam1 = gametes(p1), gam2 = gametes(p2);
  const grid = gam1.map((a) => gam2.map((b) => combine(a, b)));
  const genotypes = {}, phenotypes = {};
  grid.flat().forEach((gt) => { genotypes[gt] = (genotypes[gt] || 0) + 1; const ph = phenotype(gt); phenotypes[ph] = (phenotypes[ph] || 0) + 1; });
  return { gam1, gam2, grid, total: gam1.length * gam2.length, genotypes, phenotypes };
}
export function simulateOffspring(p1, p2, n, random) {
  const g1 = gametes(p1), g2 = gametes(p2), genotypes = {}, phenotypes = {};
  for (let i = 0; i < n; i++) { const gt = combine(g1[Math.floor(random() * g1.length)], g2[Math.floor(random() * g2.length)]); genotypes[gt] = (genotypes[gt] || 0) + 1; const ph = phenotype(gt); phenotypes[ph] = (phenotypes[ph] || 0) + 1; }
  return { genotypes, phenotypes, n };
}

// ---------- Photosynthesis (Blackman limiting-factor model) ----------
/** Temperature factor: doubles per 10 °C up to 30 °C, then falls to zero at 45 °C as enzymes denature. */
export function tempFactor(T, opt = 30, width = 15) {
  if (T <= 0) return 0;
  if (T <= opt) return Math.pow(2, (T - opt) / 10);
  return Math.max(0, 1 - Math.pow((T - opt) / width, 2));
}
/** Light I in % of the maximum lamp, CO₂ in % of air, T in °C. Returns relative rate (arbitrary units) and the limiting factor. */
export function photosynthesis({ I, C, T }) {
  const light = 0.6 * I, co2 = 1000 * C, temp = 60 * tempFactor(T);
  const rate = Math.min(light, co2, temp);
  const limiting = rate === light ? 'light' : rate === co2 ? 'carbon dioxide' : 'temperature';
  return { rate, light, co2, temp, limiting };
}

// ---------- Population growth ----------
export const exponentialGrowth = (N0, r, t) => N0 * Math.exp(r * t);
export const logisticGrowth = (N0, r, K, t) => K / (1 + ((K - N0) / N0) * Math.exp(-r * t));
export const doublingTime = (r) => Math.log(2) / r;
/** Time for a logistic population to reach half of K. */
export const timeToHalfK = (N0, r, K) => (N0 >= K / 2 ? 0 : Math.log((K - N0) / N0) / r);
export const maxGrowthRate = (r, K) => (r * K) / 4;

// ---------- Osmosis ----------
export const LYSIS_VOLUME = 1.6, WALL_LIMIT = 1.12, MIN_VOLUME = 0.4;
/** Equilibrium relative volume (starting volume = 1) of a cell with inside concentration Cin in a solution Cout. */
export function osmosisEquilibrium(Cin, Cout, kind) {
  const ideal = Cin / Cout;
  if (kind === 'plant') return Math.min(WALL_LIMIT, Math.max(MIN_VOLUME, ideal));
  return Math.max(MIN_VOLUME, ideal);
}
export function osmosisVolume(Cin, Cout, kind, t, tau = 20) {
  const eq = osmosisEquilibrium(Cin, Cout, kind), v = eq + (1 - eq) * Math.exp(-t / tau);
  if (kind === 'animal' && v >= LYSIS_VOLUME) return { v: LYSIS_VOLUME, burst: true };
  return { v, burst: false };
}
export function tonicity(Cin, Cout) { const d = (Cout - Cin) / Cin; return Math.abs(d) < 0.02 ? 'isotonic' : d < 0 ? 'hypotonic' : 'hypertonic'; }

// ---------- Enzymes ----------
export const ENZYMES = {
  amylase: { name: 'Salivary amylase', substrate: 'starch', pH: 6.8, T: 37, Km: 2, width: 15 },
  pepsin: { name: 'Pepsin (stomach)', substrate: 'protein', pH: 2.0, T: 37, Km: 3, width: 15 },
  trypsin: { name: 'Trypsin (small intestine)', substrate: 'protein', pH: 8.0, T: 37, Km: 4, width: 15 },
  taq: { name: 'Taq polymerase (hot springs bacterium)', substrate: 'DNA', pH: 8.5, T: 72, Km: 1.5, width: 25 },
};
export const VMAX = 100;
export const phFactor = (pH, opt, w = 1.2) => Math.exp(-Math.pow((pH - opt) / w, 2));
export const michaelisMenten = (S, Km, Vmax = VMAX) => (S <= 0 ? 0 : (Vmax * S) / (Km + S));
export function enzymeRate(key, { S, T, pH }) {
  const e = ENZYMES[key], fT = tempFactor(T, e.T, e.width), fpH = phFactor(pH, e.pH), sat = michaelisMenten(S, e.Km) / VMAX;
  return { rate: VMAX * sat * fT * fpH, fT, fpH, sat, rateCap: VMAX * fT * fpH };
}
