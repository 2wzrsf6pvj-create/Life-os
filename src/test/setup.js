import '@testing-library/jest-dom/vitest';
import { afterEach, beforeAll } from 'vitest';
import { cleanup } from '@testing-library/react';

// ─────────────────────────────────────────────────────────────────────────────
// Polyfill localStorage — Vitest 4 + jsdom fournit un objet incomplet
// (pas de méthodes Storage sur le prototype). On installe notre propre
// implémentation en mémoire, conforme à l'API Web Storage.
// ─────────────────────────────────────────────────────────────────────────────
beforeAll(() => {
  const store = new Map();
  const storage = {
    get length() { return store.size; },
    key(i) { return [...store.keys()][i] ?? null; },
    getItem(k) { return store.has(k) ? store.get(k) : null; },
    setItem(k, v) { store.set(String(k), String(v)); },
    removeItem(k) { store.delete(k); },
    clear() { store.clear(); },
  };
  Object.defineProperty(window, 'localStorage', {
    value: storage,
    writable: false,
    configurable: true,
  });
});

// Démonte tous les composants rendus et nettoie entre chaque test.
afterEach(() => {
  cleanup();
  window.localStorage.clear();
});
