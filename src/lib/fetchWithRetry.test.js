import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fetchWithRetry } from './fetchWithRetry';

describe('fetchWithRetry', () => {
  let fetchSpy;

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, 'fetch');
    vi.useFakeTimers();
  });

  afterEach(() => {
    fetchSpy.mockRestore();
    vi.useRealTimers();
  });

  it('retourne la réponse dès la 1re tentative si fetch réussit', async () => {
    const response = { ok: true, status: 200 };
    fetchSpy.mockResolvedValueOnce(response);

    const result = await fetchWithRetry('https://api.test/x');
    expect(result).toBe(response);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('ne retry PAS sur réponse HTTP non-ok (c\'est au caller de gérer)', async () => {
    const response = { ok: false, status: 500 };
    fetchSpy.mockResolvedValueOnce(response);

    const result = await fetchWithRetry('https://api.test/x');
    expect(result).toBe(response);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('retry sur erreur réseau puis réussit', async () => {
    const response = { ok: true, status: 200 };
    fetchSpy
      .mockRejectedValueOnce(new TypeError('Network error'))
      .mockResolvedValueOnce(response);

    const promise = fetchWithRetry('https://api.test/x', {}, { retries: 2, baseDelay: 100 });
    // Avancer les timers pour passer le premier backoff (100ms)
    await vi.advanceTimersByTimeAsync(100);
    const result = await promise;

    expect(result).toBe(response);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('épuise les retries et relève la dernière erreur', async () => {
    const err = new TypeError('Network error');
    fetchSpy.mockRejectedValue(err);

    const promise = fetchWithRetry('https://api.test/x', {}, { retries: 2, baseDelay: 10 });
    // Attache un catch handler AVANT d'avancer les timers pour éviter "unhandled rejection"
    const assertion = expect(promise).rejects.toBe(err);
    await vi.advanceTimersByTimeAsync(10);  // 1er backoff
    await vi.advanceTimersByTimeAsync(20);  // 2e backoff (exponentiel)
    await assertion;

    expect(fetchSpy).toHaveBeenCalledTimes(3); // 1 + 2 retries
  });

  it('backoff exponentiel (délais croissants)', async () => {
    fetchSpy.mockRejectedValue(new TypeError('fail'));
    const promise = fetchWithRetry(
      'https://api.test/x',
      {},
      { retries: 3, baseDelay: 100 }
    ).catch(() => {});

    // Attente minuscule : aucun retry encore, juste la 1re tentative
    await vi.advanceTimersByTimeAsync(50);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // Passe le 1er backoff (100ms) → 2e tentative
    await vi.advanceTimersByTimeAsync(50);
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    // Passe le 2e backoff (200ms) → 3e tentative
    await vi.advanceTimersByTimeAsync(200);
    expect(fetchSpy).toHaveBeenCalledTimes(3);

    // Passe le 3e backoff (400ms) → 4e tentative
    await vi.advanceTimersByTimeAsync(400);
    expect(fetchSpy).toHaveBeenCalledTimes(4);

    await promise;
  });

  it('ne retry pas si le signal externe est annulé', async () => {
    const controller = new AbortController();
    const abortErr = new DOMException('aborted', 'AbortError');

    fetchSpy.mockImplementation(() => {
      controller.abort(); // Annulation externe pendant le fetch
      return Promise.reject(abortErr);
    });

    const promise = fetchWithRetry(
      'https://api.test/x',
      { signal: controller.signal },
      { retries: 3, baseDelay: 10 },
    );

    await expect(promise).rejects.toBe(abortErr);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('abort sur timeout et continue de retry', async () => {
    // 1re tentative : timeout (abort interne), 2e : succès
    fetchSpy
      .mockImplementationOnce((url, opts) =>
        new Promise((_, reject) => {
          opts.signal.addEventListener('abort', () => {
            reject(new DOMException('timeout', 'AbortError'));
          });
        }),
      )
      .mockResolvedValueOnce({ ok: true, status: 200 });

    const promise = fetchWithRetry(
      'https://api.test/x',
      {},
      { retries: 1, baseDelay: 10, timeout: 100 },
    );

    // Passe le timeout (100ms) → abort interne, retry
    await vi.advanceTimersByTimeAsync(100);
    // Passe le backoff (10ms) → 2e tentative
    await vi.advanceTimersByTimeAsync(10);

    const result = await promise;
    expect(result).toEqual({ ok: true, status: 200 });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});
