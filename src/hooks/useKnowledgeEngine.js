import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocalStorage } from './useLocalStorage';
import { useCloudSyncedValue } from './useCloudSyncedValue';
import { knowledgeDomainsSync, knowledgeActivitySync } from '../lib/knowledgeCloudSync';
import { useAppContext } from '../context/AppContext';
import {
  MAX_DOMAINS,
  MAX_CHAPTERS,
  MAX_CHAPTER_RESOURCES,
  createDomain,
  addChapterToDomain,
  removeChapterFromDomain,
  cycleChapterStatus,
  incrementFlashcardCount,
  addResourceToChapter,
  removeResourceFromChapter,
  updateChapterNotes,
  updateChapterLinkedHabits,
  updateDomainLinkedBooks,
  computeKnowledgeStats,
} from '../lib/knowledgeEngine';
import { mergeChaptersIntoDomains, countKnowledgeSelection } from '../lib/knowledgeCatalogMerge';
import { KNOWLEDGE_CATALOG } from '../data/knowledgeCatalog';
import { findNewlyUnlockedKnowledge } from '../lib/knowledgeBadges';
import { addXpToHistory, pruneHistory } from '../lib/xpHistory';

const STORAGE_KEY = 'life_os_knowledge_v1';

let _idCounter = 0;
const genId = () => Date.now() * 1000 + (_idCounter++ % 1000);

export { MAX_DOMAINS, MAX_CHAPTERS, MAX_CHAPTER_RESOURCES };

