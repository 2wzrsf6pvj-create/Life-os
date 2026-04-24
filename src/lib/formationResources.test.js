import { describe, it, expect } from 'vitest';
import {
  RESOURCE_TYPES,
  getResourceTypeMeta,
  detectResourceType,
  getResourceFallbackLabel,
  addResource,
  removeResource,
  addFileResource,
  detectResourceTypeFromMime,
  isFileResource,
} from './formationResources';

describe('detectResourceType', () => {
  it('youtube → video', () => {
    expect(detectResourceType('https://youtube.com/watch?v=abc')).toBe('video');
    expect(detectResourceType('https://youtu.be/abc')).toBe('video');
  });
  it('github → repo', () => {
    expect(detectResourceType('https://github.com/user/repo')).toBe('repo');
  });
  it('medium / dev.to → article', () => {
    expect(detectResourceType('https://medium.com/@foo/bar')).toBe('article');
    expect(detectResourceType('https://dev.to/foo')).toBe('article');
  });
  it('MDN / react.dev → doc', () => {
    expect(detectResourceType('https://developer.mozilla.org/en-US/docs/Web/JS')).toBe('doc');
    expect(detectResourceType('https://react.dev/learn')).toBe('doc');
  });
  it('URL arbitraire → other', () => {
    expect(detectResourceType('https://example.com')).toBe('other');
  });
  it('url vide/null → other', () => {
    expect(detectResourceType('')).toBe('other');
    expect(detectResourceType(null)).toBe('other');
  });
});

describe('getResourceFallbackLabel', () => {
  it('extrait le hostname sans www', () => {
    expect(getResourceFallbackLabel('https://www.github.com/foo')).toBe('github.com');
    expect(getResourceFallbackLabel('https://docs.python.org/3/')).toBe('docs.python.org');
  });
  it('retourne l\'url brute si parse échoue', () => {
    expect(getResourceFallbackLabel('pas-une-url')).toBe('pas-une-url');
  });
});

describe('addResource', () => {
  it('ajoute une ressource avec id généré', () => {
    const res = addResource({}, { type: 'repo', url: 'https://github.com/x' }, 1000);
    expect(res.resources).toHaveLength(1);
    expect(res.resources[0].type).toBe('repo');
    expect(res.resources[0].url).toBe('https://github.com/x');
    expect(res.resources[0].addedAt).toBe(1000);
    expect(res.resources[0].id).toMatch(/^res-1000-/);
  });

  it('auto-detect le type si non fourni', () => {
    const res = addResource({}, { url: 'https://youtube.com/abc' });
    expect(res.resources[0].type).toBe('video');
  });

  it('trim le label et l\'url', () => {
    const res = addResource({}, { type: 'doc', label: '  MDN  ', url: '  https://mdn.io  ' });
    expect(res.resources[0].label).toBe('MDN');
    expect(res.resources[0].url).toBe('https://mdn.io');
  });

  it('no-op si url vide', () => {
    const formation = { resources: [{ id: 'x', type: 'video', url: 'a' }] };
    expect(addResource(formation, { url: '' })).toBe(formation);
    expect(addResource(formation, { url: '   ' })).toBe(formation);
  });

  it('préserve les ressources existantes', () => {
    const formation = { resources: [{ id: 'a', type: 'doc', url: 'https://x' }] };
    const res = addResource(formation, { type: 'repo', url: 'https://gh.com' });
    expect(res.resources).toHaveLength(2);
  });
});

describe('removeResource', () => {
  it('retire par id', () => {
    const formation = { resources: [
      { id: 'a', type: 'video', url: '1' },
      { id: 'b', type: 'repo',  url: '2' },
    ]};
    const res = removeResource(formation, 'a');
    expect(res.resources).toEqual([{ id: 'b', type: 'repo', url: '2' }]);
  });

  it('tolère resources absentes', () => {
    expect(removeResource({}, 'a').resources).toEqual([]);
  });
});

describe('getResourceTypeMeta', () => {
  it('retourne meta exact', () => {
    expect(getResourceTypeMeta('video').label).toBe('Vidéo');
  });
  it('fallback \'other\' si inconnu', () => {
    expect(getResourceTypeMeta('zzz').id).toBe('other');
  });
});

describe('RESOURCE_TYPES', () => {
  it('5 types définis', () => {
    expect(RESOURCE_TYPES).toHaveLength(5);
  });
});

describe('detectResourceTypeFromMime', () => {
  it('video/* → video', () => {
    expect(detectResourceTypeFromMime('video/mp4')).toBe('video');
  });
  it('application/pdf → doc', () => {
    expect(detectResourceTypeFromMime('application/pdf')).toBe('doc');
  });
  it('image/* → other', () => {
    expect(detectResourceTypeFromMime('image/png')).toBe('other');
  });
  it('docx / word → doc', () => {
    expect(detectResourceTypeFromMime('application/vnd.openxmlformats-officedocument.wordprocessingml.document')).toBe('doc');
  });
  it('text/* → article', () => {
    expect(detectResourceTypeFromMime('text/markdown')).toBe('article');
  });
  it('mime inconnu → other', () => {
    expect(detectResourceTypeFromMime('application/zip')).toBe('other');
    expect(detectResourceTypeFromMime(null)).toBe('other');
    expect(detectResourceTypeFromMime('')).toBe('other');
  });
});

describe('addFileResource', () => {
  const fileRef = { id: 'file-1', fileName: 'cours.pdf', mimeType: 'application/pdf', size: 1024 };

  it('ajoute une ressource fichier avec fileRef', () => {
    const next = addFileResource({}, { fileRef }, 1000);
    expect(next.resources).toHaveLength(1);
    expect(next.resources[0].fileRef).toEqual(fileRef);
    expect(next.resources[0].type).toBe('doc'); // auto-détecté depuis application/pdf
    expect(next.resources[0].label).toBe('cours.pdf'); // fallback sur fileName
  });

  it('utilise le label fourni s\'il existe', () => {
    const next = addFileResource({}, { fileRef, label: 'Mon cours' });
    expect(next.resources[0].label).toBe('Mon cours');
  });

  it('respecte le type explicite si fourni', () => {
    const next = addFileResource({}, { fileRef, type: 'article' });
    expect(next.resources[0].type).toBe('article');
  });

  it('no-op si fileRef sans id', () => {
    const formation = { resources: [] };
    expect(addFileResource(formation, { fileRef: {} })).toBe(formation);
    expect(addFileResource(formation, {})).toBe(formation);
  });

  it('préserve les ressources existantes', () => {
    const formation = { resources: [{ id: 'a', type: 'video', url: 'x' }] };
    const next = addFileResource(formation, { fileRef });
    expect(next.resources).toHaveLength(2);
  });
});

describe('isFileResource', () => {
  it('true si fileRef.id présent', () => {
    expect(isFileResource({ fileRef: { id: 'file-1' } })).toBe(true);
  });
  it('false si url uniquement', () => {
    expect(isFileResource({ url: 'https://x' })).toBe(false);
  });
  it('false si rien', () => {
    expect(isFileResource({})).toBe(false);
    expect(isFileResource(null)).toBe(false);
  });
});
