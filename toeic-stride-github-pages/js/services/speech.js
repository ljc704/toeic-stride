// Multi-Accent Web Speech & PRO Shadowing Engine for TOEIC Stride (Random US / UK / AU / CA)

export const TOEIC_ACCENTS = ['en-US', 'en-GB', 'en-AU', 'en-CA'];
export const ACCENT_LABELS = {
  'en-US': '美式 (US)',
  'en-GB': '英式 (UK)',
  'en-AU': '澳洲 (AU)',
  'en-CA': '加拿大 (CA)'
};

export function pickRandomToeicAccent() {
  return TOEIC_ACCENTS[Math.floor(Math.random() * TOEIC_ACCENTS.length)];
}

function resolveAccent(accent) {
  if (!accent || accent === 'random' || accent === 'auto') {
    return pickRandomToeicAccent();
  }
  return accent;
}

let cachedVoices = [];
let stopRequested = false;
let activeTimer = null;

// Shadowing state
let activeRecognition = null;
let activeMediaRecorder = null;
let activeMediaStream = null;

function refreshVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const list = window.speechSynthesis.getVoices();
  if (list && list.length > 0) {
    cachedVoices = list;
  }
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoices();
  window.speechSynthesis.onvoiceschanged = () => {
    refreshVoices();
  };
}

export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeech() {
  stopRequested = true;
  if (activeTimer) {
    clearTimeout(activeTimer);
    activeTimer = null;
  }
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}

function pickVoice(targetLang = 'en-US', speakerRole = '') {
  const voices = refreshVoices();
  if (!voices.length) return null;

  const normalized = targetLang.toLowerCase();
  let candidates = voices.filter((v) => v.lang && v.lang.toLowerCase().replace('_', '-').startsWith(normalized));

  if (!candidates.length) {
    candidates = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('en'));
  }
  if (!candidates.length) return null;

  const preferred = candidates.sort((a, b) => {
    const score = (v) => {
      const n = v.name.toLowerCase();
      let s = 0;
      if (n.includes('natural') || n.includes('premium') || n.includes('google') || n.includes('siri')) s += 3;
      if (speakerRole === 'Woman' && (n.includes('female') || n.includes('samantha') || n.includes('victoria') || n.includes('karen') || n.includes('serena'))) s += 2;
      if (speakerRole === 'Man' && (n.includes('male') || n.includes('daniel') || n.includes('alex') || n.includes('arthur') || n.includes('gordon'))) s += 2;
      return s;
    };
    return score(b) - score(a);
  });

  return preferred[0];
}

function normalizeSpokenOptionPrefix(text, asOption = false) {
  if (asOption) {
    return text.replace(/^\([A-D]\)\s*/i, (m) => `Option ${m.replace(/[()]/g, '')}. `);
  }
  return text.replace(/^\([A-D]\)\s*/i, (m) => `${m.replace(/[()]/g, '')}. `);
}

export function speakText(text, { accent = 'en-US', rate = 1.0, speaker = '', onEnd = null } = {}) {
  if (!isSpeechSupported()) {
    if (onEnd) onEnd();
    return;
  }
  stopSpeech();
  stopRequested = false;

  const cleanText = normalizeSpokenOptionPrefix(text, false);
  const utter = new SpeechSynthesisUtterance(cleanText);
  const lang = resolveAccent(accent);
  utter.lang = lang;
  utter.rate = rate;

  if (speaker === 'Man' || speaker === 'Speaker B') utter.pitch = 0.9;
  else if (speaker === 'Woman') utter.pitch = 1.12;
  else utter.pitch = 1.0;

  const voice = pickVoice(lang, speaker);
  if (voice) utter.voice = voice;

  utter.onend = () => {
    if (onEnd) onEnd();
  };
  utter.onerror = () => {
    if (onEnd) onEnd();
  };

  window.speechSynthesis.speak(utter);
}

