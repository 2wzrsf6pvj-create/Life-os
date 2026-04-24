import { describe, it, expect, beforeEach } from 'vitest';
import {
  countSelection,
  toggleFacetInSelection,
  mergeFacetsIntoSkills,
} from './catalogMerge';
import { STATUS as FACET_STATUS } from './skillFacets';

// Catalogue minimal pour les tests
const CATALOG = [
  {
    title: 'Relations', icon: 'handshake', color: 'bg-rose-600',
    subSkills: [
      { label: 'Écoute active', xp: 20, resources: [{ type: 'practice', title: 'P1' }] },
      { label: 'Empathie',      xp: 50, resources: [{ type: 'book',     title: 'Goleman' }] },
      { label: 'Négociation',   xp: 80, resources: [] },
    ],
  },
  {
    title: 'Corps & Santé', icon: 'dumbbell', color: 'bg-red-600',
    subSkills: [
      { label: 'Sommeil',  xp: 50, resources: [] },
      { label: 'Nutrition', xp: 50, resources: [] },
    ],
  },
];

// genId déterministe pour les tests (évite les IDs non-stables)
let counter = 0;
const stableGenId = () => `id-${++counter}`;
const resetCounter = () => { counter = 0; };

describe('countSelection', () => {
  it('retourne 0 pour sélection vide/nulle', () => {
    expect(countSelection({})).toBe(0);
    expect(countSelection(null)).toBe(0);
    expect(countSelection(undefined)).toBe(0);
  });

  it('somme les facettes à travers les catégories', () => {
    const sel = { Relations: ['Empathie', 'Écoute active'], 'Corps & Santé': ['Sommeil'] };
    expect(countSelection(sel)).toBe(3);
  });
});

describe('toggleFacetInSelection', () => {
  it('ajoute une facette dans une catégorie absente', () => {
    const next = toggleFacetInSelection({}, 'Relations', 'Empathie');
    expect(next).toEqual({ Relations: ['Empathie'] });
  });

  it('ajoute une facette dans une catégorie existante', () => {
    const next = toggleFacetInSelection({ Relations: ['Empathie'] }, 'Relations', 'Écoute active');
    expect(next).toEqual({ Relations: ['Empathie', 'Écoute active'] });
  });

  it('retire une facette si elle est déjà présente', () => {
    const next = toggleFacetInSelection({ Relations: ['Empathie', 'Écoute active'] }, 'Relations', 'Empathie');
    expect(next).toEqual({ Relations: ['Écoute active'] });
  });

  it('supprime la clé de la catégorie si elle devient vide', () => {
    const next = toggleFacetInSelection({ Relations: ['Empathie'] }, 'Relations', 'Empathie');
    expect(next).toEqual({});
  });

  it('ne mute pas la sélection d\'origine (immutable)', () => {
    const sel = { Relations: ['Empathie'] };
    toggleFacetInSelection(sel, 'Relations', 'Écoute active');
    expect(sel).toEqual({ Relations: ['Empathie'] });
  });
});

describe('mergeFacetsIntoSkills — création de compétence', () => {
  beforeEach(() => resetCounter());

  it('crée une nouvelle compétence quand la catégorie n\'existe pas chez l\'utilisateur', () => {
    const selection = { Relations: ['Empathie'] };
    const { skills, stats } = mergeFacetsIntoSkills([], CATALOG, selection, { genId: stableGenId });

    expect(skills).toHaveLength(1);
    expect(skills[0].title).toBe('Relations');
    expect(skills[0].color).toBe('bg-rose-600');
    expect(skills[0].icon).toBe('handshake');
    expect(skills[0].level).toBe(1);
    expect(skills[0].currentXp).toBe(0);
    expect(skills[0].subSkills).toHaveLength(1);
    expect(skills[0].subSkills[0]).toMatchObject({
      label: 'Empathie',
      xp: 50,
      status: FACET_STATUS.UNTOUCHED,
    });
    expect(stats).toMatchObject({ added: 1, createdSkills: 1, skipped: 0 });
  });

  it('crée plusieurs compétences pour des catégories différentes', () => {
    const selection = {
      Relations: ['Empathie'],
      'Corps & Santé': ['Sommeil'],
    };
    const { skills, stats } = mergeFacetsIntoSkills([], CATALOG, selection, { genId: stableGenId });
    expect(skills).toHaveLength(2);
    expect(stats.createdSkills).toBe(2);
    expect(stats.added).toBe(2);
  });

  it('propage les ressources du catalogue avec des IDs générés', () => {
    const selection = { Relations: ['Empathie'] };
    const { skills } = mergeFacetsIntoSkills([], CATALOG, selection, { genId: stableGenId });
    const res = skills[0].subSkills[0].resources;
    expect(res).toHaveLength(1);
    expect(res[0]).toMatchObject({ type: 'book', title: 'Goleman', url: '' });
    expect(res[0].id).toBeDefined();
  });
});

