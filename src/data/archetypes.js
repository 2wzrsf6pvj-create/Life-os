/**
 * Archétypes utilisateur — préréglages appliqués à la fin de l'onboarding.
 *
 * Un archétype pré-configure :
 *   - `modules`           : modules top-level activés
 *   - `advancedFeatures`  : sous-features avancées dans les modules
 *
 * L'utilisateur peut toujours modifier tout ça ensuite dans Settings → Modules.
 * L'archétype n'est qu'un préset de démarrage.
 *
 * La clé `id` est stockée dans `userProfile.archetype` pour référence ultérieure.
 */

/** Features avancées disponibles (valeurs booléennes attendues). */
export const ADVANCED_FEATURES = {
  financeUrssaf:      'financeUrssaf',      // tab Charges sociales URSSAF/CIPAV
  financePatrimoine:  'financePatrimoine',  // crypto/actions/rééquilibrage complet
  financeBankImport:  'financeBankImport',  // import CSV/OFX multi-banques
  financeCaMensuel:   'financeCaMensuel',   // chiffre d'affaires mensuel (freelance)
  careerCrm:          'careerCrm',          // CRM clients/prospects
  mentalLab:          'mentalLab',          // Laboratoire (modèles mentaux / croyances)
  mentalDojo:         'mentalDojo',         // Dojo flashcards SRS
  healthAdvanced:     'healthAdvanced',     // tracking complet (sommeil, nutrition, sport)
};

/** 6 archétypes. Ordre d'affichage dans l'onboarding. */
export const ARCHETYPES = [
  {
    id:    'salarie',
    label: 'Salarié',
    emoji: '💼',
    desc:  'CDI / CDD. Focus routine, santé, épargne.',
    // Suggestions de champs onboarding (pour pré-remplir l'étape Profession)
    // Clés alignées sur src/data/onboardingData.js (source canonique)
    suggestedProfession: 'autre',   // Un salarié n'a pas de pipeline pro par défaut
    modules: {
      health: true, career: true, finance: true,
      logistics: true, network: true, mental: true,
    },
    advancedFeatures: {
      financeUrssaf:     false,
      financePatrimoine: false,
      financeBankImport: true,
      financeCaMensuel:  false,
      careerCrm:         false,
      mentalLab:         true,
      mentalDojo:        true,
      healthAdvanced:    true,
    },
  },
  {
    id:    'freelance',
    label: 'Freelance / Indépendant',
    emoji: '🚀',
    desc:  'Auto-entrepreneur, profession libérale. Tout le business.',
    suggestedProfession: 'service',   // Prestation de service (le plus proche)
    modules: {
      health: true, career: true, finance: true,
      logistics: true, network: true, mental: true,
    },
    advancedFeatures: {
      financeUrssaf:     true,
      financePatrimoine: true,
      financeBankImport: true,
      financeCaMensuel:  true,
      careerCrm:         true,
      mentalLab:         true,
      mentalDojo:        true,
      healthAdvanced:    true,
    },
  },
  {
    id:    'entrepreneur',
    label: 'Entrepreneur / Dirigeant',
    emoji: '👑',
    desc:  'Gérant, CEO. Pilotage business + patrimoine.',
    suggestedProfession: 'autre',   // Dirigeant = multi-projets
    modules: {
      health: true, career: true, finance: true,
      logistics: true, network: true, mental: true,
    },
    advancedFeatures: {
      financeUrssaf:     false,
      financePatrimoine: true,
      financeBankImport: true,
      financeCaMensuel:  true,
      careerCrm:         true,
      mentalLab:         true,
      mentalDojo:        true,
      healthAdvanced:    true,
    },
  },
  {
    id:    'etudiant',
    label: 'Étudiant',
    emoji: '🎓',
    desc:  'Apprentissage, habitudes, budget simple.',
    suggestedProfession: '',   // Career désactivé pour étudiant → pas de pipeline
    modules: {
      health: true, career: false, finance: true,
      logistics: true, network: true, mental: true,
    },
    advancedFeatures: {
      financeUrssaf:     false,
      financePatrimoine: false,
      financeBankImport: false,
      financeCaMensuel:  false,
      careerCrm:         false,
      mentalLab:         true,
      mentalDojo:        true,
      healthAdvanced:    false,
    },
  },
  {
    id:    'transition',
    label: 'Transition / Retraite',
    emoji: '🌅',
    desc:  'Équilibre, bien-être, gestion patrimoine.',
    suggestedProfession: '',   // Transition → pas de pipeline par défaut
    modules: {
      health: true, career: false, finance: true,
      logistics: true, network: true, mental: true,
    },
    advancedFeatures: {
      financeUrssaf:     false,
      financePatrimoine: true,
      financeBankImport: true,
      financeCaMensuel:  false,
      careerCrm:         false,
      mentalLab:         true,
      mentalDojo:        false,
      healthAdvanced:    true,
    },
  },
  {
    id:    'explorateur',
    label: 'Explorateur',
    emoji: '🧭',
    desc:  'Tout activer, je configure au fur et à mesure.',
    suggestedProfession: '',
    modules: {
      health: true, career: true, finance: true,
      logistics: true, network: true, mental: true,
    },
    advancedFeatures: {
      financeUrssaf:     true,
      financePatrimoine: true,
      financeBankImport: true,
      financeCaMensuel:  true,
      careerCrm:         true,
      mentalLab:         true,
      mentalDojo:        true,
      healthAdvanced:    true,
    },
  },
];

/** Defaults appliqués quand aucun archetype n'est défini (safe ouverture max). */
export const DEFAULT_ADVANCED_FEATURES = ARCHETYPES.find(a => a.id === 'explorateur').advancedFeatures;

/** Utilitaire : lookup par id. */
export const getArchetype = (id) => ARCHETYPES.find(a => a.id === id) || null;