export const useKnowledgeEngine = () => {
  const [domains, setDomains]   = useCloudSyncedValue(STORAGE_KEY,                         [], knowledgeDomainsSync);
  const [activity, setActivity] = useCloudSyncedValue('life_os_knowledge_activity_v1',     [], knowledgeActivitySync);
  // Badges synchronisés via AppContext (dans user_profiles.knowledge_badges)
  const { knowledgeBadges: unlockedBadges, setKnowledgeBadges: setUnlockedBadges } = useAppContext();
  const [toast, setToast]               = useState(null);
  const [badgeToast, setBadgeToast]     = useState(null);

  const showToast = useCallback((message, type = 'error', duration = 3000) => {
    setToast({ message, type });
    setTimeout(() => setToast(null), duration);
  }, []);

  const stats = useMemo(() => computeKnowledgeStats(domains), [domains]);

  // ── Système de badges (même pattern que Skills) ───────────────────────────
  const badgeQueueRef = useRef([]);
  const hasInitializedBadgesRef = useRef(false);

  useEffect(() => {
    const newlyUnlocked = findNewlyUnlockedKnowledge({ domains, activity }, unlockedBadges);
    if (newlyUnlocked.length === 0) return;

    const newIds = newlyUnlocked.map((b) => b.id);
    setUnlockedBadges((prev) => [...prev, ...newIds]);

    // Première passe : rétroactifs persistés sans toast
    if (!hasInitializedBadgesRef.current) {
      hasInitializedBadgesRef.current = true;
      return;
    }

    badgeQueueRef.current.push(...newlyUnlocked);
    if (!badgeToast) {
      setBadgeToast(badgeQueueRef.current.shift() ?? null);
    }
  }, [domains, activity, unlockedBadges, setUnlockedBadges, badgeToast]);

  useEffect(() => {
    if (!badgeToast) return;
    const t = setTimeout(() => {
      setBadgeToast(badgeQueueRef.current.shift() ?? null);
    }, 3500);
    return () => clearTimeout(t);
  }, [badgeToast]);

  const dismissBadgeToast = useCallback(() => {
    setBadgeToast(badgeQueueRef.current.shift() ?? null);
  }, []);

  // Enregistre une activité d'aujourd'hui (pour le streak)
  const markActivity = useCallback(() => {
    setActivity((prev) => pruneHistory(addXpToHistory(prev, 1)));
  }, [setActivity]);

  // ── CRUD Domains ──────────────────────────────────────────────────────────
  const addDomain = useCallback((input) => {
    setDomains((prev) => {
      if (prev.length >= MAX_DOMAINS) {
        showToast(`Limite atteinte (${MAX_DOMAINS} domaines max).`);
        return prev;
      }
      // Prévention doublon par titre (case-insensitive)
      const titleLower = input.title?.trim().toLowerCase();
      if (prev.some((d) => d.title.trim().toLowerCase() === titleLower)) {
        showToast(`"${input.title}" existe déjà.`);
        return prev;
      }
      try {
        const domain = createDomain(input, { genId });
        showToast(`Domaine "${domain.title}" ajouté`, 'success', 2500);
        return [domain, ...prev];
      } catch (e) {
        showToast(e.message || 'Impossible de créer le domaine');
        return prev;
      }
    });
    markActivity();
  }, [setDomains, showToast, markActivity]);

  const deleteDomain = useCallback((id) => {
    setDomains((prev) => prev.filter((d) => d.id !== id));
  }, [setDomains]);

  const updateDomain = useCallback((id, patch) => {
    setDomains((prev) => prev.map((d) => (d.id !== id ? d : { ...d, ...patch })));
  }, [setDomains]);

  // ── CRUD Chapters ─────────────────────────────────────────────────────────
  const addChapter = useCallback((domainId, label) => {
    let didAdd = false;
    setDomains((prev) => prev.map((d) => {
      if (d.id !== domainId) return d;
      const { domain, added } = addChapterToDomain(d, label, { genId });
      if (!added) {
        showToast(`Limite atteinte (${MAX_CHAPTERS} chapitres max).`);
      } else {
        didAdd = true;
      }
      return domain;
    }));
    if (didAdd) markActivity();
  }, [setDomains, showToast, markActivity]);

  const removeChapter = useCallback((domainId, chapterId) => {
    setDomains((prev) => prev.map((d) =>
      d.id !== domainId ? d : removeChapterFromDomain(d, chapterId)
    ));
  }, [setDomains]);

  const cycleChapter = useCallback((domainId, chapterId) => {
    setDomains((prev) => prev.map((d) =>
      d.id !== domainId ? d : cycleChapterStatus(d, chapterId)
    ));
    markActivity();
  }, [setDomains, markActivity]);

  // ── Import catalogue (cherry-pick à la carte) ─────────────────────────────
  const importDomainsFromCatalog = useCallback((selection) => {
    const total = countKnowledgeSelection(selection);
    if (total === 0) return;

    setDomains((prev) => {
      const { domains: next, stats } = mergeChaptersIntoDomains(
        prev,
        KNOWLEDGE_CATALOG,
        selection,
        { genId, maxDomains: MAX_DOMAINS, maxChapters: MAX_CHAPTERS },
      );

      const parts = [];
      if (stats.added > 0) parts.push(`${stats.added} chapitre${stats.added > 1 ? 's' : ''} ajouté${stats.added > 1 ? 's' : ''}`);
      if (stats.createdDomains > 0) parts.push(`${stats.createdDomains} domaine${stats.createdDomains > 1 ? 's' : ''} créé${stats.createdDomains > 1 ? 's' : ''}`);
      if (stats.augmentedDomains > 0) parts.push(`${stats.augmentedDomains} enrichi${stats.augmentedDomains > 1 ? 's' : ''}`);
      if (stats.skipped > 0) parts.push(`${stats.skipped} ignoré${stats.skipped > 1 ? 's' : ''}`);
      if (stats.truncatedByLimit > 0) parts.push(`${stats.truncatedByLimit} tronqué${stats.truncatedByLimit > 1 ? 's' : ''} (limite)`);

      const message = parts.join(' · ') || 'Aucun chapitre ajouté';
      showToast(message, stats.added > 0 ? 'success' : 'error', 4000);

      return next;
    });
  }, [setDomains, showToast]);

  // ── Pont Dojo : incrémente le compteur quand on crée une flashcard ───────
  const notifyFlashcardCreated = useCallback((domainId, chapterId) => {
    setDomains((prev) => prev.map((d) =>
      d.id !== domainId ? d : incrementFlashcardCount(d, chapterId)
    ));
  }, [setDomains]);

  // ── Ressources par chapitre (livre, vidéo, article, formation, pratique) ──
  const addChapterResource = useCallback((domainId, chapterId, resource) => {
    setDomains((prev) => prev.map((d) => {
      if (d.id !== domainId) return d;
      const { domain, added } = addResourceToChapter(d, chapterId, resource, { genId });
      if (!added) showToast(`Limite atteinte (${MAX_CHAPTER_RESOURCES} ressources max).`);
      return domain;
    }));
  }, [setDomains, showToast]);

  const removeChapterResource = useCallback((domainId, chapterId, resourceId) => {
    setDomains((prev) => prev.map((d) =>
      d.id !== domainId ? d : removeResourceFromChapter(d, chapterId, resourceId)
    ));
  }, [setDomains]);

  // ── Notes longues par chapitre ────────────────────────────────────────────
  const setChapterNotes = useCallback((domainId, chapterId, notes) => {
    setDomains((prev) => prev.map((d) =>
      d.id !== domainId ? d : updateChapterNotes(d, chapterId, notes)
    ));
  }, [setDomains]);

  // ── Livres liés (IDs issus de mental_library) ─────────────────────────────
  const setLinkedBooks = useCallback((domainId, linkedBookIds) => {
    setDomains((prev) => prev.map((d) =>
      d.id !== domainId ? d : updateDomainLinkedBooks(d, linkedBookIds)
    ));
  }, [setDomains]);

  // ── Habitudes liées à un chapitre (connexion Discipline) ──────────────────
  // Lien narratif, pas de progression auto — l'utilisateur cycle le chapitre
  // manuellement, mais voit quelles habitudes le soutiennent.
  const setChapterLinkedHabits = useCallback((domainId, chapterId, habitIds) => {
    setDomains((prev) => prev.map((d) =>
      d.id !== domainId ? d : updateChapterLinkedHabits(d, chapterId, habitIds)
    ));
  }, [setDomains]);

  return {
    domains, stats, toast, activity,
    unlockedBadges, badgeToast, dismissBadgeToast,
    addDomain, deleteDomain, updateDomain,
    addChapter, removeChapter, cycleChapter,
    addChapterResource, removeChapterResource,
    setChapterNotes, setLinkedBooks, setChapterLinkedHabits,
    importDomainsFromCatalog,
    notifyFlashcardCreated,
    MAX_DOMAINS, MAX_CHAPTERS, MAX_CHAPTER_RESOURCES,
  };
};

export default useKnowledgeEngine;
