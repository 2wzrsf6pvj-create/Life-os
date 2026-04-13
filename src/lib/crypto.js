/**
 * WebCrypto — AES-GCM + PBKDF2 pour le chiffrement des secrets locaux
 * (clés de licence, données sensibles).
 *
 * Usage prévu (opt-in) :
 *   1. Au premier accès : l'utilisateur définit une passphrase
 *   2. La passphrase est convertie en clé via PBKDF2 (jamais stockée)
 *   3. Les secrets sont chiffrés via AES-GCM avec IV aléatoire
 *   4. Le résultat est stocké en base64 { iv, ciphertext, salt }
 *
 * ⚠️ Ce module fournit l'INFRASTRUCTURE — le flux UX (modal passphrase,
 * déverrouillage, session in-memory) reste à implémenter.
 */

const enc = new TextEncoder();
const dec = new TextDecoder();

const PBKDF2_ITERATIONS = 250_000;
const SALT_LEN = 16;
const IV_LEN   = 12;

const toB64 = (bytes) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)));

const fromB64 = (b64) =>
  Uint8Array.from(atob(b64), c => c.charCodeAt(0));

const randomBytes = (len) => {
  const arr = new Uint8Array(len);
  crypto.getRandomValues(arr);
  return arr;
};

/**
 * Dérive une clé AES-GCM 256 bits à partir d'une passphrase et d'un salt.
 */
export const deriveKey = async (passphrase, salt) => {
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
};

/**
 * Chiffre une string avec une passphrase. Renvoie un objet sérialisable.
 */
export const encryptString = async (plaintext, passphrase) => {
  if (!plaintext) return null;
  const salt = randomBytes(SALT_LEN);
  const iv   = randomBytes(IV_LEN);
  const key  = await deriveKey(passphrase, salt);
  const ct   = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    enc.encode(plaintext)
  );
  return {
    v: 1,
    salt: toB64(salt),
    iv:   toB64(iv),
    ct:   toB64(ct),
  };
};

/**
 * Déchiffre un objet produit par encryptString.
 * Retourne null si la passphrase est invalide.
 */
export const decryptString = async (payload, passphrase) => {
  if (!payload || payload.v !== 1) return null;
  try {
    const salt = fromB64(payload.salt);
    const iv   = fromB64(payload.iv);
    const ct   = fromB64(payload.ct);
    const key  = await deriveKey(passphrase, salt);
    const pt   = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
    return dec.decode(pt);
  } catch {
    return null;
  }
};

/**
 * Helper : détecte si une valeur est un payload chiffré WebCrypto.
 */
export const isCryptoPayload = (val) =>
  val && typeof val === 'object' && val.v === 1 && val.salt && val.iv && val.ct;
