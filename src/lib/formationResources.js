/**
 * Ressources additionnelles d'une formation (multi-URL typées).
 * Chaque formation peut porter un tableau `resources: [{ id, type, label, url, addedAt }]`.
 * Le champ `url` de la formation reste le lien "primaire" (bouton Commencer/Continuer).
 */

export const RESOURCE_TYPES = [
  { id: 'video',   label: 'Vidéo',         emoji: '🎬' },
  { id: 'article', label: 'Article',       emoji: '📄' },
  { id: 'repo',    label: 'Code',          emoji: '💻' },
  { id: 'doc',     label: 'Documentation', emoji: '📖' },
  { id: 'other',   label: 'Autre',         emoji: '🔗' },
];

export const getResourceTypeMeta = (typeId) =>
  RESOURCE_TYPES.find(t => t.id === typeId) ?? RESOURCE_TYPES[RESOURCE_TYPES.length - 1];

/**
 * Devine le type de ressource depuis l'URL.
 * Fallback : 'other'.
 */
export const detectResourceType = (url) => {
  if (!url) return 'other';
  const l = url.toLowerCase();
  if (l.includes('youtube.com') || l.includes('youtu.be') || l.includes('vimeo.com') || l.includes('twitch')) return 'video';
  if (l.includes('github.com') || l.includes('gitlab.com') || l.includes('codesandbox') || l.includes('stackblitz') || l.includes('codepen')) return 'repo';
  if (l.includes('medium.com') || l.includes('substack') || l.includes('dev.to') || l.includes('hashnode')) return 'article';
  if (
    l.includes('/docs') || l.includes('docs.') ||
    l.includes('developer.mozilla') || l.includes('react.dev') ||
    l.includes('nextjs.org/docs') || l.includes('tailwindcss.com/docs') ||
    l.includes('nodejs.org/api')
  ) return 'doc';
  return 'other';
};

/** Extrait un libellé lisible depuis une URL (hostname sans www). */
export const getResourceFallbackLabel = (url) => {
  if (!url) return '';
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

const genResourceId = (at) =>
  `res-${at}-${Math.random().toString(36).slice(2, 8)}`;

export const addResource = (formation, { type, label, url }, at = Date.now()) => {
  if (!url?.trim()) return formation;
  const resources = Array.isArray(formation?.resources) ? formation.resources : [];
  return {
    ...formation,
    resources: [
      ...resources,
      {
        id:      genResourceId(at),
        type:    type || detectResourceType(url),
        label:   (label || '').trim(),
        url:     url.trim(),
        addedAt: at,
      },
    ],
  };
};

export const removeResource = (formation, resourceId) => ({
  ...formation,
  resources: (Array.isArray(formation?.resources) ? formation.resources : [])
    .filter(r => r.id !== resourceId),
});

/**
 * Ajoute une ressource de type fichier (fileRef déjà stocké dans IndexedDB).
 * @param {object} formation
 * @param {{ type?: string, label?: string, fileRef: { id, fileName, mimeType, size } }} input
 * @param {number} [at]
 */
export const addFileResource = (formation, { type, label, fileRef }, at = Date.now()) => {
  if (!fileRef?.id) return formation;
  const resources = Array.isArray(formation?.resources) ? formation.resources : [];
  return {
    ...formation,
    resources: [
      ...resources,
      {
        id:      genResourceId(at),
        type:    type || detectResourceTypeFromMime(fileRef.mimeType) || 'doc',
        label:   (label || '').trim() || fileRef.fileName,
        fileRef,
        addedAt: at,
      },
    ],
  };
};

/** Devine le type de ressource depuis le MIME type (pour les fichiers uploadés). */
export const detectResourceTypeFromMime = (mime) => {
  if (!mime) return 'other';
  const m = mime.toLowerCase();
  if (m.startsWith('video/'))       return 'video';
  if (m === 'application/pdf')      return 'doc';
  if (m.startsWith('image/'))       return 'other';
  if (m.includes('word') || m.includes('officedocument')) return 'doc';
  if (m.startsWith('text/'))        return 'article';
  return 'other';
};

/** Dit si une ressource est un fichier uploadé (vs une URL externe). */
export const isFileResource = (resource) =>
  !!resource?.fileRef?.id;
