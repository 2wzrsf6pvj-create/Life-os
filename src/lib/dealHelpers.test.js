import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  migrateDeal,
  recordStageTransition,
  archiveDeal,
  unarchiveDeal,
  isOverdue,
  formatDueDate,
  addInteraction,
  stageDurations,
  countActiveDeals,
  countOverdueDeals,
  parseDealPrice,
  daysSinceLastTouch,
  needsFollowUp,
  nextFollowUp,
  conversionFunnel,
  avgStageDurationsDays,
  dealHealthScore,
  healthScoreCategory,
} from './dealHelpers';

describe('migrateDeal', () => {
  it('ajoute stageHistory, interactions, archived=false sur un deal legacy', () => {
    const legacy = { id: 1, name: 'Old', stage: 'col2' };
    const migrated = migrateDeal(legacy);
    expect(migrated.archived).toBe(false);
    expect(migrated.interactions).toEqual([]);
    expect(migrated.stageHistory).toEqual([{ stage: 'col2', enteredAt: expect.any(Number) }]);
  });

  it('préserve les champs existants sans les écraser', () => {
    const deal = {
      id: 1, name: 'Deal', stage: 'col3',
      stageHistory: [{ stage: 'col1', enteredAt: 100 }, { stage: 'col3', enteredAt: 200 }],
      archived: true, archivedAs: 'won',
      interactions: [{ id: 'i1', note: 'Call' }],
    };
    const migrated = migrateDeal(deal);
    expect(migrated.id).toBe(1);
    expect(migrated.stage).toBe('col3');
    expect(migrated.stageHistory).toEqual(deal.stageHistory);
    expect(migrated.archived).toBe(true);
    expect(migrated.archivedAs).toBe('won');
    expect(migrated.interactions).toEqual(deal.interactions);
  });

  it('retombe sur col1 si stage absent', () => {
    const m = migrateDeal({ id: 1, name: 'Deal' });
    expect(m.stageHistory[0].stage).toBe('col1');
  });
});

describe('recordStageTransition', () => {
  it('ajoute une entrée stageHistory et met à jour stage', () => {
    const deal = { stage: 'col1', stageHistory: [{ stage: 'col1', enteredAt: 100 }] };
    const updated = recordStageTransition(deal, 'col2');
    expect(updated.stage).toBe('col2');
    expect(updated.stageHistory.length).toBe(2);
    expect(updated.stageHistory[1].stage).toBe('col2');
    expect(updated.stageHistory[1].enteredAt).toBeGreaterThanOrEqual(100);
  });

  it('noop si la transition pointe sur le stage courant', () => {
    const deal = { stage: 'col2', stageHistory: [{ stage: 'col2', enteredAt: 100 }] };
    const updated = recordStageTransition(deal, 'col2');
    expect(updated).toBe(deal);
  });

  it('crée stageHistory s\'il est absent, en préservant le stage initial', () => {
    const deal = { stage: 'col1' };
    const updated = recordStageTransition(deal, 'col2');
    expect(updated.stageHistory.length).toBe(2);
    expect(updated.stageHistory[0].stage).toBe('col1');
    expect(updated.stageHistory[1].stage).toBe('col2');
  });
});

describe('archiveDeal / unarchiveDeal', () => {
  it('archiveDeal marque won + timestamp', () => {
    const d = archiveDeal({ id: 1, stage: 'col3' }, 'won');
    expect(d.archived).toBe(true);
    expect(d.archivedAs).toBe('won');
    expect(typeof d.archivedAt).toBe('number');
  });

  it('archiveDeal rejette un archivedAs inconnu (fallback lost)', () => {
    const d = archiveDeal({ id: 1 }, 'bogus');
    expect(d.archivedAs).toBe('lost');
  });

  it('unarchiveDeal efface les flags', () => {
    const archived = archiveDeal({ id: 1 }, 'won');
    const d = unarchiveDeal(archived);
    expect(d.archived).toBe(false);
    expect(d.archivedAs).toBeNull();
    expect(d.archivedAt).toBeNull();
  });
});

describe('isOverdue / formatDueDate', () => {
  beforeEach(() => vi.useFakeTimers().setSystemTime(new Date('2026-04-19T12:00:00')));
  afterEach(() => vi.useRealTimers());

  it('isOverdue true si dueDate passée', () => {
    expect(isOverdue('2026-04-18')).toBe(true);
    expect(isOverdue('2026-04-19')).toBe(false); // aujourd'hui
    expect(isOverdue('2026-04-20')).toBe(false);
  });

  it('isOverdue false si pas de date', () => {
    expect(isOverdue(null)).toBe(false);
    expect(isOverdue('')).toBe(false);
  });

  it('formatDueDate "Aujourd\'hui" / "Demain" / date courte', () => {
    expect(formatDueDate('2026-04-19')).toBe("Aujourd'hui");
    expect(formatDueDate('2026-04-20')).toBe('Demain');
    expect(formatDueDate('2026-04-25')).toMatch(/avr/i);
  });
});

