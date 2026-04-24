// ─────────────────────────────────────────────────────────────────────────────
// CATÉGORIES — Registre Web
// ─────────────────────────────────────────────────────────────────────────────
export const CATEGORY_EMOJIS = {
  'Productivité & Outils':      '💼',
  'Apprentissage & Savoir':     '🧠',
  'Shopping & Achats':          '🛍️',
  'Finance & Administratif':    '🏦',
  'Divertissement & Médias':    '🍿',
  'Voyages & Loisirs':          '✈️',
  'Inspiration & Veille':       '🎨',
  'Santé & Bien-être':          '🧘‍♂️',
  'Sport & Fitness':            '🏃',
  'Social & Réseaux':           '💬',
};

// Amélioration #2 : guard de type explicite
export const getCategoryEmoji = (categoryName) => {
  if (!categoryName || typeof categoryName !== 'string') return '📁';
  return CATEGORY_EMOJIS[categoryName] ?? '📁';
};

export const GENERAL_CATEGORIES = Object.keys(CATEGORY_EMOJIS);

// ─────────────────────────────────────────────────────────────────────────────
// PALETTE D'ICÔNES — Amélioration #1 : sections structurées
// Permet à ToolForm d'afficher un picker groupé sans re-parser des commentaires
// ─────────────────────────────────────────────────────────────────────────────
export const ICON_PALETTE_SECTIONS = {
  'Tech & Outils': [
    '🌐', '🔗', '💻', '🖥️', '📱', '⚙️', '🛠️', '⚡',
    '🤖', '👾', '☁️', '📡', '🔋', '🔌', '💾', '⌨️',
    '📋', '📅', '🗂️', '📁', '📊', '📈', '📌', '📎',
  ],
  'Social & News': [
    '💬', '💭', '🗯️', '✉️', '📧', '📫', '📞', '☎️',
    '📰', '🗞️', '📢', '📣', '🔔', '👥', '🗣️', '🌍',
  ],
  'Apprentissage & Code': [
    '🧠', '📚', '📖', '🎓', '🏫', '✍️', '🖊️', '📝',
    '🔬', '🔭', '🧬', '📐', '📏', '💡', '🔍', '🧪',
  ],
  'Shopping & Mode': [
    '🛍️', '🛒', '📦', '🎁', '🏷️', '💎', '👕', '👟',
    '👗', '👜', '🕶️', '💳', '🏦', '💰', '💶', '💵',
  ],
  'Finance & Business': [
    '🪙', '🧾', '📉', '🏛️', '⚖️', '💼', '🤝', '🏢',
    '🔐', '🔑', '🛡️', '📜',
  ],
  'Divertissement & Médias': [
    '🍿', '🎬', '🎟️', '🎧', '🎵', '🎶', '🎮', '🕹️',
    '🎲', '📺', '📸', '🖼️', '🎭', '🎤', '🎪', '🧩',
  ],
  'Voyages & Loisirs': [
    '✈️', '🚆', '🚗', '🚕', '🛳️', '⛵', '🗺️', '🧭',
    '🏖️', '🏝️', '🏕️', '🏔️', '🎢', '🏂', '🎿', '⛺',
  ],
  'Inspiration & Design': [
    '🎨', '🖌️', '✨', '🪄', '🔮', '🧿',
    // Bug #1 : '👁️‍🗨️' remplacé par '👀' — ZWJ séquence cassée sur Windows/Android
    '👀', '🌌',
    '🌈', '🔥', '⭐', '🌟', '☄️', '🌺', '🪴', '🌸',
  ],
  'Gastronomie & Lifestyle': [
    '🍽️', '🍴', '🍳', '☕', '🍷', '🍺', '🍻', '🥃',
    '🚬', '🥐', '🍔', '🍕', '🥩', '🥗', '🍩', '🏪',
  ],
  'Santé & Sport': [
    '🧘‍♂️', '🏃', '🏋️', '🚴', '🏊', '⚽', '🎾', '🏀',
    '🩺', '💊', '🩹', '🩸', '🏥', '🧼', '🍏', '💪',
  ],
};

// Palette plate — rétrocompatibilité avec les composants qui utilisent ICON_PALETTE directement
export const ICON_PALETTE = Object.values(ICON_PALETTE_SECTIONS).flat();