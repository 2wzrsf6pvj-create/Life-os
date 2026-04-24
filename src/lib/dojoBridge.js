/**
 * Pont Knowledge → Dojo.
 *
 * Les flashcards stockées sous `mental_flashcards` sont lues par Dojo avec la
 * convention { front, back }. Les points de création historiques dans Knowledge
 * écrivaient { question, answer }, ce qui cassait l'affichage des cartes.
 *
 * Cette fabrique unifie la création et ajoute les IDs de source (domaine/chapitre)
 * pour permettre une remontée future vers la ressource qui a généré la carte.
 */
export const createFlashcardFromKnowledge = ({
  front,
  back,
  domainId,
  chapterId,
  domainTitle,
  chapterLabel,
}) => ({
  id: Date.now() + Math.random(),
  front: String(front).trim(),
  back: String(back).trim(),
  tags: [domainTitle],
  category: domainTitle,
  source: `${domainTitle} · ${chapterLabel}`,
  sourceDomainId: domainId,
  sourceChapterId: chapterId,
  level: 1,
  repetitions: 0,
  easeFactor: 2.5,
  interval: 1,
  nextReview: Date.now(),
  suspended: false,
});
