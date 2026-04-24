import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import {
  addXpToHistory,
  pruneHistory,
  sumXpSince,
  weekStartISO,
  monthStartISO,
} from '../lib/xpHistory';
import { findNewlyUnlocked } from '../lib/badges';
import {
  STATUS as FACET_STATUS,
  nextStatus,
  xpForStatus,
  computeSkillXp,
  migrateSubSkills,
} from '../lib/skillFacets';
import { mergeFacetsIntoSkills, countSelection } from '../lib/catalogMerge';
import { SKILL_CATALOG } from '../data/skillCatalog';
import { useLocalStorage } from './useLocalStorage';
import { useCloudSyncedValue } from './useCloudSyncedValue';
import { skillsSync, skillsXpHistorySync } from '../lib/skillsCloudSync';
import { useAppContext } from '../context/AppContext';

// ─────────────────────────────────────────────────────────────────────────────
// LIMITES
// ─────────────────────────────────────────────────────────────────────────────
export const MAX_SKILLS        = 20;
export const MAX_SUB_SKILLS    = 15;
export const MAX_RESOURCES     = 8; // ressources max par sous-compétence

// ─────────────────────────────────────────────────────────────────────────────
// NIVEAUX
// ─────────────────────────────────────────────────────────────────────────────
const LEVELS = [
  { minXp: 0,    level: 1, target: 200  },
  { minXp: 200,  level: 2, target: 500  },
  { minXp: 500,  level: 3, target: 1000 },
  { minXp: 1000, level: 4, target: 2000 },
  { minXp: 2000, level: 5, target: 5000 },
];

const computeLevel = (xp) => {
  const entry = [...LEVELS].reverse().find(l => xp >= l.minXp) ?? LEVELS[0];
  return { level: entry.level, targetXp: entry.target };
};

let _idCounter = 0;
const genId = () => Date.now() * 1000 + (_idCounter++ % 1000);

// ─────────────────────────────────────────────────────────────────────────────
// MIGRATION
// 1. howTo (string) → resources (array) — legacy v1
// 2. done: bool → status: 'non-abordé'|'en-cours'|'acquis' — passage au tri-state
// Préserve les notes custom existantes en les convertissant en ressource 'practice'.
// ─────────────────────────────────────────────────────────────────────────────
const migrateSubSkillResources = (sub) => {
  if (Array.isArray(sub.resources)) return sub;
  const resources = [];
  if (sub.howTo && typeof sub.howTo === 'string' && sub.howTo.trim()) {
    resources.push({ id: genId(), type: 'practice', title: sub.howTo.trim(), url: '' });
  }
  // eslint-disable-next-line no-unused-vars
  const { howTo, ...rest } = sub;
  return { ...rest, resources };
};

const migrateSkill = (skill) => {
  // Ordre : resources d'abord, puis statut (sinon on opérerait sur { howTo })
  const withResources = (skill.subSkills || []).map(migrateSubSkillResources);
  return { ...skill, subSkills: migrateSubSkills(withResources) };
};

