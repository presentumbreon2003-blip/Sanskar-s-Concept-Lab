// Quiz engine: answer checking, quiz building, scoring and the confidence-based spaced-revision scheduler.
// Pure functions only (storage and screens live elsewhere) so it can be unit-tested.

export const DAY = 86400000;
export const INTERVAL_DAYS = [1, 3, 7, 14, 30]; // review gaps for boxes 0..4
export const MASTERED_BOX = 3; // a mistake leaves the notebook once it reaches this box

// A seedable random generator so tests are repeatable (mulberry32). Quizzes use Math.random in the app.
export function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function shuffle(arr, rnd = Math.random) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// Reads "12", "1.5e3", "1,200", "3 m/s", "−4", "1/6" and "1.5 x 10^3". Returns NaN when there is no usable number.
export function parseAnswer(text) {
  let s = String(text ?? '').trim().replace(/,/g, '').replace(/[−–]/g, '-');
  const sci = /^([+-]?\d*\.?\d+)\s*[x×*]\s*10\s*\^\s*([+-]?\d+)/i.exec(s);
  const frac = /^([+-]?\d+\.?\d*)\s*\/\s*(\d+\.?\d*)\s*$/.exec(s); // 1/6
  if (frac && parseFloat(frac[2]) !== 0) return parseFloat(frac[1]) / parseFloat(frac[2]);
  if (sci) return parseFloat(sci[1]) * Math.pow(10, parseInt(sci[2], 10));
  const m = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s);
  return m ? parseFloat(m[0]) : NaN;
}

// response: mc → chosen index in the (shuffled) options, tf → boolean, num → text typed by the learner.
export function checkAnswer(q, response) {
  if (response === null || response === undefined || response === '') return { correct: false, answered: false };
  if (q.type === 'mc') return { correct: response === q.answer, answered: true };
  if (q.type === 'tf') return { correct: response === q.answer, answered: true };
  if (q.type === 'num') {
    const v = typeof response === 'number' ? response : parseAnswer(response);
    if (Number.isNaN(v)) return { correct: false, answered: true, invalid: true };
    const tol = Math.max(Math.abs(q.answer) * (q.tol ?? 0.01), 1e-9);
    return { correct: Math.abs(v - q.answer) <= tol, answered: true };
  }
  return { correct: false, answered: false };
}

// Returns a copy of the question ready to show; multiple-choice options are shuffled and the answer index follows them.
export function prepare(q, rnd = Math.random) {
  if (q.type !== 'mc') return { ...q };
  const order = shuffle(q.options.map((_, i) => i), rnd);
  return { ...q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
}

export function filterBank(bank, { subject = 'all', difficulty = 'all', topic = 'all', ids = null } = {}) {
  return bank.filter((q) => (!ids || ids.includes(q.id)) && (subject === 'all' || q.subject === subject) && (difficulty === 'all' || q.diff === difficulty) && (topic === 'all' || q.topic === topic));
}

// A quiz of up to `count` questions. A "mixed" difficulty keeps the easy:medium:hard variety by shuffling the pool.
export function buildQuiz(bank, opts = {}, rnd = Math.random) {
  const pool = filterBank(bank, opts);
  return shuffle(pool, rnd).slice(0, Math.max(1, opts.count || 10)).map((q) => prepare(q, rnd));
}

export function scoreAttempt(items) {
  const total = items.length, correct = items.filter((i) => i.correct).length;
  return { correct, total, pct: total ? Math.round((correct / total) * 100) : 0, unanswered: items.filter((i) => !i.answered).length };
}

/* ---------- Spaced revision ----------
   Each question you have been asked has an entry { box, due, wrong, right, last }.
   Wrong answer → box 0, due tomorrow. Right + "sure" → up a box. Right + "fairly sure" → same box. Right + "guessed" → down a box.
   The next review is INTERVAL_DAYS[box] days away, so shaky knowledge comes back sooner than solid knowledge. */
export function updateSrs(entry, correct, confidence, now = Date.now()) {
  const e = { box: 0, wrong: 0, right: 0, ...(entry || {}) };
  if (!correct) { e.box = 0; e.wrong += 1; e.lastCorrect = false; }
  else {
    e.right += 1; e.lastCorrect = true;
    if (confidence === 'sure') e.box = Math.min(INTERVAL_DAYS.length - 1, e.box + 1);
    else if (confidence === 'guess') e.box = Math.max(0, e.box - 1);
  }
  e.confidence = confidence || null;
  e.last = now; e.due = now + INTERVAL_DAYS[e.box] * DAY;
  return e;
}
export const isDue = (e, now = Date.now()) => !!e && e.due <= now;
export const dueIds = (srs, now = Date.now()) => Object.entries(srs || {}).filter(([, e]) => isDue(e, now)).sort((a, b) => a[1].due - b[1].due).map(([id]) => id);
// The mistake notebook: questions you have got wrong that you have not yet mastered.
export const mistakeIds = (srs) => Object.entries(srs || {}).filter(([, e]) => e.wrong > 0 && e.box < MASTERED_BOX).sort((a, b) => b[1].last - a[1].last).map(([id]) => id);
export const masteredMistakes = (srs) => Object.values(srs || {}).filter((e) => e.wrong > 0 && e.box >= MASTERED_BOX).length;

export function recordAttempt(srs, items, now = Date.now()) {
  const next = { ...(srs || {}) };
  for (const it of items) if (it.answered) next[it.qid] = updateSrs(next[it.qid], it.correct, it.confidence, now);
  return next;
}

export function describeDue(e, now = Date.now()) {
  if (!e) return '';
  const d = Math.ceil((e.due - now) / DAY);
  return d <= 0 ? 'due now' : d === 1 ? 'due tomorrow' : `due in ${d} days`;
}

export function historyStats(history) {
  const h = history || [], answered = h.reduce((a, x) => a + x.total, 0), correct = h.reduce((a, x) => a + x.correct, 0);
  return { attempts: h.length, answered, correct, avg: answered ? Math.round((correct / answered) * 100) : 0, perfect: h.filter((x) => x.total >= 5 && x.correct === x.total).length };
}
