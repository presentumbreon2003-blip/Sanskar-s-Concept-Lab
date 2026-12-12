// Sanskar’s Concept Lab local storage layer — IndexedDB for structured learning data.
// Falls back to an in-memory store if IndexedDB is unavailable (e.g. some private modes).

const DB_NAME = 'conceptlab';
const DB_VERSION = 1;
const STORES = ['kv', 'notes', 'runs', 'events'];
export const SCHEMA_VERSION = 1;

export const bus = new EventTarget();
const emit = (type, detail) => bus.dispatchEvent(new CustomEvent(type, { detail }));

let dbPromise = null;
let memory = null; // fallback store
export let persistent = true;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    if (!('indexedDB' in self)) { useMemory(); resolve(null); return; }
    let req;
    try { req = indexedDB.open(DB_NAME, DB_VERSION); } catch { useMemory(); resolve(null); return; }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv', { keyPath: 'key' });
      if (!db.objectStoreNames.contains('notes')) db.createObjectStore('notes', { keyPath: 'id' }).createIndex('updated', 'updated');
      if (!db.objectStoreNames.contains('runs')) db.createObjectStore('runs', { keyPath: 'id' }).createIndex('expId', 'expId');
      if (!db.objectStoreNames.contains('events')) db.createObjectStore('events', { keyPath: 'id', autoIncrement: true }).createIndex('ts', 'ts');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => { useMemory(); resolve(null); };
    req.onblocked = () => { useMemory(); resolve(null); };
  });
  return dbPromise;
}
function useMemory() {
  persistent = false;
  memory = Object.fromEntries(STORES.map((s) => [s, new Map()]));
}

async function tx(store, mode, fn) {
  const db = await openDB();
  if (!db) return fn(memStore(store));
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    let result;
    Promise.resolve(fn(wrapStore(s))).then((r) => { result = r; }, reject);
    t.oncomplete = () => resolve(result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}
const p = (req) => new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
function wrapStore(s) {
  return {
    get: (k) => p(s.get(k)),
    put: (v) => p(s.put(v)),
    add: (v) => p(s.add(v)),
    delete: (k) => p(s.delete(k)),
    clear: () => p(s.clear()),
    all: () => p(s.getAll()),
    byIndex: (idx, val) => p(s.index(idx).getAll(val)),
  };
}
let memId = 1;
function memStore(name) {
  const m = memory[name];
  const keyOf = (v) => (name === 'kv' ? v.key : v.id);
  return {
    get: async (k) => structuredClone(m.get(k)),
    put: async (v) => { if (name === 'events' && v.id == null) v.id = memId++; m.set(keyOf(v), structuredClone(v)); return keyOf(v); },
    add: async (v) => { if (v.id == null) v.id = memId++; m.set(keyOf(v), structuredClone(v)); return v.id; },
    delete: async (k) => { m.delete(k); },
    clear: async () => { m.clear(); },
    all: async () => [...m.values()].map((v) => structuredClone(v)),
    byIndex: async (idx, val) => [...m.values()].filter((v) => v[idx] === val).map((v) => structuredClone(v)),
  };
}

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9));
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/* ---------- Key/value ---------- */
export async function kvGet(key, fallback = null) {
  const row = await tx('kv', 'readonly', (s) => s.get(key));
  return row ? row.value : fallback;
}
export async function kvSet(key, value) {
  await tx('kv', 'readwrite', (s) => s.put({ key, value }));
  emit('change', { store: 'kv', key });
}

/* ---------- Progress ---------- */
// progress = { [itemId]: { visits, firstSeen, lastOpened, completed, completedAt, timeSpent } }
export async function getProgress() { return (await kvGet('progress', {})) || {}; }
export async function markVisited(itemId) {
  const prog = await getProgress();
  const now = Date.now();
  const e = prog[itemId] || { visits: 0, firstSeen: now, completed: false, timeSpent: 0 };
  e.visits += 1; e.lastOpened = now;
  prog[itemId] = e;
  await kvSet('progress', prog);
  await logEvent('open', itemId);
}
export async function addTimeSpent(itemId, ms) {
  if (!itemId || ms < 1000) return;
  const prog = await getProgress();
  if (!prog[itemId]) return;
  prog[itemId].timeSpent = (prog[itemId].timeSpent || 0) + Math.min(ms, 60 * 60 * 1000);
  await kvSet('progress', prog);
}
export async function setCompleted(itemId, done = true) {
  const prog = await getProgress();
  const e = prog[itemId] || { visits: 1, firstSeen: Date.now(), lastOpened: Date.now(), timeSpent: 0 };
  e.completed = done; e.completedAt = done ? Date.now() : null;
  prog[itemId] = e;
  await kvSet('progress', prog);
  if (done) await logEvent('complete', itemId);
  emit('progress', { itemId, done });
}

/* ---------- Bookmarks ---------- */
export async function getBookmarks() { return (await kvGet('bookmarks', [])) || []; }
export async function isBookmarked(id) { return (await getBookmarks()).some((b) => b.id === id); }
export async function toggleBookmark(id) {
  const list = await getBookmarks();
  const i = list.findIndex((b) => b.id === id);
  if (i >= 0) list.splice(i, 1); else list.unshift({ id, added: Date.now() });
  await kvSet('bookmarks', list);
  emit('bookmarks', { id });
  return i < 0;
}