// ─────────────────────────────────────────────────────────────────────────────
// MOTEUR
// ─────────────────────────────────────────────────────────────────────────────
export const useSkillsEngine = () => {
  const [rawSkills, setSkills]      = useCloudSyncedValue('life_os_skills_v5',            [], skillsSync);
  const [xpHistory, setXpHistory]   = useCloudSyncedValue('life_os_skills_xp_history_v1', [], skillsXpHistorySync);
  // Les badges sont synchronisés via AppContext (stockés dans user_profiles.skills_badges)
  // car singleton par user + déjà dans le payload global.
  const { skillsBadges: unlockedBadges, setSkillsBadges: setUnlockedBadges } = useAppContext();
  const [newSkillName, setNewSkillName]   = useState('');
  const [showCatalog,  setShowCatalog]    = useState(false);
  const [confirmModal, setConfirmModal]   = useState(null);
  const [toast,        setToast]          = useState(null);
  const [badgeToast,   setBadgeToast]     = useState(null);

  const skills = useMemo(() => rawSkills.map(migrateSkill), [rawSkills]);

  // Agrégats XP hebdo/mensuel — recalculés à chaque changement d'historique.
  // Utilisés par le widget du Dashboard pour afficher la progression récente.
  const xpStats = useMemo(() => ({
    xpThisWeek:  sumXpSince(xpHistory, weekStartISO()),
    xpThisMonth: sumXpSince(xpHistory, monthStartISO()),
    xpAllTime:   sumXpSince(xpHistory, null),
  }), [xpHistory]);

  // ── Système de badges ─────────────────────────────────────────────────────
  // File de badges à notifier — chaque déblocage sera affiché 3.5s puis le
  // suivant prend le relais. On évite le spam si 3 badges débloqués d'un coup.
  const badgeQueueRef = useRef([]);

  // Au montage on ignore la détection initiale : les conditions pouvaient être
  // déjà satisfaites dans une session précédente. On synchronise silencieusement.
  const hasInitializedBadgesRef = useRef(false);

  useEffect(() => {
    const newlyUnlocked = findNewlyUnlocked({ skills, xpHistory }, unlockedBadges);
    if (newlyUnlocked.length === 0) return;

    // Persiste l'union des ids (évite re-déclenchements)
    const newIds = newlyUnlocked.map((b) => b.id);
    setUnlockedBadges((prev) => [...prev, ...newIds]);

    // Première passe au montage : on persiste sans toast (badges rétroactifs).
    if (!hasInitializedBadgesRef.current) {
      hasInitializedBadgesRef.current = true;
      return;
    }

    // Empile les nouveaux badges dans la file de toasts
    badgeQueueRef.current.push(...newlyUnlocked);
    if (!badgeToast) {
      setBadgeToast(badgeQueueRef.current.shift() ?? null);
    }
  }, [skills, xpHistory, unlockedBadges, setUnlockedBadges, badgeToast]);

  // Avance la file : quand le toast courant disparaît, on pop le suivant.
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

  // ── Toast ─────────────────────────────────────────────────────────────────
  const showToast = useCallback((message, type = 'error', duration = 3000) => {
    setToast({ message, type });
    setTimeout(() => setToast(null), duration);
  }, []);

  // ── Import catalogue (cherry-pick à la facette) ───────────────────────────
  // selection : { [categoryTitle]: string[] (facet labels) }
  // Délègue toute la logique métier au module pur catalogMerge pour testabilité.
  const importFacetsFromCatalog = useCallback((selection) => {
    const total = countSelection(selection);
    if (total === 0) return;

    setSkills(prev => {
      const { skills: next, stats } = mergeFacetsIntoSkills(prev, SKILL_CATALOG, selection, {
        genId,
        initialTargetXp: LEVELS[0].target,
        maxSkills: MAX_SKILLS,
        maxSubSkills: MAX_SUB_SKILLS,
      });

      // Feedback utilisateur — message synthétique
      const parts = [];
      if (stats.added > 0) parts.push(`${stats.added} facette${stats.added > 1 ? 's' : ''} ajoutée${stats.added > 1 ? 's' : ''}`);
      if (stats.createdSkills > 0) parts.push(`${stats.createdSkills} compétence${stats.createdSkills > 1 ? 's' : ''} créée${stats.createdSkills > 1 ? 's' : ''}`);
      if (stats.augmentedSkills > 0) parts.push(`${stats.augmentedSkills} enrichie${stats.augmentedSkills > 1 ? 's' : ''}`);
      if (stats.skipped > 0) parts.push(`${stats.skipped} ignorée${stats.skipped > 1 ? 's' : ''}`);
      if (stats.truncatedByLimit > 0) parts.push(`${stats.truncatedByLimit} tronquée${stats.truncatedByLimit > 1 ? 's' : ''} (limite)`);

      const message = parts.join(' · ') || 'Aucune facette ajoutée';
      const type = stats.added > 0 ? 'success' : 'error';
      showToast(message, type, 4000);

      return next;
    });
    setShowCatalog(false);
  }, [setSkills, showToast]);

  // ── Ajout manuel ──────────────────────────────────────────────────────────
  const handleAddSkill = useCallback((e) => {
    e.preventDefault();
    if (!newSkillName.trim()) return;
    setSkills(prev => {
      if (prev.length >= MAX_SKILLS) {
        showToast(`Limite atteinte (${MAX_SKILLS} compétences max).`);
        return prev;
      }
      return [{
        id: genId(), title: newSkillName.trim(),
        level: 1, currentXp: 0, targetXp: LEVELS[0].target,
        color: 'bg-slate-900 dark:bg-slate-800', icon: 'target',
        subSkills: [],
      }, ...prev];
    });
    setNewSkillName('');
  }, [newSkillName, setSkills, showToast]);

  // ── Sous-compétences ──────────────────────────────────────────────────────
  // addSubSkill — 3e param optionnel xp (défaut 20).
  // Permet au bouton global "+ Ajouter une facette" de choisir le niveau.
  const addSubSkill = useCallback((skillId, label, xp = 20) => {
    setSkills(prev => prev.map(skill => {
      if (skill.id !== skillId) return skill;
      if (skill.subSkills.length >= MAX_SUB_SKILLS) {
        showToast(`Limite atteinte (${MAX_SUB_SKILLS} facettes max).`);
        return skill;
      }
      return {
        ...skill,
        subSkills: [
          ...skill.subSkills,
          { id: genId(), label, xp, status: FACET_STATUS.UNTOUCHED, resources: [], linkedHabitIds: [] },
        ],
      };
    }));
  }, [setSkills, showToast]);

  // cycleFacetStatus — avance le statut d'une facette (single-click)
  //   non-abordé → en-cours → acquis → non-abordé
  // L'XP gagnée ou reperdue est la différence entre les deux statuts.
  const cycleFacetStatus = useCallback((skillId, facetId) => {
    let xpDelta = 0;
    setSkills(prev => prev.map(skill => {
      if (skill.id !== skillId) return skill;
      const facet = skill.subSkills.find(s => s.id === facetId);
      if (!facet) return skill;

      const oldStatus = facet.status ?? FACET_STATUS.UNTOUCHED;
      const newStatusVal = nextStatus(oldStatus);
      xpDelta = xpForStatus(newStatusVal, facet.xp) - xpForStatus(oldStatus, facet.xp);

      const updatedSubSkills = skill.subSkills.map(s =>
        s.id !== facetId ? s : { ...s, status: newStatusVal }
      );
      const newXp = computeSkillXp(updatedSubSkills);
      const { level, targetXp } = computeLevel(newXp);
      return { ...skill, subSkills: updatedSubSkills, currentXp: newXp, level, targetXp };
    }));
    if (xpDelta !== 0) {
      setXpHistory(prev => pruneHistory(addXpToHistory(prev, xpDelta)));
    }
  }, [setSkills, setXpHistory]);

  // ── Ressources ────────────────────────────────────────────────────────────
  // Ajoute une ressource { type, title, url } à une sous-compétence
  const addSubSkillResource = useCallback((skillId, subId, resource) => {
    setSkills(prev => prev.map(skill => {
      if (skill.id !== skillId) return skill;
      return {
        ...skill,
        subSkills: skill.subSkills.map(sub => {
          if (sub.id !== subId) return sub;
          if ((sub.resources || []).length >= MAX_RESOURCES) {
            showToast(`Limite atteinte (${MAX_RESOURCES} ressources max).`);
            return sub;
          }
          return {
            ...sub,
            resources: [...(sub.resources || []), { id: genId(), url: '', ...resource }],
          };
        }),
      };
    }));
  }, [setSkills, showToast]);

  // Met à jour la liste d'habitudes liées à une facette (connexion Discipline).
  // La sémantique est visuelle/narrative : l'habitude "soutient" la facette,
  // il n'y a PAS de progression automatique — l'utilisateur garde la main.
  const setFacetLinkedHabits = useCallback((skillId, subId, habitIds) => {
    setSkills(prev => prev.map(skill => {
      if (skill.id !== skillId) return skill;
      return {
        ...skill,
        subSkills: skill.subSkills.map(sub =>
          sub.id !== subId ? sub
            : { ...sub, linkedHabitIds: Array.isArray(habitIds) ? [...habitIds] : [] }
        ),
      };
    }));
  }, [setSkills]);

  // Supprime une ressource par son id
  const removeSubSkillResource = useCallback((skillId, subId, resourceId) => {
    setSkills(prev => prev.map(skill => {
      if (skill.id !== skillId) return skill;
      return {
        ...skill,
        subSkills: skill.subSkills.map(sub =>
          sub.id !== subId ? sub
            : { ...sub, resources: (sub.resources || []).filter(r => r.id !== resourceId) }
        ),
      };
    }));
  }, [setSkills]);

  // ── Suppression ───────────────────────────────────────────────────────────
  const deleteSkill = useCallback((id) => {
    setSkills(prev => {
      const skill = prev.find(s => s.id === id);
      if (skill) setConfirmModal(skill);
      return prev;
    });
  }, [setSkills]);

  const confirmDelete = useCallback(() => {
    if (confirmModal) {
      setSkills(prev => prev.filter(s => s.id !== confirmModal.id));
      setConfirmModal(null);
    }
  }, [confirmModal, setSkills]);

  // ── Export / Import ───────────────────────────────────────────────────────
  const exportSkills = useCallback(() => {
    if (skills.length === 0) { showToast('Aucune compétence à exporter.'); return; }
    const date = new Date().toLocaleDateString('fr-FR').replace(/\//g, '-');
    const blob = new Blob([JSON.stringify(skills, null, 2)], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = Object.assign(document.createElement('a'), { href: url, download: `skills-backup-${date}.json` });
    a.click();
    URL.revokeObjectURL(url);
    showToast(`${skills.length} compétence(s) exportée(s).`, 'success');
  }, [skills, showToast]);

  const isValidSkill = (s) =>
    s && typeof s === 'object' && typeof s.title === 'string' &&
    s.title.trim() !== '' && Array.isArray(s.subSkills);

  const importSkills = useCallback((e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const imported = JSON.parse(ev.target.result);
        if (!Array.isArray(imported)) throw new Error();
        const valid = imported.filter(isValidSkill).map(migrateSkill);
        const invalid = imported.length - valid.length;
        setSkills(prev => {
          const ids      = new Set(prev.map(s => s.id));
          const toAdd    = valid.filter(s => !ids.has(s.id));
          const slots    = Math.max(0, MAX_SKILLS - prev.length);
          const capped   = toAdd.slice(0, slots);
          const parts    = [
            capped.length           ? `${capped.length} importée(s)`            : null,
            valid.length - toAdd.length ? `${valid.length - toAdd.length} conflit(s)` : null,
            invalid                 ? `${invalid} invalide(s)`                  : null,
            toAdd.length - capped.length ? `${toAdd.length - capped.length} tronquée(s)` : null,
          ].filter(Boolean).join(' · ');
          showToast(parts || 'Aucune compétence importée.', capped.length ? 'success' : 'error');
          return [...prev, ...capped];
        });
      } catch { showToast('Fichier invalide ou corrompu.'); }
      e.target.value = '';
    };
    reader.readAsText(file);
  }, [setSkills, showToast]);

  return {
    skills,
    xpHistory, xpStats,
    unlockedBadges, badgeToast, dismissBadgeToast,
    newSkillName, setNewSkillName,
    showCatalog,  setShowCatalog,
    confirmModal, setConfirmModal,
    toast,
    importFacetsFromCatalog,
    handleAddSkill,
    addSubSkill,
    cycleFacetStatus,
    addSubSkillResource,
    removeSubSkillResource,
    setFacetLinkedHabits,
    deleteSkill,
    confirmDelete,
    exportSkills,
    importSkills,
    MAX_SKILLS,
    MAX_SUB_SKILLS,
    MAX_RESOURCES,
  };
};