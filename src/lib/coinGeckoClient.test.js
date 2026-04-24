import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fetchCryptoPrices } from './coinGeckoClient';

// Helper — construit une Response-like minimal pour les besoins du client
const mockResponse = ({ status = 200, body = {}, headers = {} } = {}) => ({
  ok: status >= 200 && status < 300,
  status,
  headers: { get: (k) => headers[k.toLowerCase()] ?? headers[k] ?? null },
  json: async () => body,
});

describe('fetchCryptoPrices', () => {
  let fetchSpy;

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it('renvoie { type: "empty" } si aucun id n\'est fourni', async () => {
    expect(await fetchCryptoPrices([])).toEqual({ type: 'empty' });
    expect(await fetchCryptoPrices('')).toEqual({ type: 'empty' });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('accepte une string CSV ou un array d\'ids (même résultat)', async () => {
    fetchSpy.mockResolvedValue(
      mockResponse({ body: { bitcoin: { eur: 42000 }, ethereum: { eur: 2500 } } }),
    );

    const viaArray = await fetchCryptoPrices(['bitcoin', 'ethereum']);
    const viaCsv   = await fetchCryptoPrices('bitcoin,ethereum');

    expect(viaArray).toEqual({ type: 'ok', prices: { bitcoin: 42000, ethereum: 2500 } });
    expect(viaCsv).toEqual({ type: 'ok', prices: { bitcoin: 42000, ethereum: 2500 } });
  });

  it('aplatit la réponse { id: { eur } } en { id: price }', async () => {
    fetchSpy.mockResolvedValue(
      mockResponse({ body: { solana: { eur: 150.42 } } }),
    );

    const result = await fetchCryptoPrices(['solana']);
    expect(result).toEqual({ type: 'ok', prices: { solana: 150.42 } });
  });

  it('filtre les ids sans prix EUR (réponse partielle)', async () => {
    fetchSpy.mockResolvedValue(
      mockResponse({ body: { bitcoin: { eur: 42000 }, unknowncoin: {} } }),
    );

    const result = await fetchCryptoPrices(['bitcoin', 'unknowncoin']);
    expect(result).toEqual({ type: 'ok', prices: { bitcoin: 42000 } });
  });

  it('détecte un 429 et remonte le Retry-After', async () => {
    fetchSpy.mockResolvedValue(
      mockResponse({ status: 429, headers: { 'Retry-After': '120' } }),
    );

    const result = await fetchCryptoPrices(['bitcoin']);
    expect(result).toEqual({ type: 'rate-limit', retryAfter: 120 });
  });

  it('utilise 60s par défaut si 429 sans header Retry-After', async () => {
    fetchSpy.mockResolvedValue(mockResponse({ status: 429 }));

    const result = await fetchCryptoPrices(['bitcoin']);
    expect(result).toEqual({ type: 'rate-limit', retryAfter: 60 });
  });

  it('détecte un 401 comme auth-error', async () => {
    fetchSpy.mockResolvedValue(mockResponse({ status: 401 }));

    const result = await fetchCryptoPrices(['bitcoin']);
    expect(result).toEqual({ type: 'auth-error' });
  });

  it('détecte un 403 comme auth-error', async () => {
    fetchSpy.mockResolvedValue(mockResponse({ status: 403 }));

    const result = await fetchCryptoPrices(['bitcoin']);
    expect(result).toEqual({ type: 'auth-error' });
  });

  it('retourne unexpected sur autres codes non-ok', async () => {
    fetchSpy.mockResolvedValue(mockResponse({ status: 500 }));

    const result = await fetchCryptoPrices(['bitcoin']);
    expect(result).toEqual({ type: 'unexpected', status: 500 });
  });

  it('distingue une erreur réseau d\'une annulation', async () => {
    // fetchWithRetry va retry 2× avec backoff 1s puis 2s → 3s réels sans fake timers.
    vi.useFakeTimers();
    fetchSpy.mockRejectedValue(new TypeError('network fail'));

    const promise = fetchCryptoPrices(['bitcoin']);
    // Avance les 2 backoffs (1s + 2s)
    await vi.advanceTimersByTimeAsync(3000);
    const result = await promise;

    expect(result.type).toBe('network-error');
    expect(result.error).toBeInstanceOf(TypeError);
    vi.useRealTimers();
  });

  it('retourne aborted si le signal est annulé', async () => {
    const abortErr = new DOMException('aborted', 'AbortError');
    fetchSpy.mockRejectedValue(abortErr);

    const controller = new AbortController();
    controller.abort();
    const result = await fetchCryptoPrices(['bitcoin'], { signal: controller.signal });
    expect(result).toEqual({ type: 'aborted' });
  });

  it('ajoute le header x-cg-demo-api-key si apiKey fourni', async () => {
    fetchSpy.mockResolvedValue(mockResponse({ body: {} }));

    await fetchCryptoPrices(['bitcoin'], { apiKey: 'test-key-xyz' });

    const [, options] = fetchSpy.mock.calls[0];
    expect(options.headers).toEqual({ 'x-cg-demo-api-key': 'test-key-xyz' });
  });

  it('n\'ajoute pas de header si apiKey absent', async () => {
    fetchSpy.mockResolvedValue(mockResponse({ body: {} }));

    await fetchCryptoPrices(['bitcoin']);

    const [, options] = fetchSpy.mock.calls[0];
    expect(options.headers).toEqual({});
  });

  it('construit correctement l\'URL avec les ids séparés par virgule', async () => {
    fetchSpy.mockResolvedValue(mockResponse({ body: {} }));

    await fetchCryptoPrices(['bitcoin', 'ethereum', 'solana']);

    const [url] = fetchSpy.mock.calls[0];
    expect(url).toContain('ids=bitcoin,ethereum,solana');
    expect(url).toContain('vs_currencies=eur');
  });
});
