/**
 * initCardOrder — logique pure d'initialisation de l'ordre des cartes du Dashboard.
 *
 * Règles :
 *   1. Si aucun ordre stocké → renvoyer les defaults tels quels.
 *   2. Sinon, filtrer l'ordre stocké pour ne garder QUE les ids encore présents
 *      dans les defaults (= les cartes encore supportées par l'app).
 *      → Indispensable lors d'une suppression de carte : l'ancien id doit
 *        disparaître, sinon SortableGrid tente de rendre `cardsContent[id]`
 *        qui est undefined → carte vide dans le Dashboard.
 *   3. Ajouter en fin de liste les nouveaux ids defaults absents du stocké
 *      (ex : ajout d'une nouvelle carte).
 *
 * @param {string[] | null} stored     L'ordre lu depuis localStorage (ou null)
 * @param {string[]}        defaults   DEFAULT_CARD_ORDER
 * @returns {string[]}
 */
export const initCardOrder = (stored, defaults) => {
  if (!Array.isArray(stored)) return [...defaults];

  const validDefaults = new Set(defaults);
  const kept = stored.filter((id) => validDefaults.has(id));
  const missing = defaults.filter((id) => !kept.includes(id));
  return [...kept, ...missing];
};
