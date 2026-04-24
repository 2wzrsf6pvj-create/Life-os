import { describe, it, expect } from 'vitest';
import { createFlashcardFromKnowledge } from './dojoBridge';

describe('createFlashcardFromKnowledge', () => {
  it('utilise front/back (pas question/answer) pour matcher Dojo', () => {
    const card = createFlashcardFromKnowledge({
      front: 'Que fait le borrow checker ?',
      back: 'Valide ownership statique.',
      domainId: 10,
      chapterId: 20,
      domainTitle: 'Informatique',
      chapterLabel: 'Rust',
    });

    expect(card.front).toBe('Que fait le borrow checker ?');
    expect(card.back).toBe('Valide ownership statique.');
    expect(card).not.toHaveProperty('question');
    expect(card).not.toHaveProperty('answer');
  });

  it('stocke sourceDomainId et sourceChapterId pour permettre la remontée', () => {
    const card = createFlashcardFromKnowledge({
      front: 'Q',
      back: 'R',
      domainId: 42,
      chapterId: 7,
      domainTitle: 'Math',
      chapterLabel: 'Algèbre',
    });

    expect(card.sourceDomainId).toBe(42);
    expect(card.sourceChapterId).toBe(7);
    expect(card.source).toBe('Math · Algèbre');
  });

  it('inclut les champs SM-2 attendus par Dojo (level, repetitions, easeFactor, interval, suspended)', () => {
    const card = createFlashcardFromKnowledge({
      front: 'Q', back: 'R',
      domainId: 1, chapterId: 1,
      domainTitle: 'D', chapterLabel: 'C',
    });

    expect(card.level).toBe(1);
    expect(card.repetitions).toBe(0);
    expect(card.easeFactor).toBe(2.5);
    expect(card.interval).toBe(1);
    expect(card.suspended).toBe(false);
    expect(typeof card.nextReview).toBe('number');
  });

  it('tague la carte avec le titre du domaine pour permettre filtrage Dojo', () => {
    const card = createFlashcardFromKnowledge({
      front: 'Q', back: 'R',
      domainId: 1, chapterId: 1,
      domainTitle: 'Informatique', chapterLabel: 'Rust',
    });

    expect(card.tags).toContain('Informatique');
    expect(card.category).toBe('Informatique');
  });

  it('génère un id numérique unique', () => {
    const a = createFlashcardFromKnowledge({
      front: 'Q', back: 'R',
      domainId: 1, chapterId: 1, domainTitle: 'D', chapterLabel: 'C',
    });
    const b = createFlashcardFromKnowledge({
      front: 'Q', back: 'R',
      domainId: 1, chapterId: 1, domainTitle: 'D', chapterLabel: 'C',
    });
    expect(typeof a.id).toBe('number');
    expect(a.id).not.toBe(b.id);
  });
});
