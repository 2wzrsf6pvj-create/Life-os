import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { BADGES, checkAllBadges, findNewlyUnlocked, currentStreak, getBadge } from './badges';

// Helpers de construction d'état
const skill = (overrides = {}) => ({
  id: 1,
  title: 'Test',
  level: 1,
  currentXp: 0,
  targetXp: 200,
  subSkills: [],
  ...overrides,
});

const subSkill = (overrides = {}) => ({
  id: Math.random(),
  label: 'Step',
  xp: 20,
  done: false,
  ...overrides,
});

describe('currentStreak', () => {
  it('retourne 0 si historique vide', () => {
    expect(currentStreak([])).toBe(0);
    expect(currentStreak(null)).toBe(0);
  });

  it('retourne 1 pour une seule entrée aujourd\'hui', () => {
    const now = new Date('2026-04-18T12:00:00');
    expect(currentStreak([{ date: '2026-04-18', xp: 20 }], now)).toBe(1);
  });

  it('retourne 0 si la dernière entrée n\'est pas aujourd\'hui', () => {
    const now = new Date('2026-04-18T12:00:00');
    expect(currentStreak([{ date: '2026-04-15', xp: 20 }], now)).toBe(0);
  });

  it('compte les jours consécutifs en reculant depuis aujourd\'hui', () => {
    const now = new Date('2026-04-18T12:00:00');
    const history = [
      { date: '2026-04-15', xp: 10 },
      { date: '2026-04-16', xp: 10 },
      { date: '2026-04-17', xp: 10 },
      { date: '2026-04-18', xp: 10 },
    ];
    expect(currentStreak(history, now)).toBe(4);
  });

  it('s\'arrête au premier jour manquant', () => {
    const now = new Date('2026-04-18T12:00:00');
    const history = [
      { date: '2026-04-14', xp: 10 }, // trou après
      { date: '2026-04-16', xp: 10 },
      { date: '2026-04-17', xp: 10 },
      { date: '2026-04-18', xp: 10 },
    ];
    // 18 → 17 → 16 → (15 manque) → stop
    expect(currentStreak(history, now)).toBe(3);
  });

  it('ignore les jours avec xp négatif ou zéro', () => {
    const now = new Date('2026-04-18T12:00:00');
    const history = [
      { date: '2026-04-17', xp: -5 }, // régression
      { date: '2026-04-18', xp: 10 },
    ];
    expect(currentStreak(history, now)).toBe(1);
  });
});

