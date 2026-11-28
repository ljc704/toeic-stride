// AI Weakness Diagnostics, 7-Axis Capability Radar, Pace Analysis & Flagship SVG Charts

import { estimateToeicScore, getTodayKey } from './storage.js';

export function getTargetSecondsForQuestion(q) {
  if (!q) return 30;
  if (q.targetSeconds) return Number(q.targetSeconds);
  if (q.parentSet?.targetSeconds && q.parentSet?.questions?.length) {
    return Math.max(15, Math.round(q.parentSet.targetSeconds / q.parentSet.questions.length));
  }
  const partDefaults = {
    part1: 15,
    part2: 15,
    part3: 25,
    part4: 25,
    part5: 22,
    part6: 35,
    part7: 48
  };
  return partDefaults[q.part] || 30;
}

export function computeExamCountdown(examDateStr) {
  if (!examDateStr) {
    return {
      hasDate: false,
      daysLeft: null,
      badge: '設定考試日',
      detail: '設定正式考期，啟動每日倒數配速規劃'
    };
  }
  const today = new Date(`${getTodayKey()}T00:00:00`);
  const target = new Date(`${examDateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) {
    return {
      hasDate: false,
      daysLeft: null,
      badge: '設定考試日',
      detail: '設定正式考期，啟動每日倒數配速規劃'
    };
  }
  const diffDays = Math.round((target.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
  if (diffDays > 0) {
    return {
      hasDate: true,
      daysLeft: diffDays,
      badge: `D-${diffDays}`,
      detail: diffDays <= 14 ? '考前黃金衝刺期 · 優先清零錯題與超時題' : `距離 ${examDateStr} 正式測驗還有 ${diffDays} 天`
    };
  }
  if (diffDays === 0) {
    return {
      hasDate: true,
      daysLeft: 0,
      badge: 'D-Day',
      detail: '今天就是正式考試日！穩住配速、發揮實力'
    };
  }
  return {
    hasDate: true,
    daysLeft: diffDays,
    badge: `已過 ${Math.abs(diffDays)} 天`,
    detail: '點擊更新下一場多益報考日期'
  };
}

export function computeFullDiagnostics(state, { vocabList, questionIndex }) {
  const est = estimateToeicScore(state);
  const targetScore = state.prefs?.targetScore || 860;
  const targetBenchmarkPct = Math.max(45, Math.min(96, Math.round(((targetScore - 350) / 640) * 100)));

  const stats = state.questionStats || {};
  const allQuestions = Array.from(questionIndex.values());

  const scoreDimensionForParts = (parts, fallbackBase = 48) => {
    const pool = allQuestions.filter((q) => parts.includes(q.part));
    const attempted = pool.filter((q) => stats[q.id]);
    if (!attempted.length) {
      return {
        pct: fallbackBase,
        attempted: 0,
        total: pool.length,
        acc: null
      };
    }
    const correct = attempted.filter((q) => stats[q.id].correct).length;
    const acc = correct / attempted.length;
    const coverage = Math.min(1, attempted.length / Math.max(3, Math.ceil(pool.length * 0.6)));
    // Blend accuracy with coverage confidence so 1 lucky click doesn't instantly show 100%
    const blended = Math.round((acc * 82 + coverage * 18) * (0.65 + 0.35 * coverage) + fallbackBase * (1 - (0.65 + 0.35 * coverage)));
    return {
      pct: Math.max(18, Math.min(99, blended)),
      attempted: attempted.length,
      total: pool.length,
      acc: Math.round(acc * 100)
    };
  };

  const p12 = scoreDimensionForParts(['part1', 'part2'], 52);
  const p34 = scoreDimensionForParts(['part3', 'part4'], 46);
  const p5 = scoreDimensionForParts(['part5'], 50);
  const p6 = scoreDimensionForParts(['part6'], 47);
  const p7 = scoreDimensionForParts(['part7'], 44);

  // Vocab mastery dimension
  const srsValues = Object.values(state.srs || {});
  const masteredWords = srsValues.filter((w) => w.interval >= 3).length;
  const learningWords = srsValues.filter((w) => w.interval > 0 && w.interval < 3).length;
  const vocabPct = srsValues.length === 0
    ? 45
    : Math.min(99, Math.max(25, Math.round(35 + ((masteredWords + learningWords * 0.5) / Math.max(1, vocabList.length)) * 68)));

  // Pace efficiency dimension
  const timedAttempts = Object.entries(stats)
    .filter(([id, s]) => questionIndex.has(id) && s.lastTimeSec > 0)
    .map(([id, s]) => {
      const q = questionIndex.get(id);
      const tSec = s.targetSec || getTargetSecondsForQuestion(q);
      const over = s.lastTimeSec > tSec;
      return {
        id,
        q,
        lastTimeSec: s.lastTimeSec,
        targetSec: tSec,
        deltaSec: s.lastTimeSec - tSec,
        overPace: over,
        correct: s.correct
      };
    });

  const onPaceCount = timedAttempts.filter((x) => !x.overPace).length;
  const pacePct = timedAttempts.length === 0
    ? 50
    : Math.max(20, Math.min(99, Math.round((onPaceCount / timedAttempts.length) * 100)));

  const overPaceItems = timedAttempts
    .filter((x) => x.overPace)
    .sort((a, b) => b.deltaSec - a.deltaSec);

  const avgDeltaSec = timedAttempts.length > 0
    ? Math.round(timedAttempts.reduce((acc, x) => acc + x.deltaSec, 0) / timedAttempts.length)
    : 0;

  const dimensions = [
    { key: 'p12', label: 'P1–2 短句辨音', short: 'P1–2 辨音', pct: p12.pct, acc: p12.acc, attempted: p12.attempted, route: 'listening', part: 'part1' },
    { key: 'p34', label: 'P3–4 商務對話', short: 'P3–4 對話', pct: p34.pct, acc: p34.acc, attempted: p34.attempted, route: 'listening', part: 'part3' },
    { key: 'p5', label: 'P5 文法詞性', short: 'P5 文法', pct: p5.pct, acc: p5.acc, attempted: p5.attempted, route: 'reading', part: 'part5' },
    { key: 'p6', label: 'P6 段落脈絡', short: 'P6 克漏字', pct: p6.pct, acc: p6.acc, attempted: p6.attempted, route: 'reading', part: 'part6' },
    { key: 'p7', label: 'P7 多篇閱讀', short: 'P7 雙篇', pct: p7.pct, acc: p7.acc, attempted: p7.attempted, route: 'reading', part: 'part7' },
    { key: 'vocab', label: '商務核心字彙', short: '核心字彙', pct: vocabPct, acc: null, attempted: srsValues.length, route: 'vocab', part: null },
    { key: 'pace', label: '實戰配速穩定', short: '作答配速', pct: pacePct, acc: timedAttempts.length ? pacePct : null, attempted: timedAttempts.length, route: 'reading', part: 'part5' }
  ];

  // Rank weakest dimensions relative to target benchmark
  const sortedWeak = [...dimensions].sort((a, b) => a.pct - b.pct);
  const topWeak = sortedWeak.slice(0, 3);

  // Build Smart AI Drill Queue (5 questions):
  // 1. Unresolved mistakes
  // 2. Over-pace slow questions
  // 3. Unattempted questions from weakest question parts
  const drillSet = new Set();
  const unresolvedIds = Object.entries(state.mistakes || {})
    .filter(([id, m]) => !m.resolved && questionIndex.has(id))
    .sort((a, b) => (b[1].wrongCount || 0) - (a[1].wrongCount || 0))
    .map(([id]) => id);

  for (const id of unresolvedIds) {
    if (drillSet.size >= 5) break;
    drillSet.add(id);
  }

  for (const item of overPaceItems) {
    if (drillSet.size >= 5) break;
    drillSet.add(item.id);
  }

  const weakQuestionDims = sortedWeak.filter((d) => d.part);
  for (const dim of weakQuestionDims) {
    const candidates = allQuestions.filter((q) => {
      if (dim.key === 'p12') return q.part === 'part1' || q.part === 'part2';
      if (dim.key === 'p34') return q.part === 'part3' || q.part === 'part4';
      return q.part === dim.part;
    });
    // Prefer unattempted first, then previously missed
    candidates.sort((a, b) => {
      const sa = stats[a.id];
      const sb = stats[b.id];
      if (!sa && sb) return -1;
      if (sa && !sb) return 1;
      return 0;
    });
    for (const c of candidates) {
      if (drillSet.size >= 5) break;
      drillSet.add(c.id);
    }
  }

  for (const q of allQuestions) {
    if (drillSet.size >= 5) break;
    drillSet.add(q.id);
  }

  const totalAttemptedQ = Object.keys(stats).length;
  const coachHeadline = totalAttemptedQ === 0 && srsValues.length === 0
    ? 'AI 教練待命中：完成首輪 5 題特訓即可解鎖精準落點與弱點雷達'
    : `優先提分關鍵：補強「${topWeak[0].label}」與「${topWeak[1].label}」可最快拉近 ${targetScore} 分目標`;

  return {
    est,
    targetScore,
    targetBenchmarkPct,
    dimensions,
    topWeak,
    coachHeadline,
    recommendedDrillIds: Array.from(drillSet),
    paceSummary: {
      attemptedCount: timedAttempts.length,
      onPaceCount,
      onPacePct: timedAttempts.length ? Math.round((onPaceCount / timedAttempts.length) * 100) : null,
      avgDeltaSec,
      overPaceItems
    }
  };
}

/**
 * Flagship 240-Degree Arc Score Gauge SVG (Santa / abceed style)
 */
export function renderScoreGaugeSvg({ score, targetScore = 860 }) {
  const cx = 110;
  const cy = 104;
  const r = 78;
  const startDeg = 150; // bottom-left
  const sweepDeg = 240; // clockwise to 390 (30 deg bottom-right)

  const toXY = (deg, radius = r) => {
    const rad = (deg * Math.PI) / 180;
    return {
      x: (cx + radius * Math.cos(rad)).toFixed(2),
      y: (cy + radius * Math.sin(rad)).toFixed(2)
    };
  };

  const describeArc = (fromDeg, toDeg) => {
    const p1 = toXY(fromDeg);
    const p2 = toXY(toDeg);
    const largeArc = toDeg - fromDeg > 180 ? 1 : 0;
    return `M ${p1.x} ${p1.y} A ${r} ${r} 0 ${largeArc} 1 ${p2.x} ${p2.y}`;
  };

  const normScore = (s) => Math.max(0, Math.min(1, ((s || 400) - 300) / (990 - 300)));
  const currentRatio = score ? normScore(score) : 0.14;
  const targetRatio = normScore(targetScore);

  const trackPath = describeArc(startDeg, startDeg + sweepDeg);
  const progressEndDeg = startDeg + Math.max(8, sweepDeg * currentRatio);
  const progressPath = describeArc(startDeg, progressEndDeg);

  const targetDeg = startDeg + sweepDeg * targetRatio;
  const tInner = toXY(targetDeg, r - 9);
  const tOuter = toXY(targetDeg, r + 9);

  return `
    <svg viewBox="0 0 220 176" class="score-gauge-svg" role="img" aria-label="預估多益分數儀表 ${score || '尚未測驗'} 分，目標 ${targetScore} 分">
      <defs>
        <linearGradient id="gaugeArcGrad" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#38bdf8" />
          <stop offset="55%" stop-color="#60a5fa" />
          <stop offset="100%" stop-color="#f5b942" />
        </linearGradient>
      </defs>
      <path d="${trackPath}" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="12" stroke-linecap="round" />
      <path d="${progressPath}" fill="none" stroke="url(#gaugeArcGrad)" stroke-width="12" stroke-linecap="round" />
      <line x1="${tInner.x}" y1="${tInner.y}" x2="${tOuter.x}" y2="${tOuter.y}" stroke="#f5b942" stroke-width="3" stroke-linecap="round" />
      <text x="${cx}" y="${cy - 18}" text-anchor="middle" fill="rgba(255,255,255,0.68)" font-size="11" font-weight="600">AI 預估多益總分</text>
      <text x="${cx}" y="${cy + 16}" text-anchor="middle" fill="#ffffff" font-family="JetBrains Mono, monospace" font-size="${score ? '36' : '24'}" font-weight="700">${score ? score : '待測驗'}</text>
      <text x="${cx}" y="${cy + 36}" text-anchor="middle" fill="rgba(255,255,255,0.62)" font-family="JetBrains Mono, monospace" font-size="11" font-weight="600">/ 990 · 目標 ${targetScore}</text>
    </svg>
  `;
}

/**
 * 7-Axis Capability Radar SVG with Target Benchmark Overlay
 */
export function renderRadarSvg(dimensions, targetPct = 80) {
  const cx = 185;
  const cy = 148;
  const maxR = 96;
  const count = dimensions.length;

  const vertex = (i, pct) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count;
    const radius = (Math.max(0, Math.min(100, pct)) / 100) * maxR;
    return {
      x: (cx + radius * Math.cos(angle)).toFixed(1),
      y: (cy + radius * Math.sin(angle)).toFixed(1),
      angle
    };
  };

  const ringPolygons = [25, 50, 75, 100].map((lv) => {
    const pts = dimensions.map((_, i) => {
      const p = vertex(i, lv);
      return `${p.x},${p.y}`;
    }).join(' ');
    return `<polygon points="${pts}" class="radar-grid-ring" />`;
  }).join('');

  const spokes = dimensions.map((_, i) => {
    const p = vertex(i, 100);
    return `<line x1="${cx}" y1="${cy}" x2="${p.x}" y2="${p.y}" class="radar-spoke" />`;
  }).join('');

  const targetPts = dimensions.map((_, i) => {
    const p = vertex(i, targetPct);
    return `${p.x},${p.y}`;
  }).join(' ');

  const userPts = dimensions.map((d, i) => {
    const p = vertex(i, d.pct);
    return `${p.x},${p.y}`;
  }).join(' ');

  const dotsAndLabels = dimensions.map((d, i) => {
    const dot = vertex(i, d.pct);
    const lbl = vertex(i, 126);
    const cos = Math.cos(lbl.angle);
    const anchor = Math.abs(cos) < 0.22 ? 'middle' : cos > 0 ? 'start' : 'end';
    return `
      <circle cx="${dot.x}" cy="${dot.y}" r="4.2" class="radar-dot" />
      <text x="${lbl.x}" y="${lbl.y}" text-anchor="${anchor}" dominant-baseline="middle" class="radar-axis-label">
        ${d.short} ${d.pct}%
      </text>
    `;
  }).join('');

  return `
    <svg viewBox="0 0 370 296" class="radar-svg" role="img" aria-label="七大題型能力雷達圖">
      ${ringPolygons}
      ${spokes}
      <polygon points="${targetPts}" class="radar-target-poly" />
      <polygon points="${userPts}" class="radar-user-poly" />
      ${dotsAndLabels}
    </svg>
  `;
}

/**
 * Predicted TOEIC Score Growth Curve SVG
 */
export function renderScoreTrendSvg(scoreHistory = {}, currentScore = null, targetScore = 860) {
  const entries = Object.entries(scoreHistory || {})
    .filter(([, v]) => v && v.score)
    .sort((a, b) => a[0].localeCompare(b[0]));

  const pointsData = entries.map(([date, v]) => ({
    label: date.slice(5), // MM-DD
    score: v.score
  }));

  if (pointsData.length === 0 && currentScore) {
    pointsData.push({ label: getTodayKey().slice(5), score: currentScore });
  }

  // If only 1 point exists, show a clean initial baseline anchor so the curve is visually informative
  if (pointsData.length === 1) {
    const firstScore = pointsData[0].score;
    const baseScore = Math.max(400, firstScore - 25);
    pointsData.unshift({ label: '起始基準', score: baseScore });
  }

  const w = 520;
  const h = 195;
  const padL = 44;
  const padR = 24;
  const padT = 22;
  const padB = 32;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const yForScore = (s) => {
    const clamped = Math.max(400, Math.min(990, s));
    const ratio = (clamped - 400) / (990 - 400);
    return Number((padT + plotH * (1 - ratio)).toFixed(1));
  };

  const gridLevels = [450, 600, 750, 900];
  const gridHtml = gridLevels.map((lv) => {
    const y = yForScore(lv);
    return `
      <line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" class="trend-grid-line" />
      <text x="${padL - 8}" y="${y + 4}" text-anchor="end" class="trend-axis-text">${lv}</text>
    `;
  }).join('');

  const targetY = yForScore(targetScore);
  const targetHtml = `
    <line x1="${padL}" y1="${targetY}" x2="${w - padR}" y2="${targetY}" class="trend-target-line" />
    <text x="${w - padR}" y="${Math.max(13, targetY - 6)}" text-anchor="end" class="trend-target-label">目標 ${targetScore}</text>
  `;

  if (pointsData.length === 0) {
    return `
      <svg viewBox="0 0 ${w} ${h}" class="trend-svg" role="img" aria-label="預測分數成長曲線">
        ${gridHtml}
        ${targetHtml}
        <text x="${w / 2}" y="${h / 2 + 4}" text-anchor="middle" class="trend-empty-text">完成單字複習或題目練習後，將自動繪製每日預測分數成長曲線</text>
      </svg>
    `;
  }

  const recent = pointsData.slice(-10);
  const coords = recent.map((pt, idx) => {
    const x = recent.length === 1
      ? padL + plotW / 2
      : padL + (idx / (recent.length - 1)) * plotW;
    const y = yForScore(pt.score);
    return { ...pt, x: Number(x.toFixed(1)), y };
  });

  const linePts = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const areaPts = `${coords[0].x},${padT + plotH} ${linePts} ${coords[coords.length - 1].x},${padT + plotH}`;

  const nodesHtml = coords.map((c) => `
    <circle cx="${c.x}" cy="${c.y}" r="4.5" class="trend-dot" />
    <text x="${c.x}" y="${c.y - 9}" text-anchor="middle" class="trend-val-text">${c.score}</text>
    <text x="${c.x}" y="${h - 9}" text-anchor="middle" class="trend-axis-text">${c.label}</text>
  `).join('');

  return `
    <svg viewBox="0 0 ${w} ${h}" class="trend-svg" role="img" aria-label="預測分數成長曲線">
      <defs>
        <linearGradient id="trendAreaFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--brand-navy)" stop-opacity="0.24" />
          <stop offset="100%" stop-color="var(--brand-navy)" stop-opacity="0.01" />
        </linearGradient>
      </defs>
      ${gridHtml}
      ${targetHtml}
      <polygon points="${areaPts}" fill="url(#trendAreaFill)" />
      <polyline points="${linePts}" fill="none" class="trend-line" />
      ${nodesHtml}
    </svg>
  `;
}

/**
 * Build 28-Day Study Consistency Heatmap Cells
 */
export function buildStudyHeatmap(dailyLog = {}, days = 28) {
  const cells = [];
  const cursor = new Date();
  cursor.setDate(cursor.getDate() - (days - 1));

  let activeDays = 0;
  let totalActions = 0;

  for (let i = 0; i < days; i++) {
    const y = cursor.getFullYear();
    const m = String(cursor.getMonth() + 1).padStart(2, '0');
    const d = String(cursor.getDate()).padStart(2, '0');
    const key = `${y}-${m}-${d}`;
    const entry = dailyLog[key] || { wordsReviewed: 0, questionsAnswered: 0 };
    const words = Number(entry.wordsReviewed) || 0;
    const questions = Number(entry.questionsAnswered) || 0;
    const sum = words + questions;

    if (sum > 0) activeDays += 1;
    totalActions += sum;

    let level = 0;
    if (sum >= 30) level = 4;
    else if (sum >= 18) level = 3;
    else if (sum >= 8) level = 2;
    else if (sum >= 1) level = 1;

    cells.push({
      key,
      shortDate: `${m}/${d}`,
      words,
      questions,
      sum,
      level,
      isToday: i === days - 1
    });

    cursor.setDate(cursor.getDate() + 1);
  }

  return {
    cells,
    activeDays,
    totalActions
  };
}