describe('addInteraction', () => {
  it('ajoute une interaction avec id + timestamp', () => {
    const d = addInteraction({ id: 1, interactions: [] }, { note: 'Appel prospect', type: 'call' });
    expect(d.interactions.length).toBe(1);
    expect(d.interactions[0].note).toBe('Appel prospect');
    expect(d.interactions[0].type).toBe('call');
    expect(d.interactions[0].id).toBeDefined();
    expect(d.interactions[0].date).toBeDefined();
  });

  it('crée interactions si absent', () => {
    const d = addInteraction({ id: 1 }, { note: 'Test', type: 'note' });
    expect(d.interactions.length).toBe(1);
  });

  it('ignore les notes vides', () => {
    const deal = { id: 1, interactions: [] };
    expect(addInteraction(deal, { note: '', type: 'call' })).toBe(deal);
    expect(addInteraction(deal, { note: '   ', type: 'call' })).toBe(deal);
  });
});

describe('stageDurations', () => {
  it('calcule durée passée dans chaque stage (ms)', () => {
    const deal = {
      stageHistory: [
        { stage: 'col1', enteredAt: 1000 },
        { stage: 'col2', enteredAt: 3000 },
        { stage: 'col3', enteredAt: 10000 },
      ],
    };
    const d = stageDurations(deal);
    expect(d.col1).toBe(2000); // 3000 - 1000
    expect(d.col2).toBe(7000); // 10000 - 3000
    // col3 ouvert jusqu'à now — non comparable sans mock
    expect(d.col3).toBeGreaterThan(0);
  });

  it('retourne {} si stageHistory vide', () => {
    expect(stageDurations({})).toEqual({});
  });
});

describe('countActiveDeals / countOverdueDeals', () => {
  beforeEach(() => vi.useFakeTimers().setSystemTime(new Date('2026-04-19T12:00:00')));
  afterEach(() => vi.useRealTimers());

  const deals = [
    { id: 1, archived: false, dueDate: '2026-04-18' },  // active + overdue
    { id: 2, archived: false, dueDate: '2026-04-25' },  // active, pas overdue
    { id: 3, archived: true,  dueDate: '2026-04-18' },  // archivé (exclu)
    { id: 4, archived: false },                          // active, pas de date
  ];

  it('countActiveDeals exclut les archivés', () => {
    expect(countActiveDeals(deals)).toBe(3);
  });

  it('countOverdueDeals ne compte que les actifs avec dueDate passée', () => {
    expect(countOverdueDeals(deals)).toBe(1);
  });
});

describe('parseDealPrice', () => {
  it('parse "450k€" → 450000', () => {
    expect(parseDealPrice('450k€')).toBe(450_000);
  });
  it('parse "1.2M€" → 1200000', () => {
    expect(parseDealPrice('1.2M€')).toBe(1_200_000);
  });
  it('parse "1,5M" avec virgule française', () => {
    expect(parseDealPrice('1,5M')).toBe(1_500_000);
  });
  it('parse un nombre brut en string', () => {
    expect(parseDealPrice('1200')).toBe(1200);
  });
  it('retourne 0 si vide / null / non parseable', () => {
    expect(parseDealPrice('')).toBe(0);
    expect(parseDealPrice(null)).toBe(0);
    expect(parseDealPrice('abc')).toBe(0);
  });
  it('passe un number directement', () => {
    expect(parseDealPrice(1234)).toBe(1234);
  });
});

