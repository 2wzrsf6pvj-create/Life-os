import { describe, it, expect } from 'vitest';
import {
  STATUS,
  nextStatus,
  xpForStatus,
  computeSkillXp,
  countByStatus,
  migrateFacet,
  migrateSubSkills,
} from './skillFacets';

describe('nextStatus — cycle de progression', () => {
  it('non-abordé → en-cours', () => {
    expect(nextStatus(STATUS.UNTOUCHED)).toBe(STATUS.IN_PROGRESS);
  });

  it('en-cours → acquis', () => {
    expect(nextStatus(STATUS.IN_PROGRESS)).toBe(STATUS.MASTERED);
  });

  it('acquis → non-abordé (boucle)', () => {
    expect(nextStatus(STATUS.MASTERED)).toBe(STATUS.UNTOUCHED);
  });

  it('valeur inconnue → passe à en-cours', () => {
    expect(nextStatus(undefined)).toBe(STATUS.IN_PROGRESS);
    expect(nextStatus('wtf')).toBe(STATUS.IN_PROGRESS);
  });
});

describe('xpForStatus — calcul partiel', () => {
  it('non-abordé → 0 XP', () => {
    expect(xpForStatus(STATUS.UNTOUCHED, 50)).toBe(0);
  });

  it('en-cours → 50 % (arrondi)', () => {
    expect(xpForStatus(STATUS.IN_PROGRESS, 50)).toBe(25);
    expect(xpForStatus(STATUS.IN_PROGRESS, 80)).toBe(40);
    expect(xpForStatus(STATUS.IN_PROGRESS, 21)).toBe(11); // arrondi entier
  });

  it('acquis → 100 %', () => {
    expect(xpForStatus(STATUS.MASTERED, 50)).toBe(50);
    expect(xpForStatus(STATUS.MASTERED, 80)).toBe(80);
  });

  it('xp invalide → 0', () => {
    expect(xpForStatus(STATUS.MASTERED, null)).toBe(0);
    expect(xpForStatus(STATUS.MASTERED, 'abc')).toBe(0);
  });
});

describe('computeSkillXp — somme sur toutes les facettes', () => {
  it('mix de statuts → somme correcte', () => {
    const subs = [
      { xp: 20, status: STATUS.MASTERED },    // 20
      { xp: 50, status: STATUS.IN_PROGRESS }, // 25
      { xp: 80, status: STATUS.UNTOUCHED },   // 0
    ];
    expect(computeSkillXp(subs)).toBe(45);
  });

  it('tableau vide ou null → 0', () => {
    expect(computeSkillXp([])).toBe(0);
    expect(computeSkillXp(null)).toBe(0);
    expect(computeSkillXp(undefined)).toBe(0);
  });
});

describe('countByStatus', () => {
  const subs = [
    { status: STATUS.MASTERED },
    { status: STATUS.MASTERED },
    { status: STATUS.IN_PROGRESS },
    { status: STATUS.UNTOUCHED },
  ];

  it('compte chaque statut correctement', () => {
    expect(countByStatus(subs, STATUS.MASTERED)).toBe(2);
    expect(countByStatus(subs, STATUS.IN_PROGRESS)).toBe(1);
    expect(countByStatus(subs, STATUS.UNTOUCHED)).toBe(1);
  });

  it('statut absent → 0', () => {
    expect(countByStatus(subs, 'autre')).toBe(0);
  });
});

describe('migrateFacet — ancien done:bool → nouveau status', () => {
  it('done: true → acquis', () => {
    const migrated = migrateFacet({ id: 1, label: 'A', xp: 20, done: true });
    expect(migrated.status).toBe(STATUS.MASTERED);
    expect(migrated.done).toBeUndefined();
  });

  it('done: false → non-abordé', () => {
    const migrated = migrateFacet({ id: 1, label: 'A', xp: 20, done: false });
    expect(migrated.status).toBe(STATUS.UNTOUCHED);
    expect(migrated.done).toBeUndefined();
  });

  it('done absent → non-abordé (catalogue importé)', () => {
    const migrated = migrateFacet({ id: 1, label: 'A', xp: 20 });
    expect(migrated.status).toBe(STATUS.UNTOUCHED);
  });

  it('déjà au nouveau format → conservé (linkedHabitIds injecté si absent)', () => {
    const already = { id: 1, label: 'A', xp: 20, status: STATUS.IN_PROGRESS };
    // La migration ajoute linkedHabitIds: [] si absent (connexion Discipline)
    expect(migrateFacet(already)).toEqual({ ...already, linkedHabitIds: [] });
  });

  it('linkedHabitIds présent → conservé', () => {
    const already = {
      id: 1, label: 'A', xp: 20, status: STATUS.IN_PROGRESS,
      linkedHabitIds: ['h1', 'h2'],
    };
    expect(migrateFacet(already)).toEqual(already);
  });

  it('nettoie le champ done résiduel même si status présent', () => {
    // Cas rare : double-migration / import
    const migrated = migrateFacet({
      id: 1, label: 'A', xp: 20, status: STATUS.IN_PROGRESS, done: true,
    });
    expect(migrated.status).toBe(STATUS.IN_PROGRESS);
    expect(migrated.done).toBeUndefined();
  });

  it('préserve les ressources et autres champs', () => {
    const resources = [{ id: 1, type: 'book', title: 'X' }];
    const migrated = migrateFacet({
      id: 7, label: 'Empathie', xp: 50, done: true, resources,
    });
    expect(migrated).toEqual({
      id: 7, label: 'Empathie', xp: 50, status: STATUS.MASTERED, resources,
      linkedHabitIds: [],
    });
  });

  it('valeur non-object → retournée telle quelle', () => {
    expect(migrateFacet(null)).toBe(null);
    expect(migrateFacet('string')).toBe('string');
  });
});

describe('migrateSubSkills — migration batch', () => {
  it('migre un tableau complet', () => {
    const legacy = [
      { id: 1, label: 'A', xp: 20, done: true },
      { id: 2, label: 'B', xp: 50, done: false },
    ];
    const migrated = migrateSubSkills(legacy);
    expect(migrated[0].status).toBe(STATUS.MASTERED);
    expect(migrated[1].status).toBe(STATUS.UNTOUCHED);
    expect(migrated.every((s) => s.done === undefined)).toBe(true);
  });

  it('idempotent — peut être appelé plusieurs fois sans corruption', () => {
    const once = migrateSubSkills([{ id: 1, xp: 20, done: true }]);
    const twice = migrateSubSkills(once);
    expect(twice).toEqual(once);
  });

  it('non-array → tableau vide', () => {
    expect(migrateSubSkills(null)).toEqual([]);
    expect(migrateSubSkills(undefined)).toEqual([]);
    expect(migrateSubSkills({})).toEqual([]);
  });
});