describe('BADGES — conditions individuelles', () => {
  const emptyState = { skills: [], xpHistory: [] };

  describe('first-skill', () => {
    const badge = getBadge('first-skill');
    it('locked si aucune compétence', () => {
      expect(badge.check(emptyState)).toBe(false);
    });
    it('unlocked au premier skill', () => {
      expect(badge.check({ skills: [skill()], xpHistory: [] })).toBe(true);
    });
  });

  describe('first-step', () => {
    const badge = getBadge('first-step');
    it('locked si skill sans étape cochée', () => {
      expect(badge.check({ skills: [skill({ subSkills: [subSkill()] })], xpHistory: [] })).toBe(false);
    });
    it('unlocked dès qu\'une étape est cochée', () => {
      expect(badge.check({
        skills: [skill({ subSkills: [subSkill({ done: true })] })],
        xpHistory: [],
      })).toBe(true);
    });
  });

  describe('explorer (5 skills)', () => {
    const badge = getBadge('explorer');
    it('locked avec 4 skills', () => {
      expect(badge.check({ skills: Array.from({ length: 4 }, () => skill()), xpHistory: [] })).toBe(false);
    });
    it('unlocked avec 5 skills', () => {
      expect(badge.check({ skills: Array.from({ length: 5 }, () => skill()), xpHistory: [] })).toBe(true);
    });
  });

  describe('level-5', () => {
    const badge = getBadge('level-5');
    it('locked si aucun skill niv 5', () => {
      expect(badge.check({ skills: [skill({ level: 4 })], xpHistory: [] })).toBe(false);
    });
    it('unlocked dès un skill niv 5+', () => {
      expect(badge.check({ skills: [skill({ level: 5 })], xpHistory: [] })).toBe(true);
    });
  });

  describe('pentalevel (5 skills niv 5)', () => {
    const badge = getBadge('pentalevel');
    it('locked avec 4 niv 5', () => {
      const skills = Array.from({ length: 4 }, () => skill({ level: 5 }));
      expect(badge.check({ skills, xpHistory: [] })).toBe(false);
    });
    it('unlocked avec 5 niv 5', () => {
      const skills = Array.from({ length: 5 }, () => skill({ level: 5 }));
      expect(badge.check({ skills, xpHistory: [] })).toBe(true);
    });
  });

  describe('master (toutes étapes d\'un skill acquises)', () => {
    const badge = getBadge('master');
    it('locked si 1 étape non cochée', () => {
      const s = skill({ subSkills: [subSkill({ done: true }), subSkill({ done: false })] });
      expect(badge.check({ skills: [s], xpHistory: [] })).toBe(false);
    });
    it('unlocked si toutes les étapes sont cochées', () => {
      const s = skill({ subSkills: [subSkill({ done: true }), subSkill({ done: true })] });
      expect(badge.check({ skills: [s], xpHistory: [] })).toBe(true);
    });
    it('locked si skill sans étape (vide ≠ maîtrisé)', () => {
      expect(badge.check({ skills: [skill({ subSkills: [] })], xpHistory: [] })).toBe(false);
    });
  });

  describe('weekly-warrior (500 XP total)', () => {
    const badge = getBadge('weekly-warrior');
    it('locked si total < 500', () => {
      expect(badge.check({ skills: [], xpHistory: [{ date: '2026-04-18', xp: 499 }] })).toBe(false);
    });
    it('unlocked dès 500 cumulés', () => {
      expect(badge.check({ skills: [], xpHistory: [
        { date: '2026-04-15', xp: 200 },
        { date: '2026-04-16', xp: 300 },
      ] })).toBe(true);
    });
    it('ignore les deltas négatifs dans le compte', () => {
      const history = [
        { date: '2026-04-15', xp: 500 },
        { date: '2026-04-16', xp: -100 }, // décoche
      ];
      // Total positif uniquement = 500
      expect(badge.check({ skills: [], xpHistory: history })).toBe(true);
    });
  });

  describe('streaker-7', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('locked avec 6 jours', () => {
      const now = new Date('2026-04-18T12:00:00');
      const history = Array.from({ length: 6 }, (_, i) => {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        return { date: d.toLocaleDateString('en-CA'), xp: 10 };
      });
      expect(getBadge('streaker-7').check({ skills: [], xpHistory: history }, now)).toBe(false);
    });

    it('unlocked à exactement 7 jours consécutifs finissant aujourd\'hui', () => {
      const now = new Date('2026-04-18T12:00:00');
      const history = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        return { date: d.toLocaleDateString('en-CA'), xp: 10 };
      });
      expect(getBadge('streaker-7').check({ skills: [], xpHistory: history }, now)).toBe(true);
    });
  });
});

describe('checkAllBadges', () => {
  it('retourne tableau vide si rien débloqué', () => {
    expect(checkAllBadges({ skills: [], xpHistory: [] })).toEqual([]);
  });

  it('retourne tous les IDs applicables', () => {
    const state = {
      skills: [skill({ subSkills: [subSkill({ done: true })] })],
      xpHistory: [],
    };
    const unlocked = checkAllBadges(state);
    expect(unlocked).toContain('first-skill');
    expect(unlocked).toContain('first-step');
    expect(unlocked).not.toContain('level-5');
    expect(unlocked).not.toContain('pentalevel');
  });
});

describe('findNewlyUnlocked', () => {
  it('exclut les badges déjà connus', () => {
    const state = {
      skills: [skill({ subSkills: [subSkill({ done: true })] })],
      xpHistory: [],
    };
    // State déclenche first-skill + first-step + master, on signale 2/3 comme vus
    const newlyUnlocked = findNewlyUnlocked(state, ['first-skill', 'master']);
    expect(newlyUnlocked.map((b) => b.id)).toEqual(['first-step']);
  });

  it('ne re-déclenche pas un badge déjà unlocked', () => {
    const state = { skills: [skill()], xpHistory: [] };
    expect(findNewlyUnlocked(state, ['first-skill'])).toEqual([]);
  });

  it('retourne les définitions complètes (pas juste les IDs)', () => {
    const state = { skills: [skill()], xpHistory: [] };
    const [badge] = findNewlyUnlocked(state, []);
    expect(badge).toMatchObject({
      id: 'first-skill',
      name: 'Premier pas',
      description: expect.any(String),
      icon: expect.any(String),
    });
  });
});

describe('BADGES — cohérence du catalogue', () => {
  it('chaque badge a un id unique', () => {
    const ids = BADGES.map((b) => b.id);
    expect(new Set(ids).size).toBe(BADGES.length);
  });

  it('chaque badge a name, description, icon, color, check', () => {
    BADGES.forEach((b) => {
      expect(b.name).toBeTruthy();
      expect(b.description).toBeTruthy();
      expect(b.icon).toBeTruthy();
      expect(b.color).toBeTruthy();
      expect(typeof b.check).toBe('function');
    });
  });
});