describe('daysSinceLastTouch / needsFollowUp / nextFollowUp', () => {
  beforeEach(() => vi.useFakeTimers().setSystemTime(new Date('2026-04-19T12:00:00')));
  afterEach(() => vi.useRealTimers());

  const DAY = 24 * 60 * 60 * 1000;
  const now = new Date('2026-04-19T12:00:00').getTime();

  it('daysSinceLastTouch utilise la dernière interaction', () => {
    const deal = {
      interactions: [
        { date: new Date(now - 3 * DAY).toISOString() },
        { date: new Date(now - 10 * DAY).toISOString() },
      ],
    };
    expect(daysSinceLastTouch(deal)).toBe(3);
  });

  it('daysSinceLastTouch fallback sur stageHistory si pas d\'interaction', () => {
    const deal = {
      interactions: [],
      stageHistory: [{ stage: 'col1', enteredAt: now - 5 * DAY }],
    };
    expect(daysSinceLastTouch(deal)).toBe(5);
  });

  it('needsFollowUp true pour deal col2 actif sans touch récent', () => {
    const deal = {
      stage: 'col2', archived: false,
      interactions: [{ date: new Date(now - 10 * DAY).toISOString() }],
    };
    expect(needsFollowUp(deal, 7)).toBe(true);
  });

  it('needsFollowUp false si archivé', () => {
    const deal = {
      stage: 'col2', archived: true,
      interactions: [{ date: new Date(now - 30 * DAY).toISOString() }],
    };
    expect(needsFollowUp(deal, 7)).toBe(false);
  });

  it('needsFollowUp false si stage = col3 (sécurisé)', () => {
    const deal = {
      stage: 'col3', archived: false,
      interactions: [{ date: new Date(now - 30 * DAY).toISOString() }],
    };
    expect(needsFollowUp(deal, 7)).toBe(false);
  });

  it('needsFollowUp false si touch récent', () => {
    const deal = {
      stage: 'col1', archived: false,
      interactions: [{ date: new Date(now - 2 * DAY).toISOString() }],
    };
    expect(needsFollowUp(deal, 7)).toBe(false);
  });

  it('nextFollowUp retourne le deal le plus ancien sans touch', () => {
    const deals = [
      { id: 1, stage: 'col1', archived: false, interactions: [{ date: new Date(now - 5 * DAY).toISOString() }] },
      { id: 2, stage: 'col2', archived: false, interactions: [{ date: new Date(now - 15 * DAY).toISOString() }] },
      { id: 3, stage: 'col1', archived: false, interactions: [{ date: new Date(now - 10 * DAY).toISOString() }] },
    ];
    const res = nextFollowUp(deals, 7);
    expect(res.deal.id).toBe(2);
    expect(res.days).toBe(15);
  });

  it('nextFollowUp null si aucun deal n\'a besoin', () => {
    const deals = [
      { id: 1, stage: 'col1', archived: false, interactions: [{ date: new Date(now - 2 * DAY).toISOString() }] },
    ];
    expect(nextFollowUp(deals, 7)).toBeNull();
  });
});

describe('conversionFunnel', () => {
  const deals = [
    { stage: 'col1', archived: false, stageHistory: [{ stage: 'col1', enteredAt: 1 }] },
    { stage: 'col2', archived: false, stageHistory: [{ stage: 'col1', enteredAt: 1 }, { stage: 'col2', enteredAt: 2 }] },
    { stage: 'col3', archived: false, stageHistory: [{ stage: 'col1', enteredAt: 1 }, { stage: 'col2', enteredAt: 2 }, { stage: 'col3', enteredAt: 3 }] },
    { stage: 'col3', archived: true,  archivedAs: 'won', stageHistory: [{ stage: 'col1', enteredAt: 1 }, { stage: 'col2', enteredAt: 2 }, { stage: 'col3', enteredAt: 3 }] },
    { stage: 'col2', archived: true,  archivedAs: 'lost', stageHistory: [{ stage: 'col1', enteredAt: 1 }, { stage: 'col2', enteredAt: 2 }] },
  ];

  it('compte active par stage', () => {
    const f = conversionFunnel(deals);
    expect(f.active).toEqual({ col1: 1, col2: 1, col3: 1, total: 3 });
  });

  it('compte archived won/lost', () => {
    const f = conversionFunnel(deals);
    expect(f.archived).toEqual({ won: 1, lost: 1, total: 2 });
  });

  it('calcule winRate', () => {
    expect(conversionFunnel(deals).winRate).toBe(50);
  });

  it('winRate null si aucun deal clôturé', () => {
    expect(conversionFunnel([{ stage: 'col1', archived: false }]).winRate).toBeNull();
  });

  it('taux de conversion col1→col2 et col2→col3', () => {
    const f = conversionFunnel(deals);
    // visitedCol1 = 5, visitedCol2 = 4, visitedCol3 = 2 (les 2 deals en col3 actif + won)
    expect(f.conversion.col1to2).toBe(80); // 4/5
    expect(f.conversion.col2to3).toBe(50); // 2/4
  });

  it('funnel vide', () => {
    const f = conversionFunnel([]);
    expect(f.active.total).toBe(0);
    expect(f.archived.total).toBe(0);
    expect(f.winRate).toBeNull();
  });
});

