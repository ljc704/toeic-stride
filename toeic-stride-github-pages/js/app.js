import { VOCAB_LIST, THEMES, LEVELS } from './data/vocab.js';
import { PART5_QUESTIONS, PART6_PASSAGES, PART7_PASSAGES } from './data/reading.js';
import { LISTENING_SETS } from './data/listening.js';
import {
  loadState,
  saveState,
  reviewVocabCard,
  recordQuestionAttempt,
  toggleBookmark,
  isBookmarked,
  saveNote,
  calculateStreak,
  estimateToeicScore,
  mergeStates,
  exportStateAsJson,
  getTodayKey
} from './services/storage.js';
import {
  loadSyncConfig,
  saveSyncConfig,
  clearSyncConfig,
  syncWithCloud
} from './services/sync.js';
import {
  speakText,
  speakDialogue,
  stopSpeech
} from './services/speech.js';

// Build global question lookup index for Mistake Notebook & Saved Questions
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

const VOCAB_INDEX = new Map(VOCAB_LIST.map((v) => [v.id, v]));

// Application Runtime State
let state = loadState();
let syncCfg = loadSyncConfig();

const ui = {
  route: 'home',                // 'home' | 'vocab' | 'reading' | 'listening' | 'notebook'
  // Vocab UI
  vocabMode: 'srs',             // 'srs' | 'glossary'
  vocabSearch: '',
  currentCardId: null,
  cardFlipped: false,
  // Reading UI
  readingPart: 'part5',         // 'part5' | 'part6' | 'part7'
  examMode: false,              // false = instant explanation, true = submit together
  readingIndex: 0,
  sessionAnswers: {},           // qId -> choiceIndex
  examSubmitted: false,
  // Listening UI
  listeningPart: 'part1',       // 'part1' | 'part2' | 'part3' | 'part4'
  listeningIndex: 0,
  isPlayingAudio: false,
  activeAudioLine: -1,
  showTranscript: false,
  // Notebook UI
  notebookTab: 'mistakes',      // 'mistakes' | 'resolved' | 'savedWords' | 'savedQuestions'
  retryMode: false,
  retryQueue: [],
  retryCursor: 0,
  // Timer
  timerSec: 0,
  timerHandle: null
};

// Utility: Escape HTML
function esc(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(message) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 2700);
}

function applyThemeMode() {
  document.documentElement.setAttribute('data-theme', state.prefs.themeMode || 'light');
  const btn = document.getElementById('btn-theme-toggle');
  if (btn) {
    btn.textContent = state.prefs.themeMode === 'dark' ? '淺色紙本' : '深色護眼';
  }
}

function updateSyncStatusBadge() {
  const dot = document.getElementById('sync-status-dot');
  const label = document.getElementById('sync-status-text');
  const connected = Boolean(syncCfg.token && syncCfg.gistId);
  if (dot) dot.classList.toggle('connected', connected);
  if (label) label.textContent = connected ? '雲端已連結' : '雲端同步';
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
      updateSyncStatusBadge();
    } catch (e) {
      console.warn('Background sync skipped:', e.message);
    }
  }, 4000);
}

// Filter helpers
function matchesFilter(item) {
  const lv = state.prefs.level;
  const th = state.prefs.theme;
  if (lv !== 'all' && item.level !== lv) return false;
  if (th !== 'all' && item.theme !== th) return false;
  return true;
}

function getFilteredVocab() {
  return VOCAB_LIST.filter(matchesFilter);
}

function getDueVocabQueue() {
  const now = Date.now();
  const pool = getFilteredVocab();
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
  return Object.entries(state.mistakes)
    .filter(([id, m]) => !m.resolved && QUESTION_INDEX.has(id))
    .sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0))
    .map(([id]) => id);
}

