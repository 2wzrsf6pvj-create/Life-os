import { describe, it, expect } from 'vitest';
import { formatFileSize, MAX_FILE_SIZE } from './fileStorage';

// Note : storeFile/retrieveFile/deleteFile ne sont pas testés unitairement
// (dépendance à IndexedDB qui n'est pas disponible dans l'environnement vitest).
// La couche pure (formatFileSize, constantes) est testée ici.

describe('formatFileSize', () => {
  it('octets < 1 Ko', () => {
    expect(formatFileSize(0)).toBe('0 o');
    expect(formatFileSize(512)).toBe('512 o');
    expect(formatFileSize(1023)).toBe('1023 o');
  });
  it('kilo-octets', () => {
    expect(formatFileSize(1024)).toBe('1.0 Ko');
    expect(formatFileSize(10 * 1024)).toBe('10.0 Ko');
  });
  it('méga-octets', () => {
    expect(formatFileSize(1024 * 1024)).toBe('1.0 Mo');
    expect(formatFileSize(50 * 1024 * 1024)).toBe('50.0 Mo');
  });
  it('giga-octets', () => {
    expect(formatFileSize(1024 ** 3)).toBe('1.00 Go');
  });
  it('null/négatif → —', () => {
    expect(formatFileSize(null)).toBe('—');
    expect(formatFileSize(-1)).toBe('—');
  });
});

describe('MAX_FILE_SIZE', () => {
  it('vaut 50 Mo', () => {
    expect(MAX_FILE_SIZE).toBe(50 * 1024 * 1024);
  });
});
