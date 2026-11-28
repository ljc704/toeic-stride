const STORAGE_KEY = 'toeic_stride_state_v1';

export function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const DEFAULT_DAILY_TARGETS = {
  vocab: 10,
  listening: 5,
  reading: 5,
  mistakes: 3
};

export const ROUTINE_PRESETS = {
  light: { id: 'light', label: '通勤輕量（約 10 分鐘）', targets: { vocab: 5, listening: 3, reading: 3, mistakes: 2 } },
  standard: { id: 'standard', label: '標準穩健（約 25 分鐘）', targets: { vocab: 10, listening: 5, reading: 5, mistakes: 3 } },
  intensive: { id: 'intensive', label: '考前衝刺（約 45 分鐘）', targets: { vocab: 20, listening: 8, reading: 10, mistakes: 5 } }
};

export function createDefaultDailyEntry() {
  return {
    wordsReviewed: 0,
    questionsAnswered: 0,
    listeningAnswered: 0,
    readingAnswered: 0,
    mistakesResolved: 0
  };
}

export function normalizeDailyEntry(entry) {
  const base = createDefaultDailyEntry();
  if (!entry || typeof entry !== 'object') return base;
  return {
    wordsReviewed: Math.max(0, Number(entry.wordsReviewed) || 0),
    questionsAnswered: Math.max(0, Number(entry.questionsAnswered) || 0),
    listeningAnswered: Math.max(0, Number(entry.listeningAnswered) || 0),
    readingAnswered: Math.max(0, Number(entry.readingAnswered) || 0),
    mistakesResolved: Math.max(0, Number(entry.mistakesResolved) || 0)
  };
}

export function getTodayProgress(state) {
  return normalizeDailyEntry(state.dailyLog?.[getTodayKey()]);
}

export const PRO_SERIAL_CODE = 'ljc.704';

export function createDefaultState() {
  return {
    schemaVersion: 3,
    updatedAt: Date.now(),
    prefs: {
      accent: 'auto',        // 'auto' | 'en-US' | 'en-GB' | 'en-AU'
      rate: 1.0,             // 0.85 | 1.0 | 1.15
      themeMode: 'light',    // 'light' | 'dark'
      targetScore: 860,      // 400..990
      activeWordbook: 'all', // wordbook deck id
      proUnlocked: false,    // unlocked via PRO_SERIAL_CODE
      proActivatedAt: 0,
      dailyTargets: { ...DEFAULT_DAILY_TARGETS }
    },
    // wordId -> { reps, interval, ease, dueAt, lastRating, reviews, updatedAt }
    srs: {},
    // wordId -> custom vocab item { id, word, phonetic, pos, level, theme, meaning, collocations, example, translation, tip, custom, deleted, updatedAt }
    customWords: {},
    // questionId -> { correct, attempts, correctCount, lastChoice, lastTimeSec, targetSec, overPace, overPaceCount, bestTimeSec, updatedAt }
    questionStats: {},
    // questionId -> { wrongCount, lastChoice, resolved, addedAt, updatedAt }
    mistakes: {},
    // itemId -> timestamp (truthy = bookmarked)
    savedWords: {},
    savedQuestions: {},
    // itemId -> { text, updatedAt }
    notes: {},
    // 'YYYY-MM-DD' -> { wordsReviewed, questionsAnswered, listeningAnswered, readingAnswered, mistakesResolved }
    dailyLog: {},
    // 'YYYY-MM-DD' -> { checkedIn, mood, note, wordsSnap, questionsSnap, scoreSnap, isMakeup, updatedAt }
    checkIns: {},
    // 'YYYY-MM-DD' -> { score, lc, rc, updatedAt }
    scoreHistory: {},
    // Initial placement diagnostic status
    placement: { completed: false, skipped: false, score: 0, lc: 0, rc: 0, correctCount: 0, totalCount: 0, completedAt: 0 }
  };
}

export function isProUnlocked(state) {
  return Boolean(state?.prefs?.proUnlocked);
}

export function activateProLicense(state, rawCode = '') {
  const cleaned = String(rawCode || '').trim();
  if (cleaned !== PRO_SERIAL_CODE) return false;
  state.prefs.proUnlocked = true;
  state.prefs.proActivatedAt = Date.now();
  saveState(state);
  return true;
}

