// Lightweight settings in localStorage (read synchronously at startup to avoid theme flash).
const KEY = 'conceptlab.settings';
export const DEFAULTS = Object.freeze({
  theme: 'dark',        // 'dark' | 'light' | 'system'
  accent: 'cyan',       // 'cyan' | 'violet' | 'blue' | 'emerald' | 'amber' | 'rose'
  motion: 'system',     // 'system' | 'reduced' | 'full'
  level: 9,             // CBSE class 6–12
  name: '',             // optional display name for greeting
  showAdvanced: true,   // show content labelled advanced
  sigFigs: 3,           // display precision for readouts
});
export const ACCENTS = ['cyan', 'violet', 'blue', 'emerald', 'amber', 'rose'];

let state = load();
const listeners = new Set();

function load() {
  try { return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY)) || {}) }; }
  catch { return { ...DEFAULTS }; }
}
export const getSettings = () => ({ ...state });
export function setSetting(k, v) {
  state = { ...state, [k]: v };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage unavailable — keep in memory */ }
  applySettings();
  listeners.forEach((fn) => fn(state, k));
}
export function replaceSettings(obj) {
  state = { ...DEFAULTS, ...(obj || {}) };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  applySettings();
  listeners.forEach((fn) => fn(state, '*'));
}
export function resetSettings() { replaceSettings(DEFAULTS); }
export const onSettings = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

export function effectiveTheme() {
  if (state.theme === 'system') return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  return state.theme;
}
export function reducedMotion() {
  if (state.motion === 'reduced') return true;
  if (state.motion === 'full') return false;
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function applySettings() {
  const root = document.documentElement;
  root.dataset.theme = effectiveTheme();
  if (state.accent && state.accent !== 'cyan') root.dataset.accent = state.accent; else delete root.dataset.accent;
  if (reducedMotion()) root.dataset.motion = 'reduced'; else delete root.dataset.motion;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', effectiveTheme() === 'light' ? '#f3f6fc' : '#070e1f');
}

matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', () => { if (state.theme === 'system') { applySettings(); listeners.forEach((fn) => fn(state, 'theme')); } });
