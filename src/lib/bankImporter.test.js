import { describe, it, expect } from 'vitest';
import {
  toFrDate,
  normDate,
  parseAmt,
  parseCSVText,
  isDuplicate,
  guessCategory,
} from './bankImporter';

describe('toFrDate', () => {
  it('garde le format DD/MM/YYYY tel quel', () => {
    expect(toFrDate('19/04/2026')).toBe('19/04/2026');
  });

  it('convertit YYYYMMDD (OFX) en DD/MM/YYYY', () => {
    expect(toFrDate('20260419')).toBe('19/04/2026');
    expect(toFrDate('20260419120000')).toBe('19/04/2026');
  });

  it('convertit YYYY-MM-DD (ISO) en DD/MM/YYYY', () => {
    expect(toFrDate('2026-04-19')).toBe('19/04/2026');
  });

  it('convertit DD/MM/YY en DD/MM/20YY', () => {
    expect(toFrDate('19/04/26')).toBe('19/04/2026');
  });

  it('convertit DD.MM.YYYY en DD/MM/YYYY', () => {
    expect(toFrDate('19.04.2026')).toBe('19/04/2026');
  });

  it('retombe sur aujourd\'hui si entrée vide', () => {
    const result = toFrDate('');
    expect(result).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
  });

  it('retire les guillemets', () => {
    expect(toFrDate('"19/04/2026"')).toBe('19/04/2026');
  });
});

describe('normDate', () => {
  it('résout "Aujourd\'hui" en date courante', () => {
    const today = new Date().toLocaleDateString('fr-FR');
    expect(normDate("Aujourd'hui")).toBe(today);
  });

  it('résout "Hier" en date d\'hier', () => {
    const y = new Date(); y.setDate(y.getDate() - 1);
    expect(normDate('Hier')).toBe(y.toLocaleDateString('fr-FR'));
  });

  it('retourne la date telle quelle sinon', () => {
    expect(normDate('19/04/2026')).toBe('19/04/2026');
  });
});

describe('parseAmt', () => {
  it('parse format français (1.500,50 → 1500.5)', () => {
    expect(parseAmt('1.500,50')).toBe(1500.5);
  });

  it('parse format US (1,500.50 → 1500.5)', () => {
    expect(parseAmt('1,500.50')).toBe(1500.5);
  });

  it('gère les montants négatifs', () => {
    expect(parseAmt('-42,50')).toBe(-42.5);
    expect(parseAmt('-1,500.50')).toBe(-1500.5);
  });

  it('gère les espaces et nbsp comme milliers', () => {
    expect(parseAmt('1 500,50')).toBe(1500.5);
    expect(parseAmt('1\u00a0500,50')).toBe(1500.5);
  });

  it('retire les symboles monétaires', () => {
    expect(parseAmt('12,50 €')).toBe(12.5);
    expect(parseAmt('$ 42.00')).toBe(42);
  });

  it('retourne null pour une entrée invalide', () => {
    expect(parseAmt('')).toBeNull();
    expect(parseAmt(null)).toBeNull();
    expect(parseAmt('   ')).toBeNull();
    expect(parseAmt('abc')).toBeNull();
  });

  it('parse un entier simple', () => {
    expect(parseAmt('42')).toBe(42);
  });
});

describe('parseCSVText', () => {
  it('détecte le séparateur point-virgule', () => {
    const csv = 'Date;Libellé;Montant\n19/04/2026;Carrefour;-50,00';
    const { headers, rows } = parseCSVText(csv);
    expect(headers).toEqual(['date', 'libellé', 'montant']);
    expect(rows[0]).toEqual(['19/04/2026', 'Carrefour', '-50,00']);
  });

  it('détecte le séparateur virgule', () => {
    const csv = 'Date,Label,Amount\n2026-04-19,Lidl,-42.50';
    const { headers } = parseCSVText(csv);
    expect(headers).toEqual(['date', 'label', 'amount']);
  });

  it('gère les champs entre guillemets (virgule dans le libellé)', () => {
    const csv = 'Date;Label;Amount\n19/04/2026;"Carrefour, Paris";-50,00';
    const { rows } = parseCSVText(csv);
    expect(rows[0][1]).toBe('Carrefour, Paris');
  });

  it('ignore les lignes vides', () => {
    // La détection d'en-tête exige >2 colonnes, donc on garde 3 colonnes minimum.
    const csv = 'Date;Label;Montant\n\n19/04/2026;Lidl;-42,00\n\n';
    const { rows } = parseCSVText(csv);
    expect(rows.length).toBe(1);
  });

  it('retourne headers vides si la première ligne numérique', () => {
    const csv = '123;456;789';
    const { headers } = parseCSVText(csv);
    expect(headers).toEqual([]);
  });
});

describe('isDuplicate', () => {
  const existing = [
    { date: '19/04/2026', amount: -50 },
    { date: '18/04/2026', amount: 1500 },
  ];

  it('détecte un doublon exact', () => {
    expect(isDuplicate({ date: '19/04/2026', amount: -50 }, existing)).toBe(true);
  });

  it('tolère une différence de ±0.01€ (arrondi banque)', () => {
    expect(isDuplicate({ date: '19/04/2026', amount: -50.01 }, existing)).toBe(true);
  });

  it('refuse si le montant diffère de > 0.01€', () => {
    expect(isDuplicate({ date: '19/04/2026', amount: -51 }, existing)).toBe(false);
  });

  it('refuse si la date diffère', () => {
    expect(isDuplicate({ date: '20/04/2026', amount: -50 }, existing)).toBe(false);
  });

  it('résout "Aujourd\'hui" côté existant via normDate', () => {
    const today = new Date().toLocaleDateString('fr-FR');
    expect(isDuplicate(
      { date: today, amount: 100 },
      [{ date: "Aujourd'hui", amount: 100 }],
    )).toBe(true);
  });

  it('tolère un tableau existing vide ou null', () => {
    expect(isDuplicate({ date: '19/04/2026', amount: -50 }, [])).toBe(false);
    expect(isDuplicate({ date: '19/04/2026', amount: -50 }, null)).toBe(false);
  });
});

describe('guessCategory', () => {
  it('catégorise Carrefour comme shopping', () => {
    expect(guessCategory('CARREFOUR PARIS', false)).toBe('shopping');
  });

  it('catégorise McDonald comme food', () => {
    expect(guessCategory('McDonald\'s', false)).toBe('food');
  });

  it('catégorise EDF comme bills', () => {
    expect(guessCategory('EDF Paiement', false)).toBe('bills');
  });

  it('catégorise Uber comme transport', () => {
    expect(guessCategory('UBER TRIP', false)).toBe('transport');
  });

  it('catégorise un revenu salarial', () => {
    expect(guessCategory('Salaire Avril', true)).toBe('salary');
  });

  it('catégorise un revenu freelance', () => {
    expect(guessCategory('Facture client ACME', true)).toBe('freelance');
  });

  it('retombe sur shopping pour une dépense non reconnue', () => {
    expect(guessCategory('MAGASIN INCONNU XYZ', false)).toBe('shopping');
  });

  it('retombe sur other_in pour un revenu non reconnu si aucun match', () => {
    // "Virement" matchant INCOME_PATTERNS[1] → 'transfer', pas 'other_in'
    expect(guessCategory('Don anonyme depuis le ciel', true)).toBe('other_in');
  });
});