// Timer Management
function startTimer() {
  stopTimer();
  ui.timerSec = 0;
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

function formatSeconds(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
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
  stopSpeech();
  ui.isPlayingAudio = false;
  ui.activeAudioLine = -1;
  ui.route = route;

  if (route === 'reading') {
    startTimer();
  } else {
    stopTimer();
  }

  updateNavBadges();
  renderMain();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ==========================================================================
// VIEW 1: 今日學習總覽 (Home Study Hub)
// ==========================================================================
function renderHomeView() {
  const today = state.dailyLog[getTodayKey()] || { wordsReviewed: 0, questionsAnswered: 0 };
  const streak = calculateStreak(state.dailyLog);
  const est = estimateToeicScore(state);
  const { dueCount, unseenCount } = getDueVocabQueue();
  const unresolvedCount = getUnresolvedMistakeIds().length;
  const masteredWords = Object.values(state.srs).filter((s) => s.interval >= 3).length;

  return `
    <section aria-labelledby="home-heading">
      <div class="page-title-row">
        <div>
          <h1 id="home-heading" class="page-heading">今日多益研習計畫</h1>
          <p class="page-subheading">支援手機通勤單字卡、平板分割畫面閱讀與電腦計時實戰，學習紀錄可透過 GitHub Gist 跨裝置同步。</p>
        </div>
      </div>

      <div class="summary-strip">
        <div class="metric-item">
          <div class="metric-label">預估多益落點</div>
          <div class="metric-value">${est.score ? `${est.score} 分` : '—'}</div>
          <div class="metric-note">${esc(est.label)}${est.accuracy !== null ? ` · 正確率 ${est.accuracy}%` : ''}</div>
        </div>
        <div class="metric-item">
          <div class="metric-label">待複習 / 新單字</div>
          <div class="metric-value">${dueCount} / ${unseenCount}</div>
          <div class="metric-note">已熟記 ${masteredWords} / ${VOCAB_LIST.length} 核心字</div>
        </div>
        <div class="metric-item">
          <div class="metric-label">今日完成進度</div>
          <div class="metric-value">${today.wordsReviewed + today.questionsAnswered}</div>
          <div class="metric-note">單字 ${today.wordsReviewed} 次 · 刷題 ${today.questionsAnswered} 題</div>
        </div>
        <div class="metric-item">
          <div class="metric-label">連續學習天數</div>
          <div class="metric-value">${streak} 天</div>
          <div class="metric-note">待訂正錯題 ${unresolvedCount} 題</div>
        </div>
      </div>

      <div class="study-tracks">
        <article class="track-row">
          <div>
            <div class="track-meta">
              <span class="tag tag-part">SRS 記憶演算法</span>
              <span class="tag tag-foundation">550–700</span>
              <span class="tag tag-gold">750–860+</span>
            </div>
            <h2 class="track-title">高頻多益單字記憶卡（含發音與商務例句）</h2>
            <p class="track-desc">涵蓋六大商務情境、必考搭配詞與多益陷阱提醒，依熟悉度自動排程下次複習時間。</p>
          </div>
          <div class="track-actions">
            <button id="home-go-srs" class="btn btn-primary" data-action="go-route" data-route="vocab">開始複習單字</button>
          </div>
        </article>

        <article class="track-row">
          <div>
            <div class="track-meta">
              <span class="tag tag-part">Part 5 · Part 6 · Part 7</span>
              <span class="tag tag-theme">計時配速與詳解</span>
            </div>
            <h2 class="track-title">文法與商務閱讀刷題室</h2>
            <p class="track-desc">平板與電腦自動啟用「左文右題」雙欄閱讀模式，支援單題解析與整回計時測驗。</p>
          </div>
          <div class="track-actions">
            <button id="home-go-reading" class="btn btn-primary" data-action="go-route" data-route="reading">進入閱讀刷題</button>
          </div>
        </article>

        <article class="track-row">
          <div>
            <div class="track-meta">
              <span class="tag tag-part">Part 1 – Part 4</span>
              <span class="tag tag-theme">美 / 英 / 澳三國口音</span>
            </div>
            <h2 class="track-title">多益聽力口音實戰訓練</h2>
            <p class="track-desc">模擬真實考試盲聽選項與雙人對話，自由切換美國、英國、澳洲口音與三段語速精聽。</p>
          </div>
          <div class="track-actions">
            <button id="home-go-listening" class="btn btn-primary" data-action="go-route" data-route="listening">開始聽力訓練</button>
          </div>
        </article>

        <article class="track-row">
          <div>
            <div class="track-meta">
              <span class="tag tag-part">自動收錄</span>
              <span class="tag tag-theme">支援個人學習筆記</span>
            </div>
            <h2 class="track-title">錯題本重練與重點收藏夾</h2>
            <p class="track-desc">所有答錯題目自動歸檔，目前共有 <strong>${unresolvedCount}</strong> 題待訂正；答對後自動標記為已學會。</p>
          </div>
          <div class="track-actions">
            <button id="home-go-notebook" class="btn btn-secondary" data-action="go-route" data-route="notebook">打開錯題與收藏</button>
          </div>
        </article>
      </div>

      <div class="surface-card" style="margin-top: 1.25rem;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:0.75rem;">
          <div style="flex:1; min-width:240px;">
            <h3 style="margin: 0 0 0.4rem; font-size: 0.96rem;">手機與平板安裝小撇步（支援離線使用）</h3>
            <p style="margin: 0; font-size: 0.85rem; color: var(--text-secondary);">
              • <strong>iPhone / iPad (Safari)</strong>：點擊瀏覽器分享按鈕，選擇「<strong>加入主畫面</strong>」，即可像原生 App 一樣全螢幕開啟。<br>
              • <strong>Android / 電腦 (Chrome / Edge)</strong>：點擊網址列右側「<strong>安裝應用程式</strong>」圖示即可釘選至桌面，並透過右上角「雲端同步」在所有裝置間無縫接續進度。
            </p>
          </div>
          <a href="./toeic-stride-github-pages.zip" download="toeic-stride-github-pages.zip" class="btn btn-secondary btn-sm" style="text-decoration:none;">
            ⬇ 下載 GitHub 部署包 (.zip)
          </a>
        </div>
      </div>
    </section>
  `;
}

// ==========================================================================
// VIEW 2: 高頻單字卡 & 單字總表 (Vocabulary SRS & Glossary)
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
  return VOCAB_INDEX.get(ui.currentCardId) || queue[0];
}

function renderVocabView() {
  const { dueCount, unseenCount, queue } = getDueVocabQueue();
  const card = ensureCurrentVocabCard();

  const headerHtml = `
    <div class="page-title-row">
      <div>
        <h1 class="page-heading">高頻多益單字研習</h1>
        <p class="page-subheading">目前篩選範圍共 ${queue.length} 字（今日待複習 ${dueCount} · 未學新字 ${unseenCount}）</p>
      </div>
      <div class="segmented-tabs" role="tablist">
        <button id="tab-vocab-srs" class="seg-btn ${ui.vocabMode === 'srs' ? 'active' : ''}" data-action="set-vocab-mode" data-mode="srs">SRS 記憶卡</button>
        <button id="tab-vocab-glossary" class="seg-btn ${ui.vocabMode === 'glossary' ? 'active' : ''}" data-action="set-vocab-mode" data-mode="glossary">單字總表檢索</button>
      </div>
    </div>
  `;

  if (ui.vocabMode === 'glossary') {
    const keyword = ui.vocabSearch.trim().toLowerCase();
    const list = queue.filter((v) => {
      if (!keyword) return true;
      return (
        v.word.toLowerCase().includes(keyword) ||
        v.meaning.toLowerCase().includes(keyword) ||
        v.collocations.some((c) => c.toLowerCase().includes(keyword))
      );
    });

    return `
      <section>
        ${headerHtml}
        <div class="vocab-search-bar">
          <input id="vocab-search-input" type="search" class="text-input" placeholder="搜尋英文單字、中文解釋或常考搭配詞…" value="${esc(ui.vocabSearch)}" />
        </div>
        ${list.length === 0 ? `<div class="surface-card">找不到符合條件的單字，請調整上方難度／主題篩選或關鍵字。</div>` : `
          <div class="vocab-grid">
            ${list.map((v) => {
              const srs = state.srs[v.id];
              const saved = isBookmarked(state.savedWords, v.id);
              const statusText = !srs ? '新單字' : srs.interval >= 3 ? `熟練 (${srs.interval}d)` : '複習中';
              return `
                <article class="surface-card">
                  <div class="card-top-bar">
                    <div style="display:flex; gap:0.4rem; align-items:center; flex-wrap:wrap;">
                      <span class="tag ${v.level === 'gold' ? 'tag-gold' : 'tag-foundation'}">${v.level === 'gold' ? '750–860+' : '550–700'}</span>
                      <span class="tag tag-theme">${esc(THEMES[v.theme]?.short || v.theme)}</span>
                      <span class="tag tag-part">${esc(statusText)}</span>
                    </div>
                    <button class="btn btn-ghost btn-sm" data-action="toggle-bookmark" data-type="word" data-id="${v.id}" aria-label="收藏單字">
                      ${saved ? '★ 已收藏' : '☆ 收藏'}
                    </button>
                  </div>
                  <div style="display:flex; align-items:baseline; justify-content:space-between; gap:0.5rem; margin:0.65rem 0 0.35rem;">
                    <div>
                      <strong style="font-size:1.22rem;">${esc(v.word)}</strong>
                      <span style="color:var(--text-muted); font-size:0.85rem; margin-left:0.4rem;">${esc(v.pos)} ${esc(v.phonetic)}</span>
                    </div>
                    <button class="audio-pill" data-action="speak-word" data-id="${v.id}">🔊 發音</button>
                  </div>
                  <div style="font-weight:700; color:var(--brand-navy); margin-bottom:0.45rem;">${esc(v.meaning)}</div>
                  <div style="font-size:0.83rem; color:var(--text-secondary); margin-bottom:0.45rem;">${esc(v.example)}</div>
                  <div style="font-size:0.8rem; color:var(--text-muted);">搭配：${esc(v.collocations.join(' ／ '))}</div>
                </article>
              `;
            }).join('')}
          </div>
        `}
      </section>
    `;
  }

  if (!card) {
    return `
      <section>
        ${headerHtml}
        <div class="surface-card">目前篩選條件下沒有單字，請將上方主題或難度切換回「全部」。</div>
      </section>
    `;
  }

  const saved = isBookmarked(state.savedWords, card.id);
  const noteObj = state.notes[card.id];

  return `
    <section>
      ${headerHtml}
      <div class="flashcard-stage">
        <div class="flashcard-box">
          <div class="card-top-bar">
            <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
              <span class="tag ${card.level === 'gold' ? 'tag-gold' : 'tag-foundation'}">${card.level === 'gold' ? '金色證書 750–860+' : '基礎穩固 550–700'}</span>
              <span class="tag tag-theme">${esc(THEMES[card.theme]?.label || card.theme)}</span>
            </div>
            <button id="btn-bookmark-word" class="btn btn-ghost btn-sm" data-action="toggle-bookmark" data-type="word" data-id="${card.id}">
              ${saved ? '★ 已加入收藏夾' : '☆ 加入收藏'}
            </button>
          </div>

          <div class="vocab-head">
            <h2 class="vocab-word">${esc(card.word)}</h2>
            <div class="vocab-phonetic-row">
              <span>${esc(card.pos)}</span>
              <span>${esc(card.phonetic)}</span>
              <button id="btn-speak-card-word" class="audio-pill" data-action="speak-word" data-id="${card.id}">🔊 單字發音</button>
            </div>
          </div>

          ${!ui.cardFlipped ? `
            <div style="text-align:center; margin-top: 0.5rem;">
              <p style="font-size:0.86rem; color:var(--text-muted); margin-bottom:1rem;">先在腦中回想中文意思與常見商務搭配詞，再點擊翻面檢驗（鍵盤可按空白鍵）</p>
              <button id="btn-flip-card" class="btn btn-primary" style="width:100%; max-width:300px; padding:0.78rem 1.2rem;" data-action="flip-card">顯示解釋與商務例句</button>
            </div>
          ` : `
            <div class="vocab-back-details">
              <p class="vocab-meaning">${esc(card.meaning)}</p>
              <div class="collocation-list">
                ${card.collocations.map((c) => `<span class="collocation-chip">${esc(c)}</span>`).join('')}
              </div>

              <div class="example-block">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.5rem;">
                  <p class="example-en">${esc(card.example)}</p>
                  <button class="audio-pill" style="flex-shrink:0;" data-action="speak-example" data-id="${card.id}">🔊 朗讀例句</button>
                </div>
                <p class="example-zh">${esc(card.translation)}</p>
              </div>

              <div class="exam-tip"><strong>多益考點提示：</strong>${esc(card.tip)}</div>

              <div class="note-editor">
                <input id="vocab-note-input" type="text" placeholder="新增個人記憶筆記（例如字根諧音、易混淆字）…" value="${esc(noteObj?.text || '')}" />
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
// VIEW 3: 文法與閱讀刷題練習 (Part 5 / Part 6 / Part 7)
// ==========================================================================
function getFilteredReadingItems() {
  if (ui.readingPart === 'part5') {
    return PART5_QUESTIONS.filter(matchesFilter);
  }
  if (ui.readingPart === 'part6') {
    return PART6_PASSAGES.filter(matchesFilter);
  }
  return PART7_PASSAGES.filter(matchesFilter);
}

function renderQuestionCardHtml(q, { showFeedback, blindOptions = false }) {
  const chosen = ui.sessionAnswers[q.id];
  const hasAnswered = chosen !== undefined;
  const reveal = showFeedback && (ui.examMode ? ui.examSubmitted : hasAnswered);
  const saved = isBookmarked(state.savedQuestions, q.id);
  const noteObj = state.notes[q.id];

  return `
    <article class="question-card" id="qcard-${q.id}">
      <div class="q-header">
        <div style="display:flex; gap:0.4rem; align-items:center; flex-wrap:wrap;">
          <span class="tag tag-part">${q.numberLabel ? `Q${esc(q.numberLabel)}` : esc(q.part.toUpperCase())}</span>
          <span class="tag ${q.level === 'gold' ? 'tag-gold' : 'tag-foundation'}">${q.level === 'gold' ? '750–860+' : '550–700'}</span>
          ${q.category ? `<span class="tag tag-theme">${esc(q.category)}</span>` : ''}
        </div>
        <button class="btn btn-ghost btn-sm" data-action="toggle-bookmark" data-type="question" data-id="${q.id}">
          ${saved ? '★ 已收藏' : '☆ 收藏題目'}
        </button>
      </div>

      <p class="q-stem">${esc(q.stem)}</p>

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

          const disabledAttr = (!ui.examMode && hasAnswered) || (ui.examMode && ui.examSubmitted) ? 'disabled' : '';

          return `
            <button class="${cls}" data-action="answer-question" data-qid="${q.id}" data-idx="${idx}" ${disabledAttr}>
              <span>${esc(displayLabel)}</span>
              ${reveal && idx === q.answer ? '<span>✓ 正解</span>' : ''}
              ${reveal && idx === chosen && chosen !== q.answer ? '<span>✗ 誤選</span>' : ''}
            </button>
          `;
        }).join('')}
      </div>

      ${reveal ? `
        <div class="explanation-panel">
          ${q.spokenPrompt ? `<p><strong>題目原文：</strong>${esc(q.spokenPrompt)}</p>` : ''}
          ${q.translation ? `<p><strong>中譯：</strong>${esc(q.translation)}</p>` : ''}
          <p><strong>詳解：</strong>${esc(q.explanation)}</p>
          ${q.keyVocab?.length ? `<p><strong>關鍵字彙：</strong>${esc(q.keyVocab.join(' 、 '))}</p>` : ''}
          <div class="note-editor">
            <input id="note-${q.id}" type="text" placeholder="記錄這題的解題心得或易錯陷阱…" value="${esc(noteObj?.text || '')}" />
            <button class="btn btn-secondary btn-sm" data-action="save-note" data-id="${q.id}" data-input="note-${q.id}">儲存筆記</button>
          </div>
        </div>
      ` : ''}
    </article>
  `;
}

function renderReadingView() {
  const items = getFilteredReadingItems();
  if (ui.readingIndex >= items.length) ui.readingIndex = 0;

  const topTabs = `
    <div class="page-title-row">
      <div>
        <h1 class="page-heading">文法與商務閱讀刷題室</h1>
        <p class="page-subheading">支援逐題即時解析與整回計時實戰；答錯題目將自動收錄至錯題本。</p>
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
        <div class="surface-card">目前篩選的難度或主題在此大題暫無題目，請將上方篩選切換為「全部難度／全部主題」查看完整題庫。</div>
      </section>
    `;
  }

  if (ui.readingPart === 'part5') {
    const targetTotal = items.reduce((acc, q) => acc + (q.targetSeconds || 25), 0);
    const currentQ = items[ui.readingIndex];

    return `
      <section>
        ${topTabs}
        <div class="quiz-toolbar">
          <div style="display:flex; gap:0.5rem; align-items:center; flex-wrap:wrap;">
            <span id="live-timer-pill" class="timer-pill" data-target="${ui.examMode ? targetTotal : (currentQ.targetSeconds || 25)}">
              ⏱ 用時 <span id="live-timer-readout">${formatSeconds(ui.timerSec)}</span>
              / 建議 ${formatSeconds(ui.examMode ? targetTotal : (currentQ.targetSeconds || 25))}
            </span>
            <button class="btn btn-secondary btn-sm" data-action="toggle-exam-mode">
              ${ui.examMode ? '目前：整回計時考模式（點擊切換即時對答案）' : '目前：逐題即時解析（點擊切換計時考模式）'}
            </button>
          </div>
          ${!ui.examMode ? `
            <div style="display:flex; gap:0.4rem; align-items:center;">
              <span style="font-size:0.85rem; color:var(--text-secondary);">第 ${ui.readingIndex + 1} / ${items.length} 題</span>
              <button class="btn btn-secondary btn-sm" data-action="reading-prev" ${ui.readingIndex === 0 ? 'disabled' : ''}>上一題</button>
              <button class="btn btn-primary btn-sm" data-action="reading-next" ${ui.readingIndex >= items.length - 1 ? 'disabled' : ''}>下一題</button>
            </div>
          ` : ''}
        </div>

        ${ui.examMode ? `
          <div class="question-stack">
            ${items.map((q, idx) => renderQuestionCardHtml({ ...q, numberLabel: String(101 + idx) }, { showFeedback: true })).join('')}
          </div>
          <div style="margin-top:1.2rem; display:flex; gap:0.75rem; justify-content:flex-end;">
            ${!ui.examSubmitted ? `
              <button id="btn-submit-exam" class="btn btn-primary" data-action="submit-exam">交卷批改並計算成績</button>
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
  const passageContent = ui.readingPart === 'part6'
    ? `
      <div class="doc-badge-bar">
        <span class="doc-type-label">${esc(set.docType)}</span>
        <span class="tag ${set.level === 'gold' ? 'tag-gold' : 'tag-foundation'}">${set.level === 'gold' ? '750–860+' : '550–700'}</span>
      </div>
      ${set.header ? `<div class="doc-meta-header">${esc(set.header)}</div>` : ''}
      <div class="doc-body">${set.passageHtml}</div>
    `
    : `
      <div class="doc-badge-bar">
        <span class="doc-type-label">${esc(set.docType)}</span>
        <span class="tag ${set.level === 'gold' ? 'tag-gold' : 'tag-foundation'}">${set.level === 'gold' ? '750–860+' : '550–700'}</span>
      </div>
      ${set.documents.map((doc, dIdx) => `
        ${dIdx > 0 ? '<hr class="doc-divider" />' : ''}
        <div style="font-size:0.78rem; font-weight:700; color:var(--brand-navy); margin-bottom:0.4rem;">${esc(doc.label)}</div>
        <div class="doc-body">${doc.contentHtml}</div>
      `).join('')}
    `;

  return `
    <section>
      ${topTabs}
      <div class="quiz-toolbar">
        <div style="display:flex; gap:0.5rem; align-items:center; flex-wrap:wrap;">
          <span id="live-timer-pill" class="timer-pill" data-target="${set.targetSeconds || 180}">
            ⏱ 本組用時 <span id="live-timer-readout">${formatSeconds(ui.timerSec)}</span>
            / 建議 ${formatSeconds(set.targetSeconds || 180)}
          </span>
          <button class="btn btn-secondary btn-sm" data-action="toggle-exam-mode">
            ${ui.examMode ? '模式：整組寫完統一對答案' : '模式：逐題即時看詳解'}
          </button>
        </div>
        <div style="display:flex; gap:0.4rem; align-items:center;">
          <span style="font-size:0.85rem; color:var(--text-secondary);">題組 ${ui.readingIndex + 1} / ${items.length}</span>
          <button class="btn btn-secondary btn-sm" data-action="reading-prev" ${ui.readingIndex === 0 ? 'disabled' : ''}>上一組</button>
          <button class="btn btn-primary btn-sm" data-action="reading-next" ${ui.readingIndex >= items.length - 1 ? 'disabled' : ''}>下一組</button>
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
// VIEW 4: 聽力模擬練習 (Part 1 - Part 4 Multi-Accent Audio)
// ==========================================================================
function getFilteredListeningSets() {
  return LISTENING_SETS.filter((s) => s.part === ui.listeningPart && matchesFilter(s));
}

function renderListeningView() {
  const sets = getFilteredListeningSets();
  if (ui.listeningIndex >= sets.length) ui.listeningIndex = 0;

  const topTabs = `
    <div class="page-title-row">
      <div>
        <h1 class="page-heading">多益聽力多口音訓練室</h1>
        <p class="page-subheading">自由切換美式、英式、澳洲口音與播放語速，訓練正式考場聽力辨音敏銳度。</p>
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
        <div class="surface-card">目前篩選條件下此大題無對應題組，請將上方篩選切換回「全部難度／全部主題」。</div>
      </section>
    `;
  }

  const set = sets[ui.listeningIndex];
  const effectiveAccent = state.prefs.accent === 'auto' ? (set.accentHint || 'en-US') : state.prefs.accent;
  const allAnswered = set.questions.every((q) => ui.sessionAnswers[q.id] !== undefined);

  return `
    <section>
      ${topTabs}
      <div class="audio-console">
        <div class="audio-controls-row">
          <div style="display:flex; align-items:center; gap:0.6rem; flex-wrap:wrap;">
            <button id="btn-play-listening" class="btn btn-primary" data-action="toggle-play-listening">
              ${ui.isPlayingAudio ? '⏹ 停止播放' : '▶ 播放聽力音檔'}
            </button>
            <select id="listening-accent-select" class="select-control" aria-label="選擇英語口音">
              <option value="auto" ${state.prefs.accent === 'auto' ? 'selected' : ''}>口音：依題庫擬真 (${effectiveAccent})</option>
              <option value="en-US" ${state.prefs.accent === 'en-US' ? 'selected' : ''}>口音：美式英語 (US)</option>
              <option value="en-GB" ${state.prefs.accent === 'en-GB' ? 'selected' : ''}>口音：英式英語 (UK)</option>
              <option value="en-AU" ${state.prefs.accent === 'en-AU' ? 'selected' : ''}>口音：澳洲英語 (AU)</option>
            </select>
            <select id="listening-rate-select" class="select-control" aria-label="選擇語速">
              <option value="0.85" ${Number(state.prefs.rate) === 0.85 ? 'selected' : ''}>語速：0.85x 精聽</option>
              <option value="1" ${Number(state.prefs.rate) === 1 ? 'selected' : ''}>語速：1.0x 正式考速</option>
              <option value="1.15" ${Number(state.prefs.rate) === 1.15 ? 'selected' : ''}>語速：1.15x 實戰強化</option>
            </select>
          </div>
          <div style="display:flex; align-items:center; gap:0.45rem;">
            <button class="btn btn-secondary btn-sm" data-action="toggle-transcript">
              ${ui.showTranscript || allAnswered ? '隱藏原文' : '顯示聽力原文輔助'}
            </button>
            <button class="btn btn-secondary btn-sm" data-action="listening-prev" ${ui.listeningIndex === 0 ? 'disabled' : ''}>上一題組</button>
            <button class="btn btn-secondary btn-sm" data-action="listening-next" ${ui.listeningIndex >= sets.length - 1 ? 'disabled' : ''}>下一題組</button>
          </div>
        </div>

        <h2 style="margin:0.9rem 0 0.35rem; font-size:1.05rem;">${esc(set.title)}</h2>

        ${set.sceneSvg ? `<div class="scene-frame">${set.sceneSvg}</div>` : ''}

        ${(ui.showTranscript || allAnswered) ? `
          <div class="transcript-box">
            <div style="font-size:0.78rem; font-weight:700; color:var(--text-muted); margin-bottom:0.4rem;">聽力錄音原文（點擊播放時會同步標示目前朗讀句）</div>
            ${set.audioLines.map((line, idx) => `
              <div class="transcript-line ${ui.activeAudioLine === idx ? 'speaking' : ''}" data-transcript-idx="${idx}">
                <strong>${esc(line.speaker)}:</strong> ${esc(line.text)}
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>

      <div class="question-stack">
        ${set.questions.map((q) => renderQuestionCardHtml(q, { showFeedback: true, blindOptions: Boolean(q.blindOptions) })).join('')}
      </div>
    </section>
  `;
}

// ==========================================================================
// VIEW 5: 錯題本自動收錄 & 重點收藏夾 (Mistake Notebook & Bookmarks)
// ==========================================================================
function renderNotebookView() {
  const unresolvedIds = getUnresolvedMistakeIds();
  const resolvedIds = Object.entries(state.mistakes)
    .filter(([id, m]) => m.resolved && QUESTION_INDEX.has(id))
    .map(([id]) => id);

  const savedWordIds = Object.keys(state.savedWords).filter((id) => isBookmarked(state.savedWords, id) && VOCAB_INDEX.has(id));
  const savedQuestionIds = Object.keys(state.savedQuestions).filter((id) => isBookmarked(state.savedQuestions, id) && QUESTION_INDEX.has(id));

  const headerHtml = `
    <div class="page-title-row">
      <div>
        <h1 class="page-heading">錯題本與重點收藏夾</h1>
        <p class="page-subheading">答錯的題目會自動記錄錯誤次數；在「錯題重練」中答對即可標記為已訂正。</p>
      </div>
      <div class="segmented-tabs" role="tablist">
        <button class="seg-btn ${ui.notebookTab === 'mistakes' ? 'active' : ''}" data-action="set-notebook-tab" data-tab="mistakes">待訂正 (${unresolvedIds.length})</button>
        <button class="seg-btn ${ui.notebookTab === 'resolved' ? 'active' : ''}" data-action="set-notebook-tab" data-tab="resolved">已訂正 (${resolvedIds.length})</button>
        <button class="seg-btn ${ui.notebookTab === 'savedWords' ? 'active' : ''}" data-action="set-notebook-tab" data-tab="savedWords">收藏單字 (${savedWordIds.length})</button>
        <button class="seg-btn ${ui.notebookTab === 'savedQuestions' ? 'active' : ''}" data-action="set-notebook-tab" data-tab="savedQuestions">收藏題目 (${savedQuestionIds.length})</button>
      </div>
    </div>
  `;

  // Retry Mode Interactive Quiz
  if (ui.retryMode && ui.retryQueue.length > 0) {
    const qId = ui.retryQueue[ui.retryCursor];
    const q = QUESTION_INDEX.get(qId);
    return `
      <section>
        ${headerHtml}
        <div class="quiz-toolbar">
          <span class="tag tag-part">錯題重練進度：${ui.retryCursor + 1} / ${ui.retryQueue.length}</span>
          <div style="display:flex; gap:0.5rem;">
            <button class="btn btn-secondary btn-sm" data-action="exit-retry">結束重練返回列表</button>
            ${ui.retryCursor < ui.retryQueue.length - 1 ? `<button class="btn btn-primary btn-sm" data-action="next-retry">下一題錯題</button>` : ''}
          </div>
        </div>
        ${q.parentSet && q.parentSet.passageHtml ? `<div class="passage-pane" style="margin-bottom:1rem;"><div class="doc-body">${q.parentSet.passageHtml}</div></div>` : ''}
        ${q.parentSet && q.parentSet.documents ? `<div class="passage-pane" style="margin-bottom:1rem;">${q.parentSet.documents.map((d) => `<div class="doc-body">${d.contentHtml}</div>`).join('<hr class="doc-divider"/>')}</div>` : ''}
        ${renderQuestionCardHtml(q, { showFeedback: true })}
      </section>
    `;
  }

  if (ui.notebookTab === 'mistakes') {
    if (!unresolvedIds.length) {
      return `
        <section>
          ${headerHtml}
          <div class="surface-card">太棒了！目前沒有待訂正的錯題。去「閱讀刷題」或「聽力訓練」挑戰更多題目吧！</div>
        </section>
      `;
    }

    return `
      <section>
        ${headerHtml}
        <div style="margin-bottom:1rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.6rem;">
          <span style="font-size:0.88rem; color:var(--text-secondary);">共 ${unresolvedIds.length} 題待複習消滅</span>
          <button id="btn-start-retry" class="btn btn-primary" data-action="start-retry">▶ 啟動錯題重練測驗</button>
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
                  <button class="btn btn-ghost btn-sm" data-action="mark-resolved" data-id="${id}">✓ 手動標為已學會</button>
                </div>
                <p class="q-stem">${esc(q.spokenPrompt || q.stem)}</p>
                <p style="font-size:0.86rem; color:var(--danger); margin:0.25rem 0;">上次誤選：${esc(q.options[m.lastChoice] || '—')}</p>
                <p style="font-size:0.86rem; color:var(--success); font-weight:600; margin:0.25rem 0;">正確答案：${esc(q.options[q.answer])}</p>
                <div class="explanation-panel" style="margin-top:0.65rem;">
                  <p><strong>詳解：</strong>${esc(q.explanation)}</p>
                  ${note ? `<p><strong>我的筆記：</strong>${esc(note)}</p>` : ''}
                </div>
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
                  <span class="tag" style="background:var(--success-soft); color:var(--success);">✓ 已訂正學會 · ${esc(q.part.toUpperCase())}</span>
                </div>
                <p class="q-stem">${esc(q.spokenPrompt || q.stem)}</p>
                <p style="font-size:0.86rem; color:var(--success); font-weight:600; margin:0;">正解：${esc(q.options[q.answer])}</p>
              </article>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }

  if (ui.notebookTab === 'savedWords') {
    if (!savedWordIds.length) {
      return `<section>${headerHtml}<div class="surface-card">尚未收藏任何單字，在單字卡右上角點擊「☆ 加入收藏」即可將重點單字收錄於此。</div></section>`;
    }
    return `
      <section>
        ${headerHtml}
        <div class="vocab-grid">
          ${savedWordIds.map((id) => {
            const v = VOCAB_INDEX.get(id);
            const note = state.notes[id]?.text || '';
            return `
              <article class="surface-card">
                <div class="card-top-bar">
                  <strong>${esc(v.word)} <span style="font-weight:400; color:var(--text-muted);">${esc(v.phonetic)}</span></strong>
                  <div style="display:flex; gap:0.35rem;">
                    <button class="audio-pill" data-action="speak-word" data-id="${v.id}">🔊</button>
                    <button class="btn btn-ghost btn-sm" data-action="toggle-bookmark" data-type="word" data-id="${v.id}">移除收藏</button>
                  </div>
                </div>
                <p style="color:var(--brand-navy); font-weight:700; margin:0.4rem 0;">${esc(v.pos)} ${esc(v.meaning)}</p>
                <p style="font-size:0.85rem; color:var(--text-secondary); margin:0;">${esc(v.example)}</p>
                ${note ? `<p style="font-size:0.8rem; color:var(--gold-text); margin:0.45rem 0 0;">筆記：${esc(note)}</p>` : ''}
              </article>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }

  // savedQuestions
  if (!savedQuestionIds.length) {
    return `<section>${headerHtml}<div class="surface-card">尚未收藏任何題目，作答時點擊「☆ 收藏題目」即可隨時回來複習。</div></section>`;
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
              <p style="font-size:0.88rem; color:var(--success); font-weight:600;">正解：${esc(q.options[q.answer])}</p>
              <div class="explanation-panel"><p>${esc(q.explanation)}</p></div>
            </article>
          `;
        }).join('')}
      </div>
    </section>
  `;
}

// ==========================================================================
// Main Render & Event Delegation
// ==========================================================================
function renderMain() {
  const root = document.getElementById('app-main');
  if (!root) return;

  if (ui.route === 'home') root.innerHTML = renderHomeView();
  else if (ui.route === 'vocab') root.innerHTML = renderVocabView();
  else if (ui.route === 'reading') root.innerHTML = renderReadingView();
  else if (ui.route === 'listening') root.innerHTML = renderListeningView();
  else if (ui.route === 'notebook') root.innerHTML = renderNotebookView();

  // Wire dynamic inputs inside views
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

  const accentSel = document.getElementById('listening-accent-select');
  if (accentSel) {
    accentSel.addEventListener('change', (e) => {
      state.prefs.accent = e.target.value;
      saveState(state);
      renderMain();
    });
  }

  const rateSel = document.getElementById('listening-rate-select');
  if (rateSel) {
    rateSel.addEventListener('change', (e) => {
      state.prefs.rate = Number(e.target.value);
      saveState(state);
    });
  }
}

function handleActionClick(btn) {
  const action = btn.dataset.action;
  if (!action) return;

  if (action === 'go-route') {
    navigate(btn.dataset.route);
    return;
  }

  if (action === 'set-vocab-mode') {
    ui.vocabMode = btn.dataset.mode;
    renderMain();
    return;
  }

  if (action === 'flip-card') {
    ui.cardFlipped = true;
    const card = VOCAB_INDEX.get(ui.currentCardId);
    if (card) {
      speakText(card.word, { accent: state.prefs.accent, rate: state.prefs.rate });
    }
    renderMain();
    return;
  }

  if (action === 'rate-card') {
    const rating = Number(btn.dataset.rating);
    if (!ui.currentCardId) return;
    const prevId = ui.currentCardId;
    reviewVocabCard(state, prevId, rating);
    const { queue } = getDueVocabQueue();
    const nextCandidate = queue.find((w) => w.id !== prevId) || queue[0];
    ui.currentCardId = nextCandidate ? nextCandidate.id : null;
    ui.cardFlipped = false;
    renderMain();
    scheduleBackgroundSync();
    return;
  }

  if (action === 'speak-word') {
    const v = VOCAB_INDEX.get(btn.dataset.id);
    if (v) speakText(v.word, { accent: state.prefs.accent, rate: state.prefs.rate });
    return;
  }

  if (action === 'speak-example') {
    const v = VOCAB_INDEX.get(btn.dataset.id);
    if (v) speakText(v.example, { accent: state.prefs.accent, rate: state.prefs.rate });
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

  if (action === 'set-reading-part') {
    ui.readingPart = btn.dataset.part;
    ui.readingIndex = 0;
    ui.sessionAnswers = {};
    ui.examSubmitted = false;
    startTimer();
    renderMain();
    return;
  }

  if (action === 'toggle-exam-mode') {
    ui.examMode = !ui.examMode;
    ui.sessionAnswers = {};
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

    ui.sessionAnswers[qId] = choiceIdx;

    if (!ui.examMode || ui.route !== 'reading') {
      const isCorrect = choiceIdx === q.answer;
      recordQuestionAttempt(state, qId, choiceIdx, isCorrect, ui.timerSec);
      updateNavBadges();
      if (!isCorrect) {
        showToast('已自動收錄至「錯題本」供日後重練');
      } else if (ui.retryMode) {
        showToast('訂正成功！本題已標記為學會');
      }
      scheduleBackgroundSync();
    }
    renderMain();
    return;
  }

  if (action === 'submit-exam') {
    stopTimer();
    ui.examSubmitted = true;
    const items = getFilteredReadingItems();
    const targetQuestions = ui.readingPart === 'part5'
      ? items
      : (items[ui.readingIndex]?.questions || []);

    let correctCount = 0;
    for (const q of targetQuestions) {
      const picked = ui.sessionAnswers[q.id];
      const isCorrect = picked === q.answer;
      if (isCorrect) correctCount += 1;
      if (picked !== undefined) {
        recordQuestionAttempt(state, q.id, picked, isCorrect, ui.timerSec);
      }
    }
    updateNavBadges();
    showToast(`批改完成：答對 ${correctCount} / ${targetQuestions.length} 題！`);
    renderMain();
    scheduleBackgroundSync();
    return;
  }

  if (action === 'reset-exam') {
    ui.sessionAnswers = {};
    ui.examSubmitted = false;
    startTimer();
    renderMain();
    return;
  }

  if (action === 'set-listening-part') {
    stopSpeech();
    ui.isPlayingAudio = false;
    ui.listeningPart = btn.dataset.part;
    ui.listeningIndex = 0;
    ui.showTranscript = false;
    renderMain();
    return;
  }

  if (action === 'listening-prev' || action === 'listening-next') {
    stopSpeech();
    ui.isPlayingAudio = false;
    ui.activeAudioLine = -1;
    ui.showTranscript = false;
    ui.listeningIndex += action === 'listening-next' ? 1 : -1;
    renderMain();
    return;
  }

  if (action === 'toggle-transcript') {
    ui.showTranscript = !ui.showTranscript;
    renderMain();
    return;
  }

  if (action === 'toggle-play-listening') {
    if (ui.isPlayingAudio) {
      stopSpeech();
      ui.isPlayingAudio = false;
      ui.activeAudioLine = -1;
      renderMain();
      return;
    }
    const sets = getFilteredListeningSets();
    const set = sets[ui.listeningIndex];
    if (!set) return;
    const accent = state.prefs.accent === 'auto' ? (set.accentHint || 'en-US') : state.prefs.accent;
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

  if (action === 'set-notebook-tab') {
    ui.notebookTab = btn.dataset.tab;
    ui.retryMode = false;
    renderMain();
    return;
  }

  if (action === 'mark-resolved') {
    const id = btn.dataset.id;
    if (state.mistakes[id]) {
      state.mistakes[id].resolved = true;
      state.mistakes[id].updatedAt = Date.now();
      saveState(state);
      updateNavBadges();
      showToast('已標記為學會並移至已訂正清單');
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
    for (const id of ids) delete ui.sessionAnswers[id];
    renderMain();
    return;
  }

  if (action === 'next-retry') {
    ui.retryCursor = Math.min(ui.retryQueue.length - 1, ui.retryCursor + 1);
    renderMain();
    return;
  }

  if (action === 'exit-retry') {
    ui.retryMode = false;
    renderMain();
  }
}

// ==========================================================================
// Cloud Sync & Backup Modal Wiring
// ==========================================================================
function setupSyncModal() {
  const modal = document.getElementById('sync-modal');
  const openBtn = document.getElementById('btn-open-sync');
  const closeBtn = document.getElementById('btn-close-sync');
  const tokenInput = document.getElementById('sync-token-input');
  const gistInput = document.getElementById('sync-gist-input');
  const pairInput = document.getElementById('sync-pair-code-input');
  const syncNowBtn = document.getElementById('btn-sync-now');
  const copyPairBtn = document.getElementById('btn-copy-pair');
  const applyPairBtn = document.getElementById('btn-apply-pair');
  const disconnectBtn = document.getElementById('btn-disconnect-sync');
  const exportBtn = document.getElementById('btn-export-json');
  const importInput = document.getElementById('input-import-json');
  const statusMsg = document.getElementById('sync-modal-status');

  const refreshModalFields = () => {
    syncCfg = loadSyncConfig();
    tokenInput.value = syncCfg.token || '';
    gistInput.value = syncCfg.gistId || '';
    if (syncCfg.lastSyncAt) {
      const dt = new Date(syncCfg.lastSyncAt).toLocaleString('zh-TW');
      statusMsg.textContent = `上次成功雲端同步時間：${dt}`;
    } else {
      statusMsg.textContent = '尚未連結雲端 Gist（本機自動儲存已隨時啟用）。';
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

  syncNowBtn?.addEventListener('click', async () => {
    const token = tokenInput.value.trim();
    const gistId = gistInput.value.trim();
    if (!token) {
      statusMsg.textContent = '⚠️ 請先貼上您的 GitHub Personal Access Token（勾選 gist 權限）。';
      return;
    }
    syncNowBtn.disabled = true;
    syncNowBtn.textContent = '同步處理中…';
    statusMsg.textContent = '正在連線至 GitHub Gist 並智慧合併跨裝置紀錄…';

    try {
      const res = await syncWithCloud(state, { ...syncCfg, token, gistId });
      state = res.state;
      syncCfg = loadSyncConfig();
      gistInput.value = res.gistId;
      applyThemeMode();
      updateSyncStatusBadge();
      updateNavBadges();
      renderMain();
      statusMsg.textContent = res.createdNew
        ? `✓ 已自動建立專屬私密雲端同步檔 (Gist ID: ${res.gistId})！`
        : `✓ 雙向合併同步完成！手機、平板與電腦進度已保持一致。`;
      showToast('雲端同步完成！');
    } catch (err) {
      statusMsg.textContent = `✗ ${err.message}`;
    } finally {
      syncNowBtn.disabled = false;
      syncNowBtn.textContent = '立即雙向雲端同步';
    }
  });

  copyPairBtn?.addEventListener('click', async () => {
    const token = tokenInput.value.trim();
    const gistId = gistInput.value.trim();
    if (!token) {
      showToast('請先設定並同步一次後再複製配對碼');
      return;
    }
    const code = btoa(unescape(encodeURIComponent(JSON.stringify({ t: token, g: gistId }))));
    try {
      await navigator.clipboard.writeText(code);
      showToast('已複製跨裝置配對碼！請在手機或平板貼上即可連結');
    } catch {
      pairInput.value = code;
      pairInput.select();
      showToast('配對碼已產生於輸入框，請手動複製');
    }
  });

  applyPairBtn?.addEventListener('click', () => {
    const raw = pairInput.value.trim();
    if (!raw) return;
    try {
      const decoded = JSON.parse(decodeURIComponent(escape(atob(raw))));
      if (decoded.t) {
        tokenInput.value = decoded.t;
        gistInput.value = decoded.g || '';
        pairInput.value = '';
        showToast('配對碼解析成功！請點擊「立即雙向雲端同步」載入進度');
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
    showToast('已清除本機上的雲端連結憑證');
  });

  exportBtn?.addEventListener('click', () => {
    exportStateAsJson(state);
    showToast('已下載本機備份檔 (.json)');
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
        updateNavBadges();
        renderMain();
        showToast('備份檔匯入並智慧合併成功！');
      } catch {
        showToast('匯入失敗：請選擇有效的 JSON 備份檔');
      }
      importInput.value = '';
    };
    reader.readAsText(file);
  });
}

// ==========================================================================
// Initialization & Keyboard Shortcuts
// ==========================================================================
function init() {
  applyThemeMode();
  updateSyncStatusBadge();
  updateNavBadges();

  // Populate Global Filters
  const levelSel = document.getElementById('global-level-filter');
  const themeSel = document.getElementById('global-theme-filter');

  if (levelSel) {
    levelSel.innerHTML = Object.values(LEVELS)
      .map((l) => `<option value="${l.id}" ${state.prefs.level === l.id ? 'selected' : ''}>難度：${esc(l.label)}</option>`)
      .join('');
    levelSel.addEventListener('change', (e) => {
      state.prefs.level = e.target.value;
      saveState(state);
      ui.currentCardId = null;
      ui.readingIndex = 0;
      ui.listeningIndex = 0;
      renderMain();
    });
  }

  if (themeSel) {
    themeSel.innerHTML = `<option value="all">主題：全部六大商務情境</option>` +
      Object.values(THEMES)
        .map((t) => `<option value="${t.id}" ${state.prefs.theme === t.id ? 'selected' : ''}>主題：${esc(t.label)}</option>`)
        .join('');
    themeSel.addEventListener('change', (e) => {
      state.prefs.theme = e.target.value;
      saveState(state);
      ui.currentCardId = null;
      ui.readingIndex = 0;
      ui.listeningIndex = 0;
      renderMain();
    });
  }

  // Theme Toggle
  document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
    state.prefs.themeMode = state.prefs.themeMode === 'dark' ? 'light' : 'dark';
    saveState(state);
    applyThemeMode();
  });

  // Navigation clicks (Desktop + Mobile Bottom Bar)
  document.querySelectorAll('[data-nav-route]').forEach((btn) => {
    btn.addEventListener('click', () => navigate(btn.dataset.navRoute));
  });

  // Delegated clicks inside #app-main
  document.getElementById('app-main')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (btn) handleActionClick(btn);
  });

  // Keyboard shortcuts for Desktop & iPad external keyboard!
  window.addEventListener('keydown', (e) => {
    if (e.target.matches('input, textarea, select')) return;
    if (ui.route === 'vocab' && ui.vocabMode === 'srs') {
      if (e.code === 'Space' && !ui.cardFlipped) {
        e.preventDefault();
        ui.cardFlipped = true;
        const card = VOCAB_INDEX.get(ui.currentCardId);
        if (card) speakText(card.word, { accent: state.prefs.accent, rate: state.prefs.rate });
        renderMain();
      } else if (ui.cardFlipped && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        const prevId = ui.currentCardId;
        if (!prevId) return;
        reviewVocabCard(state, prevId, Number(e.key));
        const { queue } = getDueVocabQueue();
        const nextCandidate = queue.find((w) => w.id !== prevId) || queue[0];
        ui.currentCardId = nextCandidate ? nextCandidate.id : null;
        ui.cardFlipped = false;
        renderMain();
        scheduleBackgroundSync();
      }
    }
  });

  setupSyncModal();
  renderMain();

  // Register Service Worker for Offline PWA use on Mobile/Tablet/Desktop
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

document.addEventListener('DOMContentLoaded', init);
