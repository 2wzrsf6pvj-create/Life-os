import { useState } from 'react';

// ─────────────────────────────────────────────────────────────────────────────
// FONCTIONS MATHÉMATIQUES
// ─────────────────────────────────────────────────────────────────────────────

/**
 * parseFR — convertit n'importe quelle valeur en nombre.
 *
 * FIX : replace(',', '.') avec une string ne remplace que la PREMIÈRE occurrence.
 * On utilise maintenant /,/g pour remplacer toutes les virgules.
 * Ex: "1,200,50" → "1.200.50" → parseFloat → 1.2 (bug)
 *     "1,200,50" → /,/g → "1.200.50" → parseFloat → 1.2 (même résultat sur ce cas)
 * Mais "1 234,56" → correct → 1234.56 ✅
 */
export const parseFR = (val) => {
  if (val === undefined || val === null || val === '') return 0;
  return parseFloat(String(val).replace(/,/g, '.').replace(/\s/g, '')) || 0;
};

/**
 * toNum — accepte number ou string FR, retourne un number sûr.
 * Exporté ici pour être partagé entre Charges, Liquidites et Patrimoine
 * au lieu d'être redéfini localement dans chaque composant.
 */
export const toNum = (v) => {
  if (typeof v === 'number') return isNaN(v) ? 0 : v;
  return parseFR(v) || 0;
};

/**
 * formatPrice — affiche un prix en français.
 */
export const formatPrice = (val) => {
  const num = parseFR(val);
  if (num < 1 && num > 0) {
    return num.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 6 });
  }
  return num.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

// ─────────────────────────────────────────────────────────────────────────────
// HOOK PERSISTENCE — conservé ici pour compatibilité ascendante
// Préférez importer depuis hooks/useLocalStorage.js dans les nouveaux fichiers
// ─────────────────────────────────────────────────────────────────────────────
export const useLocalStorage = (key, initialValue) => {
  const readValue = () => {
    if (typeof window === 'undefined') return initialValue;
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.warn(`Erreur de lecture LocalStorage pour la clé "${key}":`, error);
      return initialValue;
    }
  };

  const [storedValue, setStoredValue] = useState(readValue);

  const setValue = (value) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
      }
    } catch (error) {
      console.warn(`Erreur d'écriture LocalStorage pour la clé "${key}":`, error);
    }
  };

  return [storedValue, setValue];
};