export function speakChineseText(text, { rate = 1.05, onEnd = null } = {}) {
  if (!isSpeechSupported() || !text) {
    if (onEnd) setTimeout(onEnd, 900);
    return;
  }
  stopSpeech();
  stopRequested = false;

  const voices = refreshVoices();
  const zhVoice =
    voices.find((v) => v.lang && v.lang.toLowerCase().replace('_', '-').startsWith('zh-tw')) ||
    voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('zh'));

  if (!zhVoice) {
    activeTimer = setTimeout(() => {
      if (!stopRequested && onEnd) onEnd();
    }, 1100);
    return;
  }

  const utter = new SpeechSynthesisUtterance(String(text).replace(/[；;]/g, '，'));
  utter.lang = zhVoice.lang || 'zh-TW';
  utter.voice = zhVoice;
  utter.rate = rate;
  utter.onend = () => {
    if (!stopRequested && onEnd) onEnd();
  };
  utter.onerror = () => {
    if (!stopRequested && onEnd) onEnd();
  };
  window.speechSynthesis.speak(utter);
}

/**
 * PRO Feature: Infinite Single-Sentence Loop (abceed-style Intensive Listening)
 */
export function loopSingleLine(
  line,
  { accent = 'en-US', rate = 1.0, pauseMs = 720, onCycle = null, onStop = null } = {}
) {
  if (!isSpeechSupported() || !line) {
    if (onStop) onStop();
    return;
  }
  stopSpeech();
  stopRequested = false;

  let cycle = 0;

  const speakOnce = () => {
    if (stopRequested) {
      if (onStop) onStop();
      return;
    }
    cycle += 1;
    if (onCycle) onCycle(cycle);

    const cleanText = normalizeSpokenOptionPrefix(line.text, true);
    const utter = new SpeechSynthesisUtterance(cleanText);
    const lang = resolveAccent(accent);
    utter.lang = lang;
    utter.rate = rate;

    if (line.speaker === 'Man' || line.speaker === 'Speaker B') utter.pitch = 0.88;
    else if (line.speaker === 'Woman') utter.pitch = 1.14;
    else utter.pitch = 1.0;

    const voice = pickVoice(lang, line.speaker);
    if (voice) utter.voice = voice;

    utter.onend = () => {
      if (stopRequested) {
        if (onStop) onStop();
        return;
      }
      activeTimer = setTimeout(speakOnce, pauseMs);
    };

    utter.onerror = () => {
      if (onStop) onStop();
    };

    window.speechSynthesis.speak(utter);
  };

  speakOnce();
}

export function speakDialogue(lines, { accent = 'en-US', rate = 1.0, onLineChange = null, onComplete = null } = {}) {
  if (!isSpeechSupported() || !lines || !lines.length) {
    if (onComplete) onComplete();
    return;
  }
  stopSpeech();
  stopRequested = false;

  let index = 0;

  const playNext = () => {
    if (stopRequested || index >= lines.length) {
      if (onLineChange) onLineChange(-1);
      if (onComplete) onComplete();
      return;
    }

    const line = lines[index];
    if (onLineChange) onLineChange(index);

    const cleanText = normalizeSpokenOptionPrefix(line.text, true);
    const utter = new SpeechSynthesisUtterance(cleanText);
    const lang = resolveAccent(accent);
    utter.lang = lang;
    utter.rate = rate;

    if (line.speaker === 'Man' || line.speaker === 'Speaker B') utter.pitch = 0.88;
    else if (line.speaker === 'Woman') utter.pitch = 1.14;
    else utter.pitch = 1.0;

    const voice = pickVoice(lang, line.speaker);
    if (voice) utter.voice = voice;

    utter.onend = () => {
      if (stopRequested) {
        if (onLineChange) onLineChange(-1);
        if (onComplete) onComplete();
        return;
      }
      index += 1;
      activeTimer = setTimeout(playNext, 360);
    };

    utter.onerror = () => {
      index += 1;
      playNext();
    };

    window.speechSynthesis.speak(utter);
  };

  playNext();
}

/**
 * Evaluate spoken transcript vs target sentence words
 */
