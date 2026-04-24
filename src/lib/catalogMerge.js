/**
 * catalogMerge — logique pure d'import "à la carte" depuis le catalogue.
 *
 * ── Rationale ────────────────────────────────────────────────────────────────
 * L'ancien import prenait la catégorie entière (10 facettes). L'utilisateur
 * veut pouvoir cherry-pick : 1 facette de "Relations" + 1 de "Corps" + 2 de
 * "Vie intérieure", sans se voir imposer les autres.
 *
 * ── Stratégie ────────────────────────────────────────────────────────────────
 *   - La taxonomie par catégorie est préservée : la compétence-parente garde
 *     son identité (titre, icône, couleur).
 *   - Si l'utilisateur a déjà "Relations" dans son arbre, les nouvelles
 *     facettes sélectionnées y sont AJOUTÉES (pas de doublon).
 *   - Sinon, une nouvelle compétence "Relations" est créée avec uniquement
 *     les facettes choisies. Il pourra en ajouter d'autres plus tard via un
 *     nouvel import ou manuellement.
 *
 * ── Forme de `selection` ─────────────────────────────────────────────────────
 *   { [categoryTitle]: string[] (facet labels) }
 *
 *   Ex : { "Relations": ["Empathie", "Écoute active"], "Vie intérieure": ["Méditation"] }
 *
 * ── Retour ───────────────────────────────────────────────────────────────────
 *   {
 *     skills: <nouveau tableau de skills>,
 *     stats: {
 *       added:            nombre de facettes effectivement ajoutées
 *       skipped:          facettes ignorées (doublons ou introuvables)
 *       createdSkills:    compétences-parentes créées
 *       augmentedSkills:  compétences-parentes existantes enrichies
 *       truncatedByLimit: facettes non ajoutées à cause de maxSubSkills
 *     }
 *   }
 */

import { STATUS as FACET_STATUS } from './skillFacets';

const DEFAULT_INITIAL_XP = 200; // target XP du niveau 1

/**
 * Dénombre les facettes dans une sélection. Utile pour l'UI.
 */
export const countSelection = (selection) => {
  if (!selection || typeof selection !== 'object') return 0;
  return Object.values(selection).reduce((acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0), 0);
};

/**
 * Toggle d'une facette dans une sélection existante. Immutable.
 */
export const toggleFacetInSelection = (selection, categoryTitle, facetLabel) => {
  const current = selection?.[categoryTitle] ?? [];
  const next = current.includes(facetLabel)
    ? current.filter((l) => l !== facetLabel)
    : [...current, facetLabel];

  const result = { ...(selection || {}) };
  if (next.length === 0) delete result[categoryTitle];
  else result[categoryTitle] = next;
  return result;
};

/**
 * Applique une sélection sur les compétences existantes. Pure.
 */
export const mergeFacetsIntoSkills = (currentSkills, catalog, selection, options = {}) => {
  const {
    genId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    initialTargetXp = DEFAULT_INITIAL_XP,
    maxSkills = Infinity,
    maxSubSkills = Infinity,
  } = options;

  const stats = {
    added: 0,
    skipped: 0,
    createdSkills: 0,
    augmentedSkills: 0,
    truncatedByLimit: 0,
  };

  if (!selection || typeof selection !== 'object') {
    return { skills: currentSkills, stats };
  }

  // Index des skills existantes par titre (case-insensitive trim) pour merge
  const skillsByTitle = new Map(
    (currentSkills || []).map((s) => [s.title.trim().toLowerCase(), s]),
  );

  // On opère sur une copie pour ne pas muter l'entrée
  const resultSkills = [...(currentSkills || [])];

  for (const [categoryTitle, labelsRaw] of Object.entries(selection)) {
    const labels = Array.isArray(labelsRaw) ? labelsRaw : [];
    if (labels.length === 0) continue;

    // Trouve la catégorie dans le catalogue
    const preset = catalog.find((c) => c.title === categoryTitle);
    if (!preset) {
      stats.skipped += labels.length;
      continue;
    }

    // Normalise les facettes du catalogue pour lookup rapide par label
    const catalogFacetsByLabel = new Map(
      preset.subSkills.map((s) => {
        const label = typeof s === 'string' ? s : s.label;
        return [label, typeof s === 'string' ? { label, xp: 50, resources: [] } : s];
      }),
    );

    // Skill existante ?
    const key = categoryTitle.trim().toLowerCase();
    let existing = skillsByTitle.get(key);

    // Si elle n'existe pas et qu'on est au plafond → skip
    if (!existing && resultSkills.length >= maxSkills) {
      stats.skipped += labels.length;
      continue;
    }

    // Construit la liste des facettes à ajouter (non-dupliquées)
    const existingLabels = new Set(
      (existing?.subSkills || []).map((s) => s.label),
    );

    const facetsToAdd = [];
    for (const label of labels) {
      const facetDef = catalogFacetsByLabel.get(label);
      if (!facetDef) { stats.skipped++; continue; }
      if (existingLabels.has(label)) { stats.skipped++; continue; }

      const xp = facetDef.xp ?? 50;
      const rawRes = facetDef.resources ?? [];
      const resources = rawRes.map((r) => ({ id: genId(), url: '', ...r }));
      facetsToAdd.push({
        id: genId(),
        label,
        xp,
        status: FACET_STATUS.UNTOUCHED,
        resources,
        linkedHabitIds: [],
      });
      existingLabels.add(label);
    }

    if (facetsToAdd.length === 0) continue;

    if (existing) {
      // Enrichir la compétence existante (respecter maxSubSkills)
      const currentCount = existing.subSkills.length;
      const slotsLeft = Math.max(0, maxSubSkills - currentCount);
      const kept = facetsToAdd.slice(0, slotsLeft);
      stats.truncatedByLimit += facetsToAdd.length - kept.length;

      if (kept.length === 0) continue;

      const updated = {
        ...existing,
        subSkills: [...existing.subSkills, ...kept],
      };
      const idx = resultSkills.findIndex((s) => s.id === existing.id);
      resultSkills[idx] = updated;
      skillsByTitle.set(key, updated);
      stats.added += kept.length;
      stats.augmentedSkills++;
    } else {
      // Créer une nouvelle compétence (respecter maxSubSkills)
      const kept = facetsToAdd.slice(0, maxSubSkills);
      stats.truncatedByLimit += facetsToAdd.length - kept.length;

      const newSkill = {
        id: genId(),
        title: preset.title,
        level: 1,
        currentXp: 0,
        targetXp: initialTargetXp,
        color: preset.color,
        icon: preset.icon,
        subSkills: kept,
      };
      // Nouveau skill en tête pour visibilité
      resultSkills.unshift(newSkill);
      skillsByTitle.set(key, newSkill);
      stats.added += kept.length;
      stats.createdSkills++;
    }
  }

  return { skills: resultSkills, stats };
};