/* ---------- Notes ---------- */
export async function listNotes() {
  const all = await tx('notes', 'readonly', (s) => s.all());
  return all.sort((a, b) => b.updated - a.updated);
}
export async function getNote(id) { return tx('notes', 'readonly', (s) => s.get(id)); }
export async function saveNote(note) {
  const now = Date.now();
  const n = { id: note.id || uid(), title: (note.title || '').trim() || 'Untitled note', body: note.body || '', ref: note.ref || null, tags: note.tags || [], created: note.created || now, updated: now };
  await tx('notes', 'readwrite', (s) => s.put(n));
  emit('notes', { id: n.id });
  return n;
}
export async function deleteNote(id) { await tx('notes', 'readwrite', (s) => s.delete(id)); emit('notes', { id }); }

/* ---------- Experiment runs / observations ---------- */
export async function listRuns(expId) {
  const rows = expId ? await tx('runs', 'readonly', (s) => s.byIndex('expId', expId)) : await tx('runs', 'readonly', (s) => s.all());
  return rows.sort((a, b) => a.created - b.created);
}
export async function saveRun(run) {
  const r = { id: run.id || uid(), expId: run.expId, label: run.label || '', inputs: run.inputs || {}, outputs: run.outputs || {}, observation: run.observation || '', created: run.created || Date.now() };
  await tx('runs', 'readwrite', (s) => s.put(r));
  await logEvent('run', run.expId);
  emit('runs', { expId: r.expId });
  return r;
}
export async function deleteRun(id, expId) { await tx('runs', 'readwrite', (s) => s.delete(id)); emit('runs', { expId }); }

/* ---------- Activity events (streaks, recents, stats) ---------- */
export async function logEvent(type, ref, data = null) {
  await tx('events', 'readwrite', (s) => s.add({ type, ref, data, ts: Date.now(), day: dayKey() }));
}
export async function listEvents() { return tx('events', 'readonly', (s) => s.all()); }

export function computeStreak(events) {
  const days = new Set(events.map((e) => e.day));
  let streak = 0;
  const d = new Date();
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1); // streak survives until the day ends
  while (days.has(dayKey(d))) { streak++; d.setDate(d.getDate() - 1); }
  let best = 0, run = 0, prev = null;
  [...days].sort().forEach((k) => {
    const cur = new Date(k + 'T00:00:00');
    run = prev && (cur - prev) / 86400000 === 1 ? run + 1 : 1;
    best = Math.max(best, run); prev = cur;
  });
  return { current: streak, best: Math.max(best, streak), activeDays: days.size };
}

/* ---------- Backup: export / import / reset ---------- */
export async function exportAll(settings) {
  const [kv, notes, runs, events] = await Promise.all(STORES.map((s) => tx(s, 'readonly', (st) => st.all())));
  return { app: 'ConceptLab', schema: SCHEMA_VERSION, exportedAt: new Date().toISOString(), settings, data: { kv, notes, runs, events } };
}

export function validateBackup(obj) {
  const errors = [];
  if (!obj || typeof obj !== 'object') return ['File is not a JSON object.'];
  if (obj.app !== 'ConceptLab') errors.push('This file was not exported from Sanskar’s Concept Lab.');
  if (typeof obj.schema !== 'number' || obj.schema > SCHEMA_VERSION) errors.push('Backup schema version is missing or newer than this app supports.');
  const d = obj.data;
  if (!d || typeof d !== 'object') errors.push('Backup has no data section.');
  else {
    for (const s of STORES) if (!Array.isArray(d[s])) errors.push(`Missing or invalid "${s}" list.`);
    if (Array.isArray(d.kv) && d.kv.some((r) => typeof r?.key !== 'string')) errors.push('Settings/progress records are malformed.');
    if (Array.isArray(d.notes) && d.notes.some((n) => typeof n?.id !== 'string' || typeof n?.body !== 'string')) errors.push('One or more notes are malformed.');
    if (Array.isArray(d.runs) && d.runs.some((r) => typeof r?.id !== 'string' || typeof r?.expId !== 'string')) errors.push('One or more experiment records are malformed.');
  }
  return errors;
}

export async function importAll(obj) {
  const errors = validateBackup(obj);
  if (errors.length) throw new Error(errors.join(' '));
  for (const s of STORES) {
    await tx(s, 'readwrite', async (st) => {
      await st.clear();
      for (const row of obj.data[s]) await st.put(row);
    });
  }
  emit('change', { store: '*' });
  emit('notes', {}); emit('bookmarks', {}); emit('progress', {});
}

export async function resetAll() {
  for (const s of STORES) await tx(s, 'readwrite', (st) => st.clear());
  emit('change', { store: '*' });
  emit('notes', {}); emit('bookmarks', {}); emit('progress', {});
}

export async function storageEstimate() {
  try { return navigator.storage?.estimate ? await navigator.storage.estimate() : null; } catch { return null; }
}
export async function requestPersistence() {
  try { return navigator.storage?.persist ? await navigator.storage.persist() : false; } catch { return false; }
}
