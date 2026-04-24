import { fetchWithRetry } from './fetchWithRetry';

/**
 * Client CoinGecko — isole l'interaction API pour qu'elle soit testable.
 *
 * ── Pourquoi un résultat discriminé ? ────────────────────────────────────────
 * Plutôt que de renvoyer `{}` indistinctement (succès vide, 401, 429, offline…),
 * on renvoie un `{ type, ... }` qui force l'appelant à brancher chaque cas.
 * Les tests peuvent alors vérifier chaque branche séparément, et l'UI peut
 * afficher des messages précis (ce qui était déjà le cas dans Patrimoine.jsx).
 *
 * ── Types de retour ──────────────────────────────────────────────────────────
 *   { type: 'empty' }                         → aucun id demandé
 *   { type: 'ok', prices: Record<id, eur> }   → succès, prix indexés par apiId
 *   { type: 'rate-limit', retryAfter: number} → 429, secondes d'attente
 *   { type: 'auth-error' }                    → 401/403
 *   { type: 'unexpected', status: number }    → autre code non-ok
 *   { type: 'network-error', error }          → fetch a throw (offline, DNS, …)
 *   { type: 'aborted' }                       → AbortError (annulation volontaire)
 */

const API_BASE = 'https://api.coingecko.com/api/v3/simple/price';

export const fetchCryptoPrices = async (apiIds, { signal, apiKey } = {}) => {
  const ids = Array.isArray(apiIds) ? apiIds : String(apiIds || '').split(',').filter(Boolean);
  if (!ids.length) return { type: 'empty' };

  const url = `${API_BASE}?ids=${ids.join(',')}&vs_currencies=eur`;
  const headers = apiKey ? { 'x-cg-demo-api-key': apiKey } : {};

  let res;
  try {
    res = await fetchWithRetry(url, { signal, headers });
  } catch (error) {
    if (error?.name === 'AbortError') return { type: 'aborted' };
    return { type: 'network-error', error };
  }

  if (res.status === 429) {
    const retryAfter = parseInt(res.headers.get('Retry-After') ?? '60', 10);
    return { type: 'rate-limit', retryAfter: Number.isFinite(retryAfter) ? retryAfter : 60 };
  }
  if (res.status === 401 || res.status === 403) {
    return { type: 'auth-error' };
  }
  if (!res.ok) {
    return { type: 'unexpected', status: res.status };
  }

  const json = await res.json();
  // CoinGecko retourne { bitcoin: { eur: 42000 }, … } — on aplatit en { id: price }
  const prices = Object.fromEntries(
    Object.entries(json).map(([id, payload]) => [id, payload?.eur]).filter(([, p]) => p != null),
  );
  return { type: 'ok', prices };
};
