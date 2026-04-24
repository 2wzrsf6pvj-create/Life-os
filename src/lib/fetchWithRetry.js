/**
 * fetchWithRetry — fetch avec backoff exponentiel et timeout.
 *
 * - Retry uniquement sur les erreurs réseau (pas sur les codes HTTP non-ok).
 *   Les codes 429 / 401 / 5xx doivent être gérés par l'appelant, car la logique
 *   métier diffère (cooldown, message d'auth, etc.).
 * - AbortError n'est jamais retryé (annulation volontaire par l'appelant).
 * - Respecte un signal externe si fourni dans options.signal.
 * - Timeout par défaut : 15 s par tentative.
 *
 * @param {string} url
 * @param {RequestInit} [options]
 * @param {object} [config]
 * @param {number} [config.retries=2]     Nombre de retries après la 1re tentative
 * @param {number} [config.baseDelay=1000] Délai initial en ms (doublé à chaque retry)
 * @param {number} [config.timeout=15000] Timeout par tentative en ms
 */
export const fetchWithRetry = async (url, options = {}, config = {}) => {
  const { retries = 2, baseDelay = 1000, timeout = 15000 } = config;
  const externalSignal = options.signal;

  for (let attempt = 0; attempt <= retries; attempt++) {
    // AbortController local pour le timeout, combiné avec le signal externe
    const localController = new AbortController();
    const timeoutId = setTimeout(() => localController.abort(), timeout);

    // Si le caller annule, on abort aussi le local
    const onExternalAbort = () => localController.abort();
    externalSignal?.addEventListener('abort', onExternalAbort, { once: true });

    try {
      return await fetch(url, { ...options, signal: localController.signal });
    } catch (e) {
      // Annulation volontaire par l'appelant → on ne retry pas
      if (externalSignal?.aborted) throw e;
      // Plus de retry disponible
      if (attempt === retries) throw e;
      // Backoff exponentiel : 1s, 2s, 4s…
      const delay = baseDelay * 2 ** attempt;
      await new Promise((r) => setTimeout(r, delay));
    } finally {
      clearTimeout(timeoutId);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    }
  }
};
