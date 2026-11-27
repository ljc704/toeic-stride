const STORAGE_KEY = 'toeic_stride_state_v1';

export function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultState() {
  return {
    schemaVersion: 1,
    updatedAt: Date.now(),
    prefs: {
      level: 'all',          // 'all' | 'foundation' | 'gold'
      theme: 'all',          // 'all' | theme key
      accent: 'auto',        // 'auto' | 'en-US' | 'en-GB' | 'en-AU'
      rate: 1.0,             // 0.85 | 1.0 | 1.15
      themeMode: 'light'     // 'light' | 'dark'
    },
    // wordId -> { reps, interval, ease, dueAt, lastRating, reviews, updatedAt }
    srs: {},
    // questionId -> { correct, attempts, correctCount, lastChoice, lastTimeSec, updatedAt }
    questionStats: {},
    // questionId -> { wrongCount, lastChoice, resolved, addedAt, updatedAt }
    mistakes: {},
    // itemId -> timestamp (truthy = bookmarked)
    savedWords: {},
    savedQuestions: {},
    // itemId -> { text, updatedAt }
    notes: {},
    // 'YYYY-MM-DD' -> { wordsReviewed, questionsAnswered }
    dailyLog: {}
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    const base = createDefaultState();
    return {
      ...base,
      ...parsed,
      prefs: { ...base.prefs, ...(parsed.prefs || {}) },
      srs: parsed.srs || {},
      questionStats: parsed.questionStats || {},
      mistakes: parsed.mistakes || {},
      savedWords: parsed.savedWords || {},
      savedQuestions: parsed.savedQuestions || {},
      notes: parsed.notes || {},
      dailyLog: parsed.dailyLog || {}
    };
  } catch (err) {
    console.warn('Failed to parse local state, using defaults:', err);
    return createDefaultState();
  }
}

export function saveState(state) {
  state.updatedAt = Date.now();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Failed to save state:', err);
  }
}

export function logDailyActivity(state, { words = 0, questions = 0 }) {
  const key = getTodayKey();
  const cur = state.dailyLog[key] || { wordsReviewed: 0, questionsAnswered: 0 };
  cur.wordsReviewed += words;
  cur.questionsAnswered += questions;
  state.dailyLog[key] = cur;
}

/**
 * SM-2 Spaced Repetition rating:
 * rating: 1 = 忘記 (Again), 2 = 困難 (Hard), 3 = 熟悉 (Good), 4 = 秒殺 (Easy)
 */
export function reviewVocabCard(state, wordId, rating) {
  const now = Date.now();
  const DAY_MS = 24 * 60 * 60 * 1000;
  const prev = state.srs[wordId] || {
    reps: 0,
    interval: 0,
    ease: 2.5,
    dueAt: 0,
    lastRating: 0,
    reviews: 0,
    updatedAt: 0
  };

  let { reps, interval, ease } = prev;

  if (rating === 1) {
    reps = 0;
    interval = 0.005; // ~7 minutes (re-queue today)
    ease = Math.max(1.3, ease - 0.2);
  } else if (rating === 2) {
    reps = Math.max(1, reps);
    interval = interval < 1 ? 1 : Math.round(interval * 1.2 * 10) / 10;
    ease = Math.max(1.3, ease - 0.15);
  } else if (rating === 3) {
    reps += 1;
    if (reps === 1) interval = 1;
    else if (reps === 2) interval = 3;
    else interval = Math.round(interval * ease);
  } else {
    reps += 1;
    if (reps === 1) interval = 4;
    else if (reps === 2) interval = 7;
    else interval = Math.round(interval * ease * 1.3);
    ease = Math.min(3.0, ease + 0.15);
  }

  const dueAt = rating === 1 ? now + 60 * 1000 : now + interval * DAY_MS;

  state.srs[wordId] = {
    reps,
    interval,
    ease: Number(ease.toFixed(2)),
    dueAt,
    lastRating: rating,
    reviews: (prev.reviews || 0) + 1,
    updatedAt: now
  };

  logDailyActivity(state, { words: 1 });
  saveState(state);
  return state.srs[wordId];
}

export function recordQuestionAttempt(state, questionId, selectedIndex, isCorrect, elapsedSec = 0) {
  const now = Date.now();
  const prev = state.questionStats[questionId] || {
    correct: false,
    attempts: 0,
    correctCount: 0,
    lastChoice: -1,
    lastTimeSec: 0,
    updatedAt: 0
  };

  state.questionStats[questionId] = {
    correct: isCorrect,
    attempts: prev.attempts + 1,
    correctCount: prev.correctCount + (isCorrect ? 1 : 0),
    lastChoice: selectedIndex,
    lastTimeSec: elapsedSec,
    updatedAt: now
  };

  if (!isCorrect) {
    const prevMistake = state.mistakes[questionId];
    state.mistakes[questionId] = {
      wrongCount: (prevMistake?.wrongCount || 0) + 1,
      lastChoice: selectedIndex,
      resolved: false,
      addedAt: prevMistake?.addedAt || now,
      updatedAt: now
    };
  } else if (state.mistakes[questionId]) {
    // Answering a previously missed question correctly marks it resolved!
    state.mistakes[questionId] = {
      ...state.mistakes[questionId],
      resolved: true,
      updatedAt: now
    };
  }

  logDailyActivity(state, { questions: 1 });
  saveState(state);
}

