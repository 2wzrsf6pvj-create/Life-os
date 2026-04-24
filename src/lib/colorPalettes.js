/**
 * Palettes de couleur globales de l'OS.
 *
 * Le nom de palette devient la valeur de `data-theme` sur <html> ; les CSS
 * variables --brand-* sont swappées via les sélecteurs `[data-theme="..."]`
 * dans index.css. Tous les utilitaires Tailwind `*-purple-*` existants
 * picked up automatiquement la palette active.
 */

export const COLOR_PALETTES = [
  { id: 'purple',  label: 'Violet',    preview: '#a855f7', description: 'Créatif, signature Life-OS' },
  { id: 'indigo',  label: 'Indigo',    preview: '#6366f1', description: 'Élégant, tech, concentration' },
  { id: 'emerald', label: 'Émeraude',  preview: '#10b981', description: 'Vital, nature, abondance' },
  { id: 'rose',    label: 'Rose',      preview: '#f43f5e', description: 'Énergique, passion, élan' },
  { id: 'amber',   label: 'Ambre',     preview: '#f59e0b', description: 'Chaleureux, solaire, motivation' },
  { id: 'sky',     label: 'Ciel',      preview: '#0ea5e9', description: 'Calme, clarté, professionnel' },
  { id: 'teal',    label: 'Turquoise', preview: '#14b8a6', description: 'Équilibré, frais, sérénité' },
];

export const DEFAULT_PALETTE = 'purple';

export const isValidPalette = (id) =>
  COLOR_PALETTES.some(p => p.id === id);

export const getPaletteMeta = (id) =>
  COLOR_PALETTES.find(p => p.id === id) ?? COLOR_PALETTES[0];

/**
 * Modules dont la palette peut être customisée individuellement.
 * Si un module n'a pas de palette explicite, il suit la palette globale.
 */
export const CUSTOMIZABLE_MODULES = [
  { id: 'mental',    label: 'Mental',     emoji: '🧠' },
  { id: 'career',    label: 'Carrière',   emoji: '💼' },
  { id: 'finance',   label: 'Finance',    emoji: '💰' },
  { id: 'health',    label: 'Santé',      emoji: '🏃' },
  { id: 'logistics', label: 'Logistique', emoji: '📋' },
  { id: 'network',   label: 'Réseau',     emoji: '🤝' },
];
