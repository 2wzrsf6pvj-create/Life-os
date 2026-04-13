// ─────────────────────────────────────────────────────────────────────────────
// ALGORITHME SM-2 COMPLET
// ─────────────────────────────────────────────────────────────────────────────
export const sm2 = (card, quality) => {
  let { repetitions = 0, easeFactor = 2.5, interval = 1 } = card;
  if (quality >= 3) {
    if (repetitions === 0)      interval = 1;
    else if (repetitions === 1) interval = 6;
    else interval = Math.round(interval * easeFactor);
    repetitions += 1;
  } else {
    repetitions = 0;
    interval = 1;
  }
  easeFactor = Math.max(1.3, easeFactor + 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  return {
    repetitions,
    easeFactor: parseFloat(easeFactor.toFixed(2)),
    interval,
    nextReview: Date.now() + interval * 24 * 60 * 60 * 1000,
    level: Math.min(Math.floor(repetitions / 2) + 1, 7),
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// LEVENSHTEIN — tolérance fautes
// ─────────────────────────────────────────────────────────────────────────────
export const levenshtein = (a, b) => {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = a[i-1] === b[j-1]
        ? dp[i-1][j-1]
        : 1 + Math.min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1]);
  return dp[m][n];
};

export const isCloseEnough = (typed, answer) => {
  const a = typed.trim().toLowerCase();
  const b = answer.trim().toLowerCase();
  if (a === b) return 'perfect';
  const dist = levenshtein(a, b);
  if (dist / Math.max(b.length, 1) <= 0.15) return 'close';
  return 'wrong';
};

// ─────────────────────────────────────────────────────────────────────────────
// CSV HELPERS
// ─────────────────────────────────────────────────────────────────────────────
export const exportToCSV = (flashcards) => {
  const header = 'id,tags,front,back,level,easeFactor,interval,nextReview\n';
  const rows = flashcards.map(c =>
    [c.id,
     (c.tags || [c.category || 'General']).join('|'),
     `"${(c.front||'').replace(/"/g,'""')}"`,
     `"${(c.back||'').replace(/"/g,'""')}"`,
     c.level||1, c.easeFactor||2.5, c.interval||1, c.nextReview||Date.now()
    ].join(',')
  ).join('\n');
  const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `dojo_export_${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};

export const parseCSV = (text) => {
  const lines = text.trim().split('\n').slice(1);
  return lines.map(line => {
    const parts = [];
    let cur = '', inQ = false;
    for (const ch of line + ',') {
      if (ch === '"') inQ = !inQ;
      else if (ch === ',' && !inQ) { parts.push(cur); cur = ''; }
      else cur += ch;
    }
    const clean = (s) => (s||'').replace(/^"|"$/g,'').replace(/""/g,'"').trim();
    const tags = (clean(parts[1])||'General').split('|').filter(Boolean);
    return {
      id: parseFloat(parts[0]) || Date.now() + Math.random(),
      tags, category: tags[0] || 'General',
      front: clean(parts[2]), back: clean(parts[3]),
      level: parseInt(parts[4]) || 1,
      easeFactor: parseFloat(parts[5]) || 2.5,
      interval: parseInt(parts[6]) || 1,
      nextReview: parseInt(parts[7]) || Date.now(),
      repetitions: 0, suspended: false,
    };
  }).filter(c => c.front && c.back);
};

// ─────────────────────────────────────────────────────────────────────────────
// DATE — FIX : getToday() dynamique au lieu de la constante TODAY
// TODAY était calculé une fois au chargement du module → stale après minuit.
// getToday() est appelé à chaque opération → toujours la date du jour.
// ─────────────────────────────────────────────────────────────────────────────
export const getToday = () => new Date().toISOString().slice(0, 10);

// Conservé pour la compatibilité des imports existants, mais deprecated
/** @deprecated Utiliser getToday() à la place */
export const TODAY = getToday();

// ─────────────────────────────────────────────────────────────────────────────
// LIMITE QUOTIDIENNE — configurable par l'utilisateur via localStorage
// ─────────────────────────────────────────────────────────────────────────────
export const DAILY_LIMIT = 20; // valeur par défaut

/** Lit la limite quotidienne depuis les préférences (fallback : 20) */
export const getDailyLimit = () => {
  try {
    const stored = parseInt(localStorage.getItem('dojo_daily_limit'), 10);
    return Number.isFinite(stored) && stored > 0 ? stored : DAILY_LIMIT;
  } catch { return DAILY_LIMIT; }
};

/** Persiste la limite quotidienne dans les préférences */
export const setDailyLimitPref = (n) => {
  const val = Math.max(1, Math.min(200, parseInt(n, 10) || DAILY_LIMIT));
  try { localStorage.setItem('dojo_daily_limit', String(val)); } catch {}
  return val;
};

// ─────────────────────────────────────────────────────────────────────────────
// HISTORIQUE ET COMPTEUR (LocalStorage)
// ─────────────────────────────────────────────────────────────────────────────
export const getDailyCount = () => {
  try {
    const d = JSON.parse(localStorage.getItem('dojo_daily') || '{}');
    return d[getToday()] || 0; // FIX — getToday() dynamique
  } catch { return 0; }
};

export const incDailyCount = () => {
  try {
    const today = getToday(); // FIX — getToday() dynamique
    const d = JSON.parse(localStorage.getItem('dojo_daily') || '{}');
    d[today] = (d[today] || 0) + 1;
    localStorage.setItem('dojo_daily', JSON.stringify(d));
  } catch {}
};

export const setDailyCountRaw = (val) => {
  try {
    const today = getToday(); // FIX — getToday() dynamique
    const d = JSON.parse(localStorage.getItem('dojo_daily') || '{}');
    d[today] = val;
    localStorage.setItem('dojo_daily', JSON.stringify(d));
  } catch {}
};

export const getReviewHistory = () => {
  try { return JSON.parse(localStorage.getItem('dojo_review_history') || '{}'); }
  catch { return {}; }
};

export const recordReview = () => {
  const today = getToday(); // FIX — getToday() dynamique
  const h = getReviewHistory();
  h[today] = (h[today] || 0) + 1;
  localStorage.setItem('dojo_review_history', JSON.stringify(h));
};

export const computeStreak = (history) => {
  let streak = 0;
  const d = new Date(); d.setHours(0,0,0,0);
  for (let i = 0; i < 365; i++) {
    const key = d.toISOString().slice(0, 10);
    if (history[key]) streak++;
    else if (i > 0) break;
    d.setDate(d.getDate() - 1);
  }
  return streak;
};

// ─────────────────────────────────────────────────────────────────────────────
// RENDU MARKDOWN LÉGER
// ─────────────────────────────────────────────────────────────────────────────
export const parseMarkdown = (text) => {
  if (!text) return { __html: '' };
  let html = text
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/!\[([^\]]+)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" class="max-w-full h-auto rounded-xl my-3 shadow-sm border border-slate-200" />')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" class="text-purple-500 hover:text-purple-700 underline">$1</a>')
    .replace(/\n/g, '<br />');
  return { __html: html };
};

// ─────────────────────────────────────────────────────────────────────────────
// EFFET CONFETTIS NATIF
// ─────────────────────────────────────────────────────────────────────────────
export const fireConfetti = () => {
  const colors = ['#a855f7', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#ec4899'];
  for (let i = 0; i < 60; i++) {
    const confetti = document.createElement('div');
    confetti.className = 'fixed w-2 h-2 rounded-sm pointer-events-none z-[9999]';
    confetti.style.background = colors[Math.floor(Math.random() * colors.length)];
    confetti.style.left = 50 + (Math.random() * 10 - 5) + 'vw';
    confetti.style.top = '50vh';
    confetti.style.transition = 'transform 1.5s cubic-bezier(0.25, 1, 0.5, 1), top 1.5s cubic-bezier(0.55, 0.055, 0.675, 0.19), opacity 1.5s';
    document.body.appendChild(confetti);
    void confetti.offsetWidth;
    confetti.style.top = '100vh';
    confetti.style.transform = `translate(${Math.random() * 400 - 200}px, ${Math.random() * -300}px) rotate(${Math.random() * 720}deg) scale(${Math.random() + 0.5})`;
    confetti.style.opacity = '0';
    setTimeout(() => confetti.remove(), 1500);
  }
};