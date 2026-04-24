/**
 * Stockage local de fichiers via IndexedDB.
 *
 * Chaque fichier est stocké avec un id unique. Les ressources de formation
 * (cf. formationResources.js) peuvent référencer un fichier via `fileRef.id`
 * au lieu d'un `url` externe.
 *
 * Quand un backend sera branché plus tard, on remplacera cette impl par
 * Supabase Storage en gardant l'API `storeFile` / `retrieveFile` / `deleteFile`
 * identique (swap transparent pour les composants).
 */

const DB_NAME    = 'life_os_files';
const STORE_NAME = 'files';
const DB_VERSION = 1;

export const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 Mo par fichier

let dbPromise = null;

const getDb = () => {
  if (dbPromise) return dbPromise;
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB non disponible dans cet environnement'));
  }
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror   = () => reject(req.error);
  });
  return dbPromise;
};

const genFileId = () =>
  `file-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

/**
 * Stocke un fichier en IndexedDB et renvoie un fileRef léger (à stocker dans la resource).
 * Le blob complet n'est PAS dans fileRef — il est dans IDB.
 * @param {File} file
 * @returns {Promise<{id, fileName, mimeType, size}>}
 */
export const storeFile = async (file) => {
  if (!file) throw new Error('Aucun fichier fourni');
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`Fichier trop volumineux (${formatFileSize(file.size)}, max ${formatFileSize(MAX_FILE_SIZE)})`);
  }
  const db = await getDb();
  const id = genFileId();
  const record = {
    id,
    fileName:  file.name,
    mimeType:  file.type || 'application/octet-stream',
    size:      file.size,
    blob:      file, // File hérite de Blob, stockable tel quel
    createdAt: Date.now(),
  };
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror    = () => reject(tx.error);
  });
  return { id, fileName: record.fileName, mimeType: record.mimeType, size: record.size };
};

export const retrieveFile = async (id) => {
  if (!id) return null;
  const db = await getDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror   = () => reject(req.error);
  });
};

export const deleteFile = async (id) => {
  if (!id) return;
  try {
    const db = await getDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror    = () => reject(tx.error);
    });
  } catch (e) {
    // Fichier déjà supprimé ou IDB indisponible : non bloquant
    console.warn('deleteFile failed:', e);
  }
};

/**
 * Ouvre un fichier stocké dans un nouvel onglet (preview navigateur pour PDF/image,
 * download sinon selon MIME type).
 */
export const openStoredFile = async (id) => {
  const record = await retrieveFile(id);
  if (!record?.blob) {
    alert('Fichier introuvable (peut-être supprimé du stockage local).');
    return;
  }
  const url = URL.createObjectURL(record.blob);
  window.open(url, '_blank', 'noopener');
  // Le browser a besoin du Object URL pour le temps de l'affichage. On révoque après 1 min.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};

export const formatFileSize = (bytes) => {
  if (bytes == null || bytes < 0) return '—';
  if (bytes < 1024)          return `${bytes} o`;
  if (bytes < 1024 * 1024)   return `${(bytes / 1024).toFixed(1)} Ko`;
  if (bytes < 1024 ** 3)     return `${(bytes / (1024 ** 2)).toFixed(1)} Mo`;
  return `${(bytes / (1024 ** 3)).toFixed(2)} Go`;
};