export function scoreShadowingMatch(targetText, spokenTranscript = '') {
  const cleanTarget = targetText.replace(/^\([A-D]\)\s*/i, '').trim();
  const rawTokens = cleanTarget.split(/\s+/).filter(Boolean);
  const norm = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, '');

  const spokenSet = new Set(
    spokenTranscript
      .split(/\s+/)
      .map(norm)
      .filter(Boolean)
  );

  let matched = 0;
  let totalScorable = 0;

  const wordDiff = rawTokens.map((token) => {
    const key = norm(token);
    if (!key) return { token, hit: true };
    totalScorable += 1;
    const hit = spokenSet.has(key);
    if (hit) matched += 1;
    return { token, hit };
  });

  const score = totalScorable > 0 ? Math.round((matched / totalScorable) * 100) : 0;
  return {
    score,
    spokenTranscript: spokenTranscript.trim(),
    wordDiff
  };
}

export function stopShadowingCapture() {
  if (activeRecognition) {
    try {
      activeRecognition.stop();
    } catch {
      // ignore
    }
    activeRecognition = null;
  }
  if (activeMediaRecorder && activeMediaRecorder.state !== 'inactive') {
    try {
      activeMediaRecorder.stop();
    } catch {
      // ignore
    }
  }
  activeMediaRecorder = null;
  if (activeMediaStream) {
    activeMediaStream.getTracks().forEach((t) => t.stop());
    activeMediaStream = null;
  }
}

/**
 * PRO Feature: Voice Shadowing Recorder + Live Speech Recognition Scoring
 */
export async function startShadowingCapture(
  targetText,
  { accent = 'en-US', onTranscript = null, onAudioReady = null, onError = null, onFinish = null } = {}
) {
  stopSpeech();
  stopShadowingCapture();

  const SpeechRec = typeof window !== 'undefined'
    ? (window.SpeechRecognition || window.webkitSpeechRecognition)
    : null;

  let transcriptBuffer = '';
  let hasMedia = false;

  if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      activeMediaStream = stream;
      hasMedia = true;
      const chunks = [];
      const recorder = new MediaRecorder(stream);
      activeMediaRecorder = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        if (chunks.length > 0 && onAudioReady) {
          const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
          const audioUrl = URL.createObjectURL(blob);
          onAudioReady(audioUrl);
        }
        if (activeMediaStream) {
          activeMediaStream.getTracks().forEach((t) => t.stop());
          activeMediaStream = null;
        }
        if (!SpeechRec && onFinish) {
          onFinish({ recognized: false, transcript: '' });
        }
      };

      recorder.start();
    } catch (err) {
      if (!SpeechRec) {
        if (onError) onError('無法存取麥克風權限，請允許瀏覽器使用麥克風以進行跟讀錄音。');
        return false;
      }
    }
  }

  if (SpeechRec) {
    try {
      const rec = new SpeechRec();
      activeRecognition = rec;
      rec.lang = accent === 'auto' ? 'en-US' : accent;
      rec.interimResults = true;
      rec.continuous = true;

      rec.onresult = (event) => {
        let combined = '';
        for (let i = 0; i < event.results.length; i++) {
          combined += `${event.results[i][0].transcript} `;
        }
        transcriptBuffer = combined.trim();
        if (onTranscript) {
          onTranscript(scoreShadowingMatch(targetText, transcriptBuffer));
        }
      };

      rec.onerror = () => {
        // Keep audio recording fallback working smoothly
      };

      rec.onend = () => {
        activeRecognition = null;
        if (activeMediaRecorder && activeMediaRecorder.state !== 'inactive') {
          try {
            activeMediaRecorder.stop();
          } catch {
            // ignore
          }
        }
        if (onFinish) {
          onFinish({
            recognized: Boolean(transcriptBuffer),
            result: scoreShadowingMatch(targetText, transcriptBuffer)
          });
        }
      };

      rec.start();
      return true;
    } catch {
      // Fallback to MediaRecorder only
    }
  }

  if (!hasMedia) {
    if (onError) onError('此瀏覽器目前不支援語音跟讀錄音，建議使用 Chrome、Edge 或 Safari。');
    return false;
  }

  return true;
}
