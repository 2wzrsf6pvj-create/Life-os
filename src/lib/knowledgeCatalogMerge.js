/**
 * knowledgeCatalogMerge — import "à la carte" de chapitres depuis le catalogue
 * de domaines. Logique pure, sœur de catalogMerge.js (version skills).
 *
 * Forme de `selection` :
 *   { [domainTitle]: string[] (chapter labels) }
 *
 * Règles :
 *   - Si le domaine existe déjà dans l'arbre utilisateur → chapitres ajoutés,
 *     doublons ignorés, progression préservée.
 *   - Sinon → nouveau domaine créé avec juste les chapitres choisis.
 */

import { CHAPTER_STATUS } from './knowledgeEngine';

export const countKnowledgeSelection = (selection) => {
  if (!selection || typeof selection !== 'object') return 0;
  return Object.values(selection).reduce(
    (acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0),
    0,
  );
};

export const toggleChapterInSelection = (selection, domainTitle, chapterLabel) => {
  const current = selection?.[domainTitle] ?? [];
  const next = current.includes(chapterLabel)
    ? current.filter((l) => l !== chapterLabel)
    : [...current, chapterLabel];

  const result = { ...(selection || {}) };
  if (next.length === 0) delete result[domainTitle];
  else result[domainTitle] = next;
  return result;
};

/**
 * Applique une sélection sur les domaines existants.
 * @returns {{ domains, stats }}
 */
export const mergeChaptersIntoDomains = (currentDomains, catalog, selection, options = {}) => {
  const {
    genId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    now = () => Date.now(),
    maxDomains = Infinity,
    maxChapters = Infinity,
  } = options;

  const stats = {
    added: 0,
    skipped: 0,
    createdDomains: 0,
    augmentedDomains: 0,
    truncatedByLimit: 0,
  };

  if (!selection || typeof selection !== 'object') {
    return { domains: currentDomains, stats };
  }

  // Index par titre (case-insensitive)
  const byTitle = new Map(
    (currentDomains || []).map((d) => [d.title.trim().toLowerCase(), d]),
  );

  const result = [...(currentDomains || [])];

  for (const [domainTitle, labelsRaw] of Object.entries(selection)) {
    const labels = Array.isArray(labelsRaw) ? labelsRaw : [];
    if (labels.length === 0) continue;

    const preset = catalog.find((c) => c.title === domainTitle);
    if (!preset) {
      stats.skipped += labels.length;
      continue;
    }

    // Set des chapitres du catalogue pour valider les labels choisis
    const catalogChapterSet = new Set(preset.chapters);

    const key = domainTitle.trim().toLowerCase();
    let existing = byTitle.get(key);

    // Si pas existant et plafond atteint → skip
    if (!existing && result.length >= maxDomains) {
      stats.skipped += labels.length;
      continue;
    }

    const existingLabels = new Set((existing?.chapters || []).map((c) => c.label));

    const chaptersToAdd = [];
    for (const label of labels) {
      if (!catalogChapterSet.has(label)) { stats.skipped++; continue; }
      if (existingLabels.has(label))     { stats.skipped++; continue; }

      chaptersToAdd.push({
        id: genId(),
        label,
        status: CHAPTER_STATUS.UNTOUCHED,
        resources: [],
        flashcardCount: 0,
        notes: '',
        linkedHabitIds: [],
      });
      existingLabels.add(label);
    }

    if (chaptersToAdd.length === 0) continue;

    if (existing) {
      const slotsLeft = Math.max(0, maxChapters - existing.chapters.length);
      const kept = chaptersToAdd.slice(0, slotsLeft);
      stats.truncatedByLimit += chaptersToAdd.length - kept.length;
      if (kept.length === 0) continue;

      const updated = {
        ...existing,
        chapters: [...existing.chapters, ...kept],
      };
      const idx = result.findIndex((d) => d.id === existing.id);
      result[idx] = updated;
      byTitle.set(key, updated);
      stats.added += kept.length;
      stats.augmentedDomains++;
    } else {
      const kept = chaptersToAdd.slice(0, maxChapters);
      stats.truncatedByLimit += chaptersToAdd.length - kept.length;

      const newDomain = {
        id: genId(),
        title: preset.title,
        description: preset.description ?? '',
        icon: preset.icon ?? 'book-open',
        color: preset.color ?? 'bg-blue-600',
        chapters: kept,
        createdAt: now(),
      };
      result.unshift(newDomain);
      byTitle.set(key, newDomain);
      stats.added += kept.length;
      stats.createdDomains++;
    }
  }

  return { domains: result, stats };
};
