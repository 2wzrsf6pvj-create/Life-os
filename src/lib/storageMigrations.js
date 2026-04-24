/**
 * Système de migration localStorage centralisé.
 *
 * ── Pourquoi ? ───────────────────────────────────────────────────────────────
 * Jusqu'ici, les évolutions de schéma étaient gérées de deux façons :
 *   1. Bump de la clé localStorage (ex: `life_os_assets_v20` → `_v21`)
 *      → simple mais ORPHELINE les données de l'utilisateur
 *   2. Normalisation inline dans chaque hook (ex: normalizeApp, migrateCategory)
 *      → efficace mais dispersé, difficile à tracer
 *
 * Ce module propose une 3e voie OPT-IN : versioning de la donnée elle-même,
 * avec une liste de migrations exécutées en séquence dès la lecture.
 *
 * ── Contrat du wrapper stocké ────────────────────────────────────────────────
 * Les données sont stockées dans une enveloppe :
 *   { __v: <number>, data: <any> }
 * Les anciennes données non-enveloppées (legacy) sont traitées comme __v = 0.
 *
 * ── Écriture d'une migration ────────────────────────────────────────────────
 * Une migration est une fonction pure `(data) => newData`.
 * L'index dans le tableau = version cible :
 *   migrations[0] : v0 → v1
 *   migrations[1] : v1 → v2
 *   etc.
 *
 * Exemple :
 *   const MIGRATIONS = [
 *     (list) => list.map(a => ({ ...a, tags: a.tags || [] })),  // v0→v1
 *     (list) => list.map(a => ({ ...a, createdAt: Date.now() })), // v1→v2
 *   ];
 *
 *   useLocalStorage('my_key', [], MIGRATIONS);
 *
 * ── Garanties ────────────────────────────────────────────────────────────────
 * - Idempotent : appeler plusieurs fois avec les mêmes migrations ne fait rien.
 * - Sûr : si une migration throw, on ignore et on garde la donnée précédente
 *         (avec un console.error). Mieux vaut une donnée périmée qu'une perte.
 * - Persistant : après migration, la version courante est réécrite dans le
 *                localStorage pour éviter de rejouer les migrations au prochain run.
 */

export const MIGRATION_ENVELOPE = '__v';

/**
 * Applique les migrations en chaîne sur une donnée.
 *
 * @param {any} raw           Donnée brute lue depuis JSON.parse(localStorage)
 * @param {Function[]} migrations  Liste des migrations [v0→v1, v1→v2, …]
 * @returns {{ data: any, version: number, migrated: boolean }}
 */
export const applyMigrations = (raw, migrations = []) => {
  const target = migrations.length;

  // Extrait donnée + version depuis l'enveloppe (legacy = pas d'enveloppe → v0)
  const hasEnvelope =
    raw && typeof raw === 'object' && !Array.isArray(raw) && MIGRATION_ENVELOPE in raw;
  let data = hasEnvelope ? raw.data : raw;
  let version = hasEnvelope ? Number(raw[MIGRATION_ENVELOPE]) || 0 : 0;

  if (version >= target) {
    return { data, version, migrated: false };
  }

  for (let i = version; i < target; i++) {
    try {
      data = migrations[i](data);
      version = i + 1;
    } catch (e) {
      console.error(`[storageMigrations] Migration ${i}→${i + 1} a échoué :`, e);
      // On arrête les migrations mais on garde la dernière version saine.
      break;
    }
  }

  return { data, version, migrated: true };
};

/**
 * Construit l'enveloppe à écrire dans localStorage.
 * Si aucune migration n'est définie, retourne la donnée brute (pas d'enveloppe).
 */
export const wrapForStorage = (data, migrations = []) => {
  if (!migrations.length) return data;
  return { [MIGRATION_ENVELOPE]: migrations.length, data };
};

/**
 * Extrait la donnée depuis une valeur lue en localStorage, migrations ou non.
 * Utilisé en lecture par useLocalStorage.
 */
export const unwrapFromStorage = (raw, migrations = []) => {
  if (!migrations.length) return raw;
  const { data } = applyMigrations(raw, migrations);
  return data;
};
