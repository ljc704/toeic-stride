// Multi-Accent Web Speech API Engine for TOEIC Vocabulary & Listening (US / UK / AU)

let cachedVoices = [];
let stopRequested = false;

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
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}

function pickVoice(targetLang = 'en-US', speakerRole = '') {
  const voices = refreshVoices();
  if (!voices.length) return null;

  const normalized = targetLang.toLowerCase();
  // Exact locale match (e.g., en-US, en-GB, en-AU)
  let candidates = voices.filter((v) => v.lang && v.lang.toLowerCase().replace('_', '-').startsWith(normalized));

  // Fallback to any English voice
  if (!candidates.length) {
    candidates = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('en'));
  }
  if (!candidates.length) return null;

  // Prefer natural / enhanced voices when available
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

export function speakText(text, { accent = 'en-US', rate = 1.0, speaker = '', onEnd = null } = {}) {
  if (!isSpeechSupported()) {
    if (onEnd) onEnd();
    return;
  }
  stopSpeech();
  stopRequested = false;

  const cleanText = text.replace(/^\([A-D]\)\s*/i, (m) => `${m.replace(/[()]/g, '')}. `);
  const utter = new SpeechSynthesisUtterance(cleanText);
  const lang = accent === 'auto' ? 'en-US' : accent;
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

    const cleanText = line.text.replace(/^\([A-D]\)\s*/i, (m) => `Option ${m.replace(/[()]/g, '')}. `);
    const utter = new SpeechSynthesisUtterance(cleanText);
    const lang = accent === 'auto' ? 'en-US' : accent;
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
      setTimeout(playNext, 360);
    };

    utter.onerror = () => {
      index += 1;
      playNext();
    };

    window.speechSynthesis.speak(utter);
  };

  playNext();
}