export function deactivateProLicense(state) {
  state.prefs.proUnlocked = false;
  state.prefs.proActivatedAt = 0;
  saveState(state);
}

export function needsPlacementTest(state) {
  return !state.placement?.completed &&
    !state.placement?.skipped &&
    Object.keys(state.questionStats || {}).length === 0;
}

export function completePlacementTest(state, { correctCount, totalCount }) {
  const est = estimateToeicScore(state);
  state.placement = {
    completed: true,
    skipped: false,
    score: est.score,
    lc: est.lc,
    rc: est.rc,
    correctCount,
    totalCount,
    completedAt: Date.now()
  };
  if (est.score > 0) {
    state.prefs.targetScore = Math.max(state.prefs.targetScore || 0, Math.min(990, Math.ceil((est.score + 100) / 5) * 5));
  }
  state.updatedAt = Date.now();
  saveState(state);
  return state.placement;
}

export function skipPlacementTest(state) {
  state.placement = { ...(state.placement || {}), completed: false, skipped: true, completedAt: Date.now() };
  state.updatedAt = Date.now();
  saveState(state);
}

function sanitizeTargets(rawTargets) {
  const out = { ...DEFAULT_DAILY_TARGETS };
  if (!rawTargets || typeof rawTargets !== 'object') return out;
  for (const key of Object.keys(DEFAULT_DAILY_TARGETS)) {
    if (rawTargets[key] !== undefined && rawTargets[key] !== null && rawTargets[key] !== '') {
      const n = Math.round(Number(rawTargets[key]));
      if (Number.isFinite(n)) {
        out[key] = Math.max(0, Math.min(99, n));
      }
    }
  }
  return out;
}

