// Quizzes: practice and timed tests, explanations, history, mistake notebook and confidence-based spaced revision.
import { icon } from './icons.js';
import { esc, timeAgo, duration } from './ui.js';
import { kvGet, kvSet, logEvent } from './storage.js';
import { QUESTIONS, SUBJECT_NAMES, DIFFICULTIES, questionById } from './questions.js';
import * as Q from './quiz.js';

const SECONDS_PER_QUESTION = 60;
const CONF = [['guess', 'Just guessing'], ['fairly', 'Fairly sure'], ['sure', 'Sure']];
const answerText = (q, r) => (q.type === 'mc' ? (r === null || r === undefined ? '' : q.options[r]) : q.type === 'tf' ? (r === null || r === undefined ? '' : r ? 'True' : 'False') : String(r ?? ''));
const correctText = (q) => (q.type === 'mc' ? q.options[q.answer] : q.type === 'tf' ? (q.answer ? 'True' : 'False') : `${Number(q.answer.toPrecision(6))}${q.unit ? ' ' + q.unit : ''}`);

export default async function quizzes(root) {
  let timer = null;
  const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
  let history = (await kvGet('quizHistory', [])) || [], srs = (await kvGet('quizSrs', {})) || {};

  /* ---------- Home ---------- */
  function home() {
    stop();
    const st = Q.historyStats(history), mist = Q.mistakeIds(srs), due = Q.dueIds(srs), mastered = Q.masteredMistakes(srs);
    const count = (s, d) => Q.filterBank(QUESTIONS, { subject: s, difficulty: d }).length;
    root.innerHTML = `
      <div class="page-head"><div><div class="eyebrow">Workspace</div><h1>Quizzes</h1><p>Topic tests with real answer checking and an explanation for every question. Your scores, mistakes and revision schedule are saved on this device.</p></div></div>
      <div class="grid grid-4 stats-grid">
        <div class="card stat"><span class="k">Quizzes taken</span><span class="v">${st.attempts}</span><span class="dim small">${st.perfect} perfect</span></div>
        <div class="card stat"><span class="k">Average score</span><span class="v">${st.attempts ? st.avg + '%' : '–'}</span><span class="dim small">${st.correct} of ${st.answered} correct</span></div>
        <div class="card stat"><span class="k">Mistake notebook</span><span class="v">${mist.length}</span><span class="dim small">${mastered} mastered</span></div>
        <div class="card stat"><span class="k">Revision due now</span><span class="v">${due.length}</span><span class="dim small">${Object.keys(srs).length} questions tracked</span></div>
      </div>
      <div class="dash section"><div class="stack">
        <div class="card"><h3>Start a quiz</h3>
          <div class="grid grid-2" style="gap:12px">
            <div class="field"><label for="qSubject">Subject</label><select class="select" id="qSubject"><option value="all">All subjects (${QUESTIONS.length} questions)</option>${Object.entries(SUBJECT_NAMES).map(([k, n]) => `<option value="${k}">${n} (${count(k, 'all')})</option>`).join('')}</select></div>
            <div class="field"><label for="qDiff">Difficulty</label><select class="select" id="qDiff"><option value="all">Mixed</option>${DIFFICULTIES.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></div>
            <div class="field"><label for="qCount">Number of questions</label><select class="select" id="qCount">${[5, 10, 15, 20].map((n) => `<option ${n === 10 ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
            <div class="field"><label for="qMode">Mode</label><select class="select" id="qMode"><option value="practice">Practice (instant feedback)</option><option value="test">Timed test (${SECONDS_PER_QUESTION} s each)</option></select></div></div>
          <p class="dim small" id="qAvail" style="margin:10px 0 0"></p>
          <div class="row" style="margin-top:12px"><button type="button" class="btn btn-primary" id="qStart">${icon('play')} Start quiz</button></div></div>
        <div class="card"><h3>History</h3>${history.length ? `<div class="table-wrap" style="max-height:none"><table class="data"><thead><tr><th>When</th><th>Subject</th><th>Mode</th><th>Score</th><th>Time</th></tr></thead><tbody>${history.slice(0, 12).map((h) => `<tr><td>${esc(timeAgo(h.ts))}</td><td>${esc(SUBJECT_NAMES[h.subject] || 'All subjects')}${h.retry ? ` <span class="badge">${esc(h.retry)}</span>` : ''}</td><td>${h.mode === 'test' ? 'Timed test' : 'Practice'}</td><td><b>${h.correct}/${h.total}</b> (${h.pct}%)</td><td>${esc(duration(h.seconds * 1000))}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No quizzes yet. Your results will appear here.</p>'}</div>
      </div>
      <aside class="stack">
        <div class="card"><h4>Mistake notebook</h4><p class="muted small" style="margin-top:0">Questions you got wrong. Answer one correctly and “Sure” enough times and it leaves the notebook.</p>
          ${mist.length ? `<div class="list">${mist.slice(0, 5).map((id) => { const q = questionById(id); return q ? `<div class="list-item"><div class="li-main"><div class="small">${esc(q.q.length > 70 ? q.q.slice(0, 68) + '…' : q.q)}</div><div class="dim small">${esc(SUBJECT_NAMES[q.subject])} · ${esc(q.topic)} · wrong ${srs[id].wrong}×</div></div></div>` : ''; }).join('')}</div>` : '<p class="dim small">Nothing here yet. Mistakes you make in quizzes are collected here automatically.</p>'}
          <button type="button" class="btn btn-sm" id="qMistakeBtn" style="margin-top:10px" ${mist.length ? '' : 'disabled'}>Retry my mistakes (${mist.length})</button></div>
        <div class="card"><h4>Spaced revision</h4><p class="muted small" style="margin-top:0">Each answer is scheduled for review: wrong answers come back tomorrow, answers you were sure about come back after 3, 7, 14 and then 30 days.</p>
          <p class="small" style="margin:0 0 10px"><b>${due.length}</b> question${due.length === 1 ? '' : 's'} due now${due.length === 0 && Object.keys(srs).length ? '. Nothing to revise today.' : ''}</p>
          <button type="button" class="btn btn-sm" id="qRevBtn" ${due.length ? '' : 'disabled'}>Start revision (${Math.min(due.length, 15)})</button></div>
        <div class="card"><h4>How confidence works</h4><p class="muted small" style="margin:0">Before you answer, say how sure you are. A right answer you were sure about moves up the schedule; a lucky guess moves down; a wrong answer always restarts at tomorrow.</p></div>
      </aside></div>`;
    const sel = (id) => root.querySelector('#' + id), avail = () => { const n = count(sel('qSubject').value, sel('qDiff').value); sel('qAvail').textContent = n ? `${n} question${n === 1 ? '' : 's'} match${n === 1 ? 'es' : ''} these choices.` : 'No questions match these choices. Try “Mixed” difficulty.'; sel('qStart').disabled = !n; };
    ['qSubject', 'qDiff'].forEach((id) => sel(id).addEventListener('change', avail)); avail();
    sel('qStart').addEventListener('click', () => start({ subject: sel('qSubject').value, difficulty: sel('qDiff').value, count: +sel('qCount').value, mode: sel('qMode').value }));
    sel('qMistakeBtn')?.addEventListener('click', () => start({ ids: mist, count: 15, mode: 'practice', retry: 'Mistakes' }));
    sel('qRevBtn')?.addEventListener('click', () => start({ ids: due, count: 15, mode: 'practice', retry: 'Revision' }));
  }

  /* ---------- Running a quiz ---------- */
  function start(opts) {
    const qs = Q.buildQuiz(QUESTIONS, opts);
    if (!qs.length) { home(); return; }
    const run = { opts, qs, i: 0, items: qs.map((q) => ({ qid: q.id, answered: false, correct: false, response: null, confidence: 'fairly' })), t0: Date.now(), left: opts.mode === 'test' ? qs.length * SECONDS_PER_QUESTION : null, revealed: false };
    if (run.left !== null) timer = setInterval(() => { run.left -= 1; const el = root.querySelector('#qTimer'); if (el) { el.textContent = clock(run.left); el.classList.toggle('danger', run.left <= 30); } if (run.left <= 0) { stop(); finish(run); } }, 1000);
    show(run);
  }
  const clock = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

  function show(run) {
    const q = run.qs[run.i], it = run.items[run.i], practice = run.opts.mode !== 'test', locked = practice && run.revealed, last = run.i === run.qs.length - 1;
    const body = q.type === 'mc'
      ? `<div class="stack" style="gap:8px" role="group" aria-label="Answer choices">${q.options.map((o, k) => `<button type="button" class="btn q-opt" data-k="${k}" aria-pressed="${it.response === k}" style="justify-content:flex-start;text-align:left;min-height:46px;height:auto;padding:10px 14px;white-space:normal" ${locked ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`
      : q.type === 'tf'
        ? `<div class="row" role="group" aria-label="Answer choices">${[[true, 'True'], [false, 'False']].map(([v, l]) => `<button type="button" class="btn q-opt" data-k="${v}" aria-pressed="${it.response === v}" style="min-width:120px;min-height:46px" ${locked ? 'disabled' : ''}>${l}</button>`).join('')}</div>`
        : `<div class="row" style="align-items:flex-end"><div class="field" style="flex:1;min-width:180px"><label for="qNum">Your answer${q.unit ? ` (in ${esc(q.unit)})` : ''}</label><input class="input" id="qNum" inputmode="decimal" autocomplete="off" value="${esc(it.response ?? '')}" ${locked ? 'disabled' : ''}></div>${practice ? `<button type="button" class="btn btn-primary" id="qCheck" ${locked ? 'disabled' : ''}>Check</button>` : ''}</div><p class="dim small" style="margin:6px 0 0">You can type 0.5, 1/2, 1.5e3 or 3 m/s. Answers within 1% count as correct.</p>`;
    root.innerHTML = `
      <div class="page-head"><div><div class="eyebrow">${run.opts.retry ? esc(run.opts.retry) : run.opts.mode === 'test' ? 'Timed test' : 'Practice'} · ${esc(SUBJECT_NAMES[q.subject])} · ${esc(q.topic)}</div><h1 style="font-size:var(--fs-xl)">Question ${run.i + 1} of ${run.qs.length}</h1></div>${run.left !== null ? `<div class="readout hl" style="min-width:110px"><div class="rk">Time left</div><div class="rv" id="qTimer">${clock(run.left)}</div></div>` : ''}</div>
      <div class="progress" role="progressbar" aria-label="Quiz progress" aria-valuenow="${run.i}" aria-valuemin="0" aria-valuemax="${run.qs.length}"><span style="width:${(run.i / run.qs.length) * 100}%"></span></div>
      <div class="card section" style="max-width:860px"><div class="row" style="justify-content:space-between"><span class="badge badge-${q.diff === 'easy' ? 'success' : q.diff === 'hard' ? 'warning' : 'accent'}">${esc(q.diff)}</span><span class="dim small">${q.type === 'mc' ? 'Choose one answer' : q.type === 'tf' ? 'True or false' : 'Type a number'}</span></div>
        <h2 id="qText" style="font-size:var(--fs-lg);margin:12px 0 16px;font-weight:600">${esc(q.q)}</h2>
        <div class="field" style="margin-bottom:14px"><span class="label" id="qConfLabel">How sure are you?</span><div class="seg q-conf" role="group" aria-labelledby="qConfLabel">${CONF.map(([k, l]) => `<button type="button" data-c="${k}" aria-pressed="${it.confidence === k}" ${locked ? 'disabled' : ''}>${l}</button>`).join('')}</div></div>
        ${body}
        <div id="qFeedback" aria-live="polite" style="margin-top:16px">${locked ? feedback(q, it) : ''}</div>
        <div class="row" style="margin-top:18px;justify-content:space-between"><button type="button" class="btn btn-ghost btn-sm" id="qQuit">Quit quiz</button><div class="row">${!practice ? `<button type="button" class="btn btn-sm" id="qSkip">Skip</button>` : ''}<button type="button" class="btn btn-primary" id="qNext" ${practice && !locked ? 'disabled' : ''}>${last ? 'Finish' : 'Next'} ${icon('arrowRight')}</button></div></div></div>`;
    const $ = (s) => root.querySelector(s);
    root.querySelectorAll('.q-conf button').forEach((b) => b.addEventListener('click', () => { it.confidence = b.dataset.c; root.querySelectorAll('.q-conf button').forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
    const submit = (response) => {
      const r = Q.checkAnswer(q, response);
      if (r.invalid) { $('#qFeedback').innerHTML = '<p class="small" style="color:var(--danger)">That is not a number. Try something like 12, 0.5 or 1/2.</p>'; return; }
      it.response = response; it.answered = r.answered; it.correct = r.correct;
      if (practice) { run.revealed = true; show(run); } else if (q.type !== 'num') root.querySelectorAll('.q-opt').forEach((x) => x.setAttribute('aria-pressed', x.dataset.k === String(response)));
    };
    root.querySelectorAll('.q-opt').forEach((b) => b.addEventListener('click', () => submit(q.type === 'mc' ? +b.dataset.k : b.dataset.k === 'true')));
    const numEl = $('#qNum');
    if (numEl) {
      $('#qCheck')?.addEventListener('click', () => { if (numEl.value.trim()) submit(numEl.value); });
      numEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (practice && !run.revealed) numEl.value.trim() && submit(numEl.value); else $('#qNext').click(); } });
      if (!practice) numEl.addEventListener('input', () => { if (numEl.value.trim()) submit(numEl.value); else { it.answered = false; it.correct = false; it.response = null; } });
      if (!locked) numEl.focus();
    }
    const next = () => { if (last) { stop(); finish(run); } else { run.i += 1; run.revealed = false; show(run); } };
    $('#qNext').addEventListener('click', () => { if (!practice && numEl && numEl.value.trim() && !it.answered) submit(numEl.value); next(); });
    $('#qSkip')?.addEventListener('click', () => { it.answered = false; it.correct = false; it.response = null; next(); });
    $('#qQuit').addEventListener('click', () => { stop(); home(); });
  }
  const feedback = (q, it) => `<div class="card" style="border-color:${it.correct ? 'var(--success)' : 'var(--danger)'};background:color-mix(in srgb,${it.correct ? 'var(--success)' : 'var(--danger)'} 8%,transparent)"><b style="color:${it.correct ? 'var(--success)' : 'var(--danger)'}">${it.correct ? 'Correct' : 'Not quite'}</b>${it.correct ? '' : ` <span class="small">The answer is <b>${esc(correctText(q))}</b>.</span>`}<p class="small" style="margin:6px 0 0">${esc(q.why)}</p></div>`;

  /* ---------- Finishing ---------- */
  async function finish(run) {
    const items = run.items, score = Q.scoreAttempt(items), seconds = Math.round((Date.now() - run.t0) / 1000);
    srs = Q.recordAttempt(srs, items); await kvSet('quizSrs', srs);
    const rec = { id: Date.now(), ts: Date.now(), mode: run.opts.mode, subject: run.opts.subject || 'all', diff: run.opts.difficulty || 'all', retry: run.opts.retry || '', correct: score.correct, total: score.total, pct: score.pct, seconds, items: items.map(({ qid, answered, correct, confidence }) => ({ qid, answered, correct, confidence })) };
    history = [rec, ...history].slice(0, 50); await kvSet('quizHistory', history); await logEvent('quiz', 'quiz', { correct: score.correct, total: score.total });
    const msg = score.pct === 100 ? 'A perfect score.' : score.pct >= 80 ? 'Very good work.' : score.pct >= 50 ? 'A good start. Review the explanations below.' : 'Keep practising. The questions you missed are now in your mistake notebook.';
    root.innerHTML = `
      <div class="page-head"><div><div class="eyebrow">Results</div><h1>${score.correct} out of ${score.total}</h1><p id="qScore">${score.pct}% · ${esc(msg)}${score.unanswered ? ` ${score.unanswered} unanswered.` : ''} Time: ${esc(duration(seconds * 1000))}.</p></div><div class="ring" style="--p:${score.pct}"><span>${score.pct}%</span></div></div>
      <div class="row" style="margin:12px 0"><button type="button" class="btn btn-primary" id="qAgain">${icon('play')} New quiz</button>${items.some((x) => !x.correct) ? '<button type="button" class="btn" id="qRetryWrong">Retry the ones I missed</button>' : ''}</div>
      <div class="stack" id="qReview">${items.map((it, k) => { const q = run.qs[k]; return `<div class="card" style="border-left:4px solid ${it.correct ? 'var(--success)' : 'var(--danger)'}"><div class="row" style="justify-content:space-between"><span class="dim small">Question ${k + 1} · ${esc(SUBJECT_NAMES[q.subject])} · ${esc(q.topic)}</span><span class="badge badge-${it.correct ? 'success' : 'warning'}">${it.correct ? 'Correct' : it.answered ? 'Wrong' : 'Unanswered'}</span></div><p style="margin:8px 0;font-weight:600">${esc(q.q)}</p><p class="small" style="margin:0">Your answer: <b>${it.answered ? esc(answerText(q, it.response)) : '—'}</b>${it.correct ? '' : ` · Correct answer: <b>${esc(correctText(q))}</b>`}</p><p class="muted small" style="margin:6px 0 0">${esc(q.why)}</p></div>`; }).join('')}</div>`;
    root.querySelector('#qAgain').addEventListener('click', home);
    root.querySelector('#qRetryWrong')?.addEventListener('click', () => start({ ids: items.filter((x) => !x.correct).map((x) => x.qid), count: 20, mode: 'practice', retry: 'Retry' }));
    window.scrollTo({ top: 0 });
  }

  home();
  return { title: 'Quizzes', crumbs: [['Quizzes']], cleanup: stop };
}