export function toggleBookmark(state, type, itemId) {
  const map = type === 'word' ? state.savedWords : state.savedQuestions;
  const current = map[itemId];
  // Use positive timestamp for active bookmark, negative timestamp for explicit unbookmark (for smart sync)
  if (current && current > 0) {
    map[itemId] = -Date.now();
  } else {
    map[itemId] = Date.now();
  }
  saveState(state);
  return map[itemId] > 0;
}

export function isBookmarked(map, itemId) {
  return Boolean(map && map[itemId] && map[itemId] > 0);
}

export function saveNote(state, itemId, text) {
  state.notes[itemId] = {
    text: text.trim(),
    updatedAt: Date.now()
  };
  saveState(state);
}

export function calculateStreak(dailyLog) {
  let streak = 0;
  const cursor = new Date();
  for (let i = 0; i < 365; i++) {
    const y = cursor.getFullYear();
    const m = String(cursor.getMonth() + 1).padStart(2, '0');
    const d = String(cursor.getDate()).padStart(2, '0');
    const key = `${y}-${m}-${d}`;
    const entry = dailyLog[key];
    const active = entry && (entry.wordsReviewed > 0 || entry.questionsAnswered > 0);
    if (active) {
      streak += 1;
    } else if (i > 0) {
      // Allow today to be 0 so far without breaking yesterday's streak
      break;
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function estimateToeicScore(state) {
  const entries = Object.values(state.questionStats);
  const srsEntries = Object.values(state.srs);
  if (entries.length === 0 && srsEntries.length === 0) {
    return { score: null, label: '尚未測驗', detail: '完成幾題練習後即可估算區間' };
  }
  const totalQ = entries.length;
  const correctQ = entries.filter((e) => e.correct).length;
  const acc = totalQ > 0 ? correctQ / totalQ : 0.65;
  const masteredWords = srsEntries.filter((w) => w.interval >= 3).length;
  const vocabBonus = Math.min(90, masteredWords * 2);
  const raw = Math.round((350 + acc * 550 + vocabBonus) / 5) * 5;
  const clamped = Math.max(400, Math.min(990, raw));

  let badge = '穩健累積中';
  if (clamped >= 860) badge = '金色證書區間';
  else if (clamped >= 730) badge = '藍色證書區間';
  else if (clamped >= 550) badge = '綠色證書區間';

  return {
    score: clamped,
    label: badge,
    accuracy: totalQ > 0 ? Math.round(acc * 100) : null
  };
}

/**
 * Timestamp-aware non-destructive Smart Merge across Phone / Tablet / Desktop
 */
export function mergeStates(local, remote) {
  if (!remote || typeof remote !== 'object') return local;
  const base = createDefaultState();
  const merged = {
    ...base,
    updatedAt: Math.max(local.updatedAt || 0, remote.updatedAt || 0, Date.now()),
    prefs: (remote.updatedAt || 0) > (local.updatedAt || 0)
      ? { ...base.prefs, ...local.prefs, ...remote.prefs }
      : { ...base.prefs, ...remote.prefs, ...local.prefs },
    srs: {},
    questionStats: {},
    mistakes: {},
    savedWords: {},
    savedQuestions: {},
    notes: {},
    dailyLog: {}
  };

  // Merge keyed objects with .updatedAt
  for (const field of ['srs', 'questionStats', 'mistakes', 'notes']) {
    const a = local[field] || {};
    const b = remote[field] || {};
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const k of keys) {
      if (a[k] && b[k]) {
        merged[field][k] = (b[k].updatedAt || 0) > (a[k].updatedAt || 0) ? b[k] : a[k];
      } else {
        merged[field][k] = a[k] || b[k];
      }
    }
  }

  // Merge signed-timestamp bookmark maps
  for (const field of ['savedWords', 'savedQuestions']) {
    const a = local[field] || {};
    const b = remote[field] || {};
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const k of keys) {
      const ta = Math.abs(a[k] || 0);
      const tb = Math.abs(b[k] || 0);
      merged[field][k] = tb > ta ? b[k] : a[k];
    }
  }

  // Merge dailyLog taking max per day
  const logA = local.dailyLog || {};
  const logB = remote.dailyLog || {};
  const days = new Set([...Object.keys(logA), ...Object.keys(logB)]);
  for (const day of days) {
    const da = logA[day] || { wordsReviewed: 0, questionsAnswered: 0 };
    const db = logB[day] || { wordsReviewed: 0, questionsAnswered: 0 };
    merged.dailyLog[day] = {
      wordsReviewed: Math.max(da.wordsReviewed || 0, db.wordsReviewed || 0),
      questionsAnswered: Math.max(da.questionsAnswered || 0, db.questionsAnswered || 0)
    };
  }

  return merged;
}

export function exportStateAsJson(state) {
  const payload = JSON.stringify(state, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `toeic-stride-backup-${getTodayKey()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
