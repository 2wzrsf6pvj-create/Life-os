/**
 * Recherche fuzzy légère — pas de dépendance externe.
 *
 * Stratégie par ordre de priorité :
 *  1. Match exact  → score 1000
 *  2. startsWith   → score 500
 *  3. includes     → score 250
 *  4. Match caractère-par-caractère (sous-séquence) → score pondéré
 *
 * Utile pour tolérer les fautes de frappe légères et les abréviations.
 * Pour des besoins plus avancés, migrer vers fuse.js.
 */

const normalize = (s) => (s || '').toString().toLowerCase().trim();

/**
 * Score fuzzy entre un terme et un texte. 0 = aucune correspondance.
 */
export const fuzzyScore = (term, text) => {
  const t = normalize(term);
  const x = normalize(text);
  if (!t || !x) return 0;
  if (x === t)           return 1000;
  if (x.startsWith(t))   return 500;
  if (x.includes(t))     return 250;

  // Sous-séquence : "noton" doit matcher "notion"
  let ti = 0;
  let score = 0;
  let consecutive = 0;
  for (let xi = 0; xi < x.length && ti < t.length; xi++) {
    if (x[xi] === t[ti]) {
      ti++;
      consecutive++;
      score += 5 + consecutive * 2;
    } else {
      consecutive = 0;
    }
  }
  // Seules les correspondances qui couvrent tous les caractères du terme sont valides
  return ti === t.length ? score : 0;
};

/**
 * Filtre un tableau d'objets selon la meilleure score fuzzy sur une liste de champs.
 * Trie par score décroissant puis par ordre d'origine (stable) pour les ex-aequo.
 */
export const fuzzyFilter = (items, query, fields) => {
  if (!query) return items;
  const scored = items
    .map((item, idx) => {
      const best = fields.reduce((max, f) => {
        const s = fuzzyScore(query, item[f]);
        return s > max ? s : max;
      }, 0);
      return { item, idx, score: best };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.idx - b.idx);

  return scored.map(({ item }) => item);
};