describe('mergeFacetsIntoSkills — enrichissement d\'une compétence existante', () => {
  beforeEach(() => resetCounter());

  const existingSkills = [
    {
      id: 'old-1',
      title: 'Relations',
      level: 2,
      currentXp: 200,
      targetXp: 500,
      color: 'bg-rose-600',
      icon: 'handshake',
      subSkills: [
        { id: 'f-1', label: 'Empathie', xp: 50, status: FACET_STATUS.MASTERED, resources: [] },
      ],
    },
  ];

  it('ajoute les nouvelles facettes dans la compétence existante', () => {
    const selection = { Relations: ['Écoute active', 'Négociation'] };
    const { skills, stats } = mergeFacetsIntoSkills(existingSkills, CATALOG, selection, { genId: stableGenId });

    expect(skills).toHaveLength(1); // pas de nouvelle compétence créée
    expect(skills[0].id).toBe('old-1'); // même ID préservé
    expect(skills[0].subSkills).toHaveLength(3); // 1 existant + 2 ajoutées
    expect(stats).toMatchObject({ added: 2, augmentedSkills: 1, createdSkills: 0 });
  });

  it('préserve l\'état de progression des facettes existantes (pas de reset)', () => {
    const selection = { Relations: ['Écoute active'] };
    const { skills } = mergeFacetsIntoSkills(existingSkills, CATALOG, selection, { genId: stableGenId });

    const empathie = skills[0].subSkills.find((s) => s.label === 'Empathie');
    expect(empathie.status).toBe(FACET_STATUS.MASTERED);
    expect(empathie.id).toBe('f-1');
  });

  it('ignore les doublons (même label déjà présent)', () => {
    const selection = { Relations: ['Empathie', 'Écoute active'] };
    const { skills, stats } = mergeFacetsIntoSkills(existingSkills, CATALOG, selection, { genId: stableGenId });

    expect(skills[0].subSkills).toHaveLength(2); // 1 (déjà) + 1 (nouvelle)
    expect(stats).toMatchObject({ added: 1, skipped: 1 });
  });
});

describe('mergeFacetsIntoSkills — cas limites', () => {
  beforeEach(() => resetCounter());

  it('sélection vide → aucun changement', () => {
    const { skills, stats } = mergeFacetsIntoSkills([], CATALOG, {}, { genId: stableGenId });
    expect(skills).toEqual([]);
    expect(stats.added).toBe(0);
  });

  it('catégorie introuvable → skip toutes ses facettes', () => {
    const selection = { 'Inconnue': ['X', 'Y'] };
    const { stats } = mergeFacetsIntoSkills([], CATALOG, selection, { genId: stableGenId });
    expect(stats.skipped).toBe(2);
  });

  it('label introuvable dans la catégorie → skip', () => {
    const selection = { Relations: ['Empathie', 'NExistePas'] };
    const { skills, stats } = mergeFacetsIntoSkills([], CATALOG, selection, { genId: stableGenId });
    expect(skills[0].subSkills).toHaveLength(1);
    expect(stats).toMatchObject({ added: 1, skipped: 1 });
  });

  it('respecte maxSkills (skip si on dépasse le plafond)', () => {
    const existing = [{ id: 'a', title: 'Autre', subSkills: [] }];
    const selection = { Relations: ['Empathie'] };
    const { skills, stats } = mergeFacetsIntoSkills(existing, CATALOG, selection, {
      genId: stableGenId, maxSkills: 1,
    });
    expect(skills).toHaveLength(1); // pas de création
    expect(stats).toMatchObject({ added: 0, skipped: 1, createdSkills: 0 });
  });

  it('respecte maxSubSkills lors de l\'augmentation', () => {
    const existing = [{
      id: 'r', title: 'Relations', level: 1, currentXp: 0, targetXp: 200,
      color: 'bg-rose-600', icon: 'handshake',
      subSkills: [
        { id: 'f1', label: 'Empathie', xp: 50, status: FACET_STATUS.UNTOUCHED, resources: [] },
        { id: 'f2', label: 'Écoute active', xp: 20, status: FACET_STATUS.UNTOUCHED, resources: [] },
      ],
    }];
    const selection = { Relations: ['Négociation'] };
    const { skills, stats } = mergeFacetsIntoSkills(existing, CATALOG, selection, {
      genId: stableGenId, maxSubSkills: 2,
    });
    expect(skills[0].subSkills).toHaveLength(2);
    expect(stats).toMatchObject({ added: 0, truncatedByLimit: 1 });
  });

  it('ne mute pas le tableau de skills d\'entrée', () => {
    const input = [];
    const selection = { Relations: ['Empathie'] };
    mergeFacetsIntoSkills(input, CATALOG, selection, { genId: stableGenId });
    expect(input).toEqual([]);
  });
});