describe('avgStageDurationsDays', () => {
  const DAY = 24 * 60 * 60 * 1000;
  const deals = [
    { stageHistory: [{ stage: 'col1', enteredAt: 0 }, { stage: 'col2', enteredAt: 3 * DAY }] }, // col1 = 3j
    { stageHistory: [{ stage: 'col1', enteredAt: 0 }, { stage: 'col2', enteredAt: 5 * DAY }] }, // col1 = 5j
    { stageHistory: [{ stage: 'col2', enteredAt: 0 }, { stage: 'col3', enteredAt: 10 * DAY }] }, // col2 = 10j
  ];

  it('moyenne des durées par stage (jours)', () => {
    const avg = avgStageDurationsDays(deals);
    expect(avg.col1).toBe(4); // (3+5)/2
    expect(avg.col2).toBe(10);
  });

  it('ignore le stage courant (dernier entry sans successeur)', () => {
    const deal = { stageHistory: [{ stage: 'col1', enteredAt: 0 }] };
    expect(avgStageDurationsDays([deal])).toEqual({});
  });

  it('retourne {} pour liste vide', () => {
    expect(avgStageDurationsDays([])).toEqual({});
  });
});

describe('dealHealthScore', () => {
  beforeEach(() => vi.useFakeTimers().setSystemTime(new Date('2026-04-19T12:00:00')));
  afterEach(() => vi.useRealTimers());

  const DAY = 24 * 60 * 60 * 1000;
  const now = new Date('2026-04-19T12:00:00').getTime();

  it('deal parfaitement sain → 100', () => {
    const deal = {
      stage: 'col1', archived: false,
      interactions: [{ date: new Date(now - 1 * DAY).toISOString() }],
      stageHistory: [{ stage: 'col1', enteredAt: now - 1 * DAY }],
    };
    expect(dealHealthScore(deal)).toBe(100);
  });

  it('deal archivé → null', () => {
    expect(dealHealthScore({ archived: true, stage: 'col3' })).toBeNull();
  });

  it('dueDate dépassée de 5 jours → -20', () => {
    const deal = {
      stage: 'col3', archived: false,
      dueDate: '2026-04-14', // 5 jours avant today
      interactions: [{ date: new Date(now - 1 * DAY).toISOString() }],
    };
    // col3 = pas de pénalité 2, uniquement pénalité 1 : -(10 + 5*2) = -20
    expect(dealHealthScore(deal)).toBe(80);
  });

  it('15 jours sans touch + col2 → -20', () => {
    const deal = {
      stage: 'col2', archived: false,
      interactions: [{ date: new Date(now - 15 * DAY).toISOString() }],
    };
    expect(dealHealthScore(deal)).toBe(80);
  });

  it('cumul : overdue + sans touch → score critique', () => {
    const deal = {
      stage: 'col2', archived: false,
      dueDate: '2026-04-10',  // 9 jours dépassés = -(10+18)=-28 plafond -40
      interactions: [{ date: new Date(now - 22 * DAY).toISOString() }], // -30
    };
    // 100 - 28 - 30 = 42
    expect(dealHealthScore(deal)).toBe(42);
  });

  it('stage qui stagne par rapport à la moyenne → pénalité', () => {
    const deal = {
      stage: 'col1', archived: false,
      interactions: [{ date: new Date(now - 1 * DAY).toISOString() }],
      stageHistory: [{ stage: 'col1', enteredAt: now - 30 * DAY }],
    };
    // avg col1 = 10j, ce deal y est depuis 30j → > 2x avg → -20
    const score = dealHealthScore(deal, { avgStageDurations: { col1: 10 } });
    expect(score).toBe(80);
  });

  it('score plafonné à 0, jamais négatif', () => {
    const deal = {
      stage: 'col2', archived: false,
      dueDate: '2026-01-01', // très dépassé, plafond -40
      interactions: [{ date: new Date(now - 100 * DAY).toISOString() }], // -30
      stageHistory: [{ stage: 'col2', enteredAt: now - 200 * DAY }],
    };
    const score = dealHealthScore(deal, { avgStageDurations: { col2: 10 } }); // -20 stagnation
    expect(score).toBeGreaterThanOrEqual(0);
  });
});

describe('healthScoreCategory', () => {
  it('null pour null/undefined', () => {
    expect(healthScoreCategory(null)).toBeNull();
    expect(healthScoreCategory(undefined)).toBeNull();
  });
  it('good ≥ 75', () => {
    expect(healthScoreCategory(75)).toBe('good');
    expect(healthScoreCategory(100)).toBe('good');
  });
  it('warn 50-74', () => {
    expect(healthScoreCategory(50)).toBe('warn');
    expect(healthScoreCategory(74)).toBe('warn');
  });
  it('danger < 50', () => {
    expect(healthScoreCategory(49)).toBe('danger');
    expect(healthScoreCategory(0)).toBe('danger');
  });
});
