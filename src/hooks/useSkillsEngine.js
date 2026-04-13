import { useState, useCallback, useMemo } from 'react';

// ─────────────────────────────────────────────────────────────────────────────
// useLocalStorage — source unique
// ─────────────────────────────────────────────────────────────────────────────
export const useLocalStorage = (key, initialValue) => {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch { return initialValue; }
  });

  const setValue = useCallback((value) => {
    try {
      setStoredValue(prev => {
        const valueToStore = value instanceof Function ? value(prev) : value;
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
        return valueToStore;
      });
    } catch (e) { console.error(e); }
  }, [key]);

  return [storedValue, setValue];
};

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
// howTo (string) → resources (array)
// Préserve les notes custom existantes en les convertissant en ressource 'practice'
// ─────────────────────────────────────────────────────────────────────────────
const migrateSubSkill = (sub) => {
  // Déjà migré
  if (Array.isArray(sub.resources)) return sub;

  const resources = [];
  if (sub.howTo && typeof sub.howTo === 'string' && sub.howTo.trim()) {
    resources.push({ id: genId(), type: 'practice', title: sub.howTo.trim(), url: '' });
  }
  // eslint-disable-next-line no-unused-vars
  const { howTo, ...rest } = sub;
  return { ...rest, resources };
};

const migrateSkill = (skill) => ({
  ...skill,
  subSkills: (skill.subSkills || []).map(migrateSubSkill),
});

// ─────────────────────────────────────────────────────────────────────────────
// MOTEUR
// ─────────────────────────────────────────────────────────────────────────────
export const useSkillsEngine = () => {
  const [rawSkills,    setSkills]      = useLocalStorage('life_os_skills_v5', []);
  const [newSkillName, setNewSkillName] = useState('');
  const [showCatalog,  setShowCatalog]  = useState(false);
  const [confirmModal, setConfirmModal] = useState(null);
  const [toast,        setToast]        = useState(null);

  const skills = useMemo(() => rawSkills.map(migrateSkill), [rawSkills]);

  // ── Toast ─────────────────────────────────────────────────────────────────
  const showToast = useCallback((message, type = 'error', duration = 3000) => {
    setToast({ message, type });
    setTimeout(() => setToast(null), duration);
  }, []);

  // ── Import catalogue ──────────────────────────────────────────────────────
  const importFromCatalog = useCallback((preset) => {
    setSkills(prev => {
      if (prev.length >= MAX_SKILLS) {
        showToast(`Limite atteinte (${MAX_SKILLS} compétences max).`);
        return prev;
      }
      const newSkill = {
        id:        genId(),
        title:     preset.title,
        level:     1,
        currentXp: 0,
        targetXp:  LEVELS[0].target,
        color:     preset.color,
        icon:      preset.icon,
        subSkills: preset.subSkills.slice(0, MAX_SUB_SKILLS).map(sub => {
          // sub peut être string (legacy), { label, xp, howTo } (v1), ou { label, xp, resources } (v2)
          const label     = typeof sub === 'string' ? sub : sub.label;
          const xp        = typeof sub === 'string' ? 50 : (sub.xp ?? 50);
          const rawRes    = typeof sub === 'string' ? [] : (sub.resources ?? []);
          const resources = rawRes.map(r => ({ id: genId(), url: '', ...r }));
          return { id: genId(), label, xp, done: false, resources };
        }),
      };
      return [newSkill, ...prev];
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
  const addSubSkill = useCallback((skillId, label) => {
    setSkills(prev => prev.map(skill => {
      if (skill.id !== skillId) return skill;
      if (skill.subSkills.length >= MAX_SUB_SKILLS) {
        showToast(`Limite atteinte (${MAX_SUB_SKILLS} étapes max).`);
        return skill;
      }
      return {
        ...skill,
        subSkills: [...skill.subSkills, { id: genId(), label, xp: 20, done: false, resources: [] }],
      };
    }));
  }, [setSkills, showToast]);

  const toggleSubSkill = useCallback((skillId, subId) => {
    setSkills(prev => prev.map(skill => {
      if (skill.id !== skillId) return skill;
      const updatedSubSkills = skill.subSkills.map(sub =>
        sub.id !== subId ? sub : { ...sub, done: !sub.done }
      );
      const newXp = updatedSubSkills.reduce((acc, sub) => sub.done ? acc + sub.xp : acc, 0);
      const { level, targetXp } = computeLevel(newXp);
      return { ...skill, subSkills: updatedSubSkills, currentXp: newXp, level, targetXp };
    }));
  }, [setSkills]);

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

  // ── Réordonnancement ──────────────────────────────────────────────────────
  const reorderSubSkill = useCallback((skillId, subId, direction) => {
    setSkills(prev => prev.map(skill => {
      if (skill.id !== skillId) return skill;
      const subs   = [...skill.subSkills];
      const index  = subs.findIndex(s => s.id === subId);
      if (index === -1) return skill;
      const target = direction === 'up' ? index - 1 : index + 1;
      if (target < 0 || target >= subs.length) return skill;
      [subs[index], subs[target]] = [subs[target], subs[index]];
      return { ...skill, subSkills: subs };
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
    newSkillName, setNewSkillName,
    showCatalog,  setShowCatalog,
    confirmModal, setConfirmModal,
    toast,
    importFromCatalog,
    handleAddSkill,
    addSubSkill,
    toggleSubSkill,
    addSubSkillResource,
    removeSubSkillResource,
    reorderSubSkill,
    deleteSkill,
    confirmDelete,
    exportSkills,
    importSkills,
    MAX_SKILLS,
    MAX_SUB_SKILLS,
    MAX_RESOURCES,
  };
};