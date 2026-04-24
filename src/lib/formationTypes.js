/**
 * Types de formation et logique associée (progression, badges, defaults).
 *
 * Chaque formation a un champ `type` qui détermine la structure pédagogique :
 *  - course         : cours linéaire avec chapitres (existant)
 *  - video          : contenu court unique (vidéo, article, podcast)
 *  - language       : langue apprise par sessions continues (CEFR)
 *  - project        : apprentissage par construction (milestones)
 *  - certification  : préparation d'examen (domaines + score cible)
 *  - soft-skill     : compétence par pratique répétée
 *
 * Les formations sans `type` (pré-refactor) sont traitées comme 'course'.
 */

export const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export const FORMATION_TYPES = [
  { id: 'course',        label: 'Cours structuré', emoji: '📚', description: 'Formation linéaire avec chapitres (Udemy, OpenClassrooms)' },
  { id: 'video',         label: 'Vidéo / Article', emoji: '🎬', description: 'Contenu court unique (YouTube, blog, podcast)' },
  { id: 'language',      label: 'Langue',          emoji: '🌍', description: 'Apprentissage continu par sessions (Duolingo, Babbel)' },
  { id: 'project',       label: 'Projet',          emoji: '🛠️', description: 'Apprentissage par construction (SaaS, side-project)' },
  { id: 'certification', label: 'Certification',   emoji: '🎓', description: "Préparation d'un examen certifiant (AWS, PMP)" },
  { id: 'skill',         label: 'Compétence',      emoji: '🎯', description: 'Compétence développée par pratique délibérée (instrument, sport, négo, dessin…)' },
];

export const getFormationTypeMeta = (typeId) =>
  FORMATION_TYPES.find(t => t.id === typeId) ?? FORMATION_TYPES[0];

export const normalizeType = (formation) => {
  if (!formation?.type) return 'course';
  if (formation.type === 'soft-skill') return 'skill'; // migration legacy
  return FORMATION_TYPES.some(t => t.id === formation.type) ? formation.type : 'course';
};

export const typeUsesChapters = (typeId) =>
  typeId === 'course' || typeId === 'project';

/** Progression 0-100 dérivée du type. Source canonique pour stats/filtres. */
export const deriveProgress = (formation) => {
  const type = normalizeType(formation);

  if (type === 'course') {
    const chapters = formation?.chapters || [];
    if (chapters.length === 0) return 0;
    return Math.round((chapters.filter(c => c.done).length / chapters.length) * 100);
  }

  if (type === 'video') {
    return formation?.consumed ? 100 : 0;
  }

  if (type === 'project') {
    const items = formation?.chapters || [];
    if (items.length === 0) return 0;
    return Math.round((items.filter(m => m.done).length / items.length) * 100);
  }

  if (type === 'certification') {
    const domains = formation?.domains || [];
    if (domains.length === 0) return 0;
    const sum = domains.reduce((acc, d) => acc + (d.mastery ?? 0), 0);
    return Math.round(sum / domains.length);
  }

  if (type === 'language') {
    const current = CEFR_LEVELS.indexOf(formation?.currentLevel);
    const target  = CEFR_LEVELS.indexOf(formation?.targetLevel);
    if (current < 0 || target < 0) return 0;
    // Cible A1 (index 0) : 100% dès que le current est au moins A1 (= pas de chemin à parcourir)
    if (target === 0) return 100;
    return Math.min(100, Math.round((current / target) * 100));
  }

  if (type === 'skill') {
    const practices = formation?.practices || [];
    const target    = formation?.practicesTarget ?? 10;
    if (target <= 0) return 0;
    return Math.min(100, Math.round((practices.length / target) * 100));
  }

  return 0;
};

/** Courte chaîne affichée en haut de carte (ex: "3/8", "J-15", "A2 → B2"). */
export const getPrimaryBadge = (formation, now = Date.now()) => {
  const type = normalizeType(formation);

  if (type === 'course') {
    const chapters = formation?.chapters || [];
    return `${chapters.filter(c => c.done).length}/${chapters.length}`;
  }

  if (type === 'video') {
    return formation?.consumed ? '✓ Vu' : 'À voir';
  }

  if (type === 'project') {
    const items = formation?.chapters || [];
    return `${items.filter(m => m.done).length}/${items.length} jalons`;
  }

  if (type === 'certification') {
    if (formation?.examDate) {
      const daysLeft = Math.ceil((formation.examDate - now) / 86400000);
      if (daysLeft > 0) return `J-${daysLeft}`;
      if (daysLeft === 0) return "Jour J";
      return 'Examen passé';
    }
    return `${(formation?.domains || []).length} domaines`;
  }

  if (type === 'language') {
    const current = formation?.currentLevel || '—';
    const target  = formation?.targetLevel  || '—';
    return `${current} → ${target}`;
  }

  if (type === 'skill') {
    const n = (formation?.practices || []).length;
    return `${n} pratique${n > 1 ? 's' : ''}`;
  }

  return '';
};

/** Objet vide pour une formation fraîchement créée, selon le type. */
export const createDefaultFormation = (type) => {
  const base = {
    title: '', instructor: '', url: '', platform: 'Autre',
    notes: '', tag: '', linkedDomainId: null,
    resources: [],
    type,
  };
  if (type === 'course')        return { ...base, chapters: [] };
  if (type === 'video')         return { ...base, consumed: false, consumedAt: null, durationMin: null, takeaways: '' };
  if (type === 'project')       return { ...base, repositoryUrl: '', chapters: [] };
  if (type === 'certification') return { ...base, examDate: null, targetScore: null, domains: [] };
  if (type === 'language')      return { ...base, currentLevel: 'A1', targetLevel: 'B2', sessionLog: [], vocabNotes: '' };
  if (type === 'skill')         return { ...base, practices: [], practicesTarget: 10 };
  return base;
};
