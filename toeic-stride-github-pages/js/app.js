import { VOCAB_LIST, THEMES, WORDBOOKS } from './data/vocab.js';
import { PART5_QUESTIONS, PART6_PASSAGES, PART7_PASSAGES } from './data/reading.js';
import { LISTENING_SETS } from './data/listening.js';
import { GRAMMAR_CATEGORIES, GRAMMAR_UNITS } from './data/grammar-guide.js';
import {
  loadState,
  saveState,
  reviewVocabCard,
  recordQuestionAttempt,
  markMistakeResolved,
  toggleBookmark,
  isBookmarked,
  saveNote,
  addCustomWord,
  batchImportCustomWords,
  deleteCustomWord,
  calculateStreak,
  getCheckInSummary,
  performDailyCheckIn,
  estimateToeicScore,
  mergeStates,
  exportStateAsJson,
  clearUserData,
  getTodayKey,
  getTodayProgress,
  updateDailyTarget,
  applyRoutinePreset,
  updateGoalPrefs,
  DEFAULT_DAILY_TARGETS,
  ROUTINE_PRESETS,
  needsPlacementTest,
  completePlacementTest,
  skipPlacementTest,
  isProUnlocked,
  activateProLicense,
  deactivateProLicense
} from './services/storage.js';
import {
  loadSyncConfig,
  clearSyncConfig,
  syncWithCloud,
  overwriteCloudGist
} from './services/sync.js';
import {
  speakText,
  speakChineseText,
  speakDialogue,
  loopSingleLine,
  stopSpeech,
  startShadowingCapture,
  stopShadowingCapture,
  ACCENT_LABELS,
  pickRandomToeicAccent
} from './services/speech.js';
import {
  getTargetSecondsForQuestion,
  computeFullDiagnostics,
  renderScoreGaugeSvg,
  renderRadarSvg,
  renderScoreTrendSvg,
  buildStudyHeatmap
} from './services/analytics.js';

// Build global question lookup index for Mistake Notebook, Pace Diagnostics & AI Smart Drill
const QUESTION_INDEX = new Map();

for (const q of PART5_QUESTIONS) {
  QUESTION_INDEX.set(q.id, { ...q, parentSet: null });
}
for (const set of [...PART6_PASSAGES, ...PART7_PASSAGES]) {
  for (const q of set.questions) {
    QUESTION_INDEX.set(q.id, { ...q, parentSet: set });
  }
}
for (const set of LISTENING_SETS) {
  for (const q of set.questions) {
    QUESTION_INDEX.set(q.id, { ...q, parentSet: set });
  }
}

const STATIC_VOCAB_MAP = new Map(VOCAB_LIST.map((v) => [v.id, v]));
const WORD_SURFACE_MAP = new Map();
for (const v of VOCAB_LIST) {
  const lw = v.word.toLowerCase();
  if (!WORD_SURFACE_MAP.has(lw)) WORD_SURFACE_MAP.set(lw, v);
}

function lookupVocabBySurface(rawWord = '') {
  const clean = String(rawWord || '').toLowerCase().replace(/^[^a-z]+|[^a-z]+$/g, '');
  if (clean.length < 2) return null;

  // Check user custom words first
  for (const cw of Object.values(state.customWords || {})) {
    if (cw && !cw.deleted && cw.word.toLowerCase() === clean) return cw;
  }
  if (WORD_SURFACE_MAP.has(clean)) return WORD_SURFACE_MAP.get(clean);

  // Common English morphological candidates
  const candidates = [];
  if (clean.endsWith('ies') && clean.length > 4) candidates.push(clean.slice(0, -3) + 'y');
  if (clean.endsWith('ied') && clean.length > 4) candidates.push(clean.slice(0, -3) + 'y');
  if (clean.endsWith('es') && clean.length > 4) candidates.push(clean.slice(0, -2), clean.slice(0, -1));
  if (clean.endsWith('s') && !clean.endsWith('ss') && clean.length > 3) candidates.push(clean.slice(0, -1));
  if (clean.endsWith('ing') && clean.length > 5) {
    candidates.push(clean.slice(0, -3), clean.slice(0, -3) + 'e');
    if (clean.length > 6 && clean[clean.length - 4] === clean[clean.length - 5]) {
      candidates.push(clean.slice(0, -4));
    }
  }
  if (clean.endsWith('ed') && clean.length > 4) {
    candidates.push(clean.slice(0, -2), clean.slice(0, -1));
    if (clean.length > 5 && clean[clean.length - 3] === clean[clean.length - 4]) {
      candidates.push(clean.slice(0, -3));
    }
  }
  if (clean.endsWith('ly') && clean.length > 4) {
    candidates.push(clean.slice(0, -2), clean.slice(0, -2) + 'e');
    if (clean.endsWith('ily')) candidates.push(clean.slice(0, -3) + 'y');
  }
  if (clean.endsWith('er') && clean.length > 4) candidates.push(clean.slice(0, -2), clean.slice(0, -1));
  if (clean.endsWith('est') && clean.length > 5) candidates.push(clean.slice(0, -3), clean.slice(0, -2));
  if (clean.endsWith('ment') && clean.length > 6) candidates.push(clean.slice(0, -4), clean.slice(0, -4) + 'e');
  if (clean.endsWith('ments') && clean.length > 7) candidates.push(clean.slice(0, -5), clean.slice(0, -5) + 'e');
  if (clean.endsWith('ation') && clean.length > 7) candidates.push(clean.slice(0, -5), clean.slice(0, -5) + 'e');
  if (clean.endsWith('tion') && clean.length > 6) candidates.push(clean.slice(0, -4), clean.slice(0, -3), clean.slice(0, -4) + 'te');

  for (const cand of candidates) {
    if (WORD_SURFACE_MAP.has(cand)) return WORD_SURFACE_MAP.get(cand);
  }
  return null;
}

function wrapTapWordsInEscapedText(escapedText = '') {
  return String(escapedText).split(/(&[a-zA-Z0-9#]+;)/g).map((seg) => {
    if (seg.startsWith('&') && seg.endsWith(';')) return seg;
    return seg.replace(/\b([A-Za-z]{3,})\b/g, '<span class="tap-word" data-tap-word="$1">$1</span>');
  }).join('');
}

function wrapTapWordsInHtml(html = '') {
  const parts = String(html).split(/(<[^>]+>)/g);
  let inBlankTag = false;
  return parts.map((part) => {
    if (part.startsWith('<')) {
      if (part.includes('blank-tag')) inBlankTag = true;
      else if (part.startsWith('</span')) inBlankTag = false;
      return part;
    }
    if (inBlankTag) return part;
    return wrapTapWordsInEscapedText(part);
  }).join('');
}
const RAW_LISTENING_BY_PART = {
  part1: LISTENING_SETS.filter((x) => x.part === 'part1'),
  part2: LISTENING_SETS.filter((x) => x.part === 'part2'),
  part3: LISTENING_SETS.filter((x) => x.part === 'part3'),
  part4: LISTENING_SETS.filter((x) => x.part === 'part4')
};
const RAW_READING_BY_PART = {
  part5: PART5_QUESTIONS,
  part6: PART6_PASSAGES,
  part7: PART7_PASSAGES
};

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getItemAccent(itemKey, forceReroll = false) {
  const k = String(itemKey || 'global');
  if (forceReroll || !ui.rolledAccents[k]) {
    ui.rolledAccents[k] = pickRandomToeicAccent();
  }
  return ui.rolledAccents[k];
}

function isBankItemAttempted(item) {
  if (!item) return false;
  if (item.questions) {
    return item.questions.every((q) => Boolean(state.questionStats?.[q.id]));
  }
  return Boolean(state.questionStats?.[item.id]);
}

function ensureRandomNonRepeatingDeck(partKey, rawList, forceReshuffle = false) {
  if (!forceReshuffle && ui.partDecks[partKey] && ui.partDecks[partKey].length === rawList.length) {
    return ui.partDecks[partKey];
  }
  const unseen = [];
  const seen = [];
  for (const item of rawList) {
    if (isBankItemAttempted(item)) seen.push(item);
    else unseen.push(item);
  }
  const ordered = [...shuffleArray(unseen), ...shuffleArray(seen)];
  ui.partDecks[partKey] = ordered;
  return ordered;
}

// Application Runtime State
let state = loadState();
let syncCfg = loadSyncConfig();
let userAudioPlayer = null;
const nowInit = new Date();

const ui = {
  route: 'home',                // 'home' | 'vocab' | 'listening' | 'reading' | 'analytics' | 'notebook'
  openMenuId: null,             // active bespoke dropdown menu id

  // Data Reset Modal UI
  resetScopes: {
    todayProgress: true,
    vocabSrs: true,
    questionsAndMistakes: true,
    checkIns: true,
    customAndSaved: true,
    resetAllPrefs: false,
    syncOverwrite: true,
    disconnectCloud: false
  },
  resetConfirming: false,
  resetBusy: false,

  // PRO Serial Activation Modal UI
  proSerialInput: '',
  proError: '',
  proTriggerFeature: '',

  // Random Non-Repeating Question Decks & Random 4-Country Accents
  partDecks: {},
  rolledAccents: {},

  // Initial Placement Diagnostic UI
  glossaryLimit: 48,
  glossarySig: '',
  placementOpen: false,
  placement: { stage: 'intro', idx: 0, questionIds: [], answers: {}, elapsed: {}, summary: null },

  // Vocab Bank & Training UI ('books' | 'glossary' | 'srs' | 'speed' | 'audio')
  vocabMode: 'books',
  vocabSearch: '',
  vocabFilter: 'all',           // 'all' | 'unseen' | 'learning' | 'mastered' | 'saved'
  vocabPosFilter: 'all',        // 'all' | 'n.' | 'v.' | 'adj.' | 'adv.'
  customWordTab: 'single',      // 'single' | 'batch'
  cwWord: '',
  cwPos: 'v.',
  cwTheme: 'office',
  cwMeaning: '',
  cwCol: '',
  cwExample: '',
  currentCardId: null,
  cardFlipped: false,
  vocabQuiz: null,
  vocabCombo: 0,
  speedTimerHandle: null,
  speedDeadlineTs: 0,
  speedStartTs: 0,

  // Daily Check-in Modal UI
  checkInCalYear: nowInit.getFullYear(),
  checkInCalMonth: nowInit.getMonth(), // 0-indexed
  checkInMood: '專注高效',
  checkInNote: '',

  // Reading UI
  readingPart: 'part5',         // 'part5' | 'part6' | 'part7'
  examMode: false,
  readingIndex: 0,
  sessionAnswers: {},           // qId -> choiceIndex
  sessionElapsed: {},           // qId -> elapsed seconds for that specific question
  examSubmitted: false,

  // Listening & PRO Shadowing Studio UI
  listeningPart: 'part1',       // 'part1' | 'part2' | 'part3' | 'part4'
  listeningIndex: 0,
  isPlayingAudio: false,
  activeAudioLine: -1,
  loopingLineIdx: -1,
  loopCycle: 0,
  showTranscript: null,
  transcriptMask: 'none',       // 'none' | 'cloze' | 'blind'
  shadowingLineIdx: -1,
  isRecordingShadow: false,
  shadowResults: {},            // `${setId}-${lineIdx}` -> { score, wordDiff, spokenTranscript, audioUrl }

  // AI Smart Drill UI (in Analytics view)
  aiDrillActive: false,
  aiDrillQueue: [],
  aiDrillCursor: 0,
  aiDrillTitle: 'AI 弱點補強特訓',

  // Notebook UI
  notebookTab: 'mistakes',      // 'mistakes' | 'overpace' | 'resolved' | 'savedWords' | 'savedQuestions'
  retryMode: false,
  retryQueue: [],
  retryCursor: 0,

  // Feature #2: Tap-to-Lookup Dictionary Popover
  dictWord: '',

  // Feature #3: Commute Hands-Free Auto-Play (PRO)
  commutePlaying: false,
  commuteStage: 'idle',         // 'idle' | 'word' | 'pause' | 'meaning' | 'example'
  commuteWordId: null,
  commutePauseSec: 2,
  commuteIncludeExample: true,
  commuteCount: 0,

  // Feature #4: 24-Unit TOEIC Grammar & Exam Trap Guide
  grammarCat: 'all',
  grammarSearch: '',
  grammarDrill: { active: false, title: '', queue: [], cursor: 0 },

  // Feature #1: Timed Mini / Half Mock Exam (PRO)
  mock: {
    stage: 'lobby',             // 'lobby' | 'running' | 'report'
    mode: 'mini',               // 'mini' (15m/30Q) | 'half' (45m/60Q)
    questions: [],
    cursor: 0,
    answers: {},
    flagged: {},
    elapsed: {},
    remainingSec: 900,
    totalSec: 900,
    reviewFilter: 'wrong',      // 'wrong' | 'all'
    report: null
  },

  // Live Timers
  timerSec: 0,
  timerHandle: null,
  questionStartTs: Date.now()
};

let commuteTimerHandle = null;
let mockTimerHandle = null;

// Utility: Escape HTML & Strip Any Legacy Saved Emojis
function esc(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function stripEmoji(str = '') {
  return String(str)
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
    .trim();
}

// Bespoke Stroke SVG Icon System (Zero Emojis)
function svgIcon(name, size = 14) {
  const attrs = `width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;"`;
  switch (name) {
    case 'check':
      return `<svg ${attrs}><polyline points="20 6 9 17 4 12"/></svg>`;
    case 'calendar-check':
      return `<svg ${attrs}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="m9 16 2 2 4-4"/></svg>`;
    case 'volume':
      return `<svg ${attrs}><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
    case 'play':
      return `<svg ${attrs}><polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="none"/></svg>`;
    case 'stop':
      return `<svg ${attrs}><rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor" stroke="none"/></svg>`;
    case 'repeat':
      return `<svg ${attrs}><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>`;
    case 'mic':
      return `<svg ${attrs}><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>`;
    case 'bookmark':
      return `<svg ${attrs}><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>`;
    case 'bookmark-solid':
      return `<svg ${attrs}><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" fill="currentColor"/></svg>`;
    case 'bolt':
      return `<svg ${attrs}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`;
    case 'clock':
      return `<svg ${attrs}><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>`;
    case 'plus':
      return `<svg ${attrs}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`;
    case 'trash':
      return `<svg ${attrs}><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`;
    case 'lock':
      return `<svg ${attrs}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;
    case 'shield-check':
      return `<svg ${attrs}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`;
    default:
      return '';
  }
}

// Bespoke Custom Popover Dropdown Menu Renderer (Replaces all native <select>)
function renderCustomMenu({ menuId, kicker = '', currentValue, options = [], variant = 'default', block = false, ariaLabel = '' }) {
  const isOpen = ui.openMenuId === menuId;
  const activeOpt = options.find((o) => String(o.value) === String(currentValue)) || options[0] || { label: '', value: '' };
  const cls = [
    'cmenu',
    variant === 'hero' ? 'cmenu--hero' : '',
    block ? 'cmenu--block' : '',
    isOpen ? 'is-open' : ''
  ].filter(Boolean).join(' ');

  return `
    <div class="${cls}" data-cmenu-root="${esc(menuId)}">
      <button
        type="button"
        class="cmenu-trigger"
        data-action="toggle-cmenu"
        data-menu-id="${esc(menuId)}"
        aria-haspopup="listbox"
        aria-expanded="${isOpen ? 'true' : 'false'}"
        ${ariaLabel ? `aria-label="${esc(ariaLabel)}"` : ''}
      >
        <span class="cmenu-label-group">
          ${kicker ? `<span class="cmenu-kicker">${esc(kicker)}</span>` : ''}
          <span class="cmenu-value">${esc(activeOpt.triggerLabel || activeOpt.label)}</span>
        </span>
        <svg class="cmenu-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </button>
      ${isOpen ? `
        <div class="cmenu-popover" role="listbox">
          ${options.map((opt) => {
            const selected = String(opt.value) === String(currentValue);
            return `
              <button
                type="button"
                role="option"
                aria-selected="${selected ? 'true' : 'false'}"
                class="cmenu-option ${selected ? 'is-selected' : ''}"
                data-action="select-cmenu"
                data-menu-id="${esc(menuId)}"
                data-value="${esc(opt.value)}"
              >
                <span class="cmenu-opt-main">
                  <svg class="cmenu-opt-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                  <span>${esc(opt.label)}</span>
                </span>
                ${opt.badge ? `<span class="cmenu-opt-badge">${esc(opt.badge)}</span>` : ''}
              </button>
            `;
          }).join('')}
        </div>
      ` : ''}
    </div>
  `;
}

function showToast(message) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = stripEmoji(message);
  container.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 2800);
}

function applyThemeMode() {
  document.documentElement.setAttribute('data-theme', state.prefs.themeMode || 'light');
  const btn = document.getElementById('btn-theme-toggle');
  if (btn) {
    btn.textContent = state.prefs.themeMode === 'dark' ? '淺色模式' : '深色模式';
  }
}

function updateSyncStatusBadge() {
  const dot = document.getElementById('sync-status-dot');
  const label = document.getElementById('sync-status-text');
  const connected = Boolean(syncCfg.token && syncCfg.gistId);
  if (dot) dot.classList.toggle('connected', connected);
  if (label) label.textContent = connected ? '雲端已連結' : '雲端同步';
}

function updateCheckInHeaderBadge() {
  const btn = document.getElementById('btn-open-checkin');
  const iconEl = document.getElementById('header-checkin-icon');
  const textEl = document.getElementById('header-checkin-text');
  if (!btn) return;
  const summary = getCheckInSummary(state);
  btn.classList.toggle('checked-today', summary.checkedInToday);
  if (iconEl) iconEl.innerHTML = svgIcon(summary.checkedInToday ? 'check' : 'calendar-check', 15);
  if (textEl) {
    textEl.textContent = summary.checkedInToday
      ? `已打卡 · ${summary.checkInStreak}天`
      : (summary.checkInStreak > 0 ? `打卡 (${summary.checkInStreak}天)` : '每日打卡');
  }
}

let autoSyncTimeout = null;
function scheduleBackgroundSync() {
  if (!syncCfg.token || !syncCfg.autoSync) return;
  clearTimeout(autoSyncTimeout);
  autoSyncTimeout = setTimeout(async () => {
    try {
      const res = await syncWithCloud(state, syncCfg);
      state = res.state;
      syncCfg = loadSyncConfig();
      updateProHeaderBadge();
      updateSyncStatusBadge();
      updateCheckInHeaderBadge();
    } catch (e) {
      console.warn('Background sync skipped:', e.message);
    }
  }, 4000);
}

// Dynamic Vocabulary Bank Helpers (Built-in 120 ETS Words + User Custom Words)
function getCustomVocabList() {
  return Object.values(state.customWords || {})
    .filter((w) => w && !w.deleted)
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

function getAllVocabList() {
  return [...getCustomVocabList(), ...VOCAB_LIST];
}

function getVocabById(id) {
  if (!id) return null;
  const custom = state.customWords?.[id];
  if (custom && !custom.deleted) return custom;
  return STATIC_VOCAB_MAP.get(id) || null;
}

function getWordsForBook(bookId = 'all') {
  const all = getAllVocabList();
  if (!bookId || bookId === 'all') return all;
  if (bookId === 'foundation' || bookId === 'gold') {
    return all.filter((w) => w.level === bookId);
  }
  if (bookId === 'custom_saved') {
    return all.filter((w) => w.custom || isBookmarked(state.savedWords, w.id));
  }
  return all.filter((w) => w.theme === bookId);
}

function getActiveWordbookPool() {
  const bookId = state.prefs.activeWordbook || 'all';
  const list = getWordsForBook(bookId);
  return list.length > 0 ? list : getAllVocabList();
}

function getDueVocabQueue(customPool = null) {
  const now = Date.now();
  const pool = customPool || getActiveWordbookPool();
  const due = [];
  const unseen = [];
  const upcoming = [];

  for (const v of pool) {
    const rec = state.srs[v.id];
    if (!rec) {
      unseen.push(v);
    } else if (rec.dueAt <= now) {
      due.push(v);
    } else {
      upcoming.push({ v, dueAt: rec.dueAt });
    }
  }

  upcoming.sort((a, b) => a.dueAt - b.dueAt);
  return {
    dueCount: due.length,
    unseenCount: unseen.length,
    queue: [...due, ...unseen, ...upcoming.map((x) => x.v)]
  };
}

function getUnresolvedMistakeIds() {
  return Object.entries(state.mistakes || {})
    .filter(([id, m]) => !m.resolved && QUESTION_INDEX.has(id))
    .sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0))
    .map(([id]) => id);
}

function getOverPaceQuestionIds() {
  return Object.entries(state.questionStats || {})
    .filter(([id, s]) => s.overPace && QUESTION_INDEX.has(id))
    .sort((a, b) => ((b[1].lastTimeSec - (b[1].targetSec || 25)) - (a[1].lastTimeSec - (a[1].targetSec || 25))))
    .map(([id]) => id);
}

// ==========================================================================
// Timer & Speed Quiz Countdown Management
// ==========================================================================
function resetQuestionStopwatch() {
  ui.questionStartTs = Date.now();
}

function getQuestionElapsedSec() {
  return Math.max(1, Math.round((Date.now() - ui.questionStartTs) / 1000));
}

function startTimer() {
  stopTimer();
  ui.timerSec = 0;
  resetQuestionStopwatch();
  ui.timerHandle = setInterval(() => {
    ui.timerSec += 1;
    const timerEl = document.getElementById('live-timer-readout');
    const pillEl = document.getElementById('live-timer-pill');
    if (timerEl) {
      timerEl.textContent = formatSeconds(ui.timerSec);
    }
    if (pillEl && pillEl.dataset.target) {
      const target = Number(pillEl.dataset.target);
      pillEl.classList.toggle('over-pace', target > 0 && ui.timerSec > target);
    }
  }, 1000);
}

function stopTimer() {
  if (ui.timerHandle) {
    clearInterval(ui.timerHandle);
    ui.timerHandle = null;
  }
}

function stopSpeedQuizTimer() {
  if (ui.speedTimerHandle) {
    clearInterval(ui.speedTimerHandle);
    ui.speedTimerHandle = null;
  }
}

function startSpeedQuizTimer() {
  stopSpeedQuizTimer();
  const DURATION_MS = 10000;
  ui.speedStartTs = Date.now();
  ui.speedDeadlineTs = ui.speedStartTs + DURATION_MS;

  ui.speedTimerHandle = setInterval(() => {
    if (ui.route !== 'vocab' || ui.vocabMode !== 'speed' || !ui.vocabQuiz || ui.vocabQuiz.chosenIdx !== null || ui.vocabQuiz.timedOut) {
      stopSpeedQuizTimer();
      return;
    }
    const remain = Math.max(0, ui.speedDeadlineTs - Date.now());
    const pct = (remain / DURATION_MS) * 100;
    const fillEl = document.getElementById('speed-timer-fill');
    const secEl = document.getElementById('speed-timer-sec');
    if (fillEl) {
      fillEl.style.width = `${pct.toFixed(1)}%`;
      fillEl.classList.toggle('urgent', remain <= 3200);
    }
    if (secEl) {
      secEl.textContent = `${(remain / 1000).toFixed(1)}s`;
    }

    if (remain <= 0) {
      stopSpeedQuizTimer();
      handleVocabQuizTimeout();
    }
  }, 100);
}

function formatSeconds(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function stopCommuteAutoPlay() {
  if (commuteTimerHandle) {
    clearTimeout(commuteTimerHandle);
    commuteTimerHandle = null;
  }
  ui.commutePlaying = false;
  ui.commuteStage = 'idle';
}

function stopMockTimer() {
  if (mockTimerHandle) {
    clearInterval(mockTimerHandle);
    mockTimerHandle = null;
  }
}

function stopAllAudioAndRecorders() {
  stopCommuteAutoPlay();
  stopSpeech();
  stopShadowingCapture();
  if (userAudioPlayer) {
    userAudioPlayer.pause();
    userAudioPlayer = null;
  }
  ui.isPlayingAudio = false;
  ui.activeAudioLine = -1;
  ui.loopingLineIdx = -1;
  ui.loopCycle = 0;
  ui.isRecordingShadow = false;
  ui.shadowingLineIdx = -1;
}

// Navigation & Badges
function updateNavBadges() {
  const unresolvedCount = getUnresolvedMistakeIds().length;
  document.querySelectorAll('[data-nav-route]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.navRoute === ui.route);
  });

  const deskBadge = document.getElementById('desk-mistake-badge');
  const mobBadge = document.getElementById('mob-mistake-badge');
  for (const el of [deskBadge, mobBadge]) {
    if (!el) continue;
    if (unresolvedCount > 0) {
      el.textContent = String(unresolvedCount);
      el.hidden = false;
    } else {
      el.hidden = true;
    }
  }
}

export function navigate(route) {
  stopAllAudioAndRecorders();
  closeDictPopover();
  ui.placementOpen = false;
  stopSpeedQuizTimer();
  if (route !== 'mock' && ui.mock.stage === 'running') {
    stopMockTimer();
  }
  ui.route = route;
  resetQuestionStopwatch();

  if (route === 'reading' || (route === 'analytics' && ui.aiDrillActive)) {
    startTimer();
  } else {
    stopTimer();
  }

  updateNavBadges();
  renderMain();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ==========================================================================
// Daily 4-Step Guided Routine Engine
// Order: Step 1 單字暖身 → Step 2 聽力訓練 → Step 3 閱讀刷題 → Step 4 錯題訂正
// ==========================================================================
function computeDailyRoutine() {
  const today = getTodayProgress(state);
  const targets = { ...DEFAULT_DAILY_TARGETS, ...(state.prefs.dailyTargets || {}) };
  const { dueCount, unseenCount } = getDueVocabQueue();
  const unresolvedCount = getUnresolvedMistakeIds().length;

  const vocabSkipped = targets.vocab <= 0;
  const vocabDone = vocabSkipped || today.wordsReviewed >= targets.vocab;
  const vocabPct = vocabSkipped ? 100 : Math.min(100, Math.round((today.wordsReviewed / targets.vocab) * 100));

  const listeningSkipped = targets.listening <= 0;
  const listeningDone = listeningSkipped || today.listeningAnswered >= targets.listening;
  const listeningPct = listeningSkipped ? 100 : Math.min(100, Math.round((today.listeningAnswered / targets.listening) * 100));

  const readingSkipped = targets.reading <= 0;
  const readingDone = readingSkipped || today.readingAnswered >= targets.reading;
  const readingPct = readingSkipped ? 100 : Math.min(100, Math.round((today.readingAnswered / targets.reading) * 100));

  const steps1to3Done = vocabDone && listeningDone && readingDone;
  const mistakesSkipped = targets.mistakes <= 0;
  const mistakesDone =
    mistakesSkipped ||
    today.mistakesResolved >= targets.mistakes ||
    (today.mistakesResolved > 0 && unresolvedCount === 0) ||
    (steps1to3Done && unresolvedCount === 0);

  let mistakesPct = 0;
  let mistakesProgressText = '';
  let mistakesPillText = '';

  if (mistakesSkipped) {
    mistakesPct = 100;
    mistakesProgressText = '已設為 0（今日略過）';
    mistakesPillText = '略過';
  } else if (mistakesDone && unresolvedCount === 0 && today.mistakesResolved === 0) {
    mistakesPct = 100;
    mistakesProgressText = '0 題待訂正（完美過關）';
    mistakesPillText = '零錯題';
  } else if (mistakesDone && unresolvedCount === 0) {
    mistakesPct = 100;
    mistakesProgressText = `已訂正 ${today.mistakesResolved} 題（錯題已清零）`;
    mistakesPillText = `${today.mistakesResolved}題清零`;
  } else if (!steps1to3Done && unresolvedCount === 0 && today.mistakesResolved === 0) {
    mistakesPct = 0;
    mistakesProgressText = '目前 0 題錯題（待前 3 步練習後複盤）';
    mistakesPillText = '待複盤';
  } else {
    mistakesPct = Math.min(100, Math.round((today.mistakesResolved / targets.mistakes) * 100));
    mistakesProgressText = `已訂正 ${today.mistakesResolved} / ${targets.mistakes} 題（剩餘 ${unresolvedCount} 題待訂正）`;
    mistakesPillText = `${today.mistakesResolved}/${targets.mistakes}`;
  }

  const steps = [
    {
      num: 1,
      key: 'vocab',
      route: 'vocab',
      title: '單字暖身',
      shortTitle: '單字',
      unit: '個單字',
      target: targets.vocab,
      current: today.wordsReviewed,
      skipped: vocabSkipped,
      done: vocabDone,
      pct: vocabPct,
      progressText: vocabSkipped ? '已設為 0（今日略過）' : `${today.wordsReviewed} / ${targets.vocab} 個單字`,
      pillText: vocabSkipped ? '略過' : `${today.wordsReviewed}/${targets.vocab}`,
      desc: `支援 10 大主題單字書、SRS 記憶卡、10 秒四選一快刷與聽音辨字（待複習 ${dueCount} · 新字 ${unseenCount}）。`,
      ctaLabel: vocabDone ? '繼續特訓單字' : (today.wordsReviewed > 0 ? '繼續單字暖身' : '開始第 1 步')
    },
    {
      num: 2,
      key: 'listening',
      route: 'listening',
      title: '聽力精聽',
      shortTitle: '聽力',
      unit: '題聽力',
      target: targets.listening,
      current: today.listeningAnswered,
      skipped: listeningSkipped,
      done: listeningDone,
      pct: listeningPct,
      progressText: listeningSkipped ? '已設為 0（今日略過）' : `${today.listeningAnswered} / ${targets.listening} 題聽力`,
      pillText: listeningSkipped ? '略過' : `${today.listeningAnswered}/${targets.listening}`,
      desc: '美／英／澳口音盲聽實戰，內建單句無限循環、關鍵字遮罩與口說跟讀評測。',
      ctaLabel: listeningDone ? '加練聽力精聽' : (today.listeningAnswered > 0 ? '繼續聽力訓練' : '開始第 2 步')
    },
    {
      num: 3,
      key: 'reading',
      route: 'reading',
      title: '閱讀配速',
      shortTitle: '閱讀',
      unit: '題閱讀',
      target: targets.reading,
      current: today.readingAnswered,
      skipped: readingSkipped,
      done: readingDone,
      pct: readingPct,
      progressText: readingSkipped ? '已設為 0（今日略過）' : `${today.readingAnswered} / ${targets.reading} 題閱讀`,
      pillText: readingSkipped ? '略過' : `${today.readingAnswered}/${targets.reading}`,
      desc: '逐題自動比對金色證書標準秒數，即時標示秒殺達標與超時拖慢題（Part 5–7）。',
      ctaLabel: readingDone ? '加練閱讀配速' : (today.readingAnswered > 0 ? '繼續閱讀刷題' : '開始第 3 步')
    },
    {
      num: 4,
      key: 'mistakes',
      route: 'notebook',
      title: '錯題訂正',
      shortTitle: '錯題',
      unit: '題錯題',
      target: targets.mistakes,
      current: today.mistakesResolved,
      skipped: mistakesSkipped,
      done: mistakesDone,
      pct: mistakesPct,
      progressText: mistakesProgressText,
      pillText: mistakesPillText,
      desc: unresolvedCount > 0
        ? `今日收尾複盤：目前錯題本有 ${unresolvedCount} 題待消滅，重練答對即標記為學會。`
        : '今日收尾複盤：若前面聽力與閱讀有答錯題目，會在最後一步集中重練清零。',
      ctaLabel: unresolvedCount > 0 ? '啟動錯題重練' : '查看錯題與超時題'
    }
  ];

  const currentStep = steps.find((s) => !s.done) || null;
  const completedCount = steps.filter((s) => s.done).length;
  const allDone = completedCount === steps.length;

  let activePresetId = null;
  for (const p of Object.values(ROUTINE_PRESETS)) {
    if (
      p.targets.vocab === targets.vocab &&
      p.targets.listening === targets.listening &&
      p.targets.reading === targets.reading &&
      p.targets.mistakes === targets.mistakes
    ) {
      activePresetId = p.id;
      break;
    }
  }

  return {
    steps,
    currentStep,
    completedCount,
    allDone,
    activePresetId,
    unresolvedCount
  };
}

function goToRoutineStep(stepKey) {
  if (stepKey === 'vocab') {
    if (ui.vocabMode === 'books' || ui.vocabMode === 'glossary') {
      ui.vocabMode = 'srs';
    }
    navigate('vocab');
    return;
  }
  if (stepKey === 'listening') {
    navigate('listening');
    return;
  }
  if (stepKey === 'reading') {
    navigate('reading');
    return;
  }
  if (stepKey === 'mistakes') {
    ui.notebookTab = 'mistakes';
    const ids = getUnresolvedMistakeIds();
    if (ids.length > 0) {
      ui.retryQueue = ids;
      ui.retryCursor = 0;
      ui.retryMode = true;
      for (const id of ids) {
        delete ui.sessionAnswers[id];
        delete ui.sessionElapsed[id];
      }
    } else {
      ui.retryMode = false;
    }
    navigate('notebook');
  }
}

function notifyRoutineTransition(beforeRoutine, afterRoutine, stepKey) {
  const beforeStep = beforeRoutine.steps.find((s) => s.key === stepKey);
  const afterStep = afterRoutine.steps.find((s) => s.key === stepKey);
  if (!beforeStep || !afterStep) return;

  if (!beforeRoutine.allDone && afterRoutine.allDone) {
    showToast('今日四個多益學習步驟已全數達標，可前往完成今日打卡。');
    return;
  }

  if (!beforeStep.done && afterStep.done && !afterStep.skipped) {
    const next = afterRoutine.currentStep;
    if (next) {
      showToast(`第 ${afterStep.num} 步「${afterStep.title}」達標，下一步：${next.title}`);
    }
  }
}

function renderRoutineStrip(viewingKey) {
  const routine = computeDailyRoutine();
  const thisStep = routine.steps.find((s) => s.key === viewingKey);
  const checkSummary = getCheckInSummary(state);

  let handoffHtml = '';
  if (thisStep && thisStep.done && !thisStep.skipped) {
    if (routine.allDone) {
      handoffHtml = `
        <div class="routine-handoff-bar" id="routine-handoff-banner">
          <span>今日四步驟已全數通關 · ${checkSummary.checkedInToday ? '今日已完成打卡蓋章' : '立即蓋章完成今日學習打卡'}</span>
          <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
            ${!checkSummary.checkedInToday ? `
              <button class="btn btn-primary btn-sm" data-action="open-checkin-modal">完成今日打卡</button>
            ` : `
              <button class="btn btn-primary btn-sm" data-action="go-route" data-route="home">返回今日計畫 →</button>
            `}
          </div>
        </div>
      `;
    } else if (routine.currentStep) {
      handoffHtml = `
        <div class="routine-handoff-bar" id="routine-handoff-banner">
          <span>第 ${thisStep.num} 步「${esc(thisStep.title)}」已達標（${esc(thisStep.progressText)}）</span>
          <button id="btn-next-routine-step" class="btn btn-primary btn-sm" data-action="go-routine-step" data-step="${routine.currentStep.key}">
            下一步：第 ${routine.currentStep.num} 步・${esc(routine.currentStep.title)} →
          </button>
        </div>
      `;
    }
  }

  return `
    <div class="routine-strip" aria-label="每日學習步驟進度列">
      <div style="display:flex; align-items:center; justify-content:space-between; gap:0.5rem;">
        <div class="routine-strip-steps">
          ${routine.steps.map((s, idx) => `
            ${idx > 0 ? '<span class="strip-arrow" aria-hidden="true">→</span>' : ''}
            <button
              class="strip-step-pill ${s.done ? 'is-done' : ''} ${s.key === viewingKey ? 'is-viewing' : ''}"
              data-action="go-routine-step"
              data-step="${s.key}"
              title="切換至第 ${s.num} 步：${esc(s.title)}"
            >
              <span class="strip-step-num">${s.done ? svgIcon('check', 12) : `${s.num}.`}</span>
              <span>${esc(s.shortTitle)}</span>
              <span class="strip-step-num">(${esc(s.pillText)})</span>
            </button>
          `).join('')}
        </div>
        <button class="btn btn-ghost btn-sm" data-action="go-route" data-route="home" title="返回首頁調整每日題數目標">
          調整目標
        </button>
      </div>
      ${handoffHtml}
    </div>
  `;
}

// ==========================================================================
// Daily Check-in Modal & Custom Word Modal Renderers
// ==========================================================================
function openCheckInModal() {
  const modal = document.getElementById('checkin-modal');
  if (!modal) return;
  const summary = getCheckInSummary(state);
  if (summary.todayRecord) {
    ui.checkInMood = stripEmoji(summary.todayRecord.mood) || '專注高效';
    ui.checkInNote = summary.todayRecord.note || '';
  }
  renderCheckInModalContent();
  modal.hidden = false;
}

function renderCheckInModalContent() {
  const container = document.getElementById('checkin-modal-content');
  if (!container) return;

  const summary = getCheckInSummary(state);
  const todayProg = getTodayProgress(state);
  const est = estimateToeicScore(state);
  const todayKey = getTodayKey();
  const moods = ['專注高效', '穩紮穩打', '通勤零碎學', '睡前衝刺'];

  // Build Calendar Grid for ui.checkInCalYear / ui.checkInCalMonth
  const year = ui.checkInCalYear;
  const month = ui.checkInCalMonth;
  const firstDay = new Date(year, month, 1).getDay(); // 0 = Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayDateObj = new Date(`${todayKey}T00:00:00`);

  const calCells = [];
  for (let i = 0; i < firstDay; i++) {
    calCells.push(`<div class="cal-day empty"></div>`);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const mStr = String(month + 1).padStart(2, '0');
    const dStr = String(d).padStart(2, '0');
    const key = `${year}-${mStr}-${dStr}`;
    const rec = state.checkIns?.[key];
    const isChecked = Boolean(rec?.checkedIn);
    const isToday = key === todayKey;

    const cellDate = new Date(`${key}T00:00:00`);
    const diffDays = Math.round((todayDateObj.getTime() - cellDate.getTime()) / (24 * 60 * 60 * 1000));
    const canMakeup = !isChecked && diffDays >= 1 && diffDays <= 7 && summary.makeupCardsLeft > 0;

    if (canMakeup) {
      calCells.push(`
        <button
          type="button"
          class="cal-day can-makeup"
          data-action="makeup-checkin"
          data-date="${key}"
          title="點擊使用 1 張補簽卡補打卡 (${key})"
        >
          <span>${d}</span>
          <span class="cal-stamp-mark">補簽</span>
        </button>
      `);
    } else {
      const tip = isChecked
        ? `${key} 已打卡 · ${stripEmoji(rec.mood || '')}${rec.note ? `「${rec.note}」` : ''}`
        : key;
      calCells.push(`
        <div class="cal-day ${isChecked ? 'is-checked' : ''} ${isToday ? 'is-today' : ''}" title="${esc(tip)}">
          <span>${d}</span>
          <span class="cal-stamp-mark">${isChecked ? (rec.isMakeup ? '補簽' : '已簽') : (isToday ? '今日' : '')}</span>
        </div>
      `);
    }
  }

  container.innerHTML = `
    <div class="modal-header">
      <div>
        <h2 id="checkin-modal-title" class="modal-title">每日學習打卡與連勝月曆</h2>
        <p style="margin:0.15rem 0 0; font-size:0.8rem; color:var(--text-secondary);">
          目前已連續打卡 <strong>${summary.checkInStreak}</strong> 天 · 累積總打卡 <strong>${summary.totalCheckIns}</strong> 天 · 可用補簽卡 <strong>${summary.makeupCardsLeft}</strong> 張
        </p>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" data-action="close-checkin-modal">關閉</button>
    </div>

    <div class="checkin-stamp-box">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap;">
        <span style="font-size:0.78rem; font-weight:700; color:#fcd34d;">${todayKey} · 今日學習戰報卡</span>
        <span style="font-family:var(--font-mono); font-size:0.78rem; color:rgba(255,255,255,0.8);">
          單字 ${todayProg.wordsReviewed} · 刷題 ${todayProg.questionsAnswered} · 預估 ${est.score ? `${est.score}分` : '待測'}
        </span>
      </div>

      <div class="mood-selector" role="group" aria-label="選擇今日打卡狀態">
        ${moods.map((m) => `
          <button type="button" class="mood-chip ${stripEmoji(ui.checkInMood) === m ? 'active' : ''}" data-action="set-checkin-mood" data-mood="${esc(m)}">${esc(m)}</button>
        `).join('')}
      </div>

      <div style="display:flex; gap:0.5rem; margin-top:0.5rem; flex-wrap:wrap;">
        <input
          id="checkin-note-input"
          type="text"
          class="text-input"
          style="flex:1; min-width:180px; background:rgba(255,255,255,0.95); color:#0f172a;"
          placeholder="寫下一句今日打卡心得或目標筆記（選填）…"
          value="${esc(ui.checkInNote)}"
        />
      </div>

      <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-top:0.75rem;">
        <button id="btn-confirm-checkin" type="button" class="btn btn-gold" data-action="submit-daily-checkin" style="flex:1;">
          ${summary.checkedInToday ? '更新今日打卡狀態與小記' : '蓋章完成今日學習打卡'}
        </button>
        <button type="button" class="btn btn-hero-ghost btn-sm" data-action="copy-checkin-share">
          複製打卡戰報
        </button>
      </div>
    </div>

    <!-- Monthly Calendar -->
    <div>
      <div class="cal-header-row">
        <button type="button" class="btn btn-secondary btn-sm" data-action="cal-prev-month">← 上個月</button>
        <strong style="font-size:0.95rem;">${year} 年 ${month + 1} 月</strong>
        <button type="button" class="btn btn-secondary btn-sm" data-action="cal-next-month">下個月 →</button>
      </div>
      <div class="cal-weekdays">
        <span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span>
      </div>
      <div class="calendar-grid">
        ${calCells.join('')}
      </div>
      <p style="margin:0.45rem 0 0; font-size:0.75rem; color:var(--text-muted);">
        說明：每累積打卡滿 7 天自動贈送 1 張補簽卡；過去 7 天內若漏打卡，可直接點擊虛線框日期補簽救回連勝。
      </p>
    </div>

    <!-- Streak Milestones -->
    <div class="milestone-strip" aria-label="打卡里程碑徽章">
      ${summary.milestones.map((ms) => `
        <div class="milestone-badge ${ms.unlocked ? 'unlocked' : ''}">
          <div style="font-family:var(--font-mono); font-size:0.86rem; font-weight:800; margin-bottom:0.15rem;">${esc(stripEmoji(ms.icon) || `${ms.days}D`)}</div>
          <div>${esc(ms.title)}</div>
        </div>
      `).join('')}
    </div>
  `;
}

function syncCustomWordDraft() {
  const wEl = document.getElementById('cw-word');
  const mEl = document.getElementById('cw-meaning');
  const cEl = document.getElementById('cw-col');
  const eEl = document.getElementById('cw-example');
  if (wEl) ui.cwWord = wEl.value;
  if (mEl) ui.cwMeaning = mEl.value;
  if (cEl) ui.cwCol = cEl.value;
  if (eEl) ui.cwExample = eEl.value;
}

function openCustomWordModal() {
  const modal = document.getElementById('custom-word-modal');
  if (!modal) return;
  ui.cwWord = '';
  ui.cwMeaning = '';
  ui.cwCol = '';
  ui.cwExample = '';
  ui.openMenuId = null;
  renderCustomWordModalContent();
  modal.hidden = false;
}

function renderCustomWordModalContent() {
  const container = document.getElementById('custom-word-modal-content');
  if (!container) return;

  const posMenuHtml = renderCustomMenu({
    menuId: 'cw-pos',
    kicker: '詞性',
    currentValue: ui.cwPos,
    block: true,
    ariaLabel: '選擇單字詞性',
    options: [
      { value: 'v.', label: '動詞', badge: 'v.' },
      { value: 'n.', label: '名詞', badge: 'n.' },
      { value: 'adj.', label: '形容詞', badge: 'adj.' },
      { value: 'adv.', label: '副詞', badge: 'adv.' },
      { value: 'phr.', label: '片語', badge: 'phr.' }
    ]
  });

  const themeMenuHtml = renderCustomMenu({
    menuId: 'cw-theme',
    kicker: '單字冊',
    currentValue: ui.cwTheme,
    block: true,
    ariaLabel: '選擇歸入主題單字冊',
    options: Object.values(THEMES).map((t) => ({
      value: t.id,
      label: t.short,
      badge: t.id.toUpperCase().slice(0, 3)
    }))
  });

  container.innerHTML = `
    <div class="modal-header">
      <div>
        <h2 id="custom-word-modal-title" class="modal-title">新增生字至專屬單字庫</h2>
        <p style="margin:0.15rem 0 0; font-size:0.8rem; color:var(--text-secondary);">新增後自動納入 SRS 記憶卡、10 秒限時快刷與聽音辨字排程</p>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" data-action="close-custom-word-modal">關閉</button>
    </div>

    <div class="segmented-tabs" style="width:100%; display:grid; grid-template-columns:1fr 1fr; margin-bottom:1rem;">
      <button type="button" class="seg-btn ${ui.customWordTab === 'single' ? 'active' : ''}" data-action="set-custom-word-tab" data-tab="single">單筆完整新增</button>
      <button type="button" class="seg-btn ${ui.customWordTab === 'batch' ? 'active' : ''}" data-action="set-custom-word-tab" data-tab="batch">多筆快速批次貼上</button>
    </div>

    ${ui.customWordTab === 'single' ? `
      <div class="form-field">
        <label for="cw-word">英文單字 / 片語 *</label>
        <input id="cw-word" type="text" class="text-input" placeholder="例如：reconcile" value="${esc(ui.cwWord)}" />
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.6rem;">
        <div class="form-field">
          <label>詞性分類</label>
          ${posMenuHtml}
        </div>
        <div class="form-field">
          <label>歸入主題單字冊</label>
          ${themeMenuHtml}
        </div>
      </div>
      <div class="form-field">
        <label for="cw-meaning">中文解釋 *</label>
        <input id="cw-meaning" type="text" class="text-input" placeholder="例如：核對（帳目使一致）；調解" value="${esc(ui.cwMeaning)}" />
      </div>
      <div class="form-field">
        <label for="cw-col">常考搭配詞（選填，以斜線分隔）</label>
        <input id="cw-col" type="text" class="text-input" placeholder="例如：reconcile bank statements / reconcile differences" value="${esc(ui.cwCol)}" />
      </div>
      <div class="form-field">
        <label for="cw-example">英文商務例句（選填）</label>
        <input id="cw-example" type="text" class="text-input" placeholder="例如：The accountant reconciled the monthly bank statement." value="${esc(ui.cwExample)}" />
      </div>
      <button type="button" class="btn btn-primary" style="width:100%;" data-action="save-single-custom-word">儲存加入我的單字庫</button>
    ` : `
      <div class="form-field">
        <label for="cw-batch-text">每行輸入一筆單字（格式：<code>英文單字 - 中文解釋</code> 或 <code>單字 | 詞性 | 解釋 | 例句</code>）</label>
        <textarea
          id="cw-batch-text"
          rows="6"
          class="text-input"
          style="height:auto; padding:0.7rem;"
          placeholder="reconcile - 核對帳目；調解&#10;retainer | n. | 預付顧問費 | We paid the law firm a monthly retainer.&#10;subordinate - 部屬；下級的"
        ></textarea>
      </div>
      <button type="button" class="btn btn-primary" style="width:100%;" data-action="save-batch-custom-words">批次匯入至單字庫</button>
    `}
  `;
}

// ==========================================================================
// Bespoke Data Clear & Reset Modal Renderer
// ==========================================================================
function resetRuntimeSessionState() {
  stopAllAudioAndRecorders();
  stopSpeedQuizTimer();
  ui.sessionAnswers = {};
  ui.sessionElapsed = {};
  ui.examSubmitted = false;
  ui.currentCardId = null;
  ui.cardFlipped = false;
  ui.vocabQuiz = null;
  ui.vocabCombo = 0;
  ui.aiDrillActive = false;
  ui.aiDrillQueue = [];
  ui.aiDrillCursor = 0;
  ui.retryMode = false;
  ui.retryQueue = [];
  ui.retryCursor = 0;
  ui.shadowResults = {};
  ui.partDecks = {};
  ui.rolledAccents = {};
  stopMockTimer();
  ui.mock.stage = 'lobby';
  ui.grammarDrill = { active: false, title: '', queue: [], cursor: 0 };
}

function proPillHtml() {
  return isProUnlocked(state) ? '' : `<span class="pro-lock-pill">PRO</span>`;
}

function updateProHeaderBadge() {
  const unlocked = isProUnlocked(state);
  const chip = document.getElementById('brand-pro-chip');
  const sub = document.getElementById('brand-pro-subtitle');
  const btn = document.getElementById('btn-open-pro');
  const iconEl = document.getElementById('header-pro-icon');
  const textEl = document.getElementById('header-pro-text');

  if (chip) {
    chip.textContent = unlocked ? 'PRO' : 'STD';
    chip.classList.toggle('is-locked', !unlocked);
  }
  if (sub) {
    sub.textContent = unlocked
      ? 'AI 多益旗艦研習系統 · PRO 已啟用'
      : 'AI 多益實戰研習系統 · 標準版';
  }
  if (btn) {
    btn.classList.toggle('is-unlocked', unlocked);
  }
  if (iconEl) {
    iconEl.innerHTML = svgIcon(unlocked ? 'shield-check' : 'lock', 14);
  }
  if (textEl) {
    textEl.textContent = unlocked ? 'PRO 已啟用' : '啟用 PRO';
  }
}

function openProModal(featureName = '') {
  const modal = document.getElementById('pro-modal');
  if (!modal) return;
  ui.proTriggerFeature = featureName || '';
  ui.proError = '';
  ui.proSerialInput = '';
  renderProModalContent();
  modal.hidden = false;
  requestAnimationFrame(() => {
    document.getElementById('pro-serial-input')?.focus();
  });
}

function requirePro(featureName = '') {
  if (isProUnlocked(state)) return true;
  openProModal(featureName);
  return false;
}

function submitProSerialInput() {
  const inputEl = document.getElementById('pro-serial-input');
  const val = inputEl ? inputEl.value : ui.proSerialInput;
  ui.proSerialInput = val;
  if (activateProLicense(state, val)) {
    ui.proError = '';
    const modal = document.getElementById('pro-modal');
    if (modal) modal.hidden = true;
    updateProHeaderBadge();
    renderMain();
    showToast('PRO 旗艦功能已成功啟用');
    scheduleBackgroundSync();
  } else {
    ui.proError = '序號驗證失敗，請確認輸入的授權序號是否正確。';
    renderProModalContent();
    requestAnimationFrame(() => {
      const nextInput = document.getElementById('pro-serial-input');
      nextInput?.focus();
      nextInput?.select();
    });
  }
}

function renderProModalContent() {
  const container = document.getElementById('pro-modal-content');
  if (!container) return;
  const unlocked = isProUnlocked(state);
  const activatedDate = state.prefs?.proActivatedAt
    ? new Date(state.prefs.proActivatedAt).toLocaleString('zh-TW')
    : '';

  container.innerHTML = `
    <div class="modal-header">
      <div>
        <h2 id="pro-modal-title" class="modal-title">${unlocked ? 'TOEIC Stride PRO 授權狀態' : '啟用 TOEIC Stride PRO 旗艦版'}</h2>
        <p style="margin:0.18rem 0 0; font-size:0.8rem; color:var(--text-secondary);">
          ${unlocked ? '此裝置已解鎖全部進階訓練與 AI 診斷功能' : '輸入專屬授權序號，立即解鎖全部進階實戰與 AI 診斷功能'}
        </p>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" data-action="close-pro-modal">關閉</button>
    </div>

    ${!unlocked && ui.proTriggerFeature ? `
      <div class="sync-status-banner" style="margin-bottom:0.85rem; border-color:hsla(38, 82%, 44%, 0.45); background:var(--gold-soft); color:var(--gold-text);">
        <div class="sync-status-main" style="display:flex; align-items:center; gap:0.4rem;">
          ${svgIcon('lock', 14)}
          <span>「<strong>${esc(ui.proTriggerFeature)}</strong>」為 PRO 專屬功能，請先輸入序號啟用。</span>
        </div>
      </div>
    ` : ''}

    <div class="pro-compare-strip">
      <div class="pro-compare-col">
        <h3>免費標準版（免序號直接使用）</h3>
        <ul>
          <li>3,000 字多益單字庫 ＋ 文章「點字即查」懸浮字典卡</li>
          <li>24 單元常考文法秒殺公式館（含各考點 5 題演練）</li>
          <li>${QUESTION_INDEX.size} 題隨機不重複題庫、落點前測與打卡</li>
        </ul>
      </div>
      <div class="pro-compare-col is-pro-col">
        <h3>PRO 旗艦版（序號解鎖 8 大進階功能）</h3>
        <ul>
          <li>15 分鐘迷你模考 ／ 45 分鐘半回模考 ＋ 仿官方成績單</li>
          <li>通勤免動手「單字自動連播隨身聽」、限時快刷、聽音拼寫</li>
          <li>AI 七大能力雷達、AI 弱點特訓、單句循環跟讀與超時題</li>
        </ul>
      </div>
    </div>

    <div class="pro-feature-grid">
      ${[
        {
          id: 'mock-exam',
          title: '1. 全真計時迷你模考 (30題) ／ 半回模考 (60題)',
          desc: '依 P1–P7 比例不重複抽題，附題號答題卡與待檢查標記，交卷產出仿 ETS 雙項成績單。',
          loc: '位置：頂部「模擬考」分頁'
        },
        {
          id: 'vocab-commute',
          title: '2. 通勤免動手「自動連播磨耳朵」隨身聽',
          desc: '自動依「隨機口音唸單字 → 停頓回想 → 朗讀中文與例句 → 下一字」背景循環播放。',
          loc: '位置：單字庫 → 自動連播'
        },
        {
          id: 'analytics',
          title: '3. AI 七大能力雷達與成長曲線',
          desc: '自動計算 P1–P7、字彙與作答配速七維度能力百分比，對比目標分數基準線。',
          loc: '位置：頂部「AI 診斷」分頁'
        },
        {
          id: 'ai-drill',
          title: '4. AI 智慧弱點補強特訓（5 題）',
          desc: '優先從未熟錯題、超時題與最低分題型自動抽選 5 題高投報率特訓題組。',
          loc: '位置：首頁橫幅 ／ AI 診斷頁'
        },
        {
          id: 'vocab-speed',
          title: '5. 單字 10 秒限時快刷 ＆ 聽音拼寫挑戰',
          desc: '10 秒倒數反應訓練、純聽發音拼寫檢核，以及單筆／批次匯入自訂生字。',
          loc: '位置：單字庫 → 限時快刷 ／ 聽音辨字'
        },
        {
          id: 'listening-studio',
          title: '6. PRO 單句循環精聽・挖空盲聽 ＆ 超時提速',
          desc: '支援單句無限循環、關鍵字挖空、口說跟讀吻合度評分與超時拖慢題專區重練。',
          loc: '位置：聽力精聽 ／ 錯題 → 超時題'
        }
      ].map((f) => `
        <div class="pro-detail-card">
          <div>
            <strong style="font-size:0.85rem; display:block; margin-bottom:0.2rem;">${esc(f.title)}</strong>
            <span style="font-size:0.79rem; color:var(--text-secondary); line-height:1.42; display:block;">${esc(f.desc)}</span>
          </div>
          <div class="pro-detail-meta">
            <span>${esc(f.loc)}</span>
            ${unlocked ? `<button type="button" class="btn btn-secondary btn-sm" style="padding:0.15rem 0.5rem; font-size:0.74rem;" data-action="jump-pro-feature" data-target="${f.id}">前往使用 →</button>` : ''}
          </div>
        </div>
      `).join('')}
    </div>

    ${unlocked ? `
      <div class="sync-status-banner is-connected" style="margin-bottom:0.9rem;">
        <div class="sync-status-main" style="display:flex; align-items:center; gap:0.45rem;">
          ${svgIcon('shield-check', 16)}
          <span>PRO 授權已生效${activatedDate ? `（啟用時間：${esc(activatedDate)}）` : ''}</span>
        </div>
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap;">
        <button type="button" class="btn btn-ghost btn-sm" style="color:var(--danger);" data-action="deactivate-pro-license">取消此裝置 PRO 授權</button>
        <button type="button" class="btn btn-primary btn-sm" data-action="close-pro-modal">開始使用 PRO 功能</button>
      </div>
    ` : `
      <div class="wizard-step-box" style="margin-bottom:0;">
        <label for="pro-serial-input" style="display:block; font-size:0.84rem; font-weight:700; margin-bottom:0.45rem;">
          請輸入 PRO 授權序號
        </label>
        <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
          <input
            id="pro-serial-input"
            type="text"
            class="text-input"
            style="flex:1; min-width:180px; font-family:var(--font-mono);"
            placeholder="請輸入序號以啟用 PRO…"
            value="${esc(ui.proSerialInput)}"
            autocomplete="off"
            autocapitalize="none"
            spellcheck="false"
          />
          <button id="btn-submit-pro-serial" type="button" class="btn btn-primary" data-action="submit-pro-serial">
            驗證並啟用
          </button>
        </div>
        ${ui.proError ? `
          <p style="margin:0.5rem 0 0; font-size:0.8rem; font-weight:600; color:var(--danger);">${esc(ui.proError)}</p>
        ` : ''}
      </div>
    `}
  `;

  const inputEl = document.getElementById('pro-serial-input');
  inputEl?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submitProSerialInput();
    }
  });
}

function openResetModal() {
  const modal = document.getElementById('reset-modal');
  if (!modal) return;
  ui.resetConfirming = false;
  ui.resetBusy = false;
  renderResetModalContent();
  modal.hidden = false;
}

function renderResetModalContent() {
  const container = document.getElementById('reset-modal-content');
  if (!container) return;

  const today = getTodayProgress(state);
  const todayTotal = today.wordsReviewed + today.questionsAnswered + today.mistakesResolved;
  const srsCount = Object.keys(state.srs || {}).length;
  const qCount = Object.keys(state.questionStats || {}).length + Object.keys(state.mistakes || {}).length;
  const checkInCount = Object.values(state.checkIns || {}).filter((v) => v && v.checkedIn).length;
  const customCount = getCustomVocabList().length;
  const bookmarkNoteCount =
    Object.keys(state.savedWords || {}).filter((k) => isBookmarked(state.savedWords, k)).length +
    Object.keys(state.savedQuestions || {}).filter((k) => isBookmarked(state.savedQuestions, k)).length +
    Object.keys(state.notes || {}).length;

  const scopeItems = [
    {
      key: 'todayProgress',
      title: '今日學習進度',
      sub: '將今日已複習單字數、聽讀刷題數與當日預測點歸零，重新開始今日四步闖關',
      badge: `今日 ${todayTotal} 筆`
    },
    {
      key: 'vocabSrs',
      title: '單字熟記度與 SRS 排程',
      sub: '清除所有單字熟悉度與間隔記憶排程，單字庫恢復為未學狀態',
      badge: `${srsCount} 字`
    },
    {
      key: 'questionsAndMistakes',
      title: '聽讀刷題・錯題本與配速統計',
      sub: '清除 Part 1–7 作答紀錄、待訂正錯題、超時題與分數成長曲線',
      badge: `${qCount} 筆`
    },
    {
      key: 'checkIns',
      title: '每日打卡與連勝月曆紀錄',
      sub: '清除所有已蓋章打卡日期、心情小記與補簽紀錄',
      badge: `${checkInCount} 天`
    },
    {
      key: 'customAndSaved',
      title: '自建生字・重點收藏與個人筆記',
      sub: '清除手動匯入的自訂生字、收藏單字／題目與解題筆記',
      badge: `${customCount + bookmarkNoteCount} 筆`
    },
    {
      key: 'resetAllPrefs',
      title: '目標分數與每日題數設定',
      sub: '將目標分數（860 分）、單字書選擇與每日各步題數恢復為系統預設值',
      badge: '偏好設定'
    }
  ];

  const dataScopeKeys = scopeItems.map((s) => s.key);
  const selectedDataCount = dataScopeKeys.filter((k) => ui.resetScopes[k]).length;
  const cloudConnected = Boolean(syncCfg.token && syncCfg.gistId);

  container.innerHTML = `
    <div class="modal-header">
      <div>
        <h2 id="reset-modal-title" class="modal-title">清除與重設學習資料</h2>
        <p style="margin:0.15rem 0 0; font-size:0.8rem; color:var(--text-secondary);">可自由勾選要清除的資料範圍，或一鍵將全站恢復為全新初始狀態</p>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" data-action="close-reset-modal">關閉</button>
    </div>

    <div style="display:flex; align-items:center; justify-content:space-between; gap:0.5rem; flex-wrap:wrap;">
      <div class="preset-group" role="group" aria-label="快速選取清除範圍">
        <span class="preset-label">快速選取：</span>
        <button type="button" class="preset-chip" data-action="preset-reset-scopes" data-preset="all">全選所有項目</button>
        <button type="button" class="preset-chip" data-action="preset-reset-scopes" data-preset="today">僅選今日進度</button>
        <button type="button" class="preset-chip" data-action="preset-reset-scopes" data-preset="none">清空勾選</button>
      </div>
      <button type="button" class="btn btn-secondary btn-sm" data-action="export-before-reset">清除前先下載備份 (.json)</button>
    </div>

    <div class="reset-scope-list" role="group" aria-label="清除資料項目清單">
      ${scopeItems.map((item) => {
        const checked = Boolean(ui.resetScopes[item.key]);
        return `
          <button
            type="button"
            class="reset-scope-card ${checked ? 'is-selected' : ''}"
            data-action="toggle-reset-scope"
            data-scope="${item.key}"
            aria-pressed="${checked ? 'true' : 'false'}"
          >
            <div class="reset-scope-left">
              <span class="reset-check-box" aria-hidden="true">${svgIcon('check', 12)}</span>
              <div>
                <div class="reset-scope-title">${esc(item.title)}</div>
                <div class="reset-scope-sub">${esc(item.sub)}</div>
              </div>
            </div>
            <span class="cmenu-opt-badge">${esc(item.badge)}</span>
          </button>
        `;
      }).join('')}

      ${cloudConnected ? `
        <button
          type="button"
          class="reset-scope-card ${ui.resetScopes.syncOverwrite ? 'is-selected' : ''}"
          data-action="toggle-reset-scope"
          data-scope="syncOverwrite"
          aria-pressed="${ui.resetScopes.syncOverwrite ? 'true' : 'false'}"
        >
          <div class="reset-scope-left">
            <span class="reset-check-box" aria-hidden="true">${svgIcon('check', 12)}</span>
            <div>
              <div class="reset-scope-title">同步覆寫雲端備份檔</div>
              <div class="reset-scope-sub">一併更新已連結的 GitHub 私密雲端同步檔，避免舊紀錄自動合併回來</div>
            </div>
          </div>
          <span class="cmenu-opt-badge">雲端已連結</span>
        </button>

        <button
          type="button"
          class="reset-scope-card ${ui.resetScopes.disconnectCloud ? 'is-selected' : ''}"
          data-action="toggle-reset-scope"
          data-scope="disconnectCloud"
          aria-pressed="${ui.resetScopes.disconnectCloud ? 'true' : 'false'}"
        >
          <div class="reset-scope-left">
            <span class="reset-check-box" aria-hidden="true">${svgIcon('check', 12)}</span>
            <div>
              <div class="reset-scope-title">移除此裝置的雲端同步金鑰</div>
              <div class="reset-scope-sub">登出並清除此瀏覽器儲存的 GitHub 同步憑證</div>
            </div>
          </div>
          <span class="cmenu-opt-badge">憑證登出</span>
        </button>
      ` : ''}
    </div>

    ${!ui.resetConfirming ? `
      <div style="display:flex; gap:0.55rem; flex-wrap:wrap; justify-content:space-between; align-items:center;">
        <button
          type="button"
          class="btn btn-secondary"
          data-action="request-full-wipe-confirm"
        >
          一鍵徹底重置全站資料
        </button>
        <button
          type="button"
          class="btn btn-danger"
          data-action="request-reset-confirm"
          ${selectedDataCount === 0 && !ui.resetScopes.disconnectCloud ? 'disabled' : ''}
        >
          ${svgIcon('trash', 14)} 清除已選取項目 (${selectedDataCount + (cloudConnected && ui.resetScopes.disconnectCloud ? 1 : 0)})
        </button>
      </div>
    ` : `
      <div class="reset-confirm-box" role="alert">
        <div style="font-size:0.86rem; font-weight:700; color:var(--danger); margin-bottom:0.3rem;">
          確認永久清除所選取的資料？
        </div>
        <div style="font-size:0.79rem; color:var(--text-secondary); margin-bottom:0.75rem;">
          此操作執行後無法直接復原。若日後可能還需要目前紀錄，請先點擊上方「清除前先下載備份 (.json)」。
        </div>
        <div style="display:flex; gap:0.5rem; justify-content:flex-end; flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary btn-sm" data-action="cancel-reset-confirm" ${ui.resetBusy ? 'disabled' : ''}>取消返回</button>
          <button id="btn-execute-reset" type="button" class="btn btn-danger btn-sm" data-action="execute-confirmed-reset" ${ui.resetBusy ? 'disabled' : ''}>
            ${ui.resetBusy ? '正在清除資料…' : '確認永久清除'}
          </button>
        </div>
      </div>
    `}
  `;
}

// ==========================================================================
// INITIAL PLACEMENT DIAGNOSTIC (多益實力落點前測)
// ==========================================================================
function buildRandomPlacementQuestionIds() {
  const pickFromPart = (part, count) => {
    const all = [];
    for (const q of QUESTION_INDEX.values()) {
      if (q.part === part) all.push(q);
    }
    const unseen = all.filter((q) => !state.questionStats?.[q.id]);
    const pool = unseen.length >= count ? unseen : all;
    return shuffleArray(pool).slice(0, count).map((q) => q.id);
  };
  return [
    ...pickFromPart('part1', 1),
    ...pickFromPart('part2', 1),
    ...pickFromPart('part3', 1),
    ...pickFromPart('part4', 1),
    ...pickFromPart('part5', 4),
    ...pickFromPart('part6', 1),
    ...pickFromPart('part7', 1)
  ];
}

function getPlacementQuestions() {
  if (!ui.placement.questionIds || !ui.placement.questionIds.length) {
    ui.placement.questionIds = buildRandomPlacementQuestionIds();
  }
  return ui.placement.questionIds.map((id) => QUESTION_INDEX.get(id)).filter(Boolean);
}

function resetPlacementRun() {
  ui.placement = {
    stage: 'intro',
    idx: 0,
    questionIds: buildRandomPlacementQuestionIds(),
    answers: {},
    elapsed: {},
    summary: null
  };
}

function renderPlacementView() {
  const qs = getPlacementQuestions();
  const P = ui.placement;
  const total = qs.length;

  if (P.stage === 'result' && P.summary) {
    const est = estimateToeicScore(state);
    const target = state.prefs.targetScore || 860;
    const { correctCount } = P.summary;
    const lq = qs.filter((q) => q.id.startsWith('l-'));
    const rq = qs.filter((q) => q.id.startsWith('r-'));
    const lOk = lq.filter((q) => P.answers[q.id] === q.answer).length;
    const rOk = rq.filter((q) => P.answers[q.id] === q.answer).length;
    return `
      <section class="placement-shell" aria-labelledby="placement-heading">
        <div class="surface-card placement-card">
          <div class="placement-kicker">落點前測完成</div>
          <h1 id="placement-heading" class="page-heading">你的起始預估分數</h1>
          <div class="gauge-wrap" style="max-width:340px; margin:0.5rem auto;">
            ${renderScoreGaugeSvg({ score: est.score, targetScore: target })}
          </div>
          <div class="placement-split">
            <div class="hero-subscore-pill"><span class="hero-subscore-label">LISTENING</span><span class="hero-subscore-val">${est.lc ?? 0}</span></div>
            <div class="hero-subscore-pill"><span class="hero-subscore-label">READING</span><span class="hero-subscore-val">${est.rc ?? 0}</span></div>
          </div>
          <p class="page-subheading" style="text-align:center;">
            答對 ${correctCount} / ${total} 題（聽力 ${lOk}/${lq.length}、閱讀 ${rOk}/${rq.length}）· ${esc(est.label)}<br>
            系統已依此設定目標分數為 ${target} 分，之後每次練習都會持續校正預測。
          </p>
          <div class="placement-actions">
            <button class="btn btn-primary" data-action="finish-placement">確認落點，進入今日學習計畫</button>
          </div>
        </div>
      </section>
    `;
  }

  if (P.stage === 'quiz' && qs[P.idx]) {
    const q = qs[P.idx];
    const chosen = P.answers[q.id];
    const hasAnswered = chosen !== undefined;
    const isCorrect = hasAnswered && chosen === q.answer;
    const isLast = P.idx === total - 1;
    const isListening = q.id.startsWith('l-');
    const blind = (q.id.startsWith('l-p1') || q.id.startsWith('l-p2')) && !hasAnswered;
    const set = q.parentSet;
    const pct = Math.round(((P.idx + (hasAnswered ? 1 : 0)) / total) * 100);
    const ansLetter = ['(A)', '(B)', '(C)', '(D)'][q.answer] || '';
    const chosenLetter = hasAnswered ? (['(A)', '(B)', '(C)', '(D)'][chosen] || '') : '';
    const rolledAcc = isListening ? getItemAccent(q.id) : '';

    return `
      <section class="placement-shell" aria-labelledby="placement-heading">
        <div class="surface-card placement-card">
          <div class="placement-progress-row">
            <h1 id="placement-heading" class="placement-qcount">第 ${P.idx + 1} / ${total} 題（隨機抽題）</h1>
            <span class="tag ${isListening ? 'tag-part' : 'tag-theme'}">${isListening ? `聽力 · 隨機口音 ${ACCENT_LABELS[rolledAcc]}` : '閱讀 Reading'}</span>
          </div>
          <div class="placement-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div>

          ${isListening && set?.audioLines ? `
            <div class="audio-console">
              <div style="display:flex; align-items:center; justify-content:space-between; gap:0.6rem; flex-wrap:wrap;">
                <strong>${esc(set.title || '聽力題')}</strong>
                <button class="btn btn-primary btn-sm" data-action="toggle-play-retry-audio" data-qid="${q.id}">
                  ${ui.isPlayingAudio ? `${svgIcon('stop', 12)} 停止播放` : `${svgIcon('play', 12)} 播放音檔`}
                </button>
              </div>
              ${set.sceneSvg ? `<div class="scene-frame">${set.sceneSvg}</div>` : ''}
            </div>` : ''}
          ${set?.passageHtml ? `<div class="passage-pane" style="margin-bottom:0.6rem;"><div class="doc-body">${wrapTapWordsInHtml(set.passageHtml)}</div></div>` : ''}
          ${set?.documents ? `<div class="passage-pane" style="margin-bottom:0.6rem;">${set.documents.map((d) => `<div class="doc-body">${wrapTapWordsInHtml(d.contentHtml)}</div>`).join('<hr class="doc-divider"/>')}</div>` : ''}

          <p class="q-stem" style="margin:0.2rem 0;">${wrapTapWordsInEscapedText(esc(q.stem))}</p>

          ${hasAnswered ? `
            <div class="instant-verdict ${isCorrect ? 'is-correct' : 'is-wrong'}" role="status">
              <span>
                ${isCorrect
                  ? `答對了！正確答案為 ${ansLetter}`
                  : `答錯了：您選擇 ${chosenLetter}，正確答案為 ${ansLetter}`}
              </span>
              ${isLast
                ? `<button class="btn btn-primary btn-sm" data-action="submit-placement">完成測驗，計算預估分數 →</button>`
                : `<button class="btn btn-primary btn-sm" data-action="next-placement">下一題 →</button>`}
            </div>
          ` : ''}

          <div class="options-list">
            ${q.options.map((opt, idx) => {
              const letter = ['(A)', '(B)', '(C)', '(D)'][idx] || '';
              const label = blind ? `${letter} 點擊選擇聽到的最佳敘述` : opt;
              let cls = 'option-btn';
              if (hasAnswered) {
                if (idx === q.answer) cls += ' correct';
                else if (idx === chosen) cls += ' wrong';
              }
              return `
                <button class="${cls}" data-action="answer-placement" data-qid="${q.id}" data-idx="${idx}" ${hasAnswered ? 'disabled' : ''}>
                  <span>${esc(label)}</span>
                  ${hasAnswered && idx === q.answer ? '<span>正解</span>' : ''}
                  ${hasAnswered && idx === chosen && chosen !== q.answer ? '<span>誤選</span>' : ''}
                </button>
              `;
            }).join('')}
          </div>

          ${hasAnswered ? `
            <div class="explanation-panel" style="margin-top:0.35rem;">
              ${q.spokenPrompt ? `<p><strong>題目原文：</strong>${esc(q.spokenPrompt)}</p>` : ''}
              ${q.translation ? `<p><strong>中譯：</strong>${esc(q.translation)}</p>` : ''}
              <p><strong>解析：</strong>${esc(q.explanation)}</p>
            </div>
          ` : ''}
        </div>
      </section>
    `;
  }

  return `
    <section class="placement-shell" aria-labelledby="placement-heading">
      <div class="surface-card placement-card">
        <div class="placement-kicker">開始之前</div>
        <h1 id="placement-heading" class="page-heading">多益實力落點前測</h1>
        <p class="page-subheading">
          先用 ${total} 題精選聽力與閱讀題，約 3–5 分鐘，確認你目前的預估分數（LC / RC / 總分）。
          系統會以此校準弱點雷達與目標分數，之後每天的練習都會依此推題。
        </p>
        <ul class="placement-points">
          <li>4 題聽力（照片描述、應答、對話、簡短獨白）</li>
          <li>6 題閱讀（句子填空、短文填空、單篇閱讀）</li>
          <li>前測不計入今日四步驟進度，可隨時在總覽重新測驗</li>
        </ul>
        <div class="placement-actions">
          <button class="btn btn-primary" data-action="start-placement">開始實力前測（${total} 題）</button>
          <button class="btn btn-ghost" data-action="skip-placement">暫時略過，直接進入首頁</button>
        </div>
      </div>
    </section>
  `;
}

// ==========================================================================
// VIEW 1: 今日學習總覽 (Flagship Home Hero + Check-in Card + Daily 4-Step Routine)
// ==========================================================================
function renderHomeView() {
  const today = getTodayProgress(state);
  const allVocab = getAllVocabList();
  const streak = calculateStreak(state.dailyLog, state.checkIns);
  const checkSummary = getCheckInSummary(state);
  const { dueCount, unseenCount } = getDueVocabQueue();
  const unresolvedCount = getUnresolvedMistakeIds().length;
  const masteredWords = Object.values(state.srs).filter((s) => s.interval >= 3).length;
  const routine = computeDailyRoutine();
  const diag = computeFullDiagnostics(state, { vocabList: allVocab, questionIndex: QUESTION_INDEX });

  const targetScore = state.prefs.targetScore || 860;
  const currentScoreVal = Number(diag.est.score) || 0;
  const scoreGap = targetScore - currentScoreVal;
  const targetScoreOptions = [
    { value: '550', label: '550 分', badge: '基礎門檻' },
    { value: '650', label: '650 分', badge: '商務實務' },
    { value: '730', label: '730 分', badge: '外商標準' },
    { value: '785', label: '785 分', badge: '進階流利' },
    { value: '860', label: '860 分', badge: '金色證書' },
    { value: '900', label: '900 分', badge: '頂尖高分' },
    { value: '950', label: '950 分', badge: '近滿分級' },
    { value: '990', label: '990 分', badge: '滿分頂標' }
  ];

  const heroCtaBtn = routine.allDone
    ? `<button id="btn-start-daily-routine" class="btn btn-primary" data-action="go-routine-step" data-step="vocab">今日四步驟全數達標 · 自由加練</button>`
    : `<button id="btn-start-daily-routine" class="btn btn-primary" data-action="go-routine-step" data-step="${routine.currentStep.key}">
        ${routine.completedCount === 0 && routine.currentStep.current === 0
          ? `開始今日第 1 步：${esc(routine.currentStep.title)}`
          : `繼續第 ${routine.currentStep.num} 步：${esc(routine.currentStep.title)}`}
      </button>`;

  return `
    <section aria-labelledby="home-heading">
      <div class="page-title-row">
        <div>
          <h1 id="home-heading" class="page-heading">今日多益旗艦研習計畫</h1>
          <p class="page-subheading">結合 AI 弱點雷達、「單字 → 聽力 → 閱讀 → 錯題」四步闖關與每日學習打卡系統。</p>
        </div>
        <div>
          ${heroCtaBtn}
        </div>
      </div>

      <!-- Flagship PRO Score & AI Coach Hero Banner -->
      <div class="hero-flagship">
        <div class="hero-score-zone">
          <div class="gauge-wrap">
            ${renderScoreGaugeSvg({ score: diag.est.score, targetScore })}
          </div>
          <div class="hero-score-meta">
            <div class="hero-split-scores">
              <div class="hero-subscore-pill">
                <span class="hero-subscore-label">LISTENING</span>
                <span class="hero-subscore-val">${diag.est.lc ?? 0}</span>
              </div>
              <div class="hero-subscore-pill">
                <span class="hero-subscore-label">READING</span>
                <span class="hero-subscore-val">${diag.est.rc ?? 0}</span>
              </div>
              <span class="hero-countdown-badge">
                ${currentScoreVal === 0
                  ? `尚未測驗 · 距目標 ${targetScore} 分`
                  : scoreGap > 0
                    ? `距目標尚差 ${scoreGap} 分`
                    : `已超越目標 +${Math.abs(scoreGap)} 分`}
              </span>
            </div>

            <div class="hero-goal-controls" style="justify-content:space-between;">
              ${renderCustomMenu({
                menuId: 'hero-target-score',
                kicker: '目標分數',
                currentValue: String(targetScore),
                variant: 'hero',
                ariaLabel: '設定多益目標分數',
                options: targetScoreOptions
              })}
              <span style="font-size:0.76rem; color:rgba(255,255,255,0.75);">
                依每次單字與聽讀作答即時校正預測落點
              </span>
            </div>
          </div>
        </div>

        <div class="hero-coach-zone">
          <div>
            <div class="hero-coach-kicker">AI 智慧診斷教練 · 即時推題</div>
            <h2 class="hero-coach-title">${esc(diag.coachHeadline)}</h2>
            <div class="hero-weak-chips">
              ${diag.topWeak.map((w) => `<span class="hero-weak-chip">${esc(w.short)} ${w.pct}%</span>`).join('')}
            </div>
          </div>
          <div class="hero-coach-actions">
            <button id="btn-hero-ai-drill" class="btn btn-gold btn-sm" data-action="start-ai-drill">
              ${svgIcon(isProUnlocked(state) ? 'bolt' : 'lock', 14)} 啟動 AI 弱點補強特訓 (5 題)${proPillHtml()}
            </button>
            <button class="btn btn-hero-ghost btn-sm" data-action="go-route" data-route="analytics">
              七大能力雷達與曲線${proPillHtml()}
            </button>
          </div>
        </div>
      </div>

      <!-- Daily Check-in Banner Card -->
      <div class="checkin-home-card ${checkSummary.checkedInToday ? 'is-checked' : ''}">
        <div style="display:flex; align-items:center; gap:0.85rem; flex:1; min-width:230px;">
          <div class="checkin-streak-badge">
            <span class="checkin-streak-num">${checkSummary.checkInStreak}</span>
            <span class="checkin-streak-lbl">打卡天</span>
          </div>
          <div>
            <div style="font-weight:800; font-size:0.98rem;">
              ${checkSummary.checkedInToday
                ? `今日已完成學習打卡（${esc(stripEmoji(checkSummary.todayRecord?.mood || '專注高效'))}）`
                : (today.wordsReviewed + today.questionsAnswered > 0
                  ? `今日已累積 ${today.wordsReviewed + today.questionsAnswered} 次練習，可立即蓋章完成今日打卡`
                  : '每日學習打卡挑戰：完成練習後蓋章累積連勝里程碑')}
            </div>
            <div style="font-size:0.81rem; color:var(--text-secondary); margin-top:0.15rem;">
              ${checkSummary.checkedInToday && checkSummary.todayRecord?.note
                ? `今日小記：「${esc(checkSummary.todayRecord.note)}」 · 可用補簽卡 ${checkSummary.makeupCardsLeft} 張`
                : `累積打卡 ${checkSummary.totalCheckIns} 天 · 擁有補簽卡 ${checkSummary.makeupCardsLeft} 張（滿 7 天再送 1 張）`}
            </div>
          </div>
        </div>
        <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
          ${!checkSummary.checkedInToday ? `
            <button id="btn-home-quick-checkin" class="btn btn-primary" data-action="open-checkin-modal">立即打卡蓋章</button>
          ` : `
            <button id="btn-home-view-calendar" class="btn btn-secondary" data-action="open-checkin-modal">查看打卡月曆與分享戰報</button>
          `}
        </div>
      </div>

      <!-- Compact 4-Metric KPI Strip -->
      <div class="summary-strip">
        <div class="metric-item">
          <div class="metric-label">今日完成總量</div>
          <div class="metric-value">${today.wordsReviewed + today.questionsAnswered}</div>
          <div class="metric-note">單字 ${today.wordsReviewed} · 聽力 ${today.listeningAnswered} · 閱讀 ${today.readingAnswered}</div>
        </div>
        <div class="metric-item">
          <div class="metric-label">單字庫熟記進度</div>
          <div class="metric-value">${masteredWords} / ${allVocab.length}</div>
          <div class="metric-note">今日待複習 ${dueCount} · 新字 ${unseenCount}</div>
        </div>
        <div class="metric-item">
          <div class="metric-label">金色證書配速達標率</div>
          <div class="metric-value">${diag.paceSummary.onPacePct !== null ? `${diag.paceSummary.onPacePct}%` : '—'}</div>
          <div class="metric-note">超時拖慢題 ${diag.paceSummary.overPaceItems.length} 題</div>
        </div>
        <div class="metric-item">
          <div class="metric-label">連續活躍天數</div>
          <div class="metric-value">${streak} 天</div>
          <div class="metric-note">待訂正錯題 ${unresolvedCount} 題</div>
        </div>
      </div>

      <!-- Interactive Daily 4-Step Guided Routine -->
      <div class="routine-section" aria-labelledby="routine-section-title">
        <div class="routine-toolbar">
          <div class="routine-toolbar-main">
            <div class="routine-toolbar-title-row">
              <h2 id="routine-section-title" class="routine-toolbar-title">每日四步闖關清單</h2>
              <span class="routine-overall-pill ${routine.allDone ? 'all-done' : ''}">
                ${routine.allDone ? '今日 4 / 4 步全數達標' : `今日進度 ${routine.completedCount} / ${routine.steps.length} 步`}
              </span>
            </div>
            <p class="routine-toolbar-hint">點擊「− / ＋」或直接輸入數字即可自訂各步驟每日題數（設為 0 代表今日略過該步）。</p>
          </div>

          <div class="routine-toolbar-controls">
            <div class="preset-group" role="group" aria-label="快速套用每日份量範本">
              <span class="preset-label">快速範本：</span>
              <button class="preset-chip ${routine.activePresetId === 'light' ? 'active' : ''}" data-action="apply-routine-preset" data-preset="light">通勤 10 分鐘</button>
              <button class="preset-chip ${routine.activePresetId === 'standard' ? 'active' : ''}" data-action="apply-routine-preset" data-preset="standard">標準 25 分鐘</button>
              <button class="preset-chip ${routine.activePresetId === 'intensive' ? 'active' : ''}" data-action="apply-routine-preset" data-preset="intensive">衝刺 45 分鐘</button>
            </div>
          </div>
        </div>

        <div class="routine-step-list">
          ${routine.steps.map((step) => {
            const isCurrent = routine.currentStep && routine.currentStep.key === step.key;
            const rowCls = [
              'routine-step-row',
              step.done ? 'is-done' : '',
              isCurrent ? 'is-current' : '',
              step.skipped ? 'is-skipped' : ''
            ].filter(Boolean).join(' ');

            let statusTag = `<span class="step-status-tag">待進行</span>`;
            if (step.skipped) {
              statusTag = `<span class="step-status-tag">今日略過</span>`;
            } else if (step.done) {
              statusTag = `<span class="step-status-tag done">已達標</span>`;
            } else if (isCurrent) {
              statusTag = `<span class="step-status-tag current">目前步驟</span>`;
            }

            const btnStyle = isCurrent ? 'btn-primary' : 'btn-secondary';

            return `
              <article id="routine-card-${step.key}" class="${rowCls}">
                <div class="step-lead">
                  <div class="step-index-badge" aria-hidden="true">${step.done ? svgIcon('check', 16) : step.num}</div>
                  <div class="step-info">
                    <div class="step-title-line">
                      <h3 class="step-title">Step ${step.num} · ${esc(step.title)}</h3>
                      ${statusTag}
                    </div>
                    <p class="step-desc">${esc(step.desc)}</p>
                    <div class="step-progress-wrap">
                      <div class="step-progress-bar" role="progressbar" aria-valuenow="${step.pct}" aria-valuemin="0" aria-valuemax="100">
                        <div class="step-progress-fill" style="width:${step.pct}%;"></div>
                      </div>
                      <span class="step-progress-text">${esc(step.progressText)}</span>
                    </div>
                  </div>
                </div>

                <div class="step-controls">
                  <div class="target-stepper" aria-label="${esc(step.title)}每日目標設定">
                    <span class="target-stepper-label">每日目標</span>
                    <button
                      type="button"
                      class="stepper-btn"
                      data-action="adjust-step-target"
                      data-step="${step.key}"
                      data-delta="-1"
                      aria-label="減少${esc(step.title)}目標"
                      ${step.target <= 0 ? 'disabled' : ''}
                    >−</button>
                    <input
                      id="target-input-${step.key}"
                      type="number"
                      min="0"
                      max="99"
                      inputmode="numeric"
                      class="target-num-input"
                      data-step-target-input="${step.key}"
                      value="${step.target}"
                      aria-label="${esc(step.title)}目標數量"
                    />
                    <button
                      type="button"
                      class="stepper-btn"
                      data-action="adjust-step-target"
                      data-step="${step.key}"
                      data-delta="1"
                      aria-label="增加${esc(step.title)}目標"
                      ${step.target >= 99 ? 'disabled' : ''}
                    >＋</button>
                    <span class="target-unit-label">${esc(step.unit)}</span>
                  </div>

                  <button
                    id="home-step-go-${step.key}"
                    class="btn ${btnStyle}"
                    data-action="go-routine-step"
                    data-step="${step.key}"
                  >
                    ${esc(step.ctaLabel)}
                  </button>
                </div>
              </article>
            `;
          }).join('')}
        </div>

        <div class="home-pro-showcase" aria-labelledby="home-pro-title">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:0.75rem; flex-wrap:wrap;">
            <div>
              <div style="display:flex; align-items:center; gap:0.45rem; flex-wrap:wrap;">
                <h3 id="home-pro-title" style="margin:0; font-size:0.98rem; font-weight:800;">PRO 旗艦進階功能專區</h3>
                <span class="tag ${isProUnlocked(state) ? 'tag-gold' : 'tag-part'}">
                  ${isProUnlocked(state) ? 'PRO 已啟用 · 6 大進階訓練全數開放' : '目前為標準版 · 輸入序號可解鎖 6 大進階功能'}
                </span>
              </div>
              <p style="margin:0.22rem 0 0; font-size:0.81rem; color:var(--text-secondary);">
                免費標準版已開放 3,000 單字卡、<strong>文章點字即查字典</strong>、<strong>24 單元常考文法公式館</strong>與 ${QUESTION_INDEX.size} 題庫；PRO 版解鎖下方進階提分工具：
              </p>
            </div>
            <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
              <button class="btn ${isProUnlocked(state) ? 'btn-secondary' : 'btn-primary'} btn-sm" data-action="open-pro-modal">
                ${svgIcon(isProUnlocked(state) ? 'shield-check' : 'lock', 13)}
                ${isProUnlocked(state) ? '查看 PRO 授權與說明' : '輸入序號啟用 PRO'}
              </button>
              <button class="btn btn-ghost btn-sm" data-action="open-placement-intro">重新測驗預估分數</button>
              <button class="btn btn-ghost btn-sm" style="color:var(--danger);" data-action="open-reset-modal">${svgIcon('trash', 13)} 清除資料</button>
            </div>
          </div>

          <div class="home-pro-grid">
            <button type="button" class="pro-detail-card" style="text-align:left;" data-action="jump-pro-feature" data-target="mock-exam">
              <div>
                <strong style="font-size:0.84rem;">全真計時迷你 ／ 半回模考${proPillHtml()}</strong>
                <span style="display:block; font-size:0.77rem; color:var(--text-secondary); margin-top:0.15rem;">15 分鐘 30 題或 45 分鐘 60 題＋仿官方成績單</span>
              </div>
            </button>
            <button type="button" class="pro-detail-card" style="text-align:left;" data-action="jump-pro-feature" data-target="vocab-commute">
              <div>
                <strong style="font-size:0.84rem;">通勤免動手自動連播隨身聽${proPillHtml()}</strong>
                <span style="display:block; font-size:0.77rem; color:var(--text-secondary); margin-top:0.15rem;">單字發音→停頓回想→中文與例句自動連播</span>
              </div>
            </button>
            <button type="button" class="pro-detail-card" style="text-align:left;" data-action="jump-pro-feature" data-target="analytics">
              <div>
                <strong style="font-size:0.84rem;">AI 七大能力雷達與曲線${proPillHtml()}</strong>
                <span style="display:block; font-size:0.77rem; color:var(--text-secondary); margin-top:0.15rem;">診斷 P1–P7、字彙與配速弱點百分比</span>
              </div>
            </button>
            <button type="button" class="pro-detail-card" style="text-align:left;" data-action="jump-pro-feature" data-target="ai-drill">
              <div>
                <strong style="font-size:0.84rem;">AI 弱點補強 5 題特訓${proPillHtml()}</strong>
                <span style="display:block; font-size:0.77rem; color:var(--text-secondary); margin-top:0.15rem;">自動挑選錯題、超時題與最低分題型</span>
              </div>
            </button>
            <button type="button" class="pro-detail-card" style="text-align:left;" data-action="jump-pro-feature" data-target="vocab-speed">
              <div>
                <strong style="font-size:0.84rem;">單字 10 秒限時快刷${proPillHtml()}</strong>
                <span style="display:block; font-size:0.77rem; color:var(--text-secondary); margin-top:0.15rem;">訓練考場直覺秒殺反應與連對加成</span>
              </div>
            </button>
            <button type="button" class="pro-detail-card" style="text-align:left;" data-action="jump-pro-feature" data-target="vocab-audio">
              <div>
                <strong style="font-size:0.84rem;">隨機口音聽音辨字 ＆ 拼寫${proPillHtml()}</strong>
                <span style="display:block; font-size:0.77rem; color:var(--text-secondary); margin-top:0.15rem;">四國隨機口音辨識與聽寫拼字檢核</span>
              </div>
            </button>
            <button type="button" class="pro-detail-card" style="text-align:left;" data-action="jump-pro-feature" data-target="listening-studio">
              <div>
                <strong style="font-size:0.84rem;">單句循環精聽 ＆ 口說跟讀${proPillHtml()}</strong>
                <span style="display:block; font-size:0.77rem; color:var(--text-secondary); margin-top:0.15rem;">無限單句循環、關鍵字挖空與發音比對</span>
              </div>
            </button>
            <button type="button" class="pro-detail-card" style="text-align:left;" data-action="jump-pro-feature" data-target="exam-overpace">
              <div>
                <strong style="font-size:0.84rem;">計時模考 ＆ 超時題提速${proPillHtml()}</strong>
                <span style="display:block; font-size:0.77rem; color:var(--text-secondary); margin-top:0.15rem;">整回模擬交卷與超時拖慢題專項重練</span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </section>
  `;
}

// ==========================================================================
// VIEW 2: 單字庫與記憶特訓中心 (主題單字書 + 完整單字庫 + SRS卡 + 快刷 + 聽音)
// ==========================================================================
function ensureCurrentVocabCard() {
  const { queue } = getDueVocabQueue();
  if (!queue.length) {
    ui.currentCardId = null;
    return null;
  }
  if (!ui.currentCardId || !queue.some((w) => w.id === ui.currentCardId)) {
    ui.currentCardId = queue[0].id;
    ui.cardFlipped = false;
  }
  return getVocabById(ui.currentCardId) || queue[0];
}

function buildVocabQuizQuestion(excludeWordId = null, autoSpeak = false) {
  const { queue } = getDueVocabQueue();
  if (!queue.length) {
    ui.vocabQuiz = null;
    return null;
  }
  const target = queue.find((w) => w.id !== excludeWordId) || queue[0];
  const allWords = getAllVocabList();
  const distractorsPool = allWords.filter((w) => w.id !== target.id);

  const samePos = distractorsPool.filter((w) => w.pos === target.pos);
  const sourcePool = samePos.length >= 3 ? samePos : distractorsPool;
  const shuffled = [...sourcePool].sort(() => Math.random() - 0.5).slice(0, 3);

  const options = [target, ...shuffled]
    .sort(() => Math.random() - 0.5)
    .map((item) => ({
      id: item.id,
      word: item.word,
      pos: item.pos,
      meaning: item.meaning
    }));

  ui.vocabQuiz = {
    wordId: target.id,
    options,
    chosenIdx: null,
    timedOut: false,
    elapsedMs: 0,
    spellMode: Boolean(ui.vocabQuiz?.spellMode && ui.vocabMode === 'audio'),
    spellInput: '',
    spellSubmitted: false,
    spellCorrect: false
  };

  if (ui.vocabMode === 'speed') {
    startSpeedQuizTimer();
  } else {
    stopSpeedQuizTimer();
  }

  if (autoSpeak) {
    setTimeout(() => {
      speakText(target.word, { accent: 'random', rate: state.prefs.rate });
    }, 80);
  }

  return ui.vocabQuiz;
}

function handleVocabQuizTimeout() {
  if (!ui.vocabQuiz || ui.vocabQuiz.chosenIdx !== null || ui.vocabQuiz.timedOut) return;
  const beforeRoutine = computeDailyRoutine();
  ui.vocabQuiz.timedOut = true;
  ui.vocabQuiz.elapsedMs = 10000;
  ui.vocabCombo = 0;
  reviewVocabCard(state, ui.vocabQuiz.wordId, 1);
  const afterRoutine = computeDailyRoutine();
  const wordObj = getVocabById(ui.vocabQuiz.wordId);
  if (wordObj) speakText(wordObj.word, { accent: 'random', rate: state.prefs.rate });
  renderMain();
  notifyRoutineTransition(beforeRoutine, afterRoutine, 'vocab');
  scheduleBackgroundSync();
}

function answerVocabQuizChoice(idx) {
  if (!ui.vocabQuiz || ui.vocabQuiz.chosenIdx !== null || ui.vocabQuiz.timedOut) return;
  stopSpeedQuizTimer();
  const elapsedMs = Math.max(200, Date.now() - (ui.speedStartTs || Date.now()));
  ui.vocabQuiz.chosenIdx = idx;
  ui.vocabQuiz.elapsedMs = elapsedMs;

  const picked = ui.vocabQuiz.options[idx];
  if (!picked) return;
  const isCorrect = picked.id === ui.vocabQuiz.wordId;

  const beforeRoutine = computeDailyRoutine();
  let srsRating = 1;
  if (isCorrect) {
    ui.vocabCombo += 1;
    srsRating = ui.vocabMode === 'speed' && elapsedMs <= 4200 ? 4 : 3;
  } else {
    ui.vocabCombo = 0;
    srsRating = 1;
  }

  reviewVocabCard(state, ui.vocabQuiz.wordId, srsRating);
  const afterRoutine = computeDailyRoutine();

  const wordObj = getVocabById(ui.vocabQuiz.wordId);
  if (wordObj) {
    speakText(wordObj.word, { accent: 'random', rate: state.prefs.rate });
  }

  renderMain();
  notifyRoutineTransition(beforeRoutine, afterRoutine, 'vocab');
  scheduleBackgroundSync();
}

function submitAudioSpellCheck(typedValue) {
  if (!ui.vocabQuiz || ui.vocabQuiz.spellSubmitted) return;
  const wordObj = getVocabById(ui.vocabQuiz.wordId);
  if (!wordObj) return;
  const cleanTyped = String(typedValue || '').trim().toLowerCase();
  if (!cleanTyped) return;

  const isCorrect = cleanTyped === wordObj.word.toLowerCase();
  ui.vocabQuiz.spellInput = typedValue.trim();
  ui.vocabQuiz.spellSubmitted = true;
  ui.vocabQuiz.spellCorrect = isCorrect;
  ui.vocabCombo = isCorrect ? ui.vocabCombo + 1 : 0;

  const beforeRoutine = computeDailyRoutine();
  reviewVocabCard(state, wordObj.id, isCorrect ? 4 : 1);
  const afterRoutine = computeDailyRoutine();

  speakText(wordObj.word, { accent: 'random', rate: state.prefs.rate });
  renderMain();
  notifyRoutineTransition(beforeRoutine, afterRoutine, 'vocab');
  scheduleBackgroundSync();
}

function renderVocabView() {
  const allVocab = getAllVocabList();
  const activeBookId = state.prefs.activeWordbook || 'all';
  const activeBookMeta = WORDBOOKS.find((b) => b.id === activeBookId) || WORDBOOKS[0];
  const { dueCount, unseenCount, queue } = getDueVocabQueue();

  const headerHtml = `
    ${renderRoutineStrip('vocab')}
    <div class="page-title-row">
      <div>
        <h1 class="page-heading">多益單字庫與記憶特訓中心</h1>
        <p class="page-subheading">
          總詞庫共 <strong>${allVocab.length}</strong> 個高頻商務字彙 · 目前選用「<strong>${esc(activeBookMeta.title)}</strong>」（待複習 ${dueCount} · 新字 ${unseenCount}）
        </p>
      </div>
      <div style="display:flex; gap:0.5rem; align-items:center; flex-wrap:wrap;">
        <button class="btn btn-primary btn-sm" data-action="open-custom-word-modal">${svgIcon('plus', 14)} 新增自訂生字${proPillHtml()}</button>
        <div class="segmented-tabs" role="tablist">
          <button id="tab-vocab-books" class="seg-btn ${ui.vocabMode === 'books' ? 'active' : ''}" data-action="set-vocab-mode" data-mode="books">主題單字書</button>
          <button id="tab-vocab-glossary" class="seg-btn ${ui.vocabMode === 'glossary' ? 'active' : ''}" data-action="set-vocab-mode" data-mode="glossary">完整單字庫</button>
          <button id="tab-vocab-srs" class="seg-btn ${ui.vocabMode === 'srs' ? 'active' : ''}" data-action="set-vocab-mode" data-mode="srs">SRS 記憶卡</button>
          <button id="tab-vocab-speed" class="seg-btn ${ui.vocabMode === 'speed' ? 'active' : ''}" data-action="set-vocab-mode" data-mode="speed">限時快刷${proPillHtml()}</button>
          <button id="tab-vocab-audio" class="seg-btn ${ui.vocabMode === 'audio' ? 'active' : ''}" data-action="set-vocab-mode" data-mode="audio">聽音辨字${proPillHtml()}</button>
          <button id="tab-vocab-commute" class="seg-btn ${ui.vocabMode === 'commute' ? 'active' : ''}" data-action="set-vocab-mode" data-mode="commute">自動連播${proPillHtml()}</button>
        </div>
      </div>
    </div>
  `;

  // TAB 1: Wordbooks Library Bookshelf (主題單字書櫃)
  if (ui.vocabMode === 'books') {
    return `
      <section>
        ${headerHtml}
        <div class="wordbook-grid">
          ${WORDBOOKS.map((book) => {
            const words = getWordsForBook(book.id);
            const total = words.length;
            const mastered = words.filter((w) => state.srs[w.id]?.interval >= 3).length;
            const learning = words.filter((w) => state.srs[w.id] && state.srs[w.id].interval < 3).length;
            const pct = total > 0 ? Math.round((mastered / total) * 100) : 0;
            const isSelected = activeBookId === book.id;

            return `
              <article class="wordbook-card ${isSelected ? 'is-selected' : ''}">
                <div>
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.35rem;">
                    <span class="tag ${book.id === 'gold' ? 'tag-gold' : 'tag-part'}">${esc(book.badge)}</span>
                    <span style="font-family:var(--font-mono); font-size:0.78rem; color:var(--text-muted);">共 ${total} 字</span>
                  </div>
                  <h2 style="margin:0; font-size:1.05rem; font-weight:800;">${esc(book.title)}</h2>
                  <p style="margin:0.25rem 0 0.65rem; font-size:0.83rem; color:var(--text-secondary);">${esc(book.subtitle)}</p>

                  <div class="step-progress-wrap" style="max-width:100%;">
                    <div class="step-progress-bar">
                      <div class="step-progress-fill" style="width:${pct}%;"></div>
                    </div>
                    <span class="step-progress-text">熟記 ${mastered}/${total} (${learning} 複習中)</span>
                  </div>
                </div>

                <div style="display:flex; gap:0.45rem; flex-wrap:wrap; justify-content:flex-end;">
                  <button class="btn btn-secondary btn-sm" data-action="browse-wordbook" data-book="${book.id}" ${total === 0 && book.id !== 'custom_saved' ? 'disabled' : ''}>
                    檢視詞表 (${total})
                  </button>
                  <button class="btn btn-primary btn-sm" data-action="study-wordbook" data-book="${book.id}" data-target-mode="srs" ${total === 0 ? 'disabled' : ''}>
                    ${isSelected ? '繼續背此冊' : '選此冊背單字'}
                  </button>
                  <button class="btn btn-secondary btn-sm" data-action="study-wordbook" data-book="${book.id}" data-target-mode="speed" ${total === 0 ? 'disabled' : ''}>
                    快刷此冊${proPillHtml()}
                  </button>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }

  // TAB 2: Full Searchable & Filterable Vocabulary Bank (完整單字庫)
  if (ui.vocabMode === 'glossary') {
    const bookWords = getWordsForBook(activeBookId);
    const keyword = ui.vocabSearch.trim().toLowerCase();
    const list = bookWords.filter((v) => {
      const srs = state.srs[v.id];
      if (ui.vocabFilter === 'unseen' && srs) return false;
      if (ui.vocabFilter === 'learning' && (!srs || srs.interval >= 3)) return false;
      if (ui.vocabFilter === 'mastered' && (!srs || srs.interval < 3)) return false;
      if (ui.vocabFilter === 'saved' && !isBookmarked(state.savedWords, v.id)) return false;
      if (ui.vocabPosFilter !== 'all' && v.pos !== ui.vocabPosFilter) return false;

      if (!keyword) return true;
      return (
        v.word.toLowerCase().includes(keyword) ||
        v.meaning.toLowerCase().includes(keyword) ||
        (v.synonyms && v.synonyms.toLowerCase().includes(keyword)) ||
        v.collocations.some((c) => c.toLowerCase().includes(keyword))
      );
    });

    const sig = `${activeBookId}|${ui.vocabFilter}|${ui.vocabPosFilter}|${keyword}`;
    if (sig !== ui.glossarySig) {
      ui.glossarySig = sig;
      ui.glossaryLimit = 48;
    }
    const visibleList = list.slice(0, ui.glossaryLimit);
    const bookCounts = {};
    for (const b of WORDBOOKS) bookCounts[b.id] = getWordsForBook(b.id).length;

    const bookMenuHtml = renderCustomMenu({
      menuId: 'glossary-book',
      kicker: '單字書',
      currentValue: activeBookId,
      ariaLabel: '切換單字書範圍',
      options: WORDBOOKS.map((b) => ({
        value: b.id,
        label: b.title,
        triggerLabel: `${b.title} (${bookCounts[b.id]})`,
        badge: `${bookCounts[b.id]} 字`
      }))
    });

    const posMenuHtml = renderCustomMenu({
      menuId: 'glossary-pos',
      kicker: '詞性',
      currentValue: ui.vocabPosFilter,
      ariaLabel: '篩選詞性',
      options: [
        { value: 'all', label: '全部詞性', badge: 'ALL' },
        { value: 'n.', label: '名詞', badge: 'n.' },
        { value: 'v.', label: '動詞', badge: 'v.' },
        { value: 'adj.', label: '形容詞', badge: 'adj.' },
        { value: 'adv.', label: '副詞', badge: 'adv.' }
      ]
    });

    return `
      <section>
        ${headerHtml}
        <div class="surface-card" style="padding:0.9rem 1.05rem; margin-bottom:1rem;">
          <div style="display:flex; flex-wrap:wrap; gap:0.6rem; align-items:center; justify-content:space-between; margin-bottom:0.65rem;">
            <div style="display:flex; gap:0.5rem; align-items:center; flex-wrap:wrap; flex:1; min-width:240px;">
              ${bookMenuHtml}
              ${posMenuHtml}
              <input id="vocab-search-input" type="search" class="text-input" style="flex:1; min-width:190px; height:36px;" placeholder="搜尋英文、中文、同義字或搭配詞…" value="${esc(ui.vocabSearch)}" />
            </div>
            <span style="font-family:var(--font-mono); font-size:0.78rem; color:var(--text-muted);">符合 ${list.length} / ${bookWords.length} 字（已載入 ${visibleList.length}）</span>
          </div>

          <div class="preset-group">
            ${[
              { id: 'all', label: '全部狀態' },
              { id: 'unseen', label: '未學新字' },
              { id: 'learning', label: '複習中' },
              { id: 'mastered', label: '已熟記' },
              { id: 'saved', label: '重點收藏' }
            ].map((f) => `
              <button class="preset-chip ${ui.vocabFilter === f.id ? 'active' : ''}" data-action="set-vocab-filter" data-filter="${f.id}">${f.label}</button>
            `).join('')}
          </div>
        </div>

        ${list.length === 0 ? `
          <div class="surface-card">
            目前此分類沒有符合條件的單字。您可以切換回「ETS 多益全題庫總詞庫」或點擊右上角「新增自訂生字」。
          </div>
        ` : `
          <div class="vocab-grid">
            ${visibleList.map((v) => {
              const srs = state.srs[v.id];
              const saved = isBookmarked(state.savedWords, v.id);
              const statusText = !srs ? '新單字' : srs.interval >= 3 ? `熟記 (${srs.interval}d)` : '複習中';
              return `
                <article class="surface-card">
                  <div class="card-top-bar">
                    <div style="display:flex; gap:0.35rem; align-items:center; flex-wrap:wrap;">
                      <span class="tag ${v.level === 'gold' ? 'tag-gold' : 'tag-foundation'}">${v.custom ? '自建生字' : (v.level === 'gold' ? '860+ 金證' : '550–700')}</span>
                      <span class="tag tag-theme">${esc(THEMES[v.theme]?.short || v.theme)}</span>
                      <span class="tag tag-part">${esc(statusText)}</span>
                    </div>
                    <div style="display:flex; gap:0.25rem; align-items:center;">
                      <button class="btn btn-ghost btn-sm" data-action="toggle-bookmark" data-type="word" data-id="${v.id}">
                        ${svgIcon(saved ? 'bookmark-solid' : 'bookmark', 13)} ${saved ? '已收藏' : '收藏'}
                      </button>
                      ${v.custom ? `<button class="btn btn-ghost btn-sm" style="color:var(--danger);" data-action="delete-custom-word" data-id="${v.id}">刪除</button>` : ''}
                    </div>
                  </div>
                  <div style="display:flex; align-items:baseline; justify-content:space-between; gap:0.5rem; margin:0.6rem 0 0.3rem;">
                    <div>
                      <strong style="font-size:1.22rem;">${esc(v.word)}</strong>
                      <span style="color:var(--text-muted); font-size:0.85rem; margin-left:0.4rem;">${esc(v.pos)} ${esc(v.phonetic)}</span>
                    </div>
                    <button class="audio-pill" data-action="speak-word" data-id="${v.id}">${svgIcon('volume', 13)} 發音</button>
                  </div>
                  <div style="font-weight:800; color:var(--brand-navy); margin-bottom:0.4rem;">${esc(v.meaning)}</div>
                  ${v.example ? `<div style="font-size:0.83rem; color:var(--text-secondary); margin-bottom:0.4rem;">${esc(v.example)}</div>` : (v.tip ? `<div style="font-size:0.8rem; color:var(--text-secondary); margin-bottom:0.4rem;">${esc(v.tip)}</div>` : '')}
                  ${v.collocations.length ? `<div style="font-size:0.79rem; color:var(--text-muted);">搭配：${esc(v.collocations.join(' ／ '))}</div>` : ''}
                  ${v.synonyms ? `<div style="font-size:0.77rem; color:var(--gold-text); margin-top:0.22rem;">同義替換：${esc(v.synonyms)}</div>` : ''}
                </article>
              `;
            }).join('')}
          </div>
          ${list.length > visibleList.length ? `
            <div style="display:flex; justify-content:center; margin:1.2rem 0 0.4rem;">
              <button class="btn btn-secondary" data-action="load-more-glossary">載入更多單字（剩餘 ${list.length - visibleList.length} 字）</button>
            </div>` : ''}
        `}
      </section>
    `;
  }

  const bookBanner = `
    <div style="display:flex; justify-content:center; margin-bottom:0.8rem;">
      <span class="active-book-pill">
        練習範圍：${esc(activeBookMeta.title)}（共 ${queue.length} 字）
        <button type="button" style="text-decoration:underline; font-size:0.76rem; margin-left:0.35rem;" data-action="set-vocab-mode" data-mode="books">切換單字書</button>
      </span>
    </div>
  `;

  // TAB 6: PRO Hands-Free Commute Audio Player (通勤免動手自動連播隨身聽)
  if (ui.vocabMode === 'commute') {
    if (!ui.commuteWordId || !getVocabById(ui.commuteWordId) || !queue.some((w) => w.id === ui.commuteWordId)) {
      ui.commuteWordId = queue[0]?.id || allVocab[0]?.id;
    }
    const cw = getVocabById(ui.commuteWordId) || allVocab[0];
    const pauseMenuHtml = renderCustomMenu({
      menuId: 'commute-pause',
      kicker: '回想停頓',
      currentValue: String(ui.commutePauseSec),
      ariaLabel: '設定單字回想停頓秒數',
      options: [
        { value: '1.5', label: '1.5 秒（快節奏複習）', badge: '1.5s' },
        { value: '2', label: '2.0 秒（標準回想）', badge: '2.0s' },
        { value: '3.5', label: '3.5 秒（深度思考）', badge: '3.5s' }
      ]
    });

    return `
      <section>
        ${headerHtml}
        ${bookBanner}
        <div class="flashcard-stage">
          <div class="flashcard-box" style="text-align:center;">
            <div class="card-top-bar">
              <div style="display:flex; gap:0.4rem; align-items:center; flex-wrap:wrap;">
                <span class="tag tag-gold">PRO 免動手隨身聽</span>
                <span class="tag tag-part">本次已連播 ${ui.commuteCount} 字</span>
              </div>
              <div style="display:flex; gap:0.45rem; align-items:center; flex-wrap:wrap;">
                ${pauseMenuHtml}
                <button type="button" class="preset-chip ${ui.commuteIncludeExample ? 'active' : ''}" data-action="toggle-commute-example">
                  ${ui.commuteIncludeExample ? '連播例句：開' : '連播例句：關'}
                </button>
              </div>
            </div>

            <div class="commute-stage-pills" aria-live="polite">
              <span class="commute-stage-pill ${ui.commuteStage === 'word' ? 'is-active' : ''}">1. 隨機口音唸單字</span>
              <span class="commute-stage-pill ${ui.commuteStage === 'pause' ? 'is-active' : ''}">2. 停頓回想 (${ui.commutePauseSec}s)</span>
              <span class="commute-stage-pill ${ui.commuteStage === 'meaning' ? 'is-active' : ''}">3. 朗讀中文釋義</span>
              ${ui.commuteIncludeExample ? `<span class="commute-stage-pill ${ui.commuteStage === 'example' ? 'is-active' : ''}">4. 朗讀商務例句</span>` : ''}
            </div>

            <div class="vocab-head" style="margin:1rem 0 0.6rem;">
              <h2 class="vocab-word">${esc(cw.word)}</h2>
              <div class="vocab-phonetic-row">
                <span>${esc(cw.pos)}</span>
                <span>${esc(cw.phonetic)}</span>
              </div>
            </div>

            <p class="vocab-meaning" style="margin:0.4rem 0 0.8rem;">${esc(cw.meaning)}</p>
            ${cw.example ? `
              <div class="example-block" style="text-align:left; margin-bottom:1rem;">
                <p class="example-en">${wrapTapWordsInEscapedText(esc(cw.example))}</p>
                <p class="example-zh">${esc(cw.translation)}</p>
              </div>
            ` : ''}

            <div style="display:flex; justify-content:center; gap:0.65rem; flex-wrap:wrap; margin-top:0.5rem;">
              <button type="button" class="btn btn-secondary" data-action="commute-prev">上一字</button>
              <button type="button" id="btn-toggle-commute" class="btn btn-primary" style="min-width:190px;" data-action="toggle-commute-play">
                ${ui.commutePlaying ? `${svgIcon('stop', 13)} 暫停自動連播` : `${svgIcon('play', 13)} 開始免動手自動連播`}
              </button>
              <button type="button" class="btn btn-secondary" data-action="commute-next">下一字</button>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  // TAB 4 & TAB 5: PRO Speed Quiz & Audio Dictation Quiz
  if (ui.vocabMode === 'speed' || ui.vocabMode === 'audio') {
    if (!ui.vocabQuiz || !getVocabById(ui.vocabQuiz.wordId) || !queue.some((w) => w.id === ui.vocabQuiz.wordId)) {
      buildVocabQuizQuestion(null, ui.vocabMode === 'audio');
    }
    const qz = ui.vocabQuiz;
    const wordObj = getVocabById(qz.wordId);
    const revealed = qz.chosenIdx !== null || qz.timedOut || qz.spellSubmitted;

    return `
      <section>
        ${headerHtml}
        ${bookBanner}
        <div class="flashcard-stage">
          <div class="flashcard-box">
            ${ui.vocabMode === 'speed' && !revealed ? `
              <div class="speed-timer-track" aria-hidden="true">
                <div id="speed-timer-fill" class="speed-timer-fill" style="width:100%;"></div>
              </div>
            ` : ''}

            <div class="card-top-bar">
              <div style="display:flex; gap:0.45rem; align-items:center; flex-wrap:wrap;">
                <span class="tag tag-part">${ui.vocabMode === 'speed' ? '10 秒限時快刷' : '多口音聽音辨字'}</span>
                ${ui.vocabMode === 'speed' && !revealed ? `<span id="speed-timer-sec" class="pace-badge pace-normal">10.0s</span>` : ''}
                ${ui.vocabCombo > 0 ? `<span class="combo-pill">連對 ${ui.vocabCombo}</span>` : ''}
              </div>

              ${ui.vocabMode === 'audio' ? `
                <div style="display:flex; gap:0.35rem; align-items:center;">
                  <button class="preset-chip ${!qz.spellMode ? 'active' : ''}" data-action="toggle-audio-spell" data-spell="0">四選一辨音</button>
                  <button class="preset-chip ${qz.spellMode ? 'active' : ''}" data-action="toggle-audio-spell" data-spell="1">聽音拼字挑戰</button>
                </div>
              ` : `
                <button class="audio-pill" data-action="speak-word" data-id="${wordObj.id}">${svgIcon('volume', 13)} 發音</button>
              `}
            </div>

            ${ui.vocabMode === 'speed' ? `
              <div class="vocab-head" style="margin: 1.1rem 0 0.7rem;">
                <h2 class="vocab-word">${esc(wordObj.word)}</h2>
                <div class="vocab-phonetic-row">
                  <span>${esc(wordObj.pos)}</span>
                  <span>${esc(wordObj.phonetic)}</span>
                </div>
              </div>
            ` : `
              <div class="audio-mystery-box">
                <div style="font-size:1.05rem; font-weight:800; margin-bottom:0.55rem;">
                  ${revealed ? `${esc(wordObj.word)} <span style="font-weight:500; color:var(--text-secondary);">${esc(wordObj.phonetic)}</span>` : '請聽發音辨識正確商務單字'}
                </div>
                <div style="display:flex; justify-content:center; gap:0.5rem; flex-wrap:wrap;">
                  <button class="btn btn-primary btn-sm" data-action="speak-word" data-id="${wordObj.id}">${svgIcon('play', 12)} 重播單字發音</button>
                  <button class="btn btn-secondary btn-sm" data-action="speak-example" data-id="${wordObj.id}">${svgIcon('volume', 13)} 聽商務例句提示</button>
                </div>
              </div>
            `}

            ${revealed ? (() => {
              const ok = qz.spellMode
                ? qz.spellCorrect
                : (!qz.timedOut && qz.chosenIdx !== null && qz.options[qz.chosenIdx]?.id === wordObj.id);
              const msg = qz.timedOut
                ? `超過 10 秒未作答 · 正解：${wordObj.word}（${wordObj.meaning}）`
                : ok
                  ? (qz.elapsedMs <= 4200 && ui.vocabMode === 'speed'
                    ? `答對了！（${(qz.elapsedMs / 1000).toFixed(1)}s 秒殺正解）`
                    : `答對了！（${wordObj.word}：${wordObj.meaning}）`)
                  : `答錯了 · 正解：${wordObj.word}（${wordObj.meaning}）`;
              return `
                <div class="instant-verdict ${ok ? 'is-correct' : 'is-wrong'}" role="status">
                  <span>${esc(msg)}</span>
                  <button id="btn-next-vocab-quiz" class="btn btn-primary btn-sm" data-action="next-vocab-quiz">下一題單字 [空白鍵] →</button>
                </div>
              `;
            })() : ''}

            ${ui.vocabMode === 'audio' && qz.spellMode ? `
              <div style="margin: 0.5rem 0;">
                <div style="display:flex; gap:0.5rem;">
                  <input
                    id="audio-spell-input"
                    type="text"
                    class="text-input"
                    placeholder="請輸入聽到的英文單字拼法…"
                    value="${esc(qz.spellInput)}"
                    autocomplete="off"
                    autocapitalize="none"
                    ${revealed ? 'disabled' : ''}
                  />
                  ${!revealed ? `
                    <button class="btn btn-primary" data-action="submit-audio-spell">送出檢核</button>
                  ` : ''}
                </div>
                ${revealed ? `
                  <div style="margin-top:0.65rem; font-weight:700; color:${qz.spellCorrect ? 'var(--success)' : 'var(--danger)'};">
                    ${qz.spellCorrect ? '拼寫完全正確（已列為秒殺熟記）' : `正確拼法為：${esc(wordObj.word)} — ${esc(wordObj.meaning)}`}
                  </div>
                ` : ''}
              </div>
            ` : `
              <div class="vocab-quiz-options">
                ${qz.options.map((opt, idx) => {
                  let cls = 'option-btn';
                  if (revealed) {
                    if (opt.id === wordObj.id) cls += ' correct';
                    else if (idx === qz.chosenIdx) cls += ' wrong';
                  }
                  const labelText = ui.vocabMode === 'audio'
                    ? `${opt.word} (${opt.pos}) — ${opt.meaning}`
                    : `${opt.pos} ${opt.meaning}`;
                  return `
                    <button class="${cls}" data-action="answer-vocab-quiz" data-idx="${idx}" ${revealed ? 'disabled' : ''}>
                      <span><strong>[${idx + 1}]</strong> ${esc(labelText)}</span>
                      ${revealed && opt.id === wordObj.id ? '<span>正解</span>' : ''}
                      ${revealed && idx === qz.chosenIdx && opt.id !== wordObj.id ? '<span>誤選</span>' : ''}
                    </button>
                  `;
                }).join('')}
              </div>
            `}

            ${revealed ? `
              <div class="vocab-back-details">
                ${qz.timedOut ? `<p style="color:var(--danger); font-weight:700; margin:0 0 0.5rem;">超過 10 秒未作答，已自動排入今日加強複習。</p>` : ''}
                ${!qz.timedOut && qz.chosenIdx !== null && qz.options[qz.chosenIdx]?.id === wordObj.id ? `
                  <p style="color:var(--success); font-weight:700; margin:0 0 0.5rem;">
                    ${qz.elapsedMs <= 4200 && ui.vocabMode === 'speed'
                      ? `${(qz.elapsedMs / 1000).toFixed(1)}s 秒殺正解，SRS 熟悉度大幅提升`
                      : `答對了（用時 ${(qz.elapsedMs / 1000).toFixed(1)}s）`}
                  </p>
                ` : ''}
                <div class="collocation-list">
                  ${wordObj.collocations.map((c) => `<span class="collocation-chip">${esc(c)}</span>`).join('')}
                </div>
                ${wordObj.example ? `<div class="example-block">
                  <p class="example-en">${esc(wordObj.example)}</p>
                  <p class="example-zh">${esc(wordObj.translation)}</p>
                </div>` : ''}

              </div>
            ` : ''}
          </div>
        </div>
      </section>
    `;
  }

  // TAB 3: Classic SRS Flashcard
  const card = ensureCurrentVocabCard();
  const saved = isBookmarked(state.savedWords, card.id);
  const noteObj = state.notes[card.id];

  return `
    <section>
      ${headerHtml}
      ${bookBanner}
      <div class="flashcard-stage">
        <div class="flashcard-box">
          <div class="card-top-bar">
            <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
              <span class="tag ${card.level === 'gold' ? 'tag-gold' : 'tag-foundation'}">${card.custom ? '自建生字' : (card.level === 'gold' ? '金色證書 750–860+' : '基礎穩固 550–700')}</span>
              <span class="tag tag-theme">${esc(THEMES[card.theme]?.label || card.theme)}</span>
            </div>
            <button id="btn-bookmark-word" class="btn btn-ghost btn-sm" data-action="toggle-bookmark" data-type="word" data-id="${card.id}">
              ${svgIcon(saved ? 'bookmark-solid' : 'bookmark', 13)} ${saved ? '已加入收藏夾' : '加入收藏'}
            </button>
          </div>

          <div class="vocab-head">
            <h2 class="vocab-word">${esc(card.word)}</h2>
            <div class="vocab-phonetic-row">
              <span>${esc(card.pos)}</span>
              <span>${esc(card.phonetic)}</span>
              <button id="btn-speak-card-word" class="audio-pill" data-action="speak-word" data-id="${card.id}">${svgIcon('volume', 13)} 單字發音</button>
            </div>
          </div>

          ${!ui.cardFlipped ? `
            <div style="text-align:center; margin-top: 0.5rem;">
              <p style="font-size:0.86rem; color:var(--text-muted); margin-bottom:1rem;">先在腦中回想字義與商務搭配詞，再翻面評分（電腦／外接鍵盤可按空白鍵）</p>
              <button id="btn-flip-card" class="btn btn-primary" style="width:100%; max-width:300px; padding:0.78rem 1.2rem;" data-action="flip-card">顯示解釋與商務例句</button>
            </div>
          ` : `
            <div class="vocab-back-details">
              <p class="vocab-meaning">${esc(card.meaning)}</p>
              <div class="collocation-list">
                ${card.collocations.map((c) => `<span class="collocation-chip">${esc(c)}</span>`).join('')}
              </div>

              ${card.example ? `<div class="example-block">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.5rem;">
                  <p class="example-en">${esc(card.example)}</p>
                  <button class="audio-pill" style="flex-shrink:0;" data-action="speak-example" data-id="${card.id}">${svgIcon('volume', 13)} 朗讀例句</button>
                </div>
                <p class="example-zh">${esc(card.translation)}</p>
              </div>` : ''}

              ${card.tip ? `<div class="exam-tip"><strong>${card.example ? '多益考點提示：' : ''}</strong>${esc(card.tip)}</div>` : ''}

              <div class="note-editor">
                <input id="vocab-note-input" type="text" placeholder="新增個人記憶筆記（字根諧音、易混淆字）…" value="${esc(noteObj?.text || '')}" />
                <button class="btn btn-secondary btn-sm" data-action="save-note" data-id="${card.id}" data-input="vocab-note-input">儲存筆記</button>
              </div>

              <div class="srs-rating-grid" role="group" aria-label="記憶熟悉度評分">
                <button class="srs-btn srs-again" data-action="rate-card" data-rating="1">
                  <span class="srs-btn-title">忘記</span>
                  <span class="srs-btn-sub">1 分鐘後重來 [1]</span>
                </button>
                <button class="srs-btn srs-hard" data-action="rate-card" data-rating="2">
                  <span class="srs-btn-title">困難</span>
                  <span class="srs-btn-sub">1 天後複習 [2]</span>
                </button>
                <button class="srs-btn srs-good" data-action="rate-card" data-rating="3">
                  <span class="srs-btn-title">熟悉</span>
                  <span class="srs-btn-sub">3–7 天後 [3]</span>
                </button>
                <button class="srs-btn srs-easy" data-action="rate-card" data-rating="4">
                  <span class="srs-btn-title">秒殺</span>
                  <span class="srs-btn-sub">7–14 天+ [4]</span>
                </button>
              </div>
            </div>
          `}
        </div>
      </div>
    </section>
  `;
}

// ==========================================================================
// Shared Question Card Renderer (with PRO Pace Diagnostics Badge)
// ==========================================================================
function renderPaceBadgeHtml(q, reveal) {
  const targetSec = getTargetSecondsForQuestion(q);
  if (!reveal) {
    return `<span class="tag tag-theme" title="金色證書建議作答秒數">建議 ${targetSec}s</span>`;
  }
  const recordedSec = ui.sessionElapsed[q.id] || state.questionStats[q.id]?.lastTimeSec;
  if (!recordedSec) return '';

  if (recordedSec <= Math.round(targetSec * 0.72)) {
    return `<span class="pace-badge pace-fast">${recordedSec}s 秒殺達標（標準 ${targetSec}s）</span>`;
  }
  if (recordedSec <= targetSec) {
    return `<span class="pace-badge pace-normal">${recordedSec}s 配速穩健（標準 ${targetSec}s）</span>`;
  }
  const diff = recordedSec - targetSec;
  return `<span class="pace-badge pace-slow">${recordedSec}s 超時 +${diff}s（標準 ${targetSec}s）</span>`;
}

function renderQuestionCardHtml(q, { showFeedback, blindOptions = false }) {
  const chosen = ui.sessionAnswers[q.id];
  const hasAnswered = chosen !== undefined;
  const reveal = showFeedback && (ui.examMode && ui.route === 'reading' ? ui.examSubmitted : hasAnswered);
  const saved = isBookmarked(state.savedQuestions, q.id);
  const noteObj = state.notes[q.id];

  return `
    <article class="question-card" id="qcard-${q.id}">
      <div class="q-header">
        <div style="display:flex; gap:0.4rem; align-items:center; flex-wrap:wrap;">
          <span class="tag tag-part">${q.numberLabel ? `Q${esc(q.numberLabel)}` : esc(q.part.toUpperCase())}</span>
          <span class="tag ${q.level === 'gold' ? 'tag-gold' : 'tag-foundation'}">${q.level === 'gold' ? '750–860+' : '550–700'}</span>
          ${q.category ? `<span class="tag tag-theme">${esc(q.category)}</span>` : ''}
          ${renderPaceBadgeHtml(q, reveal)}
        </div>
        <button class="btn btn-ghost btn-sm" data-action="toggle-bookmark" data-type="question" data-id="${q.id}">
          ${svgIcon(saved ? 'bookmark-solid' : 'bookmark', 13)} ${saved ? '已收藏' : '收藏題目'}
        </button>
      </div>

      <p class="q-stem">${wrapTapWordsInEscapedText(esc(q.stem))}</p>

      ${reveal ? (() => {
        const isCorrect = chosen === q.answer;
        const ansLetter = ['(A)', '(B)', '(C)', '(D)'][q.answer] || '';
        const chosenLetter = chosen !== undefined ? (['(A)', '(B)', '(C)', '(D)'][chosen] || '') : '';
        return `
          <div class="instant-verdict ${isCorrect ? 'is-correct' : 'is-wrong'}" role="status">
            <span>
              ${isCorrect
                ? `答對了！正確答案為 ${ansLetter}`
                : `答錯了：您選擇 ${chosenLetter || '未作答'}，正確答案為 ${ansLetter}`}
            </span>
            ${ui.route === 'reading' && !ui.examMode && ui.readingPart === 'part5'
              ? `<button class="btn btn-primary btn-sm" data-action="reading-next">下一題 →</button>`
              : (ui.route === 'listening' && (ui.listeningPart === 'part1' || ui.listeningPart === 'part2')
                ? `<button class="btn btn-primary btn-sm" data-action="listening-next">下一題 →</button>`
                : '')}
          </div>
        `;
      })() : ''}

      <div class="options-list">
        ${q.options.map((optText, idx) => {
          const letter = ['(A)', '(B)', '(C)', '(D)'][idx] || '';
          const displayLabel = blindOptions && !reveal && !ui.showTranscript
            ? `${letter} 點擊選擇聽到的最佳敘述`
            : optText;

          let cls = 'option-btn';
          if (reveal) {
            if (idx === q.answer) cls += ' correct';
            else if (idx === chosen && chosen !== q.answer) cls += ' wrong';
          } else if (idx === chosen) {
            cls += ' selected';
          }

          const isExamReading = ui.examMode && ui.route === 'reading';
          const disabledAttr = (!isExamReading && hasAnswered) || (isExamReading && ui.examSubmitted) ? 'disabled' : '';

          return `
            <button class="${cls}" data-action="answer-question" data-qid="${q.id}" data-idx="${idx}" ${disabledAttr}>
              <span>${esc(displayLabel)}</span>
              ${reveal && idx === q.answer ? '<span>正解</span>' : ''}
              ${reveal && idx === chosen && chosen !== q.answer ? '<span>誤選</span>' : ''}
            </button>
          `;
        }).join('')}
      </div>

      ${reveal ? `
        <div class="explanation-panel">
          ${q.spokenPrompt ? `<p><strong>題目原文：</strong>${esc(q.spokenPrompt)}</p>` : ''}
          ${q.translation ? `<p><strong>中譯：</strong>${esc(q.translation)}</p>` : ''}
          <p><strong>AI 詳解：</strong>${esc(q.explanation)}</p>
          ${q.keyVocab?.length ? `<p><strong>核心字彙：</strong>${esc(q.keyVocab.join(' 、 '))}</p>` : ''}
          <div class="note-editor">
            <input id="note-${q.id}" type="text" placeholder="記錄這題的解題心得或易錯陷阱…" value="${esc(noteObj?.text || '')}" />
            <button class="btn btn-secondary btn-sm" data-action="save-note" data-id="${q.id}" data-input="note-${q.id}">儲存筆記</button>
          </div>
        </div>
      ` : ''}
    </article>
  `;
}

// ==========================================================================
// VIEW 3: 聽力精聽與跟讀室 (Single-Line Loop, Masking & Shadowing)
// ==========================================================================
function getFilteredListeningSets(forceReshuffle = false) {
  const raw = RAW_LISTENING_BY_PART[ui.listeningPart] || [];
  return ensureRandomNonRepeatingDeck(ui.listeningPart, raw, forceReshuffle);
}

function formatMaskedTranscriptHtml(text, maskMode) {
  if (maskMode === 'none') return wrapTapWordsInEscapedText(esc(text));
  if (maskMode === 'blind') {
    return `<span class="blind-blur" data-action="toggle-reveal-mask" title="點擊切換顯示/遮蔽此句">${esc(text)}</span>`;
  }
  return text.split(/(\s+)/).map((tok) => {
    const bare = tok.replace(/[^a-zA-Z]/g, '');
    if (bare.length >= 5) {
      return `<span class="masked-token" data-action="toggle-reveal-mask" title="點擊檢視關鍵字">${esc(tok)}</span>`;
    }
    return esc(tok);
  }).join('');
}

function renderProTranscriptStudio(set) {
  const proOk = isProUnlocked(state);
  const activeMask = proOk ? ui.transcriptMask : 'none';
  return `
    <div class="transcript-box">
      <div class="transcript-studio-header">
        <div>
          <strong style="font-size:0.86rem;">PRO 單句精聽與跟讀工作台</strong>
          <span style="font-size:0.76rem; color:var(--text-muted); margin-left:0.4rem;">支援單句無限循環與語音跟讀吻合度評測</span>
        </div>
        <div class="preset-group" role="group" aria-label="原文遮蔽模式切換">
          <button class="preset-chip ${activeMask === 'none' ? 'active' : ''}" data-action="set-transcript-mask" data-mask="none">完整原文</button>
          <button class="preset-chip ${activeMask === 'cloze' ? 'active' : ''}" data-action="set-transcript-mask" data-mask="cloze">關鍵字挖空${proPillHtml()}</button>
          <button class="preset-chip ${activeMask === 'blind' ? 'active' : ''}" data-action="set-transcript-mask" data-mask="blind">全盲聽跟讀${proPillHtml()}</button>
        </div>
      </div>

      ${set.audioLines.map((line, idx) => {
        const isSpeaking = ui.activeAudioLine === idx || ui.loopingLineIdx === idx;
        const isLoopingThis = ui.loopingLineIdx === idx;
        const isRecordingThis = ui.isRecordingShadow && ui.shadowingLineIdx === idx;
        const shadowKey = `${set.id}-${idx}`;
        const shadowRes = ui.shadowResults[shadowKey];

        return `
          <div class="transcript-line-pro ${isSpeaking ? 'speaking' : ''}" data-transcript-idx="${idx}">
            <div class="transcript-line-main">
              <div class="transcript-line-text">
                <strong style="color:var(--brand-navy);">${esc(line.speaker)}:</strong>
                ${formatMaskedTranscriptHtml(line.text, activeMask)}
              </div>
              <div class="transcript-line-actions">
                <button class="line-ctrl-btn" data-action="play-single-line" data-line-idx="${idx}" title="單句朗讀一次">
                  ${svgIcon('play', 11)} 單句
                </button>
                <button
                  class="line-ctrl-btn ${isLoopingThis ? 'active-loop' : ''}"
                  data-action="loop-single-line"
                  data-line-idx="${idx}"
                  title="單句無限循環播放（再點一次停止）"
                >
                  ${isLoopingThis ? `${svgIcon('stop', 11)} 循環 #${ui.loopCycle}` : `${svgIcon(proOk ? 'repeat' : 'lock', 12)} 循環${proPillHtml()}`}
                </button>
                <button
                  class="line-ctrl-btn ${isRecordingThis ? 'active-rec' : ''}"
                  data-action="shadow-single-line"
                  data-line-idx="${idx}"
                  title="使用麥克風跟讀此句並比對發音吻合度"
                >
                  ${isRecordingThis ? `${svgIcon('stop', 11)} 完成錄音` : `${svgIcon(proOk ? 'mic' : 'lock', 12)} 跟讀${proPillHtml()}`}
                </button>
              </div>
            </div>

            ${shadowRes ? `
              <div class="shadowing-result-bar">
                <div>
                  ${shadowRes.recognized ? `
                    <strong>口說吻合度 <span style="color:${shadowRes.score >= 75 ? 'var(--success)' : 'var(--warning)'};">${shadowRes.score}%</span>：</strong>
                    ${shadowRes.wordDiff.map((w) => `<span class="${w.hit ? 'word-hit' : 'word-miss'}">${esc(w.token)}</span>`).join(' ')}
                  ` : `
                    <span>已完成跟讀錄音，點擊右側可回放對照母語者語調</span>
                  `}
                </div>
                ${shadowRes.audioUrl ? `
                  <button class="audio-pill" data-action="play-shadow-recording" data-key="${shadowKey}">${svgIcon('play', 11)} 回放我的跟讀</button>
                ` : ''}
              </div>
            ` : ''}
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderListeningView() {
  const sets = getFilteredListeningSets();
  if (ui.listeningIndex >= sets.length) ui.listeningIndex = 0;

  const nextListeningPartMap = {
    part1: { part: 'part2', label: '續練 Part 2 應答 →' },
    part2: { part: 'part3', label: '續練 Part 3 對話 →' },
    part3: { part: 'part4', label: '續練 Part 4 獨白 →' },
    part4: null
  };
  const nextPartInfo = nextListeningPartMap[ui.listeningPart];

  const topTabs = `
    ${renderRoutineStrip('listening')}
    <div class="page-title-row">
      <div>
        <h1 class="page-heading">Step 2 · 聽力隨機多口音精聽室</h1>
        <p class="page-subheading">全題庫共 <strong>${QUESTION_INDEX.size}</strong> 題隨機不重複出題 · 自動隨機切換美／英／澳／加四國考場口音。</p>
      </div>
      <div class="segmented-tabs" role="tablist">
        <button class="seg-btn ${ui.listeningPart === 'part1' ? 'active' : ''}" data-action="set-listening-part" data-part="part1">Part 1 照片</button>
        <button class="seg-btn ${ui.listeningPart === 'part2' ? 'active' : ''}" data-action="set-listening-part" data-part="part2">Part 2 應答</button>
        <button class="seg-btn ${ui.listeningPart === 'part3' ? 'active' : ''}" data-action="set-listening-part" data-part="part3">Part 3 對話</button>
        <button class="seg-btn ${ui.listeningPart === 'part4' ? 'active' : ''}" data-action="set-listening-part" data-part="part4">Part 4 獨白</button>
      </div>
    </div>
  `;

  if (!sets.length) {
    return `
      <section>
        ${topTabs}
        <div class="surface-card">此大題暫無對應題組。</div>
      </section>
    `;
  }

  const set = sets[ui.listeningIndex];
  const atLastSet = ui.listeningIndex >= sets.length - 1;
  const effectiveAccent = getItemAccent(set.id);
  const allAnswered = set.questions.every((q) => ui.sessionAnswers[q.id] !== undefined);
  const unseenInPart = sets.filter((s) => !isBankItemAttempted(s)).length;

  const accentBadgeHtml = `
    <button type="button" class="btn btn-secondary btn-sm" data-action="reroll-listening-accent" title="點擊重新隨機抽換四國口音">
      隨機口音：${esc(ACCENT_LABELS[effectiveAccent] || effectiveAccent)}
    </button>
  `;

  const rateMenuHtml = renderCustomMenu({
    menuId: 'listening-rate',
    kicker: '語速',
    currentValue: String(Number(state.prefs.rate) || 1),
    ariaLabel: '選擇語速',
    options: [
      { value: '0.85', label: '0.85x 慢速拆解', badge: '精聽' },
      { value: '1', label: '1.0x 正式考速', badge: '標準' },
      { value: '1.15', label: '1.15x 高倍速實戰', badge: '進階' }
    ]
  });

  return `
    <section>
      ${topTabs}
      <div class="audio-console">
        <div class="audio-controls-row">
          <div style="display:flex; align-items:center; gap:0.55rem; flex-wrap:wrap;">
            <button id="btn-play-listening" class="btn btn-primary" data-action="toggle-play-listening">
              ${ui.isPlayingAudio && ui.loopingLineIdx === -1 ? `${svgIcon('stop', 13)} 停止播放` : `${svgIcon('play', 13)} 播放整組音檔`}
            </button>
            ${accentBadgeHtml}
            ${rateMenuHtml}
          </div>
          <div style="display:flex; align-items:center; gap:0.45rem; flex-wrap:wrap;">
            <span style="font-size:0.78rem; color:var(--text-muted);">未練 ${unseenInPart}/${sets.length}</span>
            <button class="btn btn-secondary btn-sm" data-action="reshuffle-part-deck">隨機換題</button>
            <button class="btn btn-secondary btn-sm" data-action="listening-prev" ${ui.listeningIndex === 0 ? 'disabled' : ''}>上一題組</button>
            ${!atLastSet ? `
              <button class="btn btn-primary btn-sm" data-action="listening-next">下一題組</button>
            ` : nextPartInfo ? `
              <button class="btn btn-primary btn-sm" data-action="set-listening-part" data-part="${nextPartInfo.part}">${esc(nextPartInfo.label)}</button>
            ` : ''}
          </div>
        </div>

        <h2 style="margin:0.9rem 0 0.35rem; font-size:1.05rem;">${esc(set.title)}</h2>

        ${set.sceneSvg ? `<div class="scene-frame">${set.sceneSvg}</div>` : ''}
      </div>

      <div class="question-stack">
        ${set.questions.map((q) => renderQuestionCardHtml(q, { showFeedback: true, blindOptions: Boolean(q.blindOptions) })).join('')}
      </div>

      ${(() => {
        const transcriptOpen = ui.showTranscript !== null ? ui.showTranscript : allAnswered;
        return `
          <div style="margin-top:0.9rem;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap; margin-bottom:0.45rem;">
              <button class="btn btn-secondary btn-sm" data-action="toggle-transcript">
                ${transcriptOpen ? '收合下方聽力原文與精聽工作台' : '展開下方聽力原文 / PRO 精聽工作台'}
              </button>
              ${allAnswered && (!atLastSet || nextPartInfo) ? (
                !atLastSet
                  ? `<button class="btn btn-primary btn-sm" data-action="listening-next">前往下一題組 →</button>`
                  : `<button class="btn btn-primary btn-sm" data-action="set-listening-part" data-part="${nextPartInfo.part}">${esc(nextPartInfo.label)}</button>`
              ) : ''}
            </div>
            ${transcriptOpen ? renderProTranscriptStudio(set) : ''}
          </div>
        `;
      })()}
    </section>
  `;
}

// ==========================================================================
// VIEW 4: 文法與商務閱讀配速室 (Part 5 / Part 6 / Part 7)
// ==========================================================================
function getFilteredReadingItems(forceReshuffle = false) {
  const raw = RAW_READING_BY_PART[ui.readingPart] || PART5_QUESTIONS;
  return ensureRandomNonRepeatingDeck(ui.readingPart, raw, forceReshuffle);
}

function renderReadingView() {
  const items = getFilteredReadingItems();
  if (ui.readingIndex >= items.length) ui.readingIndex = 0;

  const nextReadingPartMap = {
    part5: { part: 'part6', label: '續練 Part 6 段落填空 →' },
    part6: { part: 'part7', label: '續練 Part 7 閱讀測驗 →' },
    part7: null
  };
  const nextPartInfo = nextReadingPartMap[ui.readingPart];

  const topTabs = `
    ${renderRoutineStrip('reading')}
    <div class="page-title-row">
      <div>
        <h1 class="page-heading">Step 3 · 閱讀隨機不重複配速室</h1>
        <p class="page-subheading">全題庫共 <strong>${QUESTION_INDEX.size}</strong> 題隨機不重複 · <strong>點擊題目或文章中任一英文單字可即時查字典</strong>。</p>
      </div>
      <div class="segmented-tabs" role="tablist">
        <button class="seg-btn ${ui.readingPart === 'part5' ? 'active' : ''}" data-action="set-reading-part" data-part="part5">Part 5 句子填空</button>
        <button class="seg-btn ${ui.readingPart === 'part6' ? 'active' : ''}" data-action="set-reading-part" data-part="part6">Part 6 段落填空</button>
        <button class="seg-btn ${ui.readingPart === 'part7' ? 'active' : ''}" data-action="set-reading-part" data-part="part7">Part 7 閱讀測驗</button>
      </div>
    </div>
  `;

  if (!items.length) {
    return `
      <section>
        ${topTabs}
        <div class="surface-card">此大題暫無題目。</div>
      </section>
    `;
  }

  const unseenReading = items.filter((it) => !isBankItemAttempted(it)).length;

  if (ui.readingPart === 'part5') {
    const examSlice = items.slice(ui.readingIndex, ui.readingIndex + 20);
    const targetTotal = examSlice.reduce((acc, q) => acc + (q.targetSeconds || 25), 0);
    const currentQ = items[ui.readingIndex];
    const atLastItem = ui.readingIndex >= items.length - 1;

    return `
      <section>
        ${topTabs}
        <div class="quiz-toolbar">
          <div style="display:flex; gap:0.5rem; align-items:center; flex-wrap:wrap;">
            <span id="live-timer-pill" class="timer-pill" data-target="${ui.examMode ? targetTotal : (currentQ.targetSeconds || 25)}">
              ${svgIcon('clock', 13)} 用時 <span id="live-timer-readout">${formatSeconds(ui.timerSec)}</span>
              / 金證標準 ${formatSeconds(ui.examMode ? targetTotal : (currentQ.targetSeconds || 25))}
            </span>
            <button class="btn btn-secondary btn-sm" data-action="toggle-exam-mode">
              ${ui.examMode ? '模式：整回計時模考（點擊切換逐題詳解）' : `模式：逐題配速解析（切換整回計時模考）${proPillHtml()}`}
            </button>
          </div>
          ${!ui.examMode ? `
            <div style="display:flex; gap:0.4rem; align-items:center; flex-wrap:wrap;">
              <span style="font-size:0.8rem; color:var(--text-muted);">未練 ${unseenReading}/${items.length}</span>
              <button class="btn btn-secondary btn-sm" data-action="reshuffle-part-deck">隨機換題</button>
              <button class="btn btn-secondary btn-sm" data-action="reading-prev" ${ui.readingIndex === 0 ? 'disabled' : ''}>上一題</button>
              ${!atLastItem ? `
                <button class="btn btn-primary btn-sm" data-action="reading-next">下一題</button>
              ` : nextPartInfo ? `
                <button class="btn btn-primary btn-sm" data-action="set-reading-part" data-part="${nextPartInfo.part}">${esc(nextPartInfo.label)}</button>
              ` : ''}
            </div>
          ` : ''}
        </div>

        ${ui.examMode ? `
          <div class="question-stack">
            ${examSlice.map((q, idx) => renderQuestionCardHtml({ ...q, numberLabel: String(101 + idx) }, { showFeedback: true })).join('')}
          </div>
          <div style="margin-top:1.2rem; display:flex; gap:0.75rem; justify-content:flex-end;">
            ${!ui.examSubmitted ? `
              <button id="btn-submit-exam" class="btn btn-primary" data-action="submit-exam">交卷批改並診斷配速</button>
            ` : `
              <button class="btn btn-secondary" data-action="reset-exam">重新計時重測本回</button>
            `}
          </div>
        ` : `
          <div style="max-width:780px; margin:0 auto;">
            ${renderQuestionCardHtml({ ...currentQ, numberLabel: String(101 + ui.readingIndex) }, { showFeedback: true })}
          </div>
        `}
      </section>
    `;
  }

  // Part 6 & Part 7 Split-Pane View
  const set = items[ui.readingIndex];
  const atLastSet = ui.readingIndex >= items.length - 1;
  const passageContent = ui.readingPart === 'part6'
    ? `
      <div class="doc-badge-bar">
        <span class="doc-type-label">${esc(set.docType)}</span>
        <span class="tag ${set.level === 'gold' ? 'tag-gold' : 'tag-foundation'}">${set.level === 'gold' ? '750–860+' : '550–700'}</span>
      </div>
      ${set.header ? `<div class="doc-meta-header">${esc(set.header)}</div>` : ''}
      <div class="doc-body">${wrapTapWordsInHtml(set.passageHtml)}</div>
    `
    : `
      <div class="doc-badge-bar">
        <span class="doc-type-label">${esc(set.docType)}</span>
        <span class="tag ${set.level === 'gold' ? 'tag-gold' : 'tag-foundation'}">${set.level === 'gold' ? '750–860+' : '550–700'}</span>
      </div>
      ${set.documents.map((doc, dIdx) => `
        ${dIdx > 0 ? '<hr class="doc-divider" />' : ''}
        <div style="font-size:0.78rem; font-weight:700; color:var(--brand-navy); margin-bottom:0.4rem;">${esc(doc.label)}</div>
        <div class="doc-body">${wrapTapWordsInHtml(doc.contentHtml)}</div>
      `).join('')}
    `;

  return `
    <section>
      ${topTabs}
      <div class="quiz-toolbar">
        <div style="display:flex; gap:0.5rem; align-items:center; flex-wrap:wrap;">
          <span id="live-timer-pill" class="timer-pill" data-target="${set.targetSeconds || 180}">
            ${svgIcon('clock', 13)} 本組用時 <span id="live-timer-readout">${formatSeconds(ui.timerSec)}</span>
            / 金證建議 ${formatSeconds(set.targetSeconds || 180)}
          </span>
          <button class="btn btn-secondary btn-sm" data-action="toggle-exam-mode">
            ${ui.examMode ? '模式：整組寫完統一對答案' : `模式：逐題即時看詳解（切換整組模考）${proPillHtml()}`}
          </button>
        </div>
        <div style="display:flex; gap:0.4rem; align-items:center; flex-wrap:wrap;">
          <span style="font-size:0.8rem; color:var(--text-muted);">未練 ${unseenReading}/${items.length} 組</span>
          <button class="btn btn-secondary btn-sm" data-action="reshuffle-part-deck">隨機換題組</button>
          <button class="btn btn-secondary btn-sm" data-action="reading-prev" ${ui.readingIndex === 0 ? 'disabled' : ''}>上一組</button>
          ${!atLastSet ? `
            <button class="btn btn-primary btn-sm" data-action="reading-next">下一組</button>
          ` : nextPartInfo ? `
            <button class="btn btn-primary btn-sm" data-action="set-reading-part" data-part="${nextPartInfo.part}">${esc(nextPartInfo.label)}</button>
          ` : ''}
        </div>
      </div>

      <div class="reading-split-layout has-passage">
        <div class="passage-pane sticky-pane">
          <h2 style="margin:0 0 0.75rem; font-size:1.05rem;">${esc(set.title)}</h2>
          ${passageContent}
        </div>
        <div class="question-stack">
          ${set.questions.map((q) => renderQuestionCardHtml(q, { showFeedback: true })).join('')}
          ${ui.examMode ? `
            <div style="display:flex; justify-content:flex-end; gap:0.6rem;">
              ${!ui.examSubmitted ? `
                <button class="btn btn-primary" data-action="submit-exam">交卷批改本題組</button>
              ` : `
                <button class="btn btn-secondary" data-action="reset-exam">重作本題組</button>
              `}
            </div>
          ` : ''}
        </div>
      </div>
    </section>
  `;
}

// ==========================================================================
// VIEW 5: AI 實戰弱點診斷室 (7-Axis Radar + Growth Curve + Heatmap + AI Drill)
// ==========================================================================
function renderAnalyticsView() {
  if (!isProUnlocked(state)) {
    const est = estimateToeicScore(state);
    return `
      <section aria-labelledby="analytics-pro-heading">
        <div class="surface-card pro-gate-card">
          <span class="tag tag-gold">PRO 專屬旗艦功能</span>
          <h1 id="analytics-pro-heading" class="page-heading" style="margin:0;">AI 實戰弱點診斷與七大能力雷達</h1>
          <p class="page-subheading" style="max-width:540px; margin:0;">
            目前 AI 預估分數為 <strong>${est.score ?? 0} 分</strong>（LC ${est.lc ?? 0} / RC ${est.rc ?? 0}）。啟用 PRO 序號後，即可解鎖完整七大題型能力雷達圖、每日預測分數成長曲線、實戰配速診斷與一鍵 AI 弱點補強特訓。
          </p>
          <div class="pro-feature-grid" style="width:100%; text-align:left; margin:0.4rem 0;">
            <div class="pro-feature-item">
              <strong>七大題型能力雷達圖</strong>
              <span>精準對比目標分數基準線，找出最需優先補強的題型。</span>
            </div>
            <div class="pro-feature-item">
              <strong>AI 弱點補強特訓（5 題）</strong>
              <span>自動從未熟錯題、超時題與低分題型挑選最高投報率題組。</span>
            </div>
            <div class="pro-feature-item">
              <strong>預測分數成長曲線</strong>
              <span>追蹤每日練習後的 AI 預估總分變化趨勢。</span>
            </div>
            <div class="pro-feature-item">
              <strong>Time-Pace 作答配速診斷</strong>
              <span>逐題抓出超出金色證書建議秒數的拖慢題並限時重練。</span>
            </div>
          </div>
          <button type="button" class="btn btn-primary" data-action="open-pro-modal" data-feature="AI 實戰弱點診斷室">
            ${svgIcon('lock', 14)} 輸入序號啟用 PRO 功能
          </button>
        </div>
      </section>
    `;
  }

  const diag = computeFullDiagnostics(state, { vocabList: getAllVocabList(), questionIndex: QUESTION_INDEX });
  const heatmap = buildStudyHeatmap(state.dailyLog, 28);

  // Interactive AI Smart Drill Session
  if (ui.aiDrillActive && ui.aiDrillQueue.length > 0) {
    const qId = ui.aiDrillQueue[ui.aiDrillCursor];
    const q = QUESTION_INDEX.get(qId);
    const hasAnswered = ui.sessionAnswers[qId] !== undefined;
    const tSec = getTargetSecondsForQuestion(q);

    return `
      <section>
        <div class="page-title-row">
          <div>
            <h1 class="page-heading">${esc(stripEmoji(ui.aiDrillTitle))}</h1>
            <p class="page-subheading">根據您的七大能力雷達與配速紀錄，精選最能快速拉升預測分數的題組。</p>
          </div>
          <button class="btn btn-secondary btn-sm" data-action="exit-ai-drill">結束特訓返回雷達圖</button>
        </div>

        <div class="quiz-toolbar">
          <div style="display:flex; gap:0.5rem; align-items:center;">
            <span class="tag tag-part">特訓進度 ${ui.aiDrillCursor + 1} / ${ui.aiDrillQueue.length}</span>
            <span id="live-timer-pill" class="timer-pill" data-target="${tSec}">
              ${svgIcon('clock', 13)} 本題計時 <span id="live-timer-readout">${formatSeconds(ui.timerSec)}</span> / 標準 ${formatSeconds(tSec)}
            </span>
          </div>
          <div>
            ${ui.aiDrillCursor < ui.aiDrillQueue.length - 1 ? `
              <button class="btn btn-primary btn-sm" data-action="next-ai-drill">下一題特訓 →</button>
            ` : hasAnswered ? `
              <button class="btn btn-primary btn-sm" data-action="exit-ai-drill">完成特訓查看最新落點 →</button>
            ` : ''}
          </div>
        </div>

        ${q.parentSet?.audioLines ? `
          <div class="audio-console">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:0.6rem; flex-wrap:wrap;">
              <strong>聽力特訓音檔：${esc(q.parentSet.title || '')}（隨機口音：${esc(ACCENT_LABELS[getItemAccent(q.id)])}）</strong>
              <button class="btn btn-primary btn-sm" data-action="toggle-play-retry-audio" data-qid="${q.id}">
                ${ui.isPlayingAudio ? `${svgIcon('stop', 12)} 停止播放` : `${svgIcon('play', 12)} 播放本題音檔`}
              </button>
            </div>
            ${q.parentSet.sceneSvg ? `<div class="scene-frame">${q.parentSet.sceneSvg}</div>` : ''}
          </div>
        ` : ''}

        ${q.parentSet?.passageHtml ? `<div class="passage-pane" style="margin-bottom:1rem;"><div class="doc-body">${q.parentSet.passageHtml}</div></div>` : ''}
        ${q.parentSet?.documents ? `<div class="passage-pane" style="margin-bottom:1rem;">${q.parentSet.documents.map((d) => `<div class="doc-body">${d.contentHtml}</div>`).join('<hr class="doc-divider"/>')}</div>` : ''}
        ${renderQuestionCardHtml(q, { showFeedback: true })}
        ${hasAnswered && q.parentSet?.audioLines ? `
          <div class="transcript-box" style="margin-top:0.85rem;">
            ${q.parentSet.audioLines.map((line, idx) => `
              <div class="transcript-line-pro ${ui.activeAudioLine === idx ? 'speaking' : ''}" data-transcript-idx="${idx}">
                <div><strong>${esc(line.speaker)}:</strong> ${esc(line.text)}</div>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </section>
    `;
  }

  return `
    <section aria-labelledby="analytics-heading">
      <div class="page-title-row">
        <div>
          <h1 id="analytics-heading" class="page-heading">AI 實戰能力診斷與落點分析</h1>
          <p class="page-subheading">${esc(diag.coachHeadline)}</p>
        </div>
        <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
          <button id="btn-analytics-ai-drill" class="btn btn-primary" data-action="start-ai-drill">
            ${svgIcon('bolt', 14)} 啟動 AI 弱點補強特訓 (5 題)
          </button>
          ${diag.paceSummary.overPaceItems.length > 0 ? `
            <button class="btn btn-secondary" data-action="start-overpace-drill">
              超時題限時提速 (${diag.paceSummary.overPaceItems.length})
            </button>
          ` : ''}
        </div>
      </div>

      <!-- Radar + Score Growth Trend Grid -->
      <div class="analytics-grid">
        <article class="surface-card">
          <div class="chart-card-header">
            <div>
              <h2 class="chart-card-title">七大題型能力雷達圖</h2>
              <p class="chart-card-sub">對比您的目標分數（${diag.targetScore} 分）所需能力基準線</p>
            </div>
            <span class="tag tag-gold">基準 ${diag.targetBenchmarkPct}%</span>
          </div>
          <div class="radar-stage">
            ${renderRadarSvg(diag.dimensions, diag.targetBenchmarkPct)}
          </div>
          <div class="radar-legend">
            <span><i class="legend-swatch" style="background:var(--brand-navy);"></i>目前實測戰力</span>
            <span><i class="legend-swatch" style="background:var(--gold-accent);"></i>${diag.targetScore} 分目標基準</span>
          </div>
        </article>

        <article class="surface-card">
          <div class="chart-card-header">
            <div>
              <h2 class="chart-card-title">預測多益分數成長曲線</h2>
              <p class="chart-card-sub">每次練習自動記錄當日預估總分（LC ${diag.est.lc ?? 0} + RC ${diag.est.rc ?? 0}）</p>
            </div>
            <span class="tag tag-part">目前 ${diag.est.score ?? 0} 分</span>
          </div>
          ${renderScoreTrendSvg(state.scoreHistory, diag.est.score, diag.targetScore)}
          <div style="margin-top:0.85rem;" class="dim-bar-list">
            ${diag.dimensions.map((d) => `
              <div class="dim-bar-row">
                <span style="font-weight:600; color:var(--text-secondary);">${esc(d.label)}</span>
                <div class="dim-bar-track">
                  <div class="dim-bar-fill" style="width:${d.pct}%;"></div>
                </div>
                <button class="btn btn-ghost btn-sm" style="padding:0.18rem 0.5rem; font-family:var(--font-mono);" data-action="jump-dim-practice" data-route="${d.route}" data-part="${d.part || ''}">
                  ${d.pct}% →
                </button>
              </div>
            `).join('')}
          </div>
        </article>
      </div>

      <!-- 28-Day Heatmap & Pace Diagnostics Grid -->
      <div class="analytics-grid">
        <article class="surface-card">
          <div class="chart-card-header">
            <div>
              <h2 class="chart-card-title">近 28 天學習穩定度熱力圖</h2>
              <p class="chart-card-sub">累積活躍 ${heatmap.activeDays} 天 · 共完成 ${heatmap.totalActions} 次單字與題目訓練</p>
            </div>
          </div>
          <div class="heatmap-grid" role="list" aria-label="近 28 天學習熱力圖">
            ${heatmap.cells.map((c) => `
              <div
                class="heat-cell lv-${c.level} ${c.isToday ? 'is-today' : ''}"
                role="listitem"
                title="${c.key}：複習 ${c.words} 單字 · 刷題 ${c.questions} 題"
              >
                <span class="heat-date">${c.shortDate}</span>
                <span class="heat-count">${c.sum}</span>
              </div>
            `).join('')}
          </div>
        </article>

        <article class="surface-card">
          <div class="chart-card-header">
            <div>
              <h2 class="chart-card-title">實戰作答配速診斷（Time-Pace）</h2>
              <p class="chart-card-sub">多益閱讀寫不完往往不是不會，而是單題耗時超出金證配速</p>
            </div>
            <span class="pace-badge ${diag.paceSummary.onPacePct !== null && diag.paceSummary.onPacePct < 70 ? 'pace-slow' : 'pace-fast'}">
              達標率 ${diag.paceSummary.onPacePct !== null ? `${diag.paceSummary.onPacePct}%` : '—'}
            </span>
          </div>

          ${diag.paceSummary.overPaceItems.length === 0 ? `
            <p style="font-size:0.86rem; color:var(--text-secondary); margin:0.5rem 0 0;">
              ${diag.paceSummary.attemptedCount === 0
                ? '尚未累積計時作答紀錄。前往「聽力」或「閱讀」刷題，系統將自動偵測超時拖慢題。'
                : '表現優異：目前所有已作答題目皆在金色證書建議秒數內完成。'}
            </p>
          ` : `
            <div style="display:flex; flex-direction:column; gap:0.55rem; margin-top:0.5rem;">
              ${diag.paceSummary.overPaceItems.slice(0, 4).map((item) => `
                <div style="display:flex; align-items:center; justify-content:space-between; gap:0.5rem; padding:0.55rem 0.75rem; background:var(--bg-subtle); border-radius:var(--radius-xs); font-size:0.82rem;">
                  <div style="min-width:0; flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                    <strong>[${esc(item.q.part.toUpperCase())}]</strong> ${esc(item.q.stem)}
                  </div>
                  <span class="pace-badge pace-slow">耗時 ${item.lastTimeSec}s (+${item.deltaSec}s)</span>
                </div>
              `).join('')}
              <div style="display:flex; justify-content:flex-end; margin-top:0.35rem;">
                <button class="btn btn-secondary btn-sm" data-action="start-overpace-drill">立即重練全部 ${diag.paceSummary.overPaceItems.length} 題超時題 →</button>
              </div>
            </div>
          `}
        </article>
      </div>
    </section>
  `;
}

// ==========================================================================
// VIEW 6: 錯題本・超時拖慢題・重點收藏夾
// ==========================================================================
function renderNotebookView() {
  const unresolvedIds = getUnresolvedMistakeIds();
  const overPaceIds = getOverPaceQuestionIds();
  const resolvedIds = Object.entries(state.mistakes || {})
    .filter(([id, m]) => m.resolved && QUESTION_INDEX.has(id))
    .map(([id]) => id);

  const savedWordIds = Object.keys(state.savedWords).filter((id) => isBookmarked(state.savedWords, id) && Boolean(getVocabById(id)));
  const savedQuestionIds = Object.keys(state.savedQuestions).filter((id) => isBookmarked(state.savedQuestions, id) && QUESTION_INDEX.has(id));

  const headerHtml = `
    ${renderRoutineStrip('mistakes')}
    <div class="page-title-row">
      <div>
        <h1 class="page-heading">Step 4 · 錯題本・超時題與重點收藏</h1>
        <p class="page-subheading">集中消滅「答錯題」與「作答超時拖慢題」，重練答對且配速達標即穩固提分。</p>
      </div>
      <div class="segmented-tabs" role="tablist">
        <button class="seg-btn ${ui.notebookTab === 'mistakes' ? 'active' : ''}" data-action="set-notebook-tab" data-tab="mistakes">待訂正 (${unresolvedIds.length})</button>
        <button class="seg-btn ${ui.notebookTab === 'overpace' ? 'active' : ''}" data-action="set-notebook-tab" data-tab="overpace">超時題 (${overPaceIds.length})${proPillHtml()}</button>
        <button class="seg-btn ${ui.notebookTab === 'resolved' ? 'active' : ''}" data-action="set-notebook-tab" data-tab="resolved">已學會 (${resolvedIds.length})</button>
        <button class="seg-btn ${ui.notebookTab === 'savedWords' ? 'active' : ''}" data-action="set-notebook-tab" data-tab="savedWords">收藏單字 (${savedWordIds.length})</button>
        <button class="seg-btn ${ui.notebookTab === 'savedQuestions' ? 'active' : ''}" data-action="set-notebook-tab" data-tab="savedQuestions">收藏題目 (${savedQuestionIds.length})</button>
      </div>
    </div>
  `;

  // Retry Mode Interactive Quiz
  if (ui.retryMode && ui.retryQueue.length > 0) {
    const qId = ui.retryQueue[ui.retryCursor];
    const q = QUESTION_INDEX.get(qId);
    const hasAnsweredRetry = ui.sessionAnswers[qId] !== undefined;
    return `
      <section>
        ${headerHtml}
        <div class="quiz-toolbar">
          <span class="tag tag-part">重練進度：${ui.retryCursor + 1} / ${ui.retryQueue.length}</span>
          <div style="display:flex; gap:0.5rem;">
            <button class="btn btn-secondary btn-sm" data-action="exit-retry">結束重練返回列表</button>
            ${ui.retryCursor < ui.retryQueue.length - 1 ? `<button class="btn btn-primary btn-sm" data-action="next-retry">下一題 →</button>` : ''}
          </div>
        </div>
        ${q.parentSet && q.parentSet.audioLines ? `
          <div class="audio-console" style="margin-bottom:1rem;">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:0.6rem; flex-wrap:wrap;">
              <strong>聽力重聽：${esc(q.parentSet.title || '')}（隨機口音：${esc(ACCENT_LABELS[getItemAccent(q.id)])}）</strong>
              <button class="btn btn-primary btn-sm" data-action="toggle-play-retry-audio" data-qid="${q.id}">
                ${ui.isPlayingAudio ? `${svgIcon('stop', 12)} 停止播放` : `${svgIcon('play', 12)} 重播本題音檔`}
              </button>
            </div>
            ${q.parentSet.sceneSvg ? `<div class="scene-frame">${q.parentSet.sceneSvg}</div>` : ''}
          </div>
        ` : ''}
        ${q.parentSet && q.parentSet.passageHtml ? `<div class="passage-pane" style="margin-bottom:1rem;"><div class="doc-body">${q.parentSet.passageHtml}</div></div>` : ''}
        ${q.parentSet && q.parentSet.documents ? `<div class="passage-pane" style="margin-bottom:1rem;">${q.parentSet.documents.map((d) => `<div class="doc-body">${d.contentHtml}</div>`).join('<hr class="doc-divider"/>')}</div>` : ''}
        ${renderQuestionCardHtml(q, { showFeedback: true })}
        ${hasAnsweredRetry && q.parentSet?.audioLines ? `
          <div class="transcript-box" style="margin-top:0.85rem;">
            ${q.parentSet.audioLines.map((line, idx) => `
              <div class="transcript-line-pro ${ui.activeAudioLine === idx ? 'speaking' : ''}" data-transcript-idx="${idx}">
                <div><strong>${esc(line.speaker)}:</strong> ${esc(line.text)}</div>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </section>
    `;
  }

  if (ui.notebookTab === 'mistakes') {
    if (!unresolvedIds.length) {
      return `
        <section>
          ${headerHtml}
          <div class="surface-card">目前沒有待訂正的錯題。可切換至「超時題」提速或前往 AI 診斷啟動弱點特訓。</div>
        </section>
      `;
    }

    return `
      <section>
        ${headerHtml}
        <div style="margin-bottom:1rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.6rem;">
          <span style="font-size:0.88rem; color:var(--text-secondary);">共 ${unresolvedIds.length} 題待複習消滅</span>
          <button id="btn-start-retry" class="btn btn-primary" data-action="start-retry">${svgIcon('play', 12)} 啟動錯題重練測驗</button>
        </div>
        <div class="question-stack">
          ${unresolvedIds.map((id) => {
            const q = QUESTION_INDEX.get(id);
            const m = state.mistakes[id];
            const note = state.notes[id]?.text || '';
            return `
              <article class="surface-card">
                <div class="q-header">
                  <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
                    <span class="tag tag-part">${esc(q.part.toUpperCase())}</span>
                    <span class="tag" style="background:var(--danger-soft); color:var(--danger);">累計答錯 ${m.wrongCount} 次</span>
                    <span class="tag ${q.level === 'gold' ? 'tag-gold' : 'tag-foundation'}">${q.level === 'gold' ? '750–860+' : '550–700'}</span>
                  </div>
                  <button class="btn btn-ghost btn-sm" data-action="mark-resolved" data-id="${id}">手動標為已學會</button>
                </div>
                <p class="q-stem">${esc(q.spokenPrompt || q.stem)}</p>
                <p style="font-size:0.86rem; color:var(--danger); margin:0.25rem 0;">上次誤選：${esc(q.options[m.lastChoice] || '—')}</p>
                <p style="font-size:0.86rem; color:var(--success); font-weight:700; margin:0.25rem 0;">正確答案：${esc(q.options[q.answer])}</p>
                <div class="explanation-panel" style="margin-top:0.65rem;">
                  <p><strong>AI 詳解：</strong>${esc(q.explanation)}</p>
                  ${note ? `<p><strong>我的筆記：</strong>${esc(note)}</p>` : ''}
                </div>
              </article>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }

  if (ui.notebookTab === 'overpace') {
    if (!overPaceIds.length) {
      return `<section>${headerHtml}<div class="surface-card">目前沒有超時拖慢題紀錄，您的作答節奏非常穩健。</div></section>`;
    }
    return `
      <section>
        ${headerHtml}
        <div style="margin-bottom:1rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.6rem;">
          <span style="font-size:0.88rem; color:var(--text-secondary);">以下題目作答時間超過金色證書建議秒數，重練並在時限內作答即可解除超時標記</span>
          <button class="btn btn-primary" data-action="start-overpace-retry">${svgIcon('bolt', 14)} 啟動超時題提速重練</button>
        </div>
        <div class="question-stack">
          ${overPaceIds.map((id) => {
            const q = QUESTION_INDEX.get(id);
            const st = state.questionStats[id];
            const tSec = st.targetSec || getTargetSecondsForQuestion(q);
            return `
              <article class="surface-card">
                <div class="q-header">
                  <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
                    <span class="tag tag-part">${esc(q.part.toUpperCase())}</span>
                    <span class="pace-badge pace-slow">上次耗時 ${st.lastTimeSec}s（標準 ${tSec}s）</span>
                  </div>
                </div>
                <p class="q-stem">${esc(q.spokenPrompt || q.stem)}</p>
                <p style="font-size:0.86rem; color:var(--success); font-weight:700; margin:0;">正解：${esc(q.options[q.answer])}</p>
              </article>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }

  if (ui.notebookTab === 'resolved') {
    if (!resolvedIds.length) {
      return `<section>${headerHtml}<div class="surface-card">尚無已訂正錯題紀錄。</div></section>`;
    }
    return `
      <section>
        ${headerHtml}
        <div class="question-stack">
          ${resolvedIds.map((id) => {
            const q = QUESTION_INDEX.get(id);
            return `
              <article class="surface-card">
                <div class="q-header">
                  <span class="tag" style="background:var(--success-soft); color:var(--success);">已訂正學會 · ${esc(q.part.toUpperCase())}</span>
                </div>
                <p class="q-stem">${esc(q.spokenPrompt || q.stem)}</p>
                <p style="font-size:0.86rem; color:var(--success); font-weight:700; margin:0;">正解：${esc(q.options[q.answer])}</p>
              </article>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }

  if (ui.notebookTab === 'savedWords') {
    if (!savedWordIds.length) {
      return `<section>${headerHtml}<div class="surface-card">尚未收藏任何單字，在單字卡右上角點擊「加入收藏」即可將重點單字收錄於此。</div></section>`;
    }
    return `
      <section>
        ${headerHtml}
        <div class="vocab-grid">
          ${savedWordIds.map((id) => {
            const v = getVocabById(id);
            const note = state.notes[id]?.text || '';
            return `
              <article class="surface-card">
                <div class="card-top-bar">
                  <strong>${esc(v.word)} <span style="font-weight:400; color:var(--text-muted);">${esc(v.phonetic)}</span></strong>
                  <div style="display:flex; gap:0.35rem;">
                    <button class="audio-pill" data-action="speak-word" data-id="${v.id}">${svgIcon('volume', 13)} 發音</button>
                    <button class="btn btn-ghost btn-sm" data-action="toggle-bookmark" data-type="word" data-id="${v.id}">移除收藏</button>
                  </div>
                </div>
                <p style="color:var(--brand-navy); font-weight:700; margin:0.4rem 0;">${esc(v.pos)} ${esc(v.meaning)}</p>
                ${v.example ? `<p style="font-size:0.85rem; color:var(--text-secondary); margin:0;">${esc(v.example)}</p>` : ''}
                ${note ? `<p style="font-size:0.8rem; color:var(--gold-text); margin:0.45rem 0 0;">筆記：${esc(note)}</p>` : ''}
              </article>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }

  if (!savedQuestionIds.length) {
    return `<section>${headerHtml}<div class="surface-card">尚未收藏任何題目，作答時點擊「收藏題目」即可隨時回來複習。</div></section>`;
  }
  return `
    <section>
      ${headerHtml}
      <div class="question-stack">
        ${savedQuestionIds.map((id) => {
          const q = QUESTION_INDEX.get(id);
          return `
            <article class="surface-card">
              <div class="q-header">
                <span class="tag tag-part">${esc(q.part.toUpperCase())}</span>
                <button class="btn btn-ghost btn-sm" data-action="toggle-bookmark" data-type="question" data-id="${id}">移除收藏</button>
              </div>
              <p class="q-stem">${esc(q.spokenPrompt || q.stem)}</p>
              <p style="font-size:0.88rem; color:var(--success); font-weight:700;">正解：${esc(q.options[q.answer])}</p>
              <div class="explanation-panel"><p>${esc(q.explanation)}</p></div>
            </article>
          `;
        }).join('')}
      </div>
    </section>
  `;
}


// ==========================================================================
// FEATURE #2: Tap-to-Lookup Dictionary Popover Engine
// ==========================================================================
function closeDictPopover() {
  ui.dictWord = '';
  const pop = document.getElementById('dict-popover');
  if (pop) pop.hidden = true;
}

function openDictPopover(rawWord, anchorRect) {
  const pop = document.getElementById('dict-popover');
  if (!pop || !rawWord) return;
  ui.dictWord = rawWord;
  const entry = lookupVocabBySurface(rawWord);

  if (entry) {
    const saved = isBookmarked(state.savedWords, entry.id);
    const inSrs = Boolean(state.srs[entry.id]);
    pop.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.5rem;">
        <div>
          <div style="display:flex; align-items:baseline; gap:0.4rem; flex-wrap:wrap;">
            <strong style="font-size:1.18rem; color:var(--text-primary);">${esc(entry.word)}</strong>
            <span style="font-size:0.82rem; color:var(--text-muted);">${esc(entry.pos)} ${esc(entry.phonetic)}</span>
          </div>
          ${entry.word.toLowerCase() !== rawWord.toLowerCase() ? `<div style="font-size:0.73rem; color:var(--text-muted);">查詢字形：${esc(rawWord)}</div>` : ''}
        </div>
        <div style="display:flex; gap:0.3rem; align-items:center;">
          <button type="button" class="audio-pill" data-action="speak-raw-word" data-word="${esc(entry.word)}">${svgIcon('volume', 12)} 發音</button>
          <button type="button" class="btn btn-ghost btn-sm" style="padding:0.2rem 0.45rem;" data-action="close-dict-popover">關閉</button>
        </div>
      </div>

      <div style="font-weight:800; color:var(--brand-navy); margin:0.45rem 0 0.35rem; font-size:0.95rem;">
        ${esc(entry.meaning)}
      </div>

      ${entry.collocations?.length ? `
        <div style="font-size:0.77rem; color:var(--text-secondary); margin-bottom:0.35rem;">
          搭配：${esc(entry.collocations.slice(0, 2).join(' ／ '))}
        </div>
      ` : ''}

      ${entry.example ? `
        <div style="font-size:0.78rem; padding:0.45rem 0.6rem; border-radius:6px; background:var(--bg-subtle); margin-bottom:0.55rem;">
          <div style="color:var(--text-primary);">${esc(entry.example)}</div>
          <div style="color:var(--text-muted); margin-top:0.15rem;">${esc(entry.translation)}</div>
        </div>
      ` : ''}

      <div style="display:flex; gap:0.45rem; flex-wrap:wrap; justify-content:flex-end;">
        <button type="button" class="btn btn-secondary btn-sm" data-action="dict-toggle-save" data-id="${entry.id}">
          ${svgIcon(saved ? 'bookmark-solid' : 'bookmark', 12)} ${saved ? '已收藏' : '加入收藏'}
        </button>
        <button type="button" class="btn btn-primary btn-sm" data-action="dict-queue-srs" data-id="${entry.id}">
          ${inSrs ? '設為今日立即複習' : '＋ 排入 SRS 記憶卡'}
        </button>
      </div>
    `;
  } else {
    const cleanWord = rawWord.replace(/^[^a-zA-Z]+|[^a-zA-Z]+$/g, '');
    pop.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.45rem;">
        <strong style="font-size:1.12rem;">${esc(cleanWord)}</strong>
        <div style="display:flex; gap:0.3rem; align-items:center;">
          <button type="button" class="audio-pill" data-action="speak-raw-word" data-word="${esc(cleanWord)}">${svgIcon('volume', 12)} 發音</button>
          <button type="button" class="btn btn-ghost btn-sm" style="padding:0.2rem 0.45rem;" data-action="close-dict-popover">關閉</button>
        </div>
      </div>
      <p style="font-size:0.8rem; color:var(--text-secondary); margin:0 0 0.5rem;">
        此字未在預設 3,000 核心詞庫內，可直接輸入中文意思一鍵收錄至您的單字庫並排入複習：
      </p>
      <div style="display:flex; gap:0.4rem;">
        <input id="dict-quick-meaning-input" type="text" class="text-input" style="height:34px; font-size:0.82rem;" placeholder="輸入中文解釋…" />
        <button type="button" class="btn btn-primary btn-sm" data-action="dict-quick-add" data-word="${esc(cleanWord)}">存入生字庫</button>
      </div>
    `;
  }

  pop.hidden = false;
  if (anchorRect && window.innerWidth > 640) {
    const popW = 350;
    const left = Math.max(12, Math.min(window.innerWidth - popW - 12, anchorRect.left));
    const spaceBelow = window.innerHeight - anchorRect.bottom;
    const top = spaceBelow > 230 ? anchorRect.bottom + 8 : Math.max(68, anchorRect.top - 210);
    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(top)}px`;
  }
}

// ==========================================================================
// FEATURE #3: Hands-Free Commute Audio Loop Runner
// ==========================================================================
function advanceCommuteWord(step = 1) {
  const { queue } = getDueVocabQueue();
  const list = queue.length ? queue : getAllVocabList();
  if (!list.length) return null;
  const idx = list.findIndex((w) => w.id === ui.commuteWordId);
  const nextIdx = idx === -1 ? 0 : (idx + step + list.length) % list.length;
  ui.commuteWordId = list[nextIdx].id;
  return list[nextIdx];
}

function runCommuteLoopStep() {
  if (!ui.commutePlaying || ui.route !== 'vocab' || ui.vocabMode !== 'commute') {
    stopCommuteAutoPlay();
    return;
  }
  const cw = getVocabById(ui.commuteWordId) || advanceCommuteWord(0);
  if (!cw) {
    stopCommuteAutoPlay();
    return;
  }

  ui.commuteStage = 'word';
  renderMain();

  speakText(cw.word, {
    accent: 'random',
    rate: Number(state.prefs.rate) || 1.0,
    onEnd: () => {
      if (!ui.commutePlaying) return;
      ui.commuteStage = 'pause';
      renderMain();

      commuteTimerHandle = setTimeout(() => {
        if (!ui.commutePlaying) return;
        ui.commuteStage = 'meaning';
        renderMain();

        speakChineseText(cw.meaning, {
          onEnd: () => {
            if (!ui.commutePlaying) return;
            const finishWordAndNext = () => {
              if (!ui.commutePlaying) return;
              ui.commuteCount += 1;
              advanceCommuteWord(1);
              commuteTimerHandle = setTimeout(runCommuteLoopStep, 480);
            };

            if (ui.commuteIncludeExample && cw.example) {
              ui.commuteStage = 'example';
              renderMain();
              speakText(cw.example, {
                accent: 'random',
                rate: Number(state.prefs.rate) || 1.0,
                onEnd: finishWordAndNext
              });
            } else {
              finishWordAndNext();
            }
          }
        });
      }, Math.round((Number(ui.commutePauseSec) || 2) * 1000));
    }
  });
}

// ==========================================================================
// FEATURE #4: 24-Unit TOEIC High-Frequency Grammar & Exam Trap Guide
// ==========================================================================
function buildGrammarUnitDrillQueue(unit) {
  const filter = unit?.drillFilter || { part: 'part5', keyword: '' };
  const kw = (filter.keyword || '').toLowerCase();
  const candidates = [];
  for (const q of QUESTION_INDEX.values()) {
    if (filter.part && q.part !== filter.part) continue;
    if (kw) {
      const hay = `${q.category || ''} ${q.explanation || ''}`.toLowerCase();
      if (!hay.includes(kw)) continue;
    }
    candidates.push(q);
  }
  const pool = candidates.length >= 5
    ? candidates
    : Array.from(QUESTION_INDEX.values()).filter((q) => q.part === (filter.part || 'part5'));
  const unseen = shuffleArray(pool.filter((q) => !state.questionStats?.[q.id]));
  const seen = shuffleArray(pool.filter((q) => Boolean(state.questionStats?.[q.id])));
  return [...unseen, ...seen].slice(0, 5).map((q) => q.id);
}

function renderGrammarView() {
  // Inline 5-Question Topic Verification Drill (Open to both Free & PRO!)
  if (ui.grammarDrill.active && ui.grammarDrill.queue.length > 0) {
    const qId = ui.grammarDrill.queue[ui.grammarDrill.cursor];
    const q = QUESTION_INDEX.get(qId);
    const hasAnswered = ui.sessionAnswers[qId] !== undefined;

    return `
      <section>
        <div class="page-title-row">
          <div>
            <h1 class="page-heading">考點實戰驗收：${esc(ui.grammarDrill.title)}</h1>
            <p class="page-subheading">從 ${QUESTION_INDEX.size} 題庫隨機抽選對應考點題目 · 點擊英文單字可即時查字典。</p>
          </div>
          <button class="btn btn-secondary btn-sm" data-action="exit-grammar-drill">返回 24 單元文法館</button>
        </div>

        <div class="quiz-toolbar">
          <span class="tag tag-part">演練進度 ${ui.grammarDrill.cursor + 1} / ${ui.grammarDrill.queue.length}</span>
          <div>
            ${ui.grammarDrill.cursor < ui.grammarDrill.queue.length - 1 ? `
              <button class="btn btn-primary btn-sm" data-action="next-grammar-drill">下一題 →</button>
            ` : hasAnswered ? `
              <button class="btn btn-primary btn-sm" data-action="exit-grammar-drill">完成演練返回文法館 →</button>
            ` : ''}
          </div>
        </div>

        ${q.parentSet?.audioLines ? `
          <div class="audio-console" style="margin-bottom:0.9rem;">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:0.6rem; flex-wrap:wrap;">
              <strong>${esc(q.parentSet.title || '聽力題')}（隨機口音：${esc(ACCENT_LABELS[getItemAccent(q.id)])}）</strong>
              <button class="btn btn-primary btn-sm" data-action="toggle-play-retry-audio" data-qid="${q.id}">
                ${ui.isPlayingAudio ? `${svgIcon('stop', 12)} 停止播放` : `${svgIcon('play', 12)} 播放音檔`}
              </button>
            </div>
            ${q.parentSet.sceneSvg ? `<div class="scene-frame">${q.parentSet.sceneSvg}</div>` : ''}
          </div>
        ` : ''}
        ${q.parentSet?.passageHtml ? `<div class="passage-pane" style="margin-bottom:1rem;"><div class="doc-body">${wrapTapWordsInHtml(q.parentSet.passageHtml)}</div></div>` : ''}
        ${q.parentSet?.documents ? `<div class="passage-pane" style="margin-bottom:1rem;">${q.parentSet.documents.map((d) => `<div class="doc-body">${wrapTapWordsInHtml(d.contentHtml)}</div>`).join('<hr class="doc-divider"/>')}</div>` : ''}

        ${renderQuestionCardHtml(q, { showFeedback: true, blindOptions: Boolean(q.blindOptions) })}
      </section>
    `;
  }

  const kw = ui.grammarSearch.trim().toLowerCase();
  const filteredUnits = GRAMMAR_UNITS.filter((u) => {
    if (ui.grammarCat !== 'all' && u.cat !== ui.grammarCat) return false;
    if (!kw) return true;
    const hay = `${u.title} ${u.formula} ${u.summary} ${u.signals.join(' ')} ${u.goodExample} ${u.trapNote}`.toLowerCase();
    return hay.includes(kw);
  });

  return `
    <section aria-labelledby="grammar-heading">
      <div class="page-title-row">
        <div>
          <h1 id="grammar-heading" class="page-heading">多益常考文法秒殺公式 ＆ 聽讀陷阱館（共 ${GRAMMAR_UNITS.length} 單元）</h1>
          <p class="page-subheading">濃縮 Part 5–6 核心文法公式與 Part 1–7 破題錦囊，讀完任一單元皆可立即抽 5 題實戰驗收。</p>
        </div>
      </div>

      <div class="surface-card" style="padding:0.9rem 1.05rem; margin-bottom:1.1rem;">
        <div style="display:flex; gap:0.6rem; align-items:center; justify-content:space-between; flex-wrap:wrap; margin-bottom:0.65rem;">
          <input
            id="grammar-search-input"
            type="search"
            class="text-input"
            style="flex:1; min-width:240px; height:36px;"
            placeholder="搜尋文法關鍵字（如：Should、whose、look forward to、被動、假設、Part 2）…"
            value="${esc(ui.grammarSearch)}"
          />
          <span style="font-family:var(--font-mono); font-size:0.78rem; color:var(--text-muted);">顯示 ${filteredUnits.length} / ${GRAMMAR_UNITS.length} 單元</span>
        </div>
        <div class="preset-group" role="tablist" aria-label="文法分類篩選">
          ${GRAMMAR_CATEGORIES.map((c) => `
            <button type="button" class="preset-chip ${ui.grammarCat === c.id ? 'active' : ''}" data-action="set-grammar-cat" data-cat="${c.id}">
              ${esc(c.label)}
            </button>
          `).join('')}
        </div>
      </div>

      ${filteredUnits.length === 0 ? `
        <div class="surface-card">找不到符合「${esc(ui.grammarSearch)}」的文法單元，請嘗試其他關鍵字或切換回「全部考點」。</div>
      ` : `
        <div class="grammar-grid">
          ${filteredUnits.map((u) => `
            <article class="surface-card grammar-card">
              <div style="display:flex; flex-direction:column; gap:0.55rem;">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap;">
                  <span class="tag tag-gold">${esc(u.freq)}</span>
                  <span class="tag tag-theme">${esc(GRAMMAR_CATEGORIES.find((c) => c.id === u.cat)?.label || '')}</span>
                </div>
                <h2 style="margin:0; font-size:1.03rem; font-weight:800;">${esc(u.title)}</h2>
                <div class="formula-box">${esc(u.formula)}</div>
                <p style="margin:0; font-size:0.84rem; color:var(--text-secondary); line-height:1.55;">${esc(u.summary)}</p>
                <div class="collocation-list">
                  ${u.signals.map((sig) => `<span class="collocation-chip">${esc(sig)}</span>`).join('')}
                </div>
                <div class="example-block" style="margin:0.1rem 0;">
                  <p class="example-en">${wrapTapWordsInEscapedText(esc(u.goodExample))}</p>
                  <p class="example-zh">${esc(u.translation)}</p>
                </div>
                <div class="trap-box">${esc(u.trapNote)}</div>
              </div>

              <div style="display:flex; justify-content:flex-end; margin-top:0.25rem;">
                <button type="button" class="btn btn-primary btn-sm" data-action="start-grammar-drill" data-unit-id="${u.id}">
                  立即演練此考點（隨機 5 題）→
                </button>
              </div>
            </article>
          `).join('')}
        </div>
      `}
    </section>
  `;
}

// ==========================================================================
// FEATURE #1: Timed Mini Mock (30Q) / Half-Test Mock (60Q) & ETS Certificate (PRO)
// ==========================================================================
function buildMockExamPaper(mode = 'mini') {
  const pickUnseenSets = (rawSets, setCount) => {
    const unseen = shuffleArray(rawSets.filter((s) => !isBankItemAttempted(s)));
    const seen = shuffleArray(rawSets.filter((s) => isBankItemAttempted(s)));
    return [...unseen, ...seen].slice(0, setCount);
  };

  const p1Count = mode === 'half' ? 3 : 2;
  const p2Count = mode === 'half' ? 9 : 3;
  const p3Count = mode === 'half' ? 3 : 2;
  const p4Count = mode === 'half' ? 2 : 1;
  const p5Count = mode === 'half' ? 16 : 9;
  const p6Count = mode === 'half' ? 2 : 1;
  const p7Count = mode === 'half' ? 3 : 1;

  const chosenSets = [
    ...pickUnseenSets(RAW_LISTENING_BY_PART.part1, p1Count),
    ...pickUnseenSets(RAW_LISTENING_BY_PART.part2, p2Count),
    ...pickUnseenSets(RAW_LISTENING_BY_PART.part3, p3Count),
    ...pickUnseenSets(RAW_LISTENING_BY_PART.part4, p4Count)
  ];

  const questions = [];
  for (const s of chosenSets) {
    for (const q of s.questions) {
      questions.push(QUESTION_INDEX.get(q.id));
    }
  }

  const p5Unseen = shuffleArray(PART5_QUESTIONS.filter((q) => !state.questionStats?.[q.id]));
  const p5Seen = shuffleArray(PART5_QUESTIONS.filter((q) => Boolean(state.questionStats?.[q.id])));
  for (const q of [...p5Unseen, ...p5Seen].slice(0, p5Count)) {
    questions.push(QUESTION_INDEX.get(q.id));
  }

  for (const s of pickUnseenSets(PART6_PASSAGES, p6Count)) {
    for (const q of s.questions) questions.push(QUESTION_INDEX.get(q.id));
  }
  for (const s of pickUnseenSets(PART7_PASSAGES, p7Count)) {
    for (const q of s.questions) questions.push(QUESTION_INDEX.get(q.id));
  }

  return questions.filter(Boolean);
}

function startMockExamSession(mode = 'mini') {
  stopAllAudioAndRecorders();
  stopMockTimer();
  const totalSec = mode === 'half' ? 45 * 60 : 15 * 60;
  const questions = buildMockExamPaper(mode);

  ui.mock = {
    stage: 'running',
    mode,
    questions,
    cursor: 0,
    answers: {},
    flagged: {},
    elapsed: {},
    remainingSec: totalSec,
    totalSec,
    reviewFilter: 'wrong',
    report: null
  };
  resetQuestionStopwatch();

  mockTimerHandle = setInterval(() => {
    if (ui.mock.stage !== 'running') {
      stopMockTimer();
      return;
    }
    ui.mock.remainingSec = Math.max(0, ui.mock.remainingSec - 1);
    const el = document.getElementById('mock-countdown-readout');
    if (el) {
      el.textContent = formatSeconds(ui.mock.remainingSec);
      el.parentElement?.classList.toggle('pace-slow', ui.mock.remainingSec <= 120);
    }
    if (ui.mock.remainingSec <= 0) {
      finalizeMockExam(true);
    }
  }, 1000);

  renderMain();
  window.scrollTo({ top: 0 });
}

function finalizeMockExam(autoTimedOut = false) {
  stopAllAudioAndRecorders();
  stopMockTimer();
  const M = ui.mock;
  const qs = M.questions;
  const usedSec = Math.max(1, M.totalSec - M.remainingSec);
  const fallbackAvg = Math.max(1, Math.round(usedSec / Math.max(1, qs.length)));

  let lcTotal = 0, lcCorrect = 0, rcTotal = 0, rcCorrect = 0;
  const partStats = {};

  for (const q of qs) {
    const picked = M.answers[q.id];
    const isCorrect = picked !== undefined && picked === q.answer;
    const isLc = q.id.startsWith('l-');
    if (isLc) {
      lcTotal += 1;
      if (isCorrect) lcCorrect += 1;
    } else {
      rcTotal += 1;
      if (isCorrect) rcCorrect += 1;
    }

    if (!partStats[q.part]) partStats[q.part] = { total: 0, correct: 0 };
    partStats[q.part].total += 1;
    if (isCorrect) partStats[q.part].correct += 1;

    if (picked !== undefined) {
      recordQuestionAttempt(state, q.id, picked, isCorrect, M.elapsed[q.id] || fallbackAvg, {
        isRetry: false,
        targetSec: getTargetSecondsForQuestion(q)
      });
    }
  }

  const lcRatio = lcTotal > 0 ? lcCorrect / lcTotal : 0;
  const rcRatio = rcTotal > 0 ? rcCorrect / rcTotal : 0;
  const scaledLc = lcCorrect === 0 && Object.keys(M.answers).length === 0
    ? 5
    : Math.max(5, Math.min(495, Math.round((75 + lcRatio * 420) / 5) * 5));
  const scaledRc = rcCorrect === 0 && Object.keys(M.answers).length === 0
    ? 5
    : Math.max(5, Math.min(495, Math.round((65 + rcRatio * 430) / 5) * 5));
  const totalScore = scaledLc + scaledRc;

  let certTier = '基礎實力證書';
  if (totalScore >= 860) certTier = 'GOLD 金色證書等級 (860–990)';
  else if (totalScore >= 730) certTier = 'BLUE 藍色證書等級 (730–855)';
  else if (totalScore >= 470) certTier = 'GREEN 綠色證書等級 (470–725)';

  M.report = {
    totalScore,
    scaledLc,
    scaledRc,
    lcCorrect,
    lcTotal,
    rcCorrect,
    rcTotal,
    usedSec,
    certTier,
    partStats,
    completedDate: getTodayKey()
  };
  M.stage = 'report';
  updateNavBadges();
  renderMain();
  window.scrollTo({ top: 0 });
  showToast(autoTimedOut ? '考試時間到，已自動交卷產出成績單' : `交卷完成：模考預估總分 ${totalScore} 分`);
  scheduleBackgroundSync();
}

function renderMockExamView() {
  if (!isProUnlocked(state)) {
    return `
      <section aria-labelledby="mock-pro-heading">
        <div class="surface-card pro-gate-card">
          <span class="tag tag-gold">PRO 專屬全真模考中心</span>
          <h1 id="mock-pro-heading" class="page-heading" style="margin:0;">全真計時迷你模考 ＆ 半回實戰模考</h1>
          <p class="page-subheading" style="max-width:560px; margin:0;">
            依真實多益 P1–P7 題型比例從 ${QUESTION_INDEX.size} 題庫隨機不重複抽題，配備考場倒數計時器、題號跳題答題卡與待檢查標記，交卷立即產出仿 ETS 官方雙項預估成績單與逐題詳解。
          </p>
          <div class="pro-feature-grid" style="width:100%; text-align:left; margin:0.4rem 0;">
            <div class="pro-feature-item">
              <strong>15 分鐘・30 題迷你模考</strong>
              <span>聽力 14 題 ＋ 閱讀 16 題，快速檢測各題型綜合實戰手感。</span>
            </div>
            <div class="pro-feature-item">
              <strong>45 分鐘・60 題半回實戰模考</strong>
              <span>聽力 27 題 ＋ 閱讀 33 題，完整演練時間分配與長篇閱讀耐力。</span>
            </div>
          </div>
          <button type="button" class="btn btn-primary" data-action="open-pro-modal" data-feature="全真計時模擬考中心">
            ${svgIcon('lock', 14)} 輸入序號啟用 PRO 模考中心
          </button>
        </div>
      </section>
    `;
  }

  const M = ui.mock;

  // STAGE 3: Official ETS-Style Score Certificate & Post-Exam Review
  if (M.stage === 'report' && M.report) {
    const R = M.report;
    const reviewQs = M.questions.filter((q) => {
      if (M.reviewFilter === 'all') return true;
      return M.answers[q.id] !== q.answer;
    });

    return `
      <section aria-labelledby="ets-cert-title">
        <div class="ets-cert-card">
          <div class="ets-cert-header">
            <div>
              <div style="font-family:var(--font-mono); font-size:0.74rem; letter-spacing:0.12em; opacity:0.8;">OFFICIAL-STYLE DIAGNOSTIC SCORE REPORT</div>
              <h1 id="ets-cert-title" style="margin:0.2rem 0 0; font-size:1.35rem; font-weight:800;">
                TOEIC Stride 模擬測驗成績單（${M.mode === 'half' ? '60 題半回實戰卷' : '30 題迷你模考卷'}）
              </h1>
            </div>
            <div style="text-align:right;">
              <span class="tag tag-gold" style="font-size:0.8rem;">${esc(R.certTier)}</span>
              <div style="font-size:0.76rem; opacity:0.82; margin-top:0.25rem;">測驗日期：${esc(R.completedDate)} · 總耗時 ${formatSeconds(R.usedSec)}</div>
            </div>
          </div>

          <div class="ets-cert-scores">
            <div class="ets-score-box">
              <div style="font-size:0.75rem; font-weight:700; color:var(--text-muted);">LISTENING 聽力換算</div>
              <div style="font-family:var(--font-mono); font-size:2rem; font-weight:800; color:var(--brand-navy);">${R.scaledLc}</div>
              <div style="font-size:0.78rem; color:var(--text-secondary);">答對 ${R.lcCorrect} / ${R.lcTotal} 題（滿分 495）</div>
            </div>
            <div class="ets-score-box">
              <div style="font-size:0.75rem; font-weight:700; color:var(--text-muted);">READING 閱讀換算</div>
              <div style="font-family:var(--font-mono); font-size:2rem; font-weight:800; color:var(--brand-navy);">${R.scaledRc}</div>
              <div style="font-size:0.78rem; color:var(--text-secondary);">答對 ${R.rcCorrect} / ${R.rcTotal} 題（滿分 495）</div>
            </div>
            <div class="ets-score-box is-total">
              <div style="font-size:0.75rem; font-weight:800; color:var(--gold-text);">TOTAL SCORE 預估總分</div>
              <div style="font-family:var(--font-mono); font-size:2.25rem; font-weight:800; color:var(--gold-text);">${R.totalScore}</div>
              <div style="font-size:0.78rem; color:var(--text-secondary);">總答對 ${R.lcCorrect + R.rcCorrect} / ${M.questions.length} 題（滿分 990）</div>
            </div>
          </div>

          <div style="padding:1.1rem 1.5rem;">
            <strong style="font-size:0.86rem; display:block; margin-bottom:0.55rem;">各大題答對率剖析（Part 1 – Part 7）</strong>
            <div class="dim-bar-list">
              ${['part1', 'part2', 'part3', 'part4', 'part5', 'part6', 'part7'].map((pt) => {
                const st = R.partStats[pt] || { correct: 0, total: 0 };
                const pct = st.total > 0 ? Math.round((st.correct / st.total) * 100) : 0;
                return `
                  <div class="dim-bar-row">
                    <span style="font-weight:700; color:var(--text-secondary);">${pt.toUpperCase()}</span>
                    <div class="dim-bar-track"><div class="dim-bar-fill" style="width:${pct}%;"></div></div>
                    <span style="font-family:var(--font-mono); font-size:0.78rem;">${st.correct}/${st.total} (${pct}%)</span>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; gap:0.6rem; flex-wrap:wrap; margin-bottom:1rem;">
          <div class="preset-group">
            <button type="button" class="preset-chip ${M.reviewFilter === 'wrong' ? 'active' : ''}" data-action="set-mock-review-filter" data-filter="wrong">
              只看答錯與未答 (${M.questions.filter((q) => M.answers[q.id] !== q.answer).length})
            </button>
            <button type="button" class="preset-chip ${M.reviewFilter === 'all' ? 'active' : ''}" data-action="set-mock-review-filter" data-filter="all">
              檢視全部題目詳解 (${M.questions.length})
            </button>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-action="back-to-mock-lobby">返回模考大廳再測一回</button>
        </div>

        <div class="question-stack">
          ${reviewQs.length === 0 ? `
            <div class="surface-card">恭喜全數答對！可切換至「檢視全部題目詳解」複習各題考點。</div>
          ` : reviewQs.map((q) => {
            const origIdx = M.questions.indexOf(q) + 1;
            const picked = M.answers[q.id];
            const ok = picked === q.answer;
            return `
              <article class="surface-card">
                <div class="q-header">
                  <div style="display:flex; gap:0.4rem; align-items:center; flex-wrap:wrap;">
                    <span class="tag tag-part">第 ${origIdx} 題 · ${esc(q.part.toUpperCase())}</span>
                    <span class="tag" style="background:${ok ? 'var(--success-soft)' : 'var(--danger-soft)'}; color:${ok ? 'var(--success)' : 'var(--danger)'};">
                      ${ok ? '答對' : (picked === undefined ? '未作答' : `誤選 ${['(A)','(B)','(C)','(D)'][picked]}`)}
                    </span>
                  </div>
                </div>
                <p class="q-stem">${wrapTapWordsInEscapedText(esc(q.spokenPrompt || q.stem))}</p>
                <p style="font-size:0.86rem; color:var(--success); font-weight:700; margin:0.3rem 0;">正確答案：${esc(q.options[q.answer])}</p>
                <div class="explanation-panel" style="margin-top:0.55rem;">
                  ${q.translation ? `<p><strong>中譯：</strong>${esc(q.translation)}</p>` : ''}
                  <p><strong>解析：</strong>${esc(q.explanation)}</p>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }

  // STAGE 2: Active Timed Mock Exam Runner + Answer Sheet
  if (M.stage === 'running' && M.questions.length > 0) {
    const q = M.questions[M.cursor];
    const picked = M.answers[q.id];
    const isFlagged = Boolean(M.flagged[q.id]);
    const isListening = q.id.startsWith('l-');
    const blind = q.id.startsWith('l-p1') || q.id.startsWith('l-p2');
    const set = q.parentSet;
    const answeredCount = Object.keys(M.answers).length;

    return `
      <section>
        <div class="quiz-toolbar" style="margin-bottom:0.85rem;">
          <div style="display:flex; gap:0.5rem; align-items:center; flex-wrap:wrap;">
            <span class="tag tag-gold">${M.mode === 'half' ? '60 題半回模考' : '30 題迷你模考'}</span>
            <span class="pace-badge ${M.remainingSec <= 120 ? 'pace-slow' : 'pace-normal'}">
              ${svgIcon('clock', 13)} 剩餘時間 <strong id="mock-countdown-readout">${formatSeconds(M.remainingSec)}</strong>
            </span>
            <span style="font-size:0.82rem; color:var(--text-secondary);">已答 ${answeredCount} / ${M.questions.length} 題</span>
          </div>
          <div style="display:flex; gap:0.45rem; align-items:center; flex-wrap:wrap;">
            <button type="button" class="btn btn-ghost btn-sm" style="color:var(--danger);" data-action="abort-mock-exam">放棄離開</button>
            <button type="button" id="btn-submit-mock" class="btn btn-primary btn-sm" data-action="submit-mock-exam">
              交卷產出成績單
            </button>
          </div>
        </div>

        <div class="surface-card" style="padding:0.8rem 1rem; margin-bottom:1rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.78rem; color:var(--text-secondary);">
            <strong>題號答題卡（點擊題號可自由跳題作答）</strong>
            <span>藍底＝已作答 · 金框＝待檢查</span>
          </div>
          <div class="answer-sheet-grid">
            ${M.questions.map((item, idx) => {
              const cls = [
                'sheet-num-btn',
                M.answers[item.id] !== undefined ? 'is-answered' : '',
                M.flagged[item.id] ? 'is-flagged' : '',
                idx === M.cursor ? 'is-current' : ''
              ].filter(Boolean).join(' ');
              return `<button type="button" class="${cls}" data-action="jump-mock-q" data-idx="${idx}">${idx + 1}</button>`;
            }).join('')}
          </div>
        </div>

        ${isListening && set?.audioLines ? `
          <div class="audio-console" style="margin-bottom:0.9rem;">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:0.6rem; flex-wrap:wrap;">
              <strong>聽力試題音檔（隨機口音：${esc(ACCENT_LABELS[getItemAccent(q.id)])}）</strong>
              <button type="button" class="btn btn-primary btn-sm" data-action="toggle-play-retry-audio" data-qid="${q.id}">
                ${ui.isPlayingAudio ? `${svgIcon('stop', 12)} 停止播放` : `${svgIcon('play', 12)} 播放本題音檔`}
              </button>
            </div>
            ${set.sceneSvg ? `<div class="scene-frame">${set.sceneSvg}</div>` : ''}
          </div>
        ` : ''}

        ${set?.passageHtml ? `<div class="passage-pane" style="margin-bottom:0.9rem;"><div class="doc-body">${wrapTapWordsInHtml(set.passageHtml)}</div></div>` : ''}
        ${set?.documents ? `<div class="passage-pane" style="margin-bottom:0.9rem;">${set.documents.map((d) => `<div class="doc-body">${wrapTapWordsInHtml(d.contentHtml)}</div>`).join('<hr class="doc-divider"/>')}</div>` : ''}

        <article class="question-card">
          <div class="q-header">
            <div style="display:flex; gap:0.4rem; align-items:center; flex-wrap:wrap;">
              <span class="tag tag-part">第 ${M.cursor + 1} / ${M.questions.length} 題 · ${esc(q.part.toUpperCase())}</span>
              <span class="tag tag-theme">正式模考交卷後統一公布詳解</span>
            </div>
            <button type="button" class="preset-chip ${isFlagged ? 'active' : ''}" data-action="toggle-mock-flag" data-qid="${q.id}">
              ${isFlagged ? '已標記待檢查' : '標記待檢查'}
            </button>
          </div>

          <p class="q-stem">${wrapTapWordsInEscapedText(esc(q.stem))}</p>

          <div class="options-list">
            ${q.options.map((opt, idx) => {
              const letter = ['(A)', '(B)', '(C)', '(D)'][idx] || '';
              const label = blind ? `${letter} 聽取音檔選擇最佳答案` : opt;
              return `
                <button type="button" class="option-btn ${picked === idx ? 'selected' : ''}" data-action="answer-mock-q" data-qid="${q.id}" data-idx="${idx}">
                  <span>${esc(label)}</span>
                  ${picked === idx ? '<span>已選</span>' : ''}
                </button>
              `;
            }).join('')}
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:1rem;">
            <button type="button" class="btn btn-secondary btn-sm" data-action="jump-mock-q" data-idx="${Math.max(0, M.cursor - 1)}" ${M.cursor === 0 ? 'disabled' : ''}>← 上一題</button>
            ${M.cursor < M.questions.length - 1
              ? `<button type="button" class="btn btn-primary btn-sm" data-action="jump-mock-q" data-idx="${M.cursor + 1}">下一題 →</button>`
              : `<button type="button" class="btn btn-primary btn-sm" data-action="submit-mock-exam">完成最後一題 · 立即交卷 →</button>`}
          </div>
        </article>
      </section>
    `;
  }

  // STAGE 1: Mock Exam Lobby
  return `
    <section aria-labelledby="mock-lobby-heading">
      <div class="page-title-row">
        <div>
          <h1 id="mock-lobby-heading" class="page-heading">PRO 全真計時模擬考中心</h1>
          <p class="page-subheading">模擬真實多益考場時間壓力與題型配置，不重複抽取聽讀混合考卷，交卷即領取雙項換算成績單。</p>
        </div>
      </div>

      <div class="mock-mode-grid">
        <article class="surface-card" style="display:flex; flex-direction:column; justify-content:space-between; gap:0.9rem;">
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.4rem;">
              <span class="tag tag-part">平日快速實測</span>
              <span style="font-family:var(--font-mono); font-size:0.82rem; font-weight:700; color:var(--brand-navy);">限時 15 分鐘 · 30 題</span>
            </div>
            <h2 style="margin:0 0 0.35rem; font-size:1.15rem;">15 分鐘・迷你全真模考（Mini Mock）</h2>
            <p style="margin:0 0 0.65rem; font-size:0.85rem; color:var(--text-secondary);">
              濃縮聽力 14 題（P1–P4）＋ 閱讀 16 題（P5–P7），適合通勤或午休快速驗收近期綜合實力與配速穩定度。
            </p>
            <div class="collocation-list">
              <span class="collocation-chip">聽力 14 題（隨機四國口音）</span>
              <span class="collocation-chip">閱讀 16 題（單句＋長篇）</span>
              <span class="collocation-chip">附答題卡跳題＆仿官方成績單</span>
            </div>
          </div>
          <button type="button" id="btn-start-mini-mock" class="btn btn-primary" data-action="start-mock-exam" data-mode="mini">
            開始 15 分鐘迷你模考（30 題）→
          </button>
        </article>

        <article class="surface-card" style="display:flex; flex-direction:column; justify-content:space-between; gap:0.9rem; border-color:hsla(38, 82%, 44%, 0.45);">
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.4rem;">
              <span class="tag tag-gold">考前耐力首選</span>
              <span style="font-family:var(--font-mono); font-size:0.82rem; font-weight:700; color:var(--gold-text);">限時 45 分鐘 · 60 題</span>
            </div>
            <h2 style="margin:0 0 0.35rem; font-size:1.15rem;">45 分鐘・半回實戰模考（Half-Test）</h2>
            <p style="margin:0 0 0.65rem; font-size:0.85rem; color:var(--text-secondary);">
              完整涵蓋聽力 27 題 ＋ 閱讀 33 題（含多組雙階段對話、獨白與長篇閱讀），高擬真訓練考場專注力與時間分配。
            </p>
            <div class="collocation-list">
              <span class="collocation-chip">聽力 27 題（完整題組）</span>
              <span class="collocation-chip">閱讀 33 題（完整篇章）</span>
              <span class="collocation-chip">產出 P1–P7 七大題剖析報告</span>
            </div>
          </div>
          <button type="button" id="btn-start-half-mock" class="btn btn-primary" data-action="start-mock-exam" data-mode="half">
            開始 45 分鐘半回實戰模考（60 題）→
          </button>
        </article>
      </div>
    </section>
  `;
}

// ==========================================================================
// Main Render & Dynamic Input Wiring
// ==========================================================================
function renderMain() {
  const root = document.getElementById('app-main');
  if (!root) return;

  updateCheckInHeaderBadge();

  if (ui.placementOpen || (ui.route === 'home' && needsPlacementTest(state))) root.innerHTML = renderPlacementView();
  else if (ui.route === 'home') root.innerHTML = renderHomeView();
  else if (ui.route === 'vocab') root.innerHTML = renderVocabView();
  else if (ui.route === 'grammar') root.innerHTML = renderGrammarView();
  else if (ui.route === 'listening') root.innerHTML = renderListeningView();
  else if (ui.route === 'reading') root.innerHTML = renderReadingView();
  else if (ui.route === 'mock') root.innerHTML = renderMockExamView();
  else if (ui.route === 'analytics') root.innerHTML = renderAnalyticsView();
  else if (ui.route === 'notebook') root.innerHTML = renderNotebookView();

  // Wire inline daily step target inputs on Home View
  document.querySelectorAll('[data-step-target-input]').forEach((inputEl) => {
    inputEl.addEventListener('change', (e) => {
      const stepKey = e.target.dataset.stepTargetInput;
      updateDailyTarget(state, stepKey, e.target.value);
      renderMain();
      scheduleBackgroundSync();
    });
    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        e.target.blur();
      }
    });
  });

  // Wire Audio Spell Input
  const spellInput = document.getElementById('audio-spell-input');
  if (spellInput && !spellInput.disabled) {
    spellInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submitAudioSpellCheck(spellInput.value);
      }
    });
  }

  // Wire Grammar Guide Search
  const grammarSearchEl = document.getElementById('grammar-search-input');
  if (grammarSearchEl) {
    grammarSearchEl.addEventListener('input', (e) => {
      ui.grammarSearch = e.target.value;
      const pos = e.target.selectionStart || ui.grammarSearch.length;
      renderMain();
      const restored = document.getElementById('grammar-search-input');
      if (restored) {
        restored.focus();
        restored.setSelectionRange(pos, pos);
      }
    });
  }

  // Wire Vocab Glossary Search
  const searchInput = document.getElementById('vocab-search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      ui.vocabSearch = e.target.value;
      renderMain();
      const restored = document.getElementById('vocab-search-input');
      if (restored) {
        restored.focus();
        restored.setSelectionRange(restored.value.length, restored.value.length);
      }
    });
  }
}

// ==========================================================================
// Delegated Click Actions
// ==========================================================================
function launchQuestionDrillQueue(ids, title = 'AI 弱點補強特訓') {
  if (!ids || !ids.length) {
    showToast('目前尚無可特訓題目');
    return;
  }
  ui.aiDrillQueue = ids;
  ui.aiDrillCursor = 0;
  ui.aiDrillTitle = title;
  ui.aiDrillActive = true;
  for (const id of ids) {
    delete ui.sessionAnswers[id];
    delete ui.sessionElapsed[id];
  }
  navigate('analytics');
}

async function handleActionClick(btn) {
  const action = btn.dataset.action;
  if (!action) return;

  // Bespoke Custom Dropdown Menu Actions
  if (action === 'toggle-cmenu') {
    const menuId = btn.dataset.menuId;
    if (menuId === 'cw-pos' || menuId === 'cw-theme') {
      syncCustomWordDraft();
      ui.openMenuId = ui.openMenuId === menuId ? null : menuId;
      renderCustomWordModalContent();
      return;
    }
    ui.openMenuId = ui.openMenuId === menuId ? null : menuId;
    renderMain();
    return;
  }

  if (action === 'select-cmenu') {
    const menuId = btn.dataset.menuId;
    const val = btn.dataset.value;
    ui.openMenuId = null;

    if (menuId === 'hero-target-score') {
      updateGoalPrefs(state, { targetScore: Number(val) });
      showToast(`已將目標分數更新為 ${state.prefs.targetScore} 分`);
      renderMain();
      scheduleBackgroundSync();
      return;
    }

    if (menuId === 'glossary-book') {
      state.prefs.activeWordbook = val;
      saveState(state);
      ui.currentCardId = null;
      ui.vocabQuiz = null;
      renderMain();
      scheduleBackgroundSync();
      return;
    }

    if (menuId === 'glossary-pos') {
      ui.vocabPosFilter = val;
      renderMain();
      return;
    }
    if (menuId === 'commute-pause') {
      ui.commutePauseSec = Number(val) || 2;
      renderMain();
      return;
    }

    if (menuId === 'listening-accent') {
      state.prefs.accent = val;
      saveState(state);
      renderMain();
      return;
    }

    if (menuId === 'listening-rate') {
      state.prefs.rate = Number(val);
      saveState(state);
      renderMain();
      return;
    }

    if (menuId === 'cw-pos') {
      syncCustomWordDraft();
      ui.cwPos = val;
      renderCustomWordModalContent();
      return;
    }

    if (menuId === 'cw-theme') {
      syncCustomWordDraft();
      ui.cwTheme = val;
      renderCustomWordModalContent();
      return;
    }
    return;
  }

  // Close any open custom menu when clicking other actions
  if (ui.openMenuId) {
    ui.openMenuId = null;
  }

  // Bespoke Data Clear & Reset Modal Actions
  // PRO Serial Key Modal Actions
  if (action === 'open-pro-modal') {
    openProModal(btn.dataset.feature || '');
    return;
  }

  if (action === 'close-pro-modal') {
    const m = document.getElementById('pro-modal');
    if (m) m.hidden = true;
    return;
  }

  if (action === 'submit-pro-serial') {
    submitProSerialInput();
    return;
  }

  if (action === 'jump-pro-feature') {
    const target = btn.dataset.target;
    const labels = {
      'mock-exam': '全真計時迷你／半回模擬考',
      'vocab-commute': '通勤免動手自動連播隨身聽',
      'analytics': 'AI 七大能力雷達與成長曲線',
      'ai-drill': 'AI 弱點補強特訓',
      'vocab-speed': '單字 10 秒限時快刷',
      'vocab-audio': '多口音聽音辨字測驗',
      'listening-studio': 'PRO 單句精聽與口說跟讀工作台',
      'exam-overpace': '超時拖慢題與計時模考'
    };
    if (!requirePro(labels[target] || 'PRO 進階功能')) return;
    const m = document.getElementById('pro-modal');
    if (m) m.hidden = true;

    if (target === 'mock-exam') {
      navigate('mock');
    } else if (target === 'vocab-commute') {
      ui.vocabMode = 'commute';
      navigate('vocab');
    } else if (target === 'analytics') {
      ui.aiDrillActive = false;
      navigate('analytics');
    } else if (target === 'ai-drill') {
      const diag = computeFullDiagnostics(state, { vocabList: getAllVocabList(), questionIndex: QUESTION_INDEX });
      launchQuestionDrillQueue(diag.recommendedDrillIds, 'AI 弱點補強特訓（精選 5 題）');
    } else if (target === 'vocab-speed') {
      ui.vocabMode = 'speed';
      ui.vocabQuiz = null;
      navigate('vocab');
    } else if (target === 'vocab-audio') {
      ui.vocabMode = 'audio';
      ui.vocabQuiz = null;
      navigate('vocab');
    } else if (target === 'listening-studio') {
      ui.showTranscript = true;
      navigate('listening');
    } else if (target === 'exam-overpace') {
      ui.notebookTab = 'overpace';
      ui.retryMode = false;
      navigate('notebook');
    }
    return;
  }

  if (action === 'reshuffle-part-deck') {
    stopAllAudioAndRecorders();
    if (ui.route === 'listening') {
      getFilteredListeningSets(true);
      ui.listeningIndex = 0;
      ui.showTranscript = null;
    } else if (ui.route === 'reading') {
      getFilteredReadingItems(true);
      ui.readingIndex = 0;
      ui.examSubmitted = false;
    }
    resetQuestionStopwatch();
    renderMain();
    showToast('已從未練題池隨機抽換新題');
    return;
  }

  if (action === 'reroll-listening-accent') {
    stopAllAudioAndRecorders();
    const sets = getFilteredListeningSets();
    const set = sets[ui.listeningIndex];
    if (set) {
      const nextAcc = getItemAccent(set.id, true);
      renderMain();
      showToast(`已隨機切換口音：${ACCENT_LABELS[nextAcc]}`);
    }
    return;
  }

  if (action === 'deactivate-pro-license') {
    deactivateProLicense(state);
    ui.examMode = false;
    ui.aiDrillActive = false;
    ui.transcriptMask = 'none';
    stopCommuteAutoPlay();
    stopMockTimer();
    ui.mock.stage = 'lobby';
    if (ui.vocabMode === 'speed' || ui.vocabMode === 'audio' || ui.vocabMode === 'commute') ui.vocabMode = 'books';
    if (ui.notebookTab === 'overpace') ui.notebookTab = 'mistakes';
    const m = document.getElementById('pro-modal');
    if (m) m.hidden = true;
    updateProHeaderBadge();
    renderMain();
    showToast('已取消此裝置 PRO 授權');
    return;
  }

  // Tap-to-Lookup Dictionary Popover Actions
  if (action === 'close-dict-popover') {
    closeDictPopover();
    return;
  }
  if (action === 'speak-raw-word') {
    speakText(btn.dataset.word || '', { accent: 'random', rate: Number(state.prefs.rate) || 1.0 });
    return;
  }
  if (action === 'dict-toggle-save') {
    const nowSaved = toggleBookmark(state, 'word', btn.dataset.id);
    showToast(nowSaved ? '已加入重點收藏單字' : '已取消收藏');
    closeDictPopover();
    renderMain();
    scheduleBackgroundSync();
    return;
  }
  if (action === 'dict-queue-srs') {
    const wId = btn.dataset.id;
    state.srs[wId] = {
      ...(state.srs[wId] || { reps: 0, interval: 0, ease: 2.5, lastRating: 1, reviews: 0 }),
      dueAt: Date.now() - 1000,
      updatedAt: Date.now()
    };
    saveState(state);
    closeDictPopover();
    showToast('已排入今日 SRS 記憶卡優先複習');
    scheduleBackgroundSync();
    return;
  }
  if (action === 'dict-quick-add') {
    const wText = btn.dataset.word || '';
    const mInput = document.getElementById('dict-quick-meaning-input');
    const meaning = mInput ? mInput.value.trim() : '';
    if (!meaning) {
      showToast('請先輸入中文解釋');
      mInput?.focus();
      return;
    }
    const created = addCustomWord(state, { word: wText, meaning, pos: 'n.', level: 'gold', theme: 'office' });
    if (created) {
      state.srs[created.id] = { reps: 0, interval: 0, ease: 2.5, dueAt: Date.now() - 1000, lastRating: 1, reviews: 0, updatedAt: Date.now() };
      saveState(state);
      closeDictPopover();
      showToast(`已新增「${created.word}」至生字庫並排入 SRS 複習`);
      renderMain();
      scheduleBackgroundSync();
    }
    return;
  }

  // Commute Hands-Free Auto-Play Actions (PRO)
  if (action === 'toggle-commute-play') {
    if (!requirePro('通勤免動手自動連播隨身聽')) return;
    if (ui.commutePlaying) {
      stopCommuteAutoPlay();
      stopSpeech();
      renderMain();
    } else {
      ui.commutePlaying = true;
      runCommuteLoopStep();
    }
    return;
  }
  if (action === 'toggle-commute-example') {
    ui.commuteIncludeExample = !ui.commuteIncludeExample;
    renderMain();
    return;
  }
  if (action === 'commute-prev' || action === 'commute-next') {
    const wasPlaying = ui.commutePlaying;
    stopCommuteAutoPlay();
    stopSpeech();
    advanceCommuteWord(action === 'commute-next' ? 1 : -1);
    if (wasPlaying) {
      ui.commutePlaying = true;
      runCommuteLoopStep();
    } else {
      renderMain();
    }
    return;
  }

  // Grammar Guide Actions
  if (action === 'set-grammar-cat') {
    ui.grammarCat = btn.dataset.cat || 'all';
    renderMain();
    return;
  }
  if (action === 'start-grammar-drill') {
    const unit = GRAMMAR_UNITS.find((u) => u.id === btn.dataset.unitId);
    if (!unit) return;
    const ids = buildGrammarUnitDrillQueue(unit);
    for (const id of ids) {
      delete ui.sessionAnswers[id];
      delete ui.sessionElapsed[id];
    }
    ui.grammarDrill = { active: true, title: unit.title, queue: ids, cursor: 0 };
    resetQuestionStopwatch();
    renderMain();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  if (action === 'next-grammar-drill') {
    stopAllAudioAndRecorders();
    ui.grammarDrill.cursor = Math.min(ui.grammarDrill.queue.length - 1, ui.grammarDrill.cursor + 1);
    resetQuestionStopwatch();
    renderMain();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  if (action === 'exit-grammar-drill') {
    stopAllAudioAndRecorders();
    ui.grammarDrill.active = false;
    renderMain();
    return;
  }

  // Timed Mock Exam Actions (PRO)
  if (action === 'start-mock-exam') {
    if (!requirePro('全真計時模擬考中心')) return;
    startMockExamSession(btn.dataset.mode || 'mini');
    return;
  }
  if (action === 'jump-mock-q') {
    stopAllAudioAndRecorders();
    const nextIdx = Number(btn.dataset.idx);
    if (Number.isFinite(nextIdx) && nextIdx >= 0 && nextIdx < ui.mock.questions.length) {
      ui.mock.cursor = nextIdx;
      resetQuestionStopwatch();
      renderMain();
    }
    return;
  }
  if (action === 'answer-mock-q') {
    const qId = btn.dataset.qid;
    ui.mock.answers[qId] = Number(btn.dataset.idx);
    ui.mock.elapsed[qId] = (ui.mock.elapsed[qId] || 0) + getQuestionElapsedSec();
    resetQuestionStopwatch();
    renderMain();
    return;
  }
  if (action === 'toggle-mock-flag') {
    const qId = btn.dataset.qid;
    ui.mock.flagged[qId] = !ui.mock.flagged[qId];
    renderMain();
    return;
  }
  if (action === 'submit-mock-exam') {
    finalizeMockExam(false);
    return;
  }
  if (action === 'abort-mock-exam' || action === 'back-to-mock-lobby') {
    stopAllAudioAndRecorders();
    stopMockTimer();
    ui.mock.stage = 'lobby';
    renderMain();
    return;
  }
  if (action === 'set-mock-review-filter') {
    ui.mock.reviewFilter = btn.dataset.filter || 'wrong';
    renderMain();
    return;
  }

  if (action === 'open-reset-modal') {
    openResetModal();
    return;
  }

  if (action === 'close-reset-modal') {
    ui.resetConfirming = false;
    const m = document.getElementById('reset-modal');
    if (m) m.hidden = true;
    return;
  }

  if (action === 'toggle-reset-scope') {
    const key = btn.dataset.scope;
    if (key && key in ui.resetScopes) {
      ui.resetScopes[key] = !ui.resetScopes[key];
      ui.resetConfirming = false;
      renderResetModalContent();
    }
    return;
  }

  if (action === 'preset-reset-scopes') {
    const preset = btn.dataset.preset;
    const dataKeys = ['todayProgress', 'vocabSrs', 'questionsAndMistakes', 'checkIns', 'customAndSaved', 'resetAllPrefs'];
    if (preset === 'all') {
      for (const k of dataKeys) ui.resetScopes[k] = true;
    } else if (preset === 'today') {
      for (const k of dataKeys) ui.resetScopes[k] = k === 'todayProgress';
    } else if (preset === 'none') {
      for (const k of dataKeys) ui.resetScopes[k] = false;
      ui.resetScopes.disconnectCloud = false;
    }
    ui.resetConfirming = false;
    renderResetModalContent();
    return;
  }

  if (action === 'export-before-reset') {
    exportStateAsJson(state);
    showToast('已下載目前進度的 JSON 備份檔');
    return;
  }

  if (action === 'request-reset-confirm') {
    ui.resetConfirming = true;
    renderResetModalContent();
    return;
  }

  if (action === 'request-full-wipe-confirm') {
    for (const k of ['todayProgress', 'vocabSrs', 'questionsAndMistakes', 'checkIns', 'customAndSaved', 'resetAllPrefs']) {
      ui.resetScopes[k] = true;
    }
    ui.resetConfirming = true;
    renderResetModalContent();
    return;
  }

  if (action === 'cancel-reset-confirm') {
    ui.resetConfirming = false;
    renderResetModalContent();
    return;
  }

  if (action === 'execute-confirmed-reset') {
    if (ui.resetBusy) return;
    ui.resetBusy = true;
    renderResetModalContent();

    clearTimeout(autoSyncTimeout);
    state = clearUserData(state, ui.resetScopes);
    resetRuntimeSessionState();

    const cloudConnected = Boolean(syncCfg.token && syncCfg.gistId);
    let cloudWarn = '';

    if (cloudConnected && ui.resetScopes.syncOverwrite) {
      try {
        await overwriteCloudGist(state, syncCfg);
        syncCfg = loadSyncConfig();
      } catch (err) {
        cloudWarn = `（本機已清除，雲端覆寫略過：${err.message}）`;
      }
    }

    if (ui.resetScopes.disconnectCloud) {
      clearSyncConfig();
      syncCfg = loadSyncConfig();
    }

    ui.resetBusy = false;
    ui.resetConfirming = false;
    const m = document.getElementById('reset-modal');
    if (m) m.hidden = true;

    ui.placementOpen = false;
    resetPlacementRun();
    applyThemeMode();
    updateProHeaderBadge();
    updateSyncStatusBadge();
    updateCheckInHeaderBadge();
    updateNavBadges();
    renderMain();
    showToast(`已成功清除所選學習資料${cloudWarn}`);
    return;
  }

  // Initial Placement Diagnostic Actions
  if (action === 'open-placement-intro') {
    stopAllAudioAndRecorders();
    resetPlacementRun();
    ui.placementOpen = true;
    ui.route = 'home';
    renderMain();
    window.scrollTo({ top: 0 });
    return;
  }
  if (action === 'start-placement') {
    resetPlacementRun();
    ui.placement.stage = 'quiz';
    resetQuestionStopwatch();
    renderMain();
    return;
  }
  if (action === 'skip-placement') {
    stopAllAudioAndRecorders();
    if (needsPlacementTest(state)) skipPlacementTest(state);
    ui.placementOpen = false;
    renderMain();
    scheduleBackgroundSync();
    return;
  }
  if (action === 'answer-placement') {
    ui.placement.answers[btn.dataset.qid] = Number(btn.dataset.idx);
    ui.placement.elapsed[btn.dataset.qid] = getQuestionElapsedSec();
    renderMain();
    return;
  }
  if (action === 'next-placement') {
    stopAllAudioAndRecorders();
    ui.placement.idx += 1;
    resetQuestionStopwatch();
    renderMain();
    window.scrollTo({ top: 0 });
    return;
  }
  if (action === 'submit-placement') {
    stopAllAudioAndRecorders();
    const qs = getPlacementQuestions();
    let correctCount = 0;
    for (const q of qs) {
      const picked = ui.placement.answers[q.id];
      if (picked === undefined) continue;
      const ok = picked === q.answer;
      if (ok) correctCount += 1;
      recordQuestionAttempt(state, q.id, picked, ok, ui.placement.elapsed[q.id] || 20, {
        isPlacement: true,
        targetSec: getTargetSecondsForQuestion(q)
      });
    }
    completePlacementTest(state, { correctCount, totalCount: qs.length });
    ui.placement.stage = 'result';
    ui.placement.summary = { correctCount, totalCount: qs.length };
    ui.placementOpen = true;
    updateNavBadges();
    renderMain();
    window.scrollTo({ top: 0 });
    scheduleBackgroundSync();
    return;
  }
  if (action === 'finish-placement') {
    ui.placementOpen = false;
    resetPlacementRun();
    ui.route = 'home';
    updateNavBadges();
    renderMain();
    return;
  }

  // Daily Check-in Modal Actions
  if (action === 'open-checkin-modal') {
    openCheckInModal();
    return;
  }

  if (action === 'close-checkin-modal') {
    const m = document.getElementById('checkin-modal');
    if (m) m.hidden = true;
    return;
  }

  if (action === 'set-checkin-mood') {
    const noteEl = document.getElementById('checkin-note-input');
    if (noteEl) ui.checkInNote = noteEl.value;
    ui.checkInMood = btn.dataset.mood || '專注高效';
    renderCheckInModalContent();
    return;
  }

  if (action === 'submit-daily-checkin') {
    const noteEl = document.getElementById('checkin-note-input');
    if (noteEl) ui.checkInNote = noteEl.value;
    const wasChecked = getCheckInSummary(state).checkedInToday;
    performDailyCheckIn(state, {
      dateKey: getTodayKey(),
      mood: stripEmoji(ui.checkInMood) || '專注高效',
      note: ui.checkInNote,
      isMakeup: false
    });
    const afterSum = getCheckInSummary(state);
    updateCheckInHeaderBadge();
    renderCheckInModalContent();
    renderMain();
    showToast(wasChecked ? '已更新今日打卡狀態與小記' : `今日打卡蓋章成功，目前連勝 ${afterSum.checkInStreak} 天`);
    scheduleBackgroundSync();
    return;
  }

  if (action === 'makeup-checkin') {
    const targetDate = btn.dataset.date;
    const sumBefore = getCheckInSummary(state);
    if (!targetDate || sumBefore.makeupCardsLeft <= 0) {
      showToast('目前沒有可用的補簽卡');
      return;
    }
    performDailyCheckIn(state, {
      dateKey: targetDate,
      mood: '補簽救回連勝',
      note: '使用補簽卡補打卡',
      isMakeup: true
    });
    const sumAfter = getCheckInSummary(state);
    updateCheckInHeaderBadge();
    renderCheckInModalContent();
    renderMain();
    showToast(`已成功補簽 ${targetDate}，目前連勝 ${sumAfter.checkInStreak} 天（剩餘補簽卡 ${sumAfter.makeupCardsLeft} 張）`);
    scheduleBackgroundSync();
    return;
  }

  if (action === 'copy-checkin-share') {
    const noteEl = document.getElementById('checkin-note-input');
    if (noteEl) ui.checkInNote = noteEl.value;
    const sum = getCheckInSummary(state);
    const todayProg = getTodayProgress(state);
    const est = estimateToeicScore(state);
    const shareLines = [
      `【TOEIC Stride 每日學習打卡戰報】 ${getTodayKey()}`,
      `連續打卡：第 ${Math.max(1, sum.checkInStreak)} 天（累積 ${Math.max(1, sum.totalCheckIns)} 天）`,
      `今日進度：單字複習 ${todayProg.wordsReviewed} 字 ｜ 聽讀刷題 ${todayProg.questionsAnswered} 題`,
      est.score ? `AI 預估落點：${est.score} 分（目標 ${state.prefs.targetScore || 860} 分）` : `目標分數：${state.prefs.targetScore || 860} 分`,
      `今日狀態：${stripEmoji(ui.checkInMood)}${ui.checkInNote ? ` — 「${ui.checkInNote}」` : ''}`
    ];
    try {
      await navigator.clipboard.writeText(shareLines.join('\n'));
      showToast('已複製今日打卡戰報，可直接貼上分享');
    } catch {
      showToast('戰報已準備完成（此瀏覽器限制自動剪貼簿存取）');
    }
    return;
  }

  if (action === 'cal-prev-month' || action === 'cal-next-month') {
    const noteEl = document.getElementById('checkin-note-input');
    if (noteEl) ui.checkInNote = noteEl.value;
    if (action === 'cal-prev-month') {
      ui.checkInCalMonth -= 1;
      if (ui.checkInCalMonth < 0) {
        ui.checkInCalMonth = 11;
        ui.checkInCalYear -= 1;
      }
    } else {
      ui.checkInCalMonth += 1;
      if (ui.checkInCalMonth > 11) {
        ui.checkInCalMonth = 0;
        ui.checkInCalYear += 1;
      }
    }
    renderCheckInModalContent();
    return;
  }

  // Vocabulary Bank & Custom Word Actions
  if (action === 'browse-wordbook') {
    state.prefs.activeWordbook = btn.dataset.book || 'all';
    saveState(state);
    ui.vocabFilter = 'all';
    ui.vocabPosFilter = 'all';
    ui.vocabSearch = '';
    ui.vocabMode = 'glossary';
    renderMain();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    scheduleBackgroundSync();
    return;
  }

  if (action === 'study-wordbook') {
    if (btn.dataset.targetMode === 'speed' && !requirePro('單字 10 秒限時快刷')) return;
    stopSpeedQuizTimer();
    stopSpeech();
    state.prefs.activeWordbook = btn.dataset.book || 'all';
    saveState(state);
    ui.currentCardId = null;
    ui.vocabQuiz = null;
    ui.cardFlipped = false;
    ui.vocabMode = btn.dataset.targetMode || 'srs';
    if (ui.vocabMode === 'speed' || ui.vocabMode === 'audio') {
      buildVocabQuizQuestion(null, ui.vocabMode === 'audio');
    }
    renderMain();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    scheduleBackgroundSync();
    return;
  }

  if (action === 'open-custom-word-modal') {
    if (!requirePro('新增與批次匯入自訂生字')) return;
    openCustomWordModal();
    return;
  }

  if (action === 'close-custom-word-modal') {
    ui.openMenuId = null;
    const m = document.getElementById('custom-word-modal');
    if (m) m.hidden = true;
    return;
  }

  if (action === 'set-custom-word-tab') {
    syncCustomWordDraft();
    ui.openMenuId = null;
    ui.customWordTab = btn.dataset.tab || 'single';
    renderCustomWordModalContent();
    return;
  }

  if (action === 'save-single-custom-word') {
    syncCustomWordDraft();
    const word = ui.cwWord;
    const pos = ui.cwPos || 'n.';
    const theme = ui.cwTheme || 'office';
    const meaning = ui.cwMeaning;
    const collocations = ui.cwCol;
    const example = ui.cwExample;

    if (!word.trim() || !meaning.trim()) {
      showToast('請至少填寫「英文單字」與「中文解釋」');
      return;
    }
    const created = addCustomWord(state, { word, pos, theme, meaning, collocations, example });
    if (created) {
      ui.openMenuId = null;
      const m = document.getElementById('custom-word-modal');
      if (m) m.hidden = true;
      ui.currentCardId = null;
      renderMain();
      showToast(`已新增「${created.word}」至專屬單字庫`);
      scheduleBackgroundSync();
    }
    return;
  }

  if (action === 'save-batch-custom-words') {
    const raw = document.getElementById('cw-batch-text')?.value || '';
    const count = batchImportCustomWords(state, raw);
    if (count <= 0) {
      showToast('未偵測到有效格式，請以「英文單字 - 中文解釋」每行一筆輸入');
      return;
    }
    ui.openMenuId = null;
    const m = document.getElementById('custom-word-modal');
    if (m) m.hidden = true;
    ui.currentCardId = null;
    renderMain();
    showToast(`成功批次匯入 ${count} 個自訂生字至單字庫`);
    scheduleBackgroundSync();
    return;
  }

  if (action === 'delete-custom-word') {
    const id = btn.dataset.id;
    if (deleteCustomWord(state, id)) {
      if (ui.currentCardId === id) ui.currentCardId = null;
      renderMain();
      showToast('已從自訂生字庫刪除');
      scheduleBackgroundSync();
    }
    return;
  }

  if (action === 'go-route') {
    if (btn.dataset.route === 'analytics') ui.aiDrillActive = false;
    navigate(btn.dataset.route);
    return;
  }

  if (action === 'go-routine-step') {
    goToRoutineStep(btn.dataset.step);
    return;
  }

  if (action === 'adjust-step-target') {
    const stepKey = btn.dataset.step;
    const delta = Number(btn.dataset.delta) || 0;
    const currentVal = Number(state.prefs.dailyTargets?.[stepKey] ?? DEFAULT_DAILY_TARGETS[stepKey] ?? 0);
    updateDailyTarget(state, stepKey, currentVal + delta);
    renderMain();
    scheduleBackgroundSync();
    return;
  }

  if (action === 'apply-routine-preset') {
    const presetId = btn.dataset.preset;
    const preset = ROUTINE_PRESETS[presetId];
    if (preset) {
      applyRoutinePreset(state, presetId);
      showToast(`已套用「${preset.label}」目標設定`);
      renderMain();
      scheduleBackgroundSync();
    }
    return;
  }

  if (action === 'open-vocab-mode') {
    if ((btn.dataset.mode === 'speed' || btn.dataset.mode === 'audio') && !requirePro(btn.dataset.mode === 'speed' ? '單字 10 秒限時快刷' : '多口音聽音辨字測驗')) return;
    ui.vocabMode = btn.dataset.mode;
    ui.vocabQuiz = null;
    navigate('vocab');
    return;
  }

  if (action === 'open-glossary') {
    ui.vocabMode = 'glossary';
    navigate('vocab');
    return;
  }

  if (action === 'open-overpace') {
    if (!requirePro('超時拖慢題專項特訓')) return;
    ui.notebookTab = 'overpace';
    ui.retryMode = false;
    navigate('notebook');
    return;
  }

  // AI Smart Drill & Dimension Practice
  if (action === 'start-ai-drill') {
    if (!requirePro('AI 弱點補強特訓')) return;
    const diag = computeFullDiagnostics(state, { vocabList: getAllVocabList(), questionIndex: QUESTION_INDEX });
    launchQuestionDrillQueue(diag.recommendedDrillIds, 'AI 弱點補強特訓（精選 5 題）');
    return;
  }

  if (action === 'start-overpace-drill') {
    if (!requirePro('超時拖慢題限時提速')) return;
    const ids = getOverPaceQuestionIds();
    launchQuestionDrillQueue(ids.slice(0, 8), '超時拖慢題限時提速特訓');
    return;
  }

  if (action === 'next-ai-drill') {
    stopAllAudioAndRecorders();
    ui.aiDrillCursor = Math.min(ui.aiDrillQueue.length - 1, ui.aiDrillCursor + 1);
    startTimer();
    renderMain();
    return;
  }

  if (action === 'exit-ai-drill') {
    stopAllAudioAndRecorders();
    stopTimer();
    ui.aiDrillActive = false;
    renderMain();
    return;
  }

  if (action === 'jump-dim-practice') {
    const targetRoute = btn.dataset.route;
    const part = btn.dataset.part;
    if (targetRoute === 'listening' && part) ui.listeningPart = part;
    if (targetRoute === 'reading' && part) ui.readingPart = part;
    if (targetRoute === 'vocab') ui.vocabMode = 'speed';
    navigate(targetRoute);
    return;
  }

  // Vocabulary Modes & Quiz Actions
  if (action === 'set-vocab-mode') {
    const mName = btn.dataset.mode;
    if ((mName === 'speed' || mName === 'audio' || mName === 'commute') &&
        !requirePro(mName === 'commute' ? '通勤免動手自動連播隨身聽' : (mName === 'speed' ? '單字 10 秒限時快刷' : '多口音聽音辨字測驗'))) {
      return;
    }
    stopCommuteAutoPlay();
    stopSpeedQuizTimer();
    stopSpeech();
    ui.vocabMode = btn.dataset.mode;
    if (ui.vocabMode === 'speed' || ui.vocabMode === 'audio') {
      buildVocabQuizQuestion(null, ui.vocabMode === 'audio');
    }
    renderMain();
    return;
  }

  if (action === 'load-more-glossary') {
    ui.glossaryLimit += 48;
    renderMain();
    return;
  }

  if (action === 'set-vocab-filter') {
    ui.vocabFilter = btn.dataset.filter;
    renderMain();
    return;
  }

  if (action === 'answer-vocab-quiz') {
    answerVocabQuizChoice(Number(btn.dataset.idx));
    return;
  }

  if (action === 'next-vocab-quiz') {
    const prevWordId = ui.vocabQuiz?.wordId || null;
    buildVocabQuizQuestion(prevWordId, ui.vocabMode === 'audio');
    renderMain();
    return;
  }

  if (action === 'toggle-audio-spell') {
    const enableSpell = btn.dataset.spell === '1';
    if (ui.vocabQuiz) {
      ui.vocabQuiz.spellMode = enableSpell;
    }
    renderMain();
    const input = document.getElementById('audio-spell-input');
    if (input) input.focus();
    return;
  }

  if (action === 'submit-audio-spell') {
    const input = document.getElementById('audio-spell-input');
    if (input) submitAudioSpellCheck(input.value);
    return;
  }

  if (action === 'flip-card') {
    ui.cardFlipped = true;
    const card = getVocabById(ui.currentCardId);
    if (card) {
      speakText(card.word, { accent: 'random', rate: state.prefs.rate });
    }
    renderMain();
    return;
  }

  if (action === 'rate-card') {
    const rating = Number(btn.dataset.rating);
    if (!ui.currentCardId) return;
    const beforeRoutine = computeDailyRoutine();
    const prevId = ui.currentCardId;
    reviewVocabCard(state, prevId, rating);
    const afterRoutine = computeDailyRoutine();
    const { queue } = getDueVocabQueue();
    const nextCandidate = queue.find((w) => w.id !== prevId) || queue[0];
    ui.currentCardId = nextCandidate ? nextCandidate.id : null;
    ui.cardFlipped = false;
    renderMain();
    notifyRoutineTransition(beforeRoutine, afterRoutine, 'vocab');
    scheduleBackgroundSync();
    return;
  }

  if (action === 'speak-word') {
    const v = getVocabById(btn.dataset.id);
    if (v) speakText(v.word, { accent: 'random', rate: state.prefs.rate });
    return;
  }

  if (action === 'speak-example') {
    const v = getVocabById(btn.dataset.id);
    if (v) speakText(v.example || v.word, { accent: 'random', rate: state.prefs.rate });
    return;
  }

  if (action === 'toggle-bookmark') {
    const type = btn.dataset.type;
    const id = btn.dataset.id;
    const active = toggleBookmark(state, type, id);
    showToast(active ? '已加入重點收藏夾' : '已從收藏夾移除');
    renderMain();
    scheduleBackgroundSync();
    return;
  }

  if (action === 'save-note') {
    const id = btn.dataset.id;
    const inputEl = document.getElementById(btn.dataset.input);
    if (inputEl) {
      saveNote(state, id, inputEl.value);
      showToast('個人學習筆記已儲存');
      scheduleBackgroundSync();
    }
    return;
  }

  // Reading & Question Answering
  if (action === 'set-reading-part') {
    ui.readingPart = btn.dataset.part;
    ui.readingIndex = 0;
    ui.sessionAnswers = {};
    ui.sessionElapsed = {};
    ui.examSubmitted = false;
    startTimer();
    renderMain();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  if (action === 'toggle-exam-mode') {
    if (!ui.examMode && !requirePro('模擬考整組計時交卷模式')) return;
    ui.examMode = !ui.examMode;
    ui.sessionAnswers = {};
    ui.sessionElapsed = {};
    ui.examSubmitted = false;
    startTimer();
    renderMain();
    return;
  }

  if (action === 'reading-prev') {
    ui.readingIndex = Math.max(0, ui.readingIndex - 1);
    if (!ui.examMode) startTimer();
    renderMain();
    return;
  }

  if (action === 'reading-next') {
    ui.readingIndex += 1;
    if (!ui.examMode) startTimer();
    renderMain();
    return;
  }

  if (action === 'answer-question') {
    const qId = btn.dataset.qid;
    const choiceIdx = Number(btn.dataset.idx);
    const q = QUESTION_INDEX.get(qId);
    if (!q) return;

    const qSec = getQuestionElapsedSec();
    ui.sessionAnswers[qId] = choiceIdx;
    ui.sessionElapsed[qId] = qSec;
    resetQuestionStopwatch();

    const isExamReading = ui.examMode && ui.route === 'reading';
    if (!isExamReading) {
      const beforeRoutine = computeDailyRoutine();
      const isCorrect = choiceIdx === q.answer;
      const isRetry = Boolean((ui.route === 'notebook' && ui.retryMode) || (ui.route === 'analytics' && ui.aiDrillActive));
      const targetSec = getTargetSecondsForQuestion(q);

      recordQuestionAttempt(state, qId, choiceIdx, isCorrect, qSec, { isRetry, targetSec });
      const afterRoutine = computeDailyRoutine();
      updateNavBadges();

      if (!isCorrect) {
        showToast('已自動收錄至「錯題本」供考前複盤');
      } else if (ui.route === 'notebook' && ui.retryMode) {
        showToast(qSec <= targetSec ? '訂正成功且配速達標' : '訂正成功，下次可再加快配速');
      }

      const activeKey = (ui.route === 'notebook' && ui.retryMode)
        ? 'mistakes'
        : String(qId).startsWith('l-')
          ? 'listening'
          : 'reading';
      notifyRoutineTransition(beforeRoutine, afterRoutine, activeKey);
      scheduleBackgroundSync();
    }
    renderMain();
    return;
  }

  if (action === 'submit-exam') {
    stopTimer();
    ui.examSubmitted = true;
    const beforeRoutine = computeDailyRoutine();
    const items = getFilteredReadingItems();
    const targetQuestions = ui.readingPart === 'part5'
      ? items.slice(ui.readingIndex, ui.readingIndex + 20)
      : (items[ui.readingIndex]?.questions || []);

    let correctCount = 0;
    const avgSec = Math.max(1, Math.round(ui.timerSec / Math.max(1, targetQuestions.length)));
    for (const q of targetQuestions) {
      const picked = ui.sessionAnswers[q.id];
      const isCorrect = picked === q.answer;
      if (isCorrect) correctCount += 1;
      if (picked !== undefined) {
        const qElapsed = ui.sessionElapsed[q.id] || avgSec;
        ui.sessionElapsed[q.id] = qElapsed;
        recordQuestionAttempt(state, q.id, picked, isCorrect, qElapsed, {
          isRetry: false,
          targetSec: getTargetSecondsForQuestion(q)
        });
      }
    }
    const afterRoutine = computeDailyRoutine();
    updateNavBadges();
    showToast(`批改完成：答對 ${correctCount} / ${targetQuestions.length} 題`);
    notifyRoutineTransition(beforeRoutine, afterRoutine, 'reading');
    renderMain();
    scheduleBackgroundSync();
    return;
  }

  if (action === 'reset-exam') {
    ui.sessionAnswers = {};
    ui.sessionElapsed = {};
    ui.examSubmitted = false;
    startTimer();
    renderMain();
    return;
  }

  // Listening & PRO Shadowing Studio Actions
  if (action === 'set-listening-part') {
    stopAllAudioAndRecorders();
    ui.listeningPart = btn.dataset.part;
    ui.listeningIndex = 0;
    ui.showTranscript = null;
    resetQuestionStopwatch();
    renderMain();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  if (action === 'listening-prev' || action === 'listening-next') {
    stopAllAudioAndRecorders();
    ui.showTranscript = null;
    ui.listeningIndex += action === 'listening-next' ? 1 : -1;
    resetQuestionStopwatch();
    renderMain();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  if (action === 'toggle-transcript') {
    const sets = getFilteredListeningSets();
    const set = sets[ui.listeningIndex];
    const allAns = Boolean(set && set.questions.every((q) => ui.sessionAnswers[q.id] !== undefined));
    const curOpen = ui.showTranscript !== null ? ui.showTranscript : allAns;
    ui.showTranscript = !curOpen;
    renderMain();
    return;
  }

  if (action === 'set-transcript-mask') {
    if (btn.dataset.mask !== 'none' && !requirePro('關鍵字挖空與全盲聽遮罩')) return;
    ui.transcriptMask = btn.dataset.mask;
    renderMain();
    return;
  }

  if (action === 'toggle-reveal-mask') {
    btn.classList.toggle('revealed');
    return;
  }

  if (action === 'play-single-line') {
    const sets = getFilteredListeningSets();
    const set = sets[ui.listeningIndex];
    const lineIdx = Number(btn.dataset.lineIdx);
    const line = set?.audioLines?.[lineIdx];
    if (!line) return;
    stopAllAudioAndRecorders();
    const accent = getItemAccent(set.id);
    ui.isPlayingAudio = true;
    ui.activeAudioLine = lineIdx;
    renderMain();
    speakText(line.text, {
      accent,
      rate: Number(state.prefs.rate) || 1.0,
      speaker: line.speaker,
      onEnd: () => {
        ui.isPlayingAudio = false;
        ui.activeAudioLine = -1;
        renderMain();
      }
    });
    return;
  }

  if (action === 'loop-single-line') {
    if (!requirePro('PRO 單句無限循環精聽')) return;
    const lineIdx = Number(btn.dataset.lineIdx);
    if (ui.loopingLineIdx === lineIdx) {
      stopAllAudioAndRecorders();
      renderMain();
      return;
    }
    const sets = getFilteredListeningSets();
    const set = sets[ui.listeningIndex];
    const line = set?.audioLines?.[lineIdx];
    if (!line) return;

    stopAllAudioAndRecorders();
    const accent = getItemAccent(set.id);
    ui.loopingLineIdx = lineIdx;
    ui.isPlayingAudio = true;
    ui.loopCycle = 1;
    renderMain();

    loopSingleLine(line, {
      accent,
      rate: Number(state.prefs.rate) || 1.0,
      onCycle: (c) => {
        ui.loopCycle = c;
        renderMain();
      },
      onStop: () => {
        ui.loopingLineIdx = -1;
        ui.isPlayingAudio = false;
        ui.loopCycle = 0;
        renderMain();
      }
    });
    return;
  }

  if (action === 'shadow-single-line') {
    if (!requirePro('PRO 口說跟讀吻合度評測')) return;
    const lineIdx = Number(btn.dataset.lineIdx);
    if (ui.isRecordingShadow && ui.shadowingLineIdx === lineIdx) {
      stopShadowingCapture();
      ui.isRecordingShadow = false;
      ui.shadowingLineIdx = -1;
      renderMain();
      return;
    }

    const sets = getFilteredListeningSets();
    const set = sets[ui.listeningIndex];
    const line = set?.audioLines?.[lineIdx];
    if (!line) return;

    stopAllAudioAndRecorders();
    const accent = getItemAccent(set.id);
    const shadowKey = `${set.id}-${lineIdx}`;
    ui.isRecordingShadow = true;
    ui.shadowingLineIdx = lineIdx;
    renderMain();

    const started = await startShadowingCapture(line.text, {
      accent,
      onTranscript: (partial) => {
        const prevUrl = ui.shadowResults[shadowKey]?.audioUrl || null;
        ui.shadowResults[shadowKey] = {
          ...partial,
          recognized: true,
          audioUrl: prevUrl
        };
      },
      onAudioReady: (audioUrl) => {
        const prev = ui.shadowResults[shadowKey] || { score: 0, wordDiff: [], recognized: false };
        ui.shadowResults[shadowKey] = { ...prev, audioUrl };
        renderMain();
      },
      onError: (msg) => {
        ui.isRecordingShadow = false;
        ui.shadowingLineIdx = -1;
        showToast(msg);
        renderMain();
      },
      onFinish: ({ recognized, result }) => {
        ui.isRecordingShadow = false;
        ui.shadowingLineIdx = -1;
        const prevUrl = ui.shadowResults[shadowKey]?.audioUrl || null;
        if (recognized && result) {
          ui.shadowResults[shadowKey] = { ...result, recognized: true, audioUrl: prevUrl };
          showToast(`跟讀評分完成：口說吻合度 ${result.score}%`);
        } else {
          ui.shadowResults[shadowKey] = {
            score: 0,
            wordDiff: [],
            recognized: false,
            audioUrl: prevUrl
          };
        }
        renderMain();
      }
    });

    if (!started) {
      ui.isRecordingShadow = false;
      ui.shadowingLineIdx = -1;
      renderMain();
    } else {
      showToast('請開始開口跟讀此句，唸完後點擊「完成錄音」');
    }
    return;
  }

  if (action === 'play-shadow-recording') {
    const rec = ui.shadowResults[btn.dataset.key];
    if (!rec?.audioUrl) return;
    stopSpeech();
    if (userAudioPlayer) {
      userAudioPlayer.pause();
    }
    userAudioPlayer = new Audio(rec.audioUrl);
    userAudioPlayer.play().catch(() => {});
    return;
  }

  if (action === 'toggle-play-listening') {
    if (ui.isPlayingAudio && ui.loopingLineIdx === -1) {
      stopAllAudioAndRecorders();
      renderMain();
      return;
    }
    const sets = getFilteredListeningSets();
    const set = sets[ui.listeningIndex];
    if (!set) return;
    stopAllAudioAndRecorders();
    const accent = getItemAccent(set.id);
    ui.isPlayingAudio = true;
    renderMain();

    speakDialogue(set.audioLines, {
      accent,
      rate: Number(state.prefs.rate) || 1.0,
      onLineChange: (lineIdx) => {
        ui.activeAudioLine = lineIdx;
        document.querySelectorAll('[data-transcript-idx]').forEach((el) => {
          el.classList.toggle('speaking', Number(el.dataset.transcriptIdx) === lineIdx);
        });
      },
      onComplete: () => {
        ui.isPlayingAudio = false;
        ui.activeAudioLine = -1;
        renderMain();
      }
    });
    return;
  }

  if (action === 'toggle-play-retry-audio') {
    if (ui.isPlayingAudio) {
      stopAllAudioAndRecorders();
      renderMain();
      return;
    }
    const q = QUESTION_INDEX.get(btn.dataset.qid);
    const set = q?.parentSet;
    if (!set?.audioLines) return;
    const accent = getItemAccent(set.id);
    ui.isPlayingAudio = true;
    renderMain();

    speakDialogue(set.audioLines, {
      accent,
      rate: Number(state.prefs.rate) || 1.0,
      onLineChange: (lineIdx) => {
        ui.activeAudioLine = lineIdx;
        document.querySelectorAll('[data-transcript-idx]').forEach((el) => {
          el.classList.toggle('speaking', Number(el.dataset.transcriptIdx) === lineIdx);
        });
      },
      onComplete: () => {
        ui.isPlayingAudio = false;
        ui.activeAudioLine = -1;
        renderMain();
      }
    });
    return;
  }

  // Notebook Actions
  if (action === 'set-notebook-tab') {
    if (btn.dataset.tab === 'overpace' && !requirePro('超時拖慢題診斷清單')) return;
    stopAllAudioAndRecorders();
    ui.notebookTab = btn.dataset.tab;
    ui.retryMode = false;
    renderMain();
    return;
  }

  if (action === 'mark-resolved') {
    const id = btn.dataset.id;
    const beforeRoutine = computeDailyRoutine();
    if (markMistakeResolved(state, id)) {
      const afterRoutine = computeDailyRoutine();
      updateNavBadges();
      showToast('已標記為學會並移至已學會清單');
      notifyRoutineTransition(beforeRoutine, afterRoutine, 'mistakes');
      renderMain();
      scheduleBackgroundSync();
    }
    return;
  }

  if (action === 'start-retry') {
    const ids = getUnresolvedMistakeIds();
    if (!ids.length) return;
    ui.retryQueue = ids;
    ui.retryCursor = 0;
    ui.retryMode = true;
    for (const id of ids) {
      delete ui.sessionAnswers[id];
      delete ui.sessionElapsed[id];
    }
    resetQuestionStopwatch();
    renderMain();
    return;
  }

  if (action === 'start-overpace-retry') {
    const ids = getOverPaceQuestionIds();
    if (!ids.length) return;
    ui.retryQueue = ids;
    ui.retryCursor = 0;
    ui.retryMode = true;
    for (const id of ids) {
      delete ui.sessionAnswers[id];
      delete ui.sessionElapsed[id];
    }
    resetQuestionStopwatch();
    renderMain();
    return;
  }

  if (action === 'next-retry') {
    stopAllAudioAndRecorders();
    ui.retryCursor = Math.min(ui.retryQueue.length - 1, ui.retryCursor + 1);
    resetQuestionStopwatch();
    renderMain();
    return;
  }

  if (action === 'exit-retry') {
    stopAllAudioAndRecorders();
    ui.retryMode = false;
    renderMain();
  }
}

// ==========================================================================
// Cloud Sync & Backup Modal Wiring
// ==========================================================================
function parsePairingPayload(rawInput) {
  let str = String(rawInput || '').trim();
  if (!str) return null;
  const hashIdx = str.indexOf('#pair=');
  if (hashIdx !== -1) {
    str = str.slice(hashIdx + 6).trim();
  }
  const decoded = JSON.parse(decodeURIComponent(escape(atob(str))));
  if (decoded && decoded.t) {
    return { token: String(decoded.t).trim(), gistId: String(decoded.g || '').trim() };
  }
  return null;
}

function setupSyncModal() {
  const modal = document.getElementById('sync-modal');
  const openBtn = document.getElementById('btn-open-sync');
  const closeBtn = document.getElementById('btn-close-sync');
  const tabCloud = document.getElementById('tab-sync-cloud');
  const tabFile = document.getElementById('tab-sync-file');
  const paneCloud = document.getElementById('sync-pane-cloud');
  const paneFile = document.getElementById('sync-pane-file');
  const tokenInput = document.getElementById('sync-token-input');
  const toggleVisBtn = document.getElementById('btn-toggle-token-vis');
  const gistInput = document.getElementById('sync-gist-input');
  const pairInput = document.getElementById('sync-pair-code-input');
  const syncNowBtn = document.getElementById('btn-sync-now');
  const copyMagicBtn = document.getElementById('btn-copy-magic-link');
  const copyPairBtn = document.getElementById('btn-copy-pair');
  const applyPairBtn = document.getElementById('btn-apply-pair');
  const disconnectBtn = document.getElementById('btn-disconnect-sync');
  const exportBtn = document.getElementById('btn-export-json');
  const importInput = document.getElementById('input-import-json');
  const statusBanner = document.getElementById('sync-status-banner');
  const statusMsg = document.getElementById('sync-modal-status');
  const gistViewLink = document.getElementById('sync-gist-view-link');

  const switchModalTab = (mode) => {
    const isCloud = mode === 'cloud';
    tabCloud?.classList.toggle('active', isCloud);
    tabFile?.classList.toggle('active', !isCloud);
    if (paneCloud) paneCloud.hidden = !isCloud;
    if (paneFile) paneFile.hidden = isCloud;
  };

  tabCloud?.addEventListener('click', () => switchModalTab('cloud'));
  tabFile?.addEventListener('click', () => switchModalTab('file'));
  document.getElementById('tab-sync-reset')?.addEventListener('click', () => {
    if (modal) modal.hidden = true;
    openResetModal();
  });

  toggleVisBtn?.addEventListener('click', () => {
    if (!tokenInput) return;
    const nextType = tokenInput.type === 'password' ? 'text' : 'password';
    tokenInput.type = nextType;
    toggleVisBtn.textContent = nextType === 'password' ? '顯示' : '隱藏';
  });

  const refreshModalFields = () => {
    syncCfg = loadSyncConfig();
    if (tokenInput) tokenInput.value = syncCfg.token || '';
    if (gistInput) gistInput.value = syncCfg.gistId || '';
    statusBanner?.classList.remove('is-error');

    if (syncCfg.token && syncCfg.gistId) {
      statusBanner?.classList.add('is-connected');
      const dt = syncCfg.lastSyncAt ? new Date(syncCfg.lastSyncAt).toLocaleString('zh-TW') : '剛剛';
      statusMsg.textContent = `已連結 GitHub 私密雲端同步（上次同步：${dt}）`;
      if (gistViewLink) {
        gistViewLink.href = `https://gist.github.com/${encodeURIComponent(syncCfg.gistId)}`;
        gistViewLink.hidden = false;
      }
    } else {
      statusBanner?.classList.remove('is-connected');
      statusMsg.textContent = '尚未連結雲端（目前學習進度皆已自動儲存在此瀏覽器本機）';
      if (gistViewLink) gistViewLink.hidden = true;
    }
  };

  const runSyncFlow = async (token, gistId) => {
    if (!token) {
      statusBanner?.classList.remove('is-connected');
      statusBanner?.classList.add('is-error');
      statusMsg.textContent = '請先完成第 1 步取得 ghp_ 開頭的金鑰，並貼入第 2 步欄位中。';
      return;
    }
    if (syncNowBtn) {
      syncNowBtn.disabled = true;
      syncNowBtn.textContent = '正在連線至 GitHub 雲端同步…';
    }
    statusBanner?.classList.remove('is-error');
    statusMsg.textContent = '正在連線至 GitHub Gist 並智慧合併跨裝置紀錄…';

    try {
      const res = await syncWithCloud(state, { ...syncCfg, token, gistId });
      state = res.state;
      syncCfg = loadSyncConfig();
      if (gistInput) gistInput.value = res.gistId;
      applyThemeMode();
      updateProHeaderBadge();
      updateSyncStatusBadge();
      updateCheckInHeaderBadge();
      updateNavBadges();
      renderMain();
      refreshModalFields();
      statusMsg.textContent = res.createdNew
        ? '綁定成功：已自動在您的 GitHub 建立專屬私密雲端備份檔。'
        : '雙向合併同步完成：手機、平板與電腦進度已保持最新一致。';
      showToast('雲端同步成功');
    } catch (err) {
      statusBanner?.classList.remove('is-connected');
      statusBanner?.classList.add('is-error');
      statusMsg.textContent = `同步失敗：${err.message}`;
    } finally {
      if (syncNowBtn) {
        syncNowBtn.disabled = false;
        syncNowBtn.textContent = '立即啟用雙向雲端同步';
      }
    }
  };

  openBtn?.addEventListener('click', () => {
    refreshModalFields();
    modal.hidden = false;
  });

  closeBtn?.addEventListener('click', () => {
    modal.hidden = true;
  });

  modal?.addEventListener('click', (e) => {
    if (e.target === modal) modal.hidden = true;
  });

  syncNowBtn?.addEventListener('click', () => {
    const token = tokenInput?.value.trim() || '';
    const gistId = gistInput?.value.trim() || '';
    runSyncFlow(token, gistId);
  });

  const buildEncodedPair = () => {
    const token = tokenInput?.value.trim() || syncCfg.token || '';
    const gistId = gistInput?.value.trim() || syncCfg.gistId || '';
    if (!token) return null;
    return btoa(unescape(encodeURIComponent(JSON.stringify({ t: token, g: gistId }))));
  };

  copyMagicBtn?.addEventListener('click', async () => {
    const code = buildEncodedPair();
    if (!code) {
      showToast('請先完成第 2 步啟用雲端同步後，再複製手機一鍵綁定連結');
      return;
    }
    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    const magicUrl = `${baseUrl}#pair=${code}`;
    try {
      await navigator.clipboard.writeText(magicUrl);
      showToast('已複製一鍵綁定連結，傳至手機點開即可自動完成同步綁定');
    } catch {
      if (pairInput) {
        pairInput.value = magicUrl;
        pairInput.select();
      }
      showToast('連結已產生於下方輸入框，請手動複製傳至手機');
    }
  });

  copyPairBtn?.addEventListener('click', async () => {
    const code = buildEncodedPair();
    if (!code) {
      showToast('請先完成第 2 步啟用雲端同步後，再複製配對碼');
      return;
    }
    try {
      await navigator.clipboard.writeText(code);
      showToast('已複製配對碼，在手機點開「雲端同步」貼入第 3 步即可');
    } catch {
      if (pairInput) {
        pairInput.value = code;
        pairInput.select();
      }
      showToast('配對碼已產生於輸入框，請手動複製');
    }
  });

  applyPairBtn?.addEventListener('click', () => {
    const raw = pairInput?.value.trim() || '';
    if (!raw) {
      showToast('請先在左側欄位貼上配對碼');
      return;
    }
    try {
      const parsed = parsePairingPayload(raw);
      if (parsed) {
        if (tokenInput) tokenInput.value = parsed.token;
        if (gistInput) gistInput.value = parsed.gistId;
        if (pairInput) pairInput.value = '';
        runSyncFlow(parsed.token, parsed.gistId);
      } else {
        showToast('配對碼格式無效，請確認是否完整複製');
      }
    } catch {
      showToast('配對碼格式無效，請確認是否完整複製');
    }
  });

  disconnectBtn?.addEventListener('click', () => {
    clearSyncConfig();
    syncCfg = loadSyncConfig();
    refreshModalFields();
    updateSyncStatusBadge();
    showToast('已清除此裝置上的雲端連結憑證（本機學習紀錄仍完整保留）');
  });

  exportBtn?.addEventListener('click', () => {
    exportStateAsJson(state);
    showToast('已下載 JSON 備份檔');
  });

  importInput?.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = JSON.parse(String(reader.result));
        state = mergeStates(state, imported);
        saveState(state);
        applyThemeMode();
        updateProHeaderBadge();
        updateCheckInHeaderBadge();
        updateNavBadges();
        renderMain();
        showToast('備份檔匯入並智慧合併成功');
      } catch {
        showToast('匯入失敗：請選擇有效的 JSON 備份檔');
      }
      importInput.value = '';
    };
    reader.readAsText(file);
  });

  // Handle #pair=... one-tap cross-device magic link automatically
  if (window.location.hash && window.location.hash.startsWith('#pair=')) {
    const rawHash = window.location.hash;
    try {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    } catch {
      // Ignore sandbox history restrictions
    }
    try {
      const parsed = parsePairingPayload(rawHash);
      if (parsed) {
        if (tokenInput) tokenInput.value = parsed.token;
        if (gistInput) gistInput.value = parsed.gistId;
        runSyncFlow(parsed.token, parsed.gistId);
      }
    } catch {
      showToast('一鍵綁定連結解析失敗，請重新複製連結');
    }
  }
}

// ==========================================================================
// Initialization & Keyboard Shortcuts
// ==========================================================================
function init() {
  applyThemeMode();
  updateProHeaderBadge();
  updateSyncStatusBadge();
  updateCheckInHeaderBadge();
  updateNavBadges();

  document.getElementById('btn-open-pro')?.addEventListener('click', () => {
    openProModal('');
  });
  document.getElementById('btn-open-checkin')?.addEventListener('click', () => {
    openCheckInModal();
  });
  document.getElementById('btn-open-reset')?.addEventListener('click', () => {
    openResetModal();
  });

  document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
    state.prefs.themeMode = state.prefs.themeMode === 'dark' ? 'light' : 'dark';
    saveState(state);
    applyThemeMode();
  });

  document.querySelectorAll('[data-nav-route]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      if (btn.tagName === 'A') e.preventDefault();
      ui.openMenuId = null;
      if (btn.dataset.navRoute === 'analytics') ui.aiDrillActive = false;
      navigate(btn.dataset.navRoute);
    });
  });

  // Delegate [data-action] clicks inside main workspace & dynamic modals
  const delegatedContainers = [
    document.getElementById('app-main'),
    document.getElementById('checkin-modal'),
    document.getElementById('custom-word-modal'),
    document.getElementById('reset-modal'),
    document.getElementById('pro-modal'),
    document.getElementById('dict-popover')
  ];
  for (const containerEl of delegatedContainers) {
    containerEl?.addEventListener('click', (e) => {
      if (containerEl.classList.contains('modal-backdrop') && e.target === containerEl) {
        ui.openMenuId = null;
        containerEl.hidden = true;
        return;
      }
      const btn = e.target.closest('[data-action]');
      if (btn) {
        handleActionClick(btn);
        return;
      }
      const tapWordEl = e.target.closest('[data-tap-word]');
      if (tapWordEl) {
        openDictPopover(tapWordEl.dataset.tapWord, tapWordEl.getBoundingClientRect());
      }
    });
  }

  // Close Tap-to-Lookup popover or bespoke .cmenu popover when clicking outside
  document.addEventListener('click', (e) => {
    if (ui.dictWord && !e.target.closest('#dict-popover') && !e.target.closest('[data-tap-word]')) {
      closeDictPopover();
    }
    if (!ui.openMenuId) return;
    if (e.target.closest('[data-cmenu-root]')) return;
    const prevId = ui.openMenuId;
    ui.openMenuId = null;
    if (prevId === 'cw-pos' || prevId === 'cw-theme') {
      syncCustomWordDraft();
      renderCustomWordModalContent();
    } else {
      renderMain();
    }
  });

  // Keyboard shortcuts for Desktop & iPad external keyboard
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (ui.openMenuId) {
        const prevId = ui.openMenuId;
        ui.openMenuId = null;
        if (prevId === 'cw-pos' || prevId === 'cw-theme') {
          syncCustomWordDraft();
          renderCustomWordModalContent();
        } else {
          renderMain();
        }
        return;
      }
      closeDictPopover();
      for (const modalId of ['checkin-modal', 'custom-word-modal', 'sync-modal', 'reset-modal', 'pro-modal']) {
        const m = document.getElementById(modalId);
        if (m && !m.hidden) m.hidden = true;
      }
      return;
    }

    if (e.target.matches('input, textarea')) return;

    if (ui.route === 'vocab' && ui.vocabMode === 'srs') {
      if (e.code === 'Space' && !ui.cardFlipped) {
        e.preventDefault();
        ui.cardFlipped = true;
        const card = getVocabById(ui.currentCardId);
        if (card) speakText(card.word, { accent: 'random', rate: state.prefs.rate });
        renderMain();
      } else if (ui.cardFlipped && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        const prevId = ui.currentCardId;
        if (!prevId) return;
        const beforeRoutine = computeDailyRoutine();
        reviewVocabCard(state, prevId, Number(e.key));
        const afterRoutine = computeDailyRoutine();
        const { queue } = getDueVocabQueue();
        const nextCandidate = queue.find((w) => w.id !== prevId) || queue[0];
        ui.currentCardId = nextCandidate ? nextCandidate.id : null;
        ui.cardFlipped = false;
        renderMain();
        notifyRoutineTransition(beforeRoutine, afterRoutine, 'vocab');
        scheduleBackgroundSync();
      }
      return;
    }

    if (ui.route === 'vocab' && (ui.vocabMode === 'speed' || ui.vocabMode === 'audio') && ui.vocabQuiz) {
      const revealed = ui.vocabQuiz.chosenIdx !== null || ui.vocabQuiz.timedOut || ui.vocabQuiz.spellSubmitted;
      if (!revealed && !ui.vocabQuiz.spellMode && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        answerVocabQuizChoice(Number(e.key) - 1);
      } else if (revealed && e.code === 'Space') {
        e.preventDefault();
        const prevWordId = ui.vocabQuiz.wordId;
        buildVocabQuizQuestion(prevWordId, ui.vocabMode === 'audio');
        renderMain();
      }
    }
  });

  setupSyncModal();
  renderMain();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

document.addEventListener('DOMContentLoaded', init);
