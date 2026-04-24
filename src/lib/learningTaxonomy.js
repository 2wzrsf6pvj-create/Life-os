/**
 * Taxonomie unifiée livres / formations / domaines Knowledge.
 *
 * Chaque item d'apprentissage (livre ou formation) a :
 *  - `tag` (string) : étiquette libre affichable
 *  - `linkedDomainId` (number|null) : foreign key vers un domaine Knowledge
 *
 * Quand `linkedDomainId` est défini, il sert de vérité canonique : le tag affiché
 * est lu depuis le domaine correspondant. Si le domaine a été supprimé, on retombe
 * sur `item.tag` (valeur figée à la dernière sync).
 */

export const resolveItemTag = (item, domains) => {
  if (!item) return '';
  if (item.linkedDomainId != null) {
    const found = (domains || []).find(d => d.id === item.linkedDomainId);
    if (found) return found.title;
  }
  return item.tag || '';
};

export const itemsLinkedToDomain = (domainId, books, trainings) => ({
  books:     (books || []).filter(b => b.linkedDomainId === domainId),
  trainings: (trainings || []).filter(t => t.linkedDomainId === domainId),
});

/**
 * Calcule les champs `tag` et `linkedDomainId` à appliquer quand l'utilisateur
 * clique sur une chip de domaine Knowledge dans un formulaire.
 *
 * @param {object} item       Item courant (book ou training)
 * @param {object|null} domain Domaine Knowledge cliqué, ou null pour délier
 * @param {object} [opts]     { toggle: boolean } — si true et déjà lié au même
 *                             domaine, délie au lieu de relier
 * @returns {{ tag: string, linkedDomainId: number|null }}
 */
export const reconcileLinkedDomain = (item, domain, opts = {}) => {
  if (!domain) {
    return { tag: item?.tag || '', linkedDomainId: null };
  }
  if (opts.toggle && item?.linkedDomainId === domain.id) {
    return { tag: item?.tag || '', linkedDomainId: null };
  }
  return { tag: domain.title, linkedDomainId: domain.id };
};

/**
 * Normalise l'état d'un item d'apprentissage (livre ou formation) vers un
 * vocabulaire commun : 'todo' | 'in-progress' | 'completed' | 'abandoned'.
 *
 * Les entités gardent leurs champs natifs (status pour book, progress + abandoned
 * pour training) : ce helper évite seulement la duplication de conditionnels
 * dans les vues unifiées.
 *
 * @param {object} item  book (avec `status`) ou training (avec `progress`, `abandoned`)
 * @returns {'todo'|'in-progress'|'completed'|'abandoned'}
 */
export const resolveItemState = (item) => {
  if (!item) return 'todo';
  if (item.type === 'book' || item.status !== undefined) {
    if (item.status === 'Lu') return 'completed';
    if (item.status === 'En cours') return 'in-progress';
    return 'todo';
  }
  if (item.abandoned) return 'abandoned';
  const p = item.progress ?? 0;
  if (p >= 100) return 'completed';
  if (p > 0) return 'in-progress';
  return 'todo';
};
