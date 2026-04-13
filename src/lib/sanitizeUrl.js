/**
 * Sanitization d'URL en défense en profondeur.
 * Bloque les schémas dangereux (javascript:, data:, vbscript:, file:, etc.)
 * même si React échappe déjà les `href` par défaut.
 *
 * Renvoie :
 *   - une URL canonique (avec https:// si manquant) si sûre
 *   - null si dangereuse, vide ou invalide
 */

const SAFE_PROTOCOLS = new Set(['http:', 'https:']);

export const sanitizeUrl = (input) => {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!trimmed || trimmed.length < 3) return null;

  // Refuser explicitement les schémas exotiques
  const lowered = trimmed.toLowerCase();
  if (
    lowered.startsWith('javascript:') ||
    lowered.startsWith('data:')       ||
    lowered.startsWith('vbscript:')   ||
    lowered.startsWith('file:')       ||
    lowered.startsWith('blob:')       ||
    lowered.startsWith('about:')
  ) return null;

  try {
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const u = new URL(candidate);
    if (!SAFE_PROTOCOLS.has(u.protocol)) return null;
    return u.toString();
  } catch {
    return null;
  }
};

export const getHostname = (input) => {
  const url = sanitizeUrl(input);
  if (!url) return null;
  try { return new URL(url).hostname; }
  catch { return null; }
};
