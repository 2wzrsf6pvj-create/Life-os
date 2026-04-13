/**
 * Validation manuelle du schéma d'une app logicielle importée.
 * Pas de dépendance externe — on reste light. Pour des schémas plus
 * complexes, envisager zod.
 *
 * Retourne { valid: boolean, errors: string[] }.
 */

const MAX_STR = 500;
const MAX_NOTES = 5000;
const VALID_STATUS = new Set(['actif', 'archivé', 'à tester']);
const VALID_CYCLES = new Set(['monthly', 'annual']);

const isStr = (v, max = MAX_STR) =>
  typeof v === 'string' && v.length <= max;

const isBool  = (v) => typeof v === 'boolean';
const isNumOrStr = (v) =>
  typeof v === 'number' || typeof v === 'string';

/**
 * Valide un objet app partiel (import).
 * Accepte beaucoup de permissivité — ne rejette que les champs dangereux/typés faux.
 */
export const validateApp = (app) => {
  const errors = [];
  if (!app || typeof app !== 'object') {
    return { valid: false, errors: ['app n\'est pas un objet'] };
  }

  // name est le seul champ strictement requis
  if (!isStr(app.name) || app.name.trim().length === 0) {
    errors.push('name manquant ou invalide');
  }

  // Champs optionnels — vérifie seulement le type si présent
  if (app.role          !== undefined && !isStr(app.role))           errors.push('role invalide');
  if (app.url           !== undefined && !isStr(app.url))            errors.push('url invalide');
  if (app.category      !== undefined && !isStr(app.category))       errors.push('category invalide');
  if (app.icon          !== undefined && !isStr(app.icon, 100))      errors.push('icon invalide');
  if (app.color         !== undefined && !isStr(app.color, 200))     errors.push('color invalide');
  if (app.licenseKey    !== undefined && !isStr(app.licenseKey, 2000)) errors.push('licenseKey trop longue');
  if (app.licenseExpiry !== undefined && !isStr(app.licenseExpiry, 50)) errors.push('licenseExpiry invalide');
  if (app.subExpiry     !== undefined && !isStr(app.subExpiry, 50))   errors.push('subExpiry invalide');
  if (app.notes         !== undefined && !isStr(app.notes, MAX_NOTES)) errors.push('notes trop longues');

  if (app.status !== undefined) {
    if (!isStr(app.status) || !VALID_STATUS.has(app.status)) {
      errors.push('status invalide');
    }
  }
  if (app.hasSub  !== undefined && !isBool(app.hasSub))    errors.push('hasSub doit être booléen');
  if (app.subCost !== undefined && !isNumOrStr(app.subCost)) errors.push('subCost invalide');
  if (app.billingCycle !== undefined) {
    if (!isStr(app.billingCycle) || !VALID_CYCLES.has(app.billingCycle)) {
      errors.push('billingCycle invalide');
    }
  }
  if (app.tags !== undefined) {
    if (!Array.isArray(app.tags) || !app.tags.every(t => isStr(t, 50))) {
      errors.push('tags invalides');
    }
  }

  return { valid: errors.length === 0, errors };
};

/**
 * Valide un tableau d'apps importées. Sépare valides et rejetées.
 */
export const validateApps = (arr) => {
  if (!Array.isArray(arr)) return { valid: [], rejected: [{ reason: 'Racine non-tableau' }] };
  const valid = [];
  const rejected = [];
  arr.forEach((a, i) => {
    const res = validateApp(a);
    if (res.valid) valid.push(a);
    else rejected.push({ index: i, errors: res.errors });
  });
  return { valid, rejected };
};