function sanitizeTargetScore(val) {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return 860;
  return Math.max(400, Math.min(990, Math.round(n / 5) * 5));
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    const base = createDefaultState();
    const mergedPrefs = {
      ...base.prefs,
      ...(parsed.prefs || {}),
      targetScore: sanitizeTargetScore(parsed.prefs?.targetScore),
      activeWordbook: parsed.prefs?.activeWordbook || 'all',
      proUnlocked: Boolean(parsed.prefs?.proUnlocked),
      proActivatedAt: Number(parsed.prefs?.proActivatedAt) || 0,
      dailyTargets: sanitizeTargets(parsed.prefs?.dailyTargets)
    };
    delete mergedPrefs.examDate;
    return {
      ...base,
      ...parsed,
      prefs: mergedPrefs,
      srs: parsed.srs || {},
      customWords: parsed.customWords || {},
      questionStats: parsed.questionStats || {},
      mistakes: parsed.mistakes || {},
      savedWords: parsed.savedWords || {},
      savedQuestions: parsed.savedQuestions || {},
      notes: parsed.notes || {},
      dailyLog: parsed.dailyLog || {},
      checkIns: parsed.checkIns || {},
      scoreHistory: parsed.scoreHistory || {},
      placement: { ...base.placement, ...(parsed.placement || {}) }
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

export function updateGoalPrefs(state, { targetScore } = {}) {
  if (targetScore !== undefined) {
    state.prefs.targetScore = sanitizeTargetScore(targetScore);
  }
  saveState(state);
}

export function updateDailyTarget(state, stepKey, value) {
  if (!(stepKey in DEFAULT_DAILY_TARGETS)) return;
  if (!state.prefs.dailyTargets) {
    state.prefs.dailyTargets = { ...DEFAULT_DAILY_TARGETS };
  }
  const clamped = Math.max(0, Math.min(99, Math.round(Number(value) || 0)));
  state.prefs.dailyTargets[stepKey] = clamped;
  saveState(state);
  return clamped;
}

export function applyRoutinePreset(state, presetId) {
  const preset = ROUTINE_PRESETS[presetId];
  if (!preset) return null;
  state.prefs.dailyTargets = { ...preset.targets };
  saveState(state);
  return state.prefs.dailyTargets;
}

export function logDailyActivity(
  state,
  { words = 0, questions = 0, listening = 0, reading = 0, mistakesResolved = 0 }
) {
  const key = getTodayKey();
  const cur = normalizeDailyEntry(state.dailyLog[key]);
  cur.wordsReviewed += words;
  cur.questionsAnswered += questions;
  cur.listeningAnswered += listening;
  cur.readingAnswered += reading;
  cur.mistakesResolved += mistakesResolved;
  state.dailyLog[key] = cur;
}

export function snapshotDailyScore(state) {
  const est = estimateToeicScore(state);
  if (!est.score) return;
  if (!state.scoreHistory) state.scoreHistory = {};
  state.scoreHistory[getTodayKey()] = {
    score: est.score,
    lc: est.lc,
    rc: est.rc,
    updatedAt: Date.now()
  };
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
  snapshotDailyScore(state);
  saveState(state);
  return state.srs[wordId];
}

export function recordQuestionAttempt(
  state,
  questionId,
  selectedIndex,
  isCorrect,
  elapsedSec = 0,
  meta = {}
) {
  const now = Date.now();
  const cleanSec = Math.max(1, Math.round(Number(elapsedSec) || 1));
  const targetSec = Number(meta.targetSec) || (String(questionId).startsWith('l-') ? 20 : 30);
  const isOverPace = cleanSec > targetSec;

  const prev = state.questionStats[questionId] || {
    correct: false,
    attempts: 0,
    correctCount: 0,
    lastChoice: -1,
    lastTimeSec: 0,
    targetSec,
    overPace: false,
    overPaceCount: 0,
    bestTimeSec: 0,
    updatedAt: 0
  };

  const wasUnresolvedMistake = Boolean(state.mistakes[questionId] && !state.mistakes[questionId].resolved);

  state.questionStats[questionId] = {
    correct: isCorrect,
    attempts: prev.attempts + 1,
    correctCount: prev.correctCount + (isCorrect ? 1 : 0),
    lastChoice: selectedIndex,
    lastTimeSec: cleanSec,
    targetSec,
    overPace: isOverPace,
    overPaceCount: (prev.overPaceCount || 0) + (isOverPace ? 1 : 0),
    bestTimeSec: isCorrect
      ? (prev.bestTimeSec > 0 ? Math.min(prev.bestTimeSec, cleanSec) : cleanSec)
      : (prev.bestTimeSec || 0),
    updatedAt: now
  };

  let resolvedNow = false;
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
    if (wasUnresolvedMistake) {
      resolvedNow = true;
    }
  }

  const isListening = String(questionId).startsWith('l-');
  const isReading = String(questionId).startsWith('r-');

  if (meta.isPlacement) {
    // Placement answers calibrate stats/score but never count toward today's routine
    snapshotDailyScore(state);
    saveState(state);
    return;
  }

  logDailyActivity(state, {
    questions: 1,
    listening: !meta.isRetry && isListening ? 1 : 0,
    reading: !meta.isRetry && isReading ? 1 : 0,
    mistakesResolved: resolvedNow ? 1 : 0
  });
  snapshotDailyScore(state);
  saveState(state);
}

export function markMistakeResolved(state, questionId) {
  const existing = state.mistakes[questionId];
  if (!existing || existing.resolved) return false;
  existing.resolved = true;
  existing.updatedAt = Date.now();
  logDailyActivity(state, { mistakesResolved: 1 });
  saveState(state);
  return true;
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

/**
 * Custom Vocabulary Bank Management
 */
export function addCustomWord(
  state,
  { word, pos = 'n.', phonetic = '', level = 'gold', theme = 'office', meaning, example = '', translation = '', collocations = [], tip = '' }
) {
  const cleanWord = String(word || '').trim();
  const cleanMeaning = String(meaning || '').trim();
  if (!cleanWord || !cleanMeaning) return null;

  if (!state.customWords) state.customWords = {};
  const id = `v-usr-${cleanWord.toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now().toString(36).slice(-4)}`;
  const parsedCols = Array.isArray(collocations)
    ? collocations.filter(Boolean)
    : String(collocations || '')
        .split(/[／/,，;]/)
        .map((s) => s.trim())
        .filter(Boolean);

  const item = {
    id,
    word: cleanWord,
    phonetic: String(phonetic || '').trim() || '/—/',
    pos: String(pos || 'n.').trim(),
    level: level === 'foundation' ? 'foundation' : 'gold',
    theme: theme || 'office',
    meaning: cleanMeaning,
    collocations: parsedCols.length ? parsedCols : [cleanWord],
    synonyms: '',
    example: String(example || '').trim() || `Please review the usage of "${cleanWord}" in business contexts.`,
    translation: String(translation || '').trim() || `請留意「${cleanMeaning}」於商務情境中之用法。`,
    tip: String(tip || '').trim() || '個人自建重點單字',
    custom: true,
    deleted: false,
    updatedAt: Date.now()
  };

  state.customWords[id] = item;
  saveState(state);
  return item;
}

export function batchImportCustomWords(state, rawText) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let added = 0;
  for (const line of lines) {
    // Supports formats like: "word | pos | meaning | example" or "word - meaning" or "word, meaning" or "word\tmeaning"
    const parts = line.includes('|')
      ? line.split('|').map((s) => s.trim())
      : line.includes('\t')
        ? line.split('\t').map((s) => s.trim())
        : line.split(/\s+[-—:：,]\s+/).map((s) => s.trim());

    if (parts.length >= 3) {
      const res = addCustomWord(state, {
        word: parts[0],
        pos: parts[1] || 'n.',
        meaning: parts[2],
        example: parts[3] || ''
      });
      if (res) added += 1;
    } else if (parts.length === 2) {
      const res = addCustomWord(state, {
        word: parts[0],
        meaning: parts[1]
      });
      if (res) added += 1;
    }
  }
  return added;
}

export function deleteCustomWord(state, wordId) {
  if (!state.customWords || !state.customWords[wordId]) return false;
  state.customWords[wordId] = {
    ...state.customWords[wordId],
    deleted: true,
    updatedAt: Date.now()
  };
  saveState(state);
  return true;
}

/**
 * Daily Check-in & Streak System (with Make-up Check-in Cards & Milestones)
 */
export function calculateStreak(dailyLog = {}, checkIns = {}) {
  let streak = 0;
  const cursor = new Date();
  for (let i = 0; i < 365; i++) {
    const y = cursor.getFullYear();
    const m = String(cursor.getMonth() + 1).padStart(2, '0');
    const d = String(cursor.getDate()).padStart(2, '0');
    const key = `${y}-${m}-${d}`;
    const entry = dailyLog?.[key];
    const checked = checkIns?.[key]?.checkedIn;
    const active = Boolean(checked || (entry && (entry.wordsReviewed > 0 || entry.questionsAnswered > 0)));
    if (active) {
      streak += 1;
    } else if (i > 0) {
      break;
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function getCheckInSummary(state) {
  const checkIns = state.checkIns || {};
  const todayKey = getTodayKey();
  const checkedInToday = Boolean(checkIns[todayKey]?.checkedIn);

  // Consecutive check-in stamp streak
  let checkInStreak = 0;
  const cursor = new Date();
  for (let i = 0; i < 365; i++) {
    const y = cursor.getFullYear();
    const m = String(cursor.getMonth() + 1).padStart(2, '0');
    const d = String(cursor.getDate()).padStart(2, '0');
    const key = `${y}-${m}-${d}`;
    if (checkIns[key]?.checkedIn) {
      checkInStreak += 1;
    } else if (i > 0) {
      break;
    }
    cursor.setDate(cursor.getDate() - 1);
  }

  const allEntries = Object.entries(checkIns).filter(([, v]) => v && v.checkedIn);
  const totalCheckIns = allEntries.length;
  const realCheckIns = allEntries.filter(([, v]) => !v.isMakeup).length;
  const usedMakeups = allEntries.filter(([, v]) => v.isMakeup).length;
  // Starter 1 make-up card + 1 earned per 7 real check-ins
  const earnedMakeups = 1 + Math.floor(realCheckIns / 7);
  const makeupCardsLeft = Math.max(0, earnedMakeups - usedMakeups);

  const milestones = [
    { days: 3, title: '3 天熱身起步', icon: '3D', unlocked: checkInStreak >= 3 || totalCheckIns >= 3 },
    { days: 7, title: '7 天滿週學霸', icon: '7D', unlocked: checkInStreak >= 7 || totalCheckIns >= 7 },
    { days: 14, title: '14 天雙週鐵人', icon: '14D', unlocked: checkInStreak >= 14 || totalCheckIns >= 14 },
    { days: 21, title: '21 天習慣內化', icon: '21D', unlocked: checkInStreak >= 21 || totalCheckIns >= 21 },
    { days: 30, title: '30 天金證傳奇', icon: '30D', unlocked: checkInStreak >= 30 || totalCheckIns >= 30 }
  ];

  return {
    todayKey,
    checkedInToday,
    todayRecord: checkIns[todayKey] || null,
    checkInStreak,
    totalCheckIns,
    makeupCardsLeft,
    milestones
  };
}

export function performDailyCheckIn(
  state,
  { dateKey = getTodayKey(), mood = '專注高效', note = '', isMakeup = false } = {}
) {
  if (!state.checkIns) state.checkIns = {};
  const logEntry = normalizeDailyEntry(state.dailyLog?.[dateKey]);
  const est = estimateToeicScore(state);

  state.checkIns[dateKey] = {
    checkedIn: true,
    mood: String(mood || '專注高效'),
    note: String(note || '').trim(),
    wordsSnap: logEntry.wordsReviewed,
    questionsSnap: logEntry.questionsAnswered,
    scoreSnap: est.score || null,
    isMakeup: Boolean(isMakeup),
    updatedAt: Date.now()
  };

  saveState(state);
  return state.checkIns[dateKey];
}

export function estimateToeicScore(state) {
  const statPairs = Object.entries(state.questionStats || {});
  const srsEntries = Object.values(state.srs || {});
  if (statPairs.length === 0 && srsEntries.length === 0) {
    return {
      score: 0,
      lc: 0,
      rc: 0,
      label: '尚未測驗',
      detail: '完成落點前測或開始練習後即時計算 AI 預測分數',
      accuracy: 0
    };
  }

  const lStats = statPairs.filter(([id]) => id.startsWith('l-')).map(([, v]) => v);
  const rStats = statPairs.filter(([id]) => id.startsWith('r-')).map(([, v]) => v);
  const allStats = statPairs.map(([, v]) => v);

  const totalQ = allStats.length;
  const correctQ = allStats.filter((e) => e.correct).length;
  const overallAcc = totalQ > 0 ? correctQ / totalQ : 0.64;

  const lAcc = lStats.length > 0
    ? lStats.filter((e) => e.correct).length / lStats.length
    : overallAcc;
  const rAcc = rStats.length > 0
    ? rStats.filter((e) => e.correct).length / rStats.length
    : overallAcc;

  const masteredWords = srsEntries.filter((w) => w.interval >= 3).length;
  const reviewedWords = srsEntries.length;
  const vocabBonusHalf = Math.min(45, masteredWords * 1.2 + reviewedWords * 0.35);

  // Pace bonus/penalty for RC (max +-15 pts)
  const rWithTime = rStats.filter((e) => e.lastTimeSec > 0 && e.targetSec > 0);
  let paceAdjust = 0;
  if (rWithTime.length >= 2) {
    const onPaceRatio = rWithTime.filter((e) => !e.overPace).length / rWithTime.length;
    paceAdjust = (onPaceRatio - 0.5) * 20;
  }

  const rawLc = Math.round((185 + lAcc * 265 + vocabBonusHalf) / 5) * 5;
  const rawRc = Math.round((165 + rAcc * 280 + vocabBonusHalf + paceAdjust) / 5) * 5;

  const lc = Math.max(200, Math.min(495, rawLc));
  const rc = Math.max(200, Math.min(495, rawRc));
  const clamped = Math.max(400, Math.min(990, lc + rc));

  let badge = '基礎累積區間';
  if (clamped >= 860) badge = '金色證書區間';
  else if (clamped >= 730) badge = '藍色證書區間';
  else if (clamped >= 550) badge = '綠色證書區間';

  return {
    score: clamped,
    lc,
    rc,
    label: badge,
    accuracy: totalQ > 0 ? Math.round(overallAcc * 100) : null
  };
}

/**
 * Timestamp-aware non-destructive Smart Merge across Phone / Tablet / Desktop
 */
export function mergeStates(local, remote) {
  if (!remote || typeof remote !== 'object') return local;
  const base = createDefaultState();
  const remoteNewer = (remote.updatedAt || 0) > (local.updatedAt || 0);
  const mergedPrefs = remoteNewer
    ? { ...base.prefs, ...local.prefs, ...remote.prefs }
    : { ...base.prefs, ...remote.prefs, ...local.prefs };

  mergedPrefs.proUnlocked = Boolean(local.prefs?.proUnlocked || remote.prefs?.proUnlocked);
  mergedPrefs.proActivatedAt = Math.max(Number(local.prefs?.proActivatedAt) || 0, Number(remote.prefs?.proActivatedAt) || 0);
  mergedPrefs.targetScore = sanitizeTargetScore(mergedPrefs.targetScore);
  mergedPrefs.dailyTargets = sanitizeTargets(
    remoteNewer
      ? { ...(local.prefs?.dailyTargets || {}), ...(remote.prefs?.dailyTargets || {}) }
      : { ...(remote.prefs?.dailyTargets || {}), ...(local.prefs?.dailyTargets || {}) }
  );

  const merged = {
    ...base,
    updatedAt: Math.max(local.updatedAt || 0, remote.updatedAt || 0, Date.now()),
    prefs: mergedPrefs,
    srs: {},
    customWords: {},
    questionStats: {},
    mistakes: {},
    savedWords: {},
    savedQuestions: {},
    notes: {},
    dailyLog: {},
    checkIns: {},
    scoreHistory: {},
    placement: base.placement
  };
  {
    const pa = local.placement || {};
    const pb = remote.placement || {};
    const pick = (pb.completedAt || 0) > (pa.completedAt || 0) ? pb : pa;
    merged.placement = { ...base.placement, ...pick };
    if (pa.completed || pb.completed) merged.placement.completed = true;
    if (pa.skipped || pb.skipped) merged.placement.skipped = true;
  }

  // Merge keyed objects with .updatedAt
  for (const field of ['srs', 'customWords', 'questionStats', 'mistakes', 'notes', 'checkIns', 'scoreHistory']) {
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
    const da = normalizeDailyEntry(logA[day]);
    const db = normalizeDailyEntry(logB[day]);
    merged.dailyLog[day] = {
      wordsReviewed: Math.max(da.wordsReviewed, db.wordsReviewed),
      questionsAnswered: Math.max(da.questionsAnswered, db.questionsAnswered),
      listeningAnswered: Math.max(da.listeningAnswered, db.listeningAnswered),
      readingAnswered: Math.max(da.readingAnswered, db.readingAnswered),
      mistakesResolved: Math.max(da.mistakesResolved, db.mistakesResolved)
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

/**
 * Selective or Full Data Reset
 */
export function clearUserData(
  state,
  {
    todayProgress = false,
    vocabSrs = false,
    questionsAndMistakes = false,
    checkIns = false,
    customAndSaved = false,
    resetAllPrefs = false
  } = {}
) {
  const isFullWipe =
    todayProgress &&
    vocabSrs &&
    questionsAndMistakes &&
    checkIns &&
    customAndSaved &&
    resetAllPrefs;

  if (isFullWipe) {
    const keepTheme = state?.prefs?.themeMode || 'light';
    const fresh = createDefaultState();
    fresh.prefs.themeMode = keepTheme;
    saveState(fresh);
    return fresh;
  }

  const next = { ...state };
  const todayKey = getTodayKey();

  if (todayProgress) {
    if (next.dailyLog && next.dailyLog[todayKey]) {
      delete next.dailyLog[todayKey];
    }
    if (next.scoreHistory && next.scoreHistory[todayKey]) {
      delete next.scoreHistory[todayKey];
    }
  }

  if (vocabSrs) {
    next.srs = {};
  }

  if (questionsAndMistakes) {
    next.questionStats = {};
    next.mistakes = {};
    next.scoreHistory = {};
    next.dailyLog = {};
    next.placement = createDefaultState().placement;
  }

  if (checkIns) {
    next.checkIns = {};
  }

  if (customAndSaved) {
    next.customWords = {};
    next.savedWords = {};
    next.savedQuestions = {};
    next.notes = {};
    if (next.prefs?.activeWordbook === 'custom_saved') {
      next.prefs.activeWordbook = 'all';
    }
  }

  if (resetAllPrefs) {
    const keepTheme = next.prefs?.themeMode || 'light';
    next.prefs = {
      ...createDefaultState().prefs,
      themeMode: keepTheme
    };
  }

  saveState(next);
  return next;
}
