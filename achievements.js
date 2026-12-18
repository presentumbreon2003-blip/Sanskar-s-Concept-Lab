// Achievements are *derived* from real stored activity — nothing is hardcoded as unlocked.
import { getProgress, getBookmarks, listNotes, listRuns, listEvents, computeStreak, kvGet } from './storage.js';
import { historyStats, masteredMistakes } from './quiz.js';
import { ITEMS } from './catalog.js';

export const ACHIEVEMENTS = [
  { id: 'first-steps', title: 'First Steps', text: 'Open your first experiment.', icon: 'flag', test: (s) => s.visited >= 1 },
  { id: 'explorer', title: 'Explorer', text: 'Open 5 different experiments.', icon: 'compass', test: (s) => s.visited >= 5, goal: 5, value: (s) => s.visited },
  { id: 'first-complete', title: 'Concept Cracked', text: 'Mark an experiment as completed.', icon: 'checkCircle', test: (s) => s.completed >= 1 },
  { id: 'physicist', title: 'Young Physicist', text: 'Complete every available Physics experiment.', icon: 'atom', test: (s) => s.physReady > 0 && s.physDone >= s.physReady, goal: (s) => s.physReady, value: (s) => s.physDone },
  { id: 'data-collector', title: 'Data Collector', text: 'Save 5 experiment runs.', icon: 'record', test: (s) => s.runs >= 5, goal: 5, value: (s) => s.runs },
  { id: 'note-taker', title: 'Note Taker', text: 'Write your first note.', icon: 'note', test: (s) => s.notes >= 1 },
  { id: 'scholar', title: 'Scholar', text: 'Write 10 notes.', icon: 'book', test: (s) => s.notes >= 10, goal: 10, value: (s) => s.notes },
  { id: 'collector', title: 'Curator', text: 'Bookmark 3 experiments.', icon: 'bookmark', test: (s) => s.bookmarks >= 3, goal: 3, value: (s) => s.bookmarks },
  { id: 'streak-3', title: 'On a Roll', text: 'Learn on 3 days in a row.', icon: 'zap', test: (s) => s.bestStreak >= 3, goal: 3, value: (s) => s.bestStreak },
  { id: 'streak-7', title: 'Week of Wonder', text: 'Learn on 7 days in a row.', icon: 'star', test: (s) => s.bestStreak >= 7, goal: 7, value: (s) => s.bestStreak },
  { id: 'quiz-first', title: 'Quiz Starter', text: 'Finish your first quiz.', icon: 'quiz', test: (s) => s.quizzes >= 1 },
  { id: 'quiz-perfect', title: 'Full Marks', text: 'Score 100% on a quiz of 5 or more questions.', icon: 'star', test: (s) => s.quizPerfect >= 1 },
  { id: 'quiz-50', title: 'Quiz Champion', text: 'Answer 50 quiz questions correctly.', icon: 'target', test: (s) => s.quizCorrect >= 50, goal: 50, value: (s) => s.quizCorrect },
  { id: 'mistake-fixer', title: 'Mistake Fixer', text: 'Master 5 questions you once got wrong.', icon: 'checkCircle', test: (s) => s.mastered >= 5, goal: 5, value: (s) => s.mastered },
  { id: 'focused', title: 'Deep Focus', text: 'Spend 60 minutes in experiments.', icon: 'clock', test: (s) => s.minutes >= 60, goal: 60, value: (s) => Math.floor(s.minutes) },
];

export async function learningStats() {
  const [prog, bms, notes, runs, events, qHist, qSrs] = await Promise.all([getProgress(), getBookmarks(), listNotes(), listRuns(), listEvents(), kvGet('quizHistory', []), kvGet('quizSrs', {})]);
  const qs = historyStats(qHist);
  const entries = Object.entries(prog).filter(([id]) => ITEMS.some((i) => i.id === id));
  const ready = ITEMS.filter((i) => i.status === 'ready');
  const phys = ready.filter((i) => i.subject === 'physics');
  const streak = computeStreak(events);
  return {
    prog, bms, notes, runs, events, streak,
    visited: entries.length,
    completed: entries.filter(([, e]) => e.completed).length,
    readyCount: ready.length,
    physReady: phys.length,
    physDone: phys.filter((i) => prog[i.id]?.completed).length,
    runsCount: runs.length,
    minutes: entries.reduce((a, [, e]) => a + (e.timeSpent || 0), 0) / 60000,
    bestStreak: streak.best,
    quizzes: qs.attempts, quizPerfect: qs.perfect, quizCorrect: qs.correct, mastered: masteredMistakes(qSrs), quizSrs: qSrs || {},
  };
}

export async function evaluateAchievements(stats) {
  stats ||= await learningStats();
  const s = { ...stats, runs: stats.runsCount, notes: stats.notes.length, bookmarks: stats.bms.length };
  return ACHIEVEMENTS.map((a) => {
    const unlocked = !!a.test(s);
    const goal = typeof a.goal === 'function' ? a.goal(s) : a.goal;
    const value = a.value ? a.value(s) : unlocked ? 1 : 0;
    return { ...a, unlocked, goal: goal || 1, value: Math.min(value, goal || 1) };
  });
}
