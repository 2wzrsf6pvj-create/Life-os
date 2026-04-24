import { describe, it, expect, vi } from 'vitest';
import {
  applyMigrations,
  wrapForStorage,
  unwrapFromStorage,
  MIGRATION_ENVELOPE,
} from './storageMigrations';

describe('applyMigrations', () => {
  it('retourne la donnée brute et migrated=false si pas de migrations', () => {
    const raw = [1, 2, 3];
    expect(applyMigrations(raw, [])).toEqual({ data: raw, version: 0, migrated: false });
  });

  it('traite une donnée legacy (sans enveloppe) comme version 0', () => {
    const raw = [{ id: 1 }];
    const migrations = [(list) => list.map((x) => ({ ...x, tagged: true }))];
    const result = applyMigrations(raw, migrations);
    expect(result).toEqual({
      data: [{ id: 1, tagged: true }],
      version: 1,
      migrated: true,
    });
  });

  it('enchaîne plusieurs migrations dans l\'ordre', () => {
    const migrations = [
      (n) => n + 1, // v0 → v1
      (n) => n * 10, // v1 → v2
      (n) => n - 3, // v2 → v3
    ];
    // (0 + 1) * 10 - 3 = 7
    expect(applyMigrations(0, migrations).data).toBe(7);
    expect(applyMigrations(0, migrations).version).toBe(3);
  });

  it('ne rejoue pas les migrations déjà appliquées (version cible atteinte)', () => {
    const wrapped = { [MIGRATION_ENVELOPE]: 2, data: { v: 'final' } };
    const migrations = [
      () => ({ v: 'should-not-run' }),
      () => ({ v: 'should-not-run' }),
    ];
    const result = applyMigrations(wrapped, migrations);
    expect(result).toEqual({ data: { v: 'final' }, version: 2, migrated: false });
  });

  it('reprend à partir de la version stockée', () => {
    const wrapped = { [MIGRATION_ENVELOPE]: 1, data: 5 };
    const migrations = [
      () => { throw new Error('v0→v1 ne doit pas être rejouée'); },
      (n) => n * 2, // v1 → v2
    ];
    expect(applyMigrations(wrapped, migrations).data).toBe(10);
  });

  it('stoppe à la migration en erreur et garde la dernière donnée saine', () => {
    const migrations = [
      (n) => n + 1, // v0 → v1 : OK
      () => { throw new Error('boom'); }, // v1 → v2 : KO
      (n) => n * 100, // v2 → v3 : ne doit pas tourner
    ];
    // Silence le console.error attendu
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const result = applyMigrations(0, migrations);
    expect(result.data).toBe(1);
    expect(result.version).toBe(1);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it('préserve les données non-object (string, number, array)', () => {
    expect(applyMigrations('hello', []).data).toBe('hello');
    expect(applyMigrations(42, []).data).toBe(42);
    expect(applyMigrations([1, 2], []).data).toEqual([1, 2]);
  });

  it('ne confond pas un array avec une enveloppe', () => {
    // Un array n'a jamais la clé __v → toujours traité comme legacy v0
    const raw = [{ id: 1 }];
    const migrations = [(list) => list.concat({ id: 2 })];
    expect(applyMigrations(raw, migrations).data).toEqual([{ id: 1 }, { id: 2 }]);
  });
});

describe('wrapForStorage', () => {
  it('retourne la donnée brute si pas de migrations', () => {
    expect(wrapForStorage([1, 2, 3], [])).toEqual([1, 2, 3]);
  });

  it('encapsule la donnée avec la version cible', () => {
    const migrations = [(x) => x, (x) => x];
    expect(wrapForStorage({ name: 'Alice' }, migrations)).toEqual({
      [MIGRATION_ENVELOPE]: 2,
      data: { name: 'Alice' },
    });
  });
});

describe('unwrapFromStorage', () => {
  it('retourne la donnée brute si pas de migrations', () => {
    expect(unwrapFromStorage({ foo: 'bar' }, [])).toEqual({ foo: 'bar' });
  });

  it('migre une donnée legacy à la volée', () => {
    const raw = { count: 5 };
    const migrations = [(obj) => ({ ...obj, count: obj.count * 2 })];
    expect(unwrapFromStorage(raw, migrations)).toEqual({ count: 10 });
  });

  it('déballe une donnée déjà à la version cible', () => {
    const wrapped = { [MIGRATION_ENVELOPE]: 1, data: { ok: true } };
    const migrations = [() => ({ should: 'not-run' })];
    expect(unwrapFromStorage(wrapped, migrations)).toEqual({ ok: true });
  });
});

