// Catalogue de compétences — rééquilibré pour couvrir la vie entière
// (pas seulement le CV). Les ressources sont des SUGGESTIONS de démarrage —
// l'utilisateur peut en ajouter, en retirer, et personnaliser librement.
//
// resources : tableau de { type, title } — les IDs sont générés à l'import
// types : 'book' | 'video' | 'article' | 'course' | 'practice'

export const SKILL_CATALOG = [
  // ─────────────────────────────────────────────────────────────────────────
  // 🤝 RELATIONS — lien humain, intime et professionnel
  // ─────────────────────────────────────────────────────────────────────────
  {
    title: "Relations", icon: "handshake", color: "bg-rose-600",
    subSkills: [
      { label: "Écoute active", xp: 20, resources: [
        { type: 'practice', title: "Reformuler ce que l'autre vient de dire avant de répondre" },
        { type: 'book',     title: "Les mots sont des fenêtres — Marshall Rosenberg (CNV)" },
      ]},
      { label: "Empathie", xp: 20, resources: [
        { type: 'practice', title: "Identifier l'émotion sous-jacente à chaque interaction du jour" },
        { type: 'book',     title: "L'intelligence émotionnelle — Daniel Goleman" },
      ]},
      { label: "Vulnérabilité", xp: 50, resources: [
        { type: 'video',    title: "Brené Brown — The power of vulnerability (TED)" },
        { type: 'practice', title: "Partager une peur réelle avec un proche cette semaine" },
      ]},
      { label: "Authenticité", xp: 50, resources: [
        { type: 'book',     title: "Le pouvoir du moment présent — Eckhart Tolle" },
        { type: 'practice', title: "Journal hebdo : noter les moments où j'ai agi contre mes valeurs" },
      ]},
      { label: "Communication claire", xp: 50, resources: [
        { type: 'book',     title: "Crucial Conversations — Kerry Patterson" },
        { type: 'practice', title: "Avant chaque conversation importante, préparer 3 messages clés" },
      ]},
      { label: "Diplomatie", xp: 50, resources: [
        { type: 'practice', title: "Reformuler les désaccords en besoins communs" },
        { type: 'book',     title: "L'art d'avoir toujours raison — Arthur Schopenhauer" },
      ]},
      { label: "Gestion du conflit", xp: 50, resources: [
        { type: 'book',     title: "Cessez d'être gentil, soyez vrai — Thomas d'Ansembourg" },
        { type: 'practice', title: "Dire non une fois par jour sans justifier ni culpabiliser" },
      ]},
      { label: "Négociation", xp: 80, resources: [
        { type: 'book',     title: "Never Split the Difference — Chris Voss" },
        { type: 'practice', title: "Pratiquer le mirroring dans 3 conversations cette semaine" },
      ]},
      { label: "Leadership", xp: 80, resources: [
        { type: 'book',     title: "The Coaching Habit — Michael Bungay Stanier" },
        { type: 'practice', title: "Pendant 30 jours : poser une question au lieu de donner une solution" },
      ]},
      { label: "Influence", xp: 80, resources: [
        { type: 'book',     title: "Influence et manipulation — Robert Cialdini" },
        { type: 'practice', title: "Observer ses propres biais cognitifs dans 3 décisions par jour" },
      ]},
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // ⚔️ CARACTÈRE — vertus personnelles et éthique de vie
  // ─────────────────────────────────────────────────────────────────────────
  {
    title: "Caractère", icon: "shield-check", color: "bg-amber-600",
    subSkills: [
      { label: "Humilité", xp: 20, resources: [
        { type: 'practice', title: "Laisser l'autre finir sa pensée avant de répondre, sans exception" },
        { type: 'book',     title: "Essais — Michel de Montaigne (livre I)" },
      ]},
      { label: "Reconnaissance", xp: 20, resources: [
        { type: 'practice', title: "Dire merci à une personne qui t'a aidé(e), sans attendre" },
        { type: 'book',     title: "L'art de la reconnaissance — David Steindl-Rast" },
      ]},
      { label: "Patience", xp: 20, resources: [
        { type: 'practice', title: "Cohérence cardiaque 3-6-5 avant toute réaction émotionnelle" },
        { type: 'book',     title: "Pensées pour moi-même — Marc Aurèle" },
      ]},
      { label: "Intégrité", xp: 50, resources: [
        { type: 'practice', title: "Définir 3 valeurs non-négociables, tester chaque décision contre elles" },
        { type: 'book',     title: "Lettres à Lucilius — Sénèque" },
      ]},
      { label: "Courage", xp: 50, resources: [
        { type: 'practice', title: "Faire une chose qui me fait peur chaque semaine" },
        { type: 'book',     title: "L'art de la guerre intérieure — Philippe Guillemant" },
      ]},
      { label: "Tempérance", xp: 50, resources: [
        { type: 'practice', title: "Un jour par semaine sans écran / alcool / sucre au choix" },
        { type: 'book',     title: "Walden ou la vie dans les bois — Henry David Thoreau" },
      ]},
      { label: "Confiance en soi", xp: 50, resources: [
        { type: 'book',     title: "Les six piliers de l'estime de soi — Nathaniel Branden" },
        { type: 'practice', title: "Tenir les petits engagements envers soi-même chaque jour" },
      ]},
      { label: "Lâcher-prise", xp: 50, resources: [
        { type: 'practice', title: "Lister ce qui dépend de moi vs ce qui n'en dépend pas (dichotomie stoïcienne)" },
        { type: 'book',     title: "Le Manuel — Épictète" },
      ]},
      { label: "Persévérance", xp: 80, resources: [
        { type: 'book',     title: "Grit — Angela Duckworth" },
        { type: 'practice', title: "Objectif 12 semaines avec journal de progression hebdo" },
      ]},
      { label: "Responsabilité", xp: 80, resources: [
        { type: 'practice', title: "Pendant 30 jours : considérer tout problème comme ma propre responsabilité" },
        { type: 'book',     title: "L'homme en quête de sens — Viktor Frankl" },
      ]},
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // ⚡ DISCIPLINE — habitudes, focus, exécution
  // ─────────────────────────────────────────────────────────────────────────
  {
    title: "Discipline", icon: "zap", color: "bg-emerald-600",
    subSkills: [
      { label: "Ponctualité", xp: 20, resources: [
        { type: 'practice', title: "Règle des -5 min : toujours arriver 5 min en avance, anticiper les imprévus" },
      ]},
      { label: "Routines matinales", xp: 20, resources: [
        { type: 'practice', title: "3 ancrages fixes au réveil (eau / mouvement / intention) pendant 30 jours" },
        { type: 'book',     title: "The Miracle Morning — Hal Elrod" },
      ]},
      { label: "Simplicité", xp: 20, resources: [
        { type: 'practice', title: "Retirer 1 objet, abonnement ou engagement par semaine pendant un trimestre" },
        { type: 'book',     title: "L'art de la simplicité — Dominique Loreau" },
      ]},
      { label: "Focus profond", xp: 50, resources: [
        { type: 'book',     title: "Deep Work — Cal Newport" },
        { type: 'practice', title: "1 bloc Pomodoro matinal sans notifications, chaque jour" },
      ]},
      { label: "Priorisation", xp: 50, resources: [
        { type: 'article',  title: "Matrice Eisenhower — guide pratique (free, sur le web)" },
        { type: 'practice', title: "Limiter la to-do à 3 tâches prioritaires par jour, pas une de plus" },
      ]},
      { label: "Gestion du temps", xp: 50, resources: [
        { type: 'book',     title: "La semaine de 4 heures — Tim Ferriss" },
        { type: 'practice', title: "Time-blocking : planifier chaque heure la veille au soir" },
      ]},
      { label: "Respect des engagements", xp: 50, resources: [
        { type: 'practice', title: "Log des engagements : noter chaque promesse tenue et chaque ratée" },
      ]},
      { label: "Proactivité", xp: 50, resources: [
        { type: 'practice', title: "Identifier une friction récurrente chaque semaine et la résoudre sans qu'on le demande" },
      ]},
      { label: "Autodiscipline", xp: 80, resources: [
        { type: 'book',     title: "Atomic Habits — James Clear" },
        { type: 'practice', title: "Construire un système d'habitudes chaînées plutôt que compter sur la motivation" },
      ]},
      { label: "Rigueur", xp: 80, resources: [
        { type: 'practice', title: "Documenter ses processus répétés. Chaque erreur → règle définitive" },
        { type: 'book',     title: "Checklist Manifesto — Atul Gawande" },
      ]},
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 🧠 PENSÉE — apprentissage, esprit critique, créativité intellectuelle
  // ─────────────────────────────────────────────────────────────────────────
  {
    title: "Pensée", icon: "brain", color: "bg-indigo-600",
    subSkills: [
      { label: "Curiosité", xp: 20, resources: [
        { type: 'practice', title: "Poser au moins un 'pourquoi' profond par jour, ne pas se contenter de la 1re réponse" },
        { type: 'article',  title: "S'abonner à une newsletter hors de son domaine (The Browser, Brain Pickings)" },
      ]},
      { label: "Lecture profonde", xp: 20, resources: [
        { type: 'practice', title: "30 min de lecture papier par jour, sans téléphone à proximité" },
        { type: 'book',     title: "Comment lire un livre — Mortimer Adler" },
      ]},
      { label: "Synthèse", xp: 50, resources: [
        { type: 'practice', title: "Résumer chaque livre/article en 3 points clés en moins de 5 min" },
        { type: 'article',  title: "Méthode Zettelkasten — introduction" },
      ]},
      { label: "Esprit critique", xp: 50, resources: [
        { type: 'book',     title: "Système 1 / Système 2 — Daniel Kahneman" },
        { type: 'practice', title: "Identifier les biais dans 3 articles d'opinion par semaine" },
      ]},
      { label: "Analyse", xp: 50, resources: [
        { type: 'practice', title: "Découper chaque problème complexe en sous-problèmes indépendants" },
        { type: 'article',  title: "Les 5 Pourquoi — outil Toyota Production System" },
      ]},
      { label: "Créativité conceptuelle", xp: 50, resources: [
        { type: 'book',     title: "Steal Like an Artist — Austin Kleon" },
        { type: 'practice', title: "Carnet d'idées : 10 idées brutes par jour pendant 30 jours" },
      ]},
      { label: "Mémorisation", xp: 50, resources: [
        { type: 'video',    title: "Méthode Feynman — Thomas Frank (YouTube)" },
        { type: 'practice', title: "Enseigner ce qu'on vient d'apprendre à quelqu'un sans jargon" },
      ]},
      { label: "Recherche", xp: 50, resources: [
        { type: 'article',  title: "Opérateurs de recherche avancée Google — cheatsheet" },
        { type: 'course',   title: "Podcast La science CQFD — France Culture" },
      ]},
      { label: "Apprentissage", xp: 80, resources: [
        { type: 'book',     title: "Ultralearning — Scott Young" },
        { type: 'practice', title: "Projet d'apprentissage intensif sur 3 mois (langue, skill, domaine)" },
      ]},
      { label: "Déduction logique", xp: 80, resources: [
        { type: 'course',   title: "chess.com — 10 min de puzzles logiques par jour" },
        { type: 'book',     title: "The Art of Problem Solving — Sandor Lehoczky" },
      ]},
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 💪 CORPS & SANTÉ — la base physique (absente du catalogue d'origine)
  // ─────────────────────────────────────────────────────────────────────────
  {
    title: "Corps & Santé", icon: "dumbbell", color: "bg-red-600",
    subSkills: [
      { label: "Hydratation", xp: 20, resources: [
        { type: 'practice', title: "1 grand verre d'eau au réveil + 1 avant chaque repas" },
      ]},
      { label: "Respiration", xp: 20, resources: [
        { type: 'practice', title: "Cohérence cardiaque 3-6-5 : 3 fois/jour, 6 respirations/min, 5 min" },
        { type: 'video',    title: "Méthode Wim Hof — tutoriel officiel YouTube" },
      ]},
      { label: "Posture", xp: 20, resources: [
        { type: 'video',    title: "Major Mouvement — 10 min d'étirements (YouTube)" },
        { type: 'practice', title: "Toutes les 50 min au bureau : se lever, s'étirer, marcher 2 min" },
      ]},
      { label: "Sommeil", xp: 50, resources: [
        { type: 'book',     title: "Why We Sleep — Matthew Walker" },
        { type: 'practice', title: "Coucher fixe ±30 min, écrans off 60 min avant, chambre à 18°C" },
      ]},
      { label: "Nutrition", xp: 50, resources: [
        { type: 'book',     title: "In Defense of Food — Michael Pollan" },
        { type: 'practice', title: "Cuisiner maison 5j/7, viser 400g de légumes/jour" },
      ]},
      { label: "Mobilité", xp: 50, resources: [
        { type: 'video',    title: "Chaîne YouTube Tibo InShape — mobilité quotidienne" },
        { type: 'practice', title: "10 min de routine mobilité matinale (hanches, épaules, chevilles)" },
      ]},
      { label: "Souplesse", xp: 50, resources: [
        { type: 'course',   title: "App Down Dog — yoga adaptatif quotidien" },
        { type: 'practice', title: "3 sessions de stretching long (30 min) par semaine" },
      ]},
      { label: "Endurance", xp: 50, resources: [
        { type: 'book',     title: "80/20 Running — Matt Fitzgerald" },
        { type: 'practice', title: "2-3 sorties cardio/semaine, 80% en zone 2 (nez)" },
      ]},
      { label: "Force", xp: 80, resources: [
        { type: 'book',     title: "Starting Strength — Mark Rippetoe" },
        { type: 'practice', title: "Full body 3x/semaine : squat, presse, tirage, gainage" },
      ]},
      { label: "Longévité", xp: 80, resources: [
        { type: 'book',     title: "Outlive — Peter Attia" },
        { type: 'practice', title: "Bilan sanguin annuel + mesure VO2max + test force de préhension" },
      ]},
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 🧘 VIE INTÉRIEURE — présence, sens, silence
  // ─────────────────────────────────────────────────────────────────────────
  {
    title: "Vie intérieure", icon: "sparkles", color: "bg-slate-700",
    subSkills: [
      { label: "Gratitude active", xp: 20, resources: [
        { type: 'practice', title: "Lettre de gratitude à quelqu'un chaque mois" },
      ]},
      { label: "Journaling", xp: 20, resources: [
        { type: 'practice', title: "Morning Pages : 3 pages manuscrites au réveil, sans filtre" },
        { type: 'book',     title: "The Artist's Way — Julia Cameron" },
      ]},
      { label: "Silence", xp: 20, resources: [
        { type: 'practice', title: "10 min de silence complet par jour, sans musique ni podcast" },
        { type: 'book',     title: "Éloge du silence — Alain Corbin" },
      ]},
      { label: "Méditation", xp: 50, resources: [
        { type: 'course',   title: "App Petit Bambou — programme débutant 21 jours" },
        { type: 'course',   title: "App Waking Up — Sam Harris (plus avancé)" },
      ]},
      { label: "Présence", xp: 50, resources: [
        { type: 'book',     title: "Le pouvoir du moment présent — Eckhart Tolle" },
        { type: 'practice', title: "3 pauses de 1 min par jour : ressentir les 5 sens sans commenter" },
      ]},
      { label: "Solitude choisie", xp: 50, resources: [
        { type: 'practice', title: "Une demi-journée seul(e) par semaine, sans téléphone" },
        { type: 'book',     title: "Vivre seul — Bertrand Vergely" },
      ]},
      { label: "Acceptation", xp: 50, resources: [
        { type: 'book',     title: "Quand tout s'effondre — Pema Chödrön" },
        { type: 'practice', title: "Face à une contrariété : attendre 10 respirations avant de réagir" },
      ]},
      { label: "Introspection", xp: 50, resources: [
        { type: 'practice', title: "Fin de journée : 'Qu'est-ce qui m'a animé ? Qu'est-ce qui m'a éteint ?'" },
        { type: 'book',     title: "Méditations — Marc Aurèle" },
      ]},
      { label: "Sens & Ikigaï", xp: 80, resources: [
        { type: 'book',     title: "Ikigai — Héctor García & Francesc Miralles" },
        { type: 'practice', title: "Cartographier ses 4 cercles : passion, mission, vocation, profession" },
      ]},
      { label: "Spiritualité", xp: 80, resources: [
        { type: 'book',     title: "Le prophète — Khalil Gibran" },
        { type: 'practice', title: "Retraite silencieuse d'un week-end (Vipassana, chrétienne, laïque)" },
      ]},
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 🎨 ARTISANAT & CRÉATION — maîtrise d'un art, créativité manuelle
  // ─────────────────────────────────────────────────────────────────────────
  {
    title: "Artisanat & Création", icon: "palette", color: "bg-orange-500",
    subSkills: [
      { label: "Écriture", xp: 20, resources: [
        { type: 'practice', title: "Écrire 500 mots par jour pendant 30 jours, sans relire" },
        { type: 'book',     title: "Bird by Bird — Anne Lamott" },
      ]},
      { label: "Dessin", xp: 20, resources: [
        { type: 'practice', title: "Carnet de croquis : 1 dessin d'observation de 10 min par jour" },
        { type: 'course',   title: "Cours gratuits Proko sur YouTube (anatomie, perspective)" },
      ]},
      { label: "Cuisine", xp: 20, resources: [
        { type: 'practice', title: "Maîtriser parfaitement 5 recettes avant d'en apprendre de nouvelles" },
        { type: 'book',     title: "Salt Fat Acid Heat — Samin Nosrat" },
      ]},
      { label: "Photographie", xp: 50, resources: [
        { type: 'practice', title: "1 photo par jour pendant 100 jours — sortir sans raison" },
        { type: 'video',    title: "Chaîne YouTube Peter McKinnon — bases et composition" },
      ]},
      { label: "Musique", xp: 50, resources: [
        { type: 'course',   title: "App Simply Piano / Yousician — 15 min par jour" },
        { type: 'practice', title: "Apprendre 3 morceaux par cœur avant de passer au suivant" },
      ]},
      { label: "Langue étrangère", xp: 50, resources: [
        { type: 'course',   title: "Duolingo ou Babbel — 15 min quotidiennes" },
        { type: 'practice', title: "Changer la langue de son téléphone + 1 série en VO/mois" },
      ]},
      { label: "Jardinage", xp: 50, resources: [
        { type: 'book',     title: "Le guide Terre Vivante du potager bio" },
        { type: 'practice', title: "Démarrer un potager (balcon ou sol), observer 10 min par jour" },
      ]},
      { label: "Bricolage", xp: 50, resources: [
        { type: 'video',    title: "Chaîne YouTube Le Guide de la Maison" },
        { type: 'practice', title: "Réparer un objet par mois au lieu de le remplacer" },
      ]},
      { label: "Danse & corps", xp: 80, resources: [
        { type: 'practice', title: "1 cours par semaine (salsa, contemporain, capoeira, peu importe)" },
        { type: 'book',     title: "L'intelligence du corps — Alexander Lowen" },
      ]},
      { label: "Improvisation", xp: 80, resources: [
        { type: 'course',   title: "Atelier d'impro théâtrale (présentiel) — 6 séances" },
        { type: 'practice', title: "Règle du 'oui, et...' dans les conversations créatives" },
      ]},
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 💰 FINANCE PERSONNELLE — pratiques autour de l'argent
  // ─────────────────────────────────────────────────────────────────────────
  {
    title: "Finance personnelle", icon: "wallet", color: "bg-green-700",
    subSkills: [
      { label: "Budget mensuel", xp: 20, resources: [
        { type: 'practice', title: "Revue mensuelle de ses comptes : où est vraiment parti l'argent ?" },
        { type: 'book',     title: "I Will Teach You to Be Rich — Ramit Sethi" },
      ]},
      { label: "Audit des abonnements", xp: 20, resources: [
        { type: 'practice', title: "Revue trimestrielle : lister, évaluer, couper ce qui n'apporte plus" },
      ]},
      { label: "Épargne automatique", xp: 50, resources: [
        { type: 'practice', title: "Virement auto d'un % du salaire le lendemain de la paie" },
        { type: 'book',     title: "The Richest Man in Babylon — George S. Clason" },
      ]},
      { label: "Achat conscient", xp: 50, resources: [
        { type: 'practice', title: "Règle des 24h pour tout achat non-essentiel > 50 €" },
        { type: 'book',     title: "Your Money or Your Life — Vicki Robin" },
      ]},
      { label: "Fiscalité personnelle", xp: 50, resources: [
        { type: 'practice', title: "Se former chaque année sur 3 points fiscaux qui te concernent" },
      ]},
      { label: "Négociation salariale", xp: 80, resources: [
        { type: 'book',     title: "Never Split the Difference — Chris Voss" },
        { type: 'practice', title: "Simuler la conversation 3x avec un ami avant le rendez-vous" },
      ]},
      { label: "Investissement long terme", xp: 80, resources: [
        { type: 'book',     title: "The Little Book of Common Sense Investing — John Bogle" },
        { type: 'practice', title: "DCA : investir un montant fixe chaque mois en ETF diversifié" },
      ]},
      { label: "Immobilier", xp: 80, resources: [
        { type: 'practice', title: "Visiter 20 biens avant de se positionner — éviter le coup de cœur" },
        { type: 'book',     title: "L'investissement immobilier locatif intelligent — Julien Delagrandanne" },
      ]},
      { label: "Psychologie de l'argent", xp: 80, resources: [
        { type: 'book',     title: "The Psychology of Money — Morgan Housel" },
        { type: 'practice', title: "Écrire son rapport à l'argent : peurs, scripts familiaux, désirs" },
      ]},
      { label: "Indépendance financière", xp: 80, resources: [
        { type: 'practice', title: "Calculer son 'freedom number' (25 × dépenses annuelles)" },
        { type: 'book',     title: "Early Retirement Extreme — Jacob Lund Fisker" },
      ]},
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 💻 NUMÉRIQUE — pratiques autour des outils, du code, des données
  // ─────────────────────────────────────────────────────────────────────────
  {
    title: "Numérique", icon: "database", color: "bg-teal-600",
    subSkills: [
      { label: "Touch typing", xp: 20, resources: [
        { type: 'practice', title: "10 min/jour sur keybr.com pendant 30 jours — objectif 60+ wpm" },
      ]},
      { label: "Raccourcis clavier", xp: 20, resources: [
        { type: 'practice', title: "Apprendre 3 nouveaux raccourcis par semaine (OS, éditeur, navigateur)" },
      ]},
      { label: "Recherche efficace", xp: 20, resources: [
        { type: 'practice', title: "Opérateurs avancés : \"guillemets\", site:, filetype:, -exclure" },
        { type: 'article',  title: "Cheatsheet Google Search operators (support.google.com)" },
      ]},
      { label: "Prompt engineering", xp: 50, resources: [
        { type: 'practice', title: "Contexte + rôle + format attendu sur chaque prompt LLM" },
        { type: 'course',   title: "Anthropic — Prompt Engineering Interactive Tutorial" },
      ]},
      { label: "Markdown & prise de notes", xp: 50, resources: [
        { type: 'practice', title: "Tout rédiger en markdown (pas de rich text) pour rester portable" },
      ]},
      { label: "Data literacy (tableurs)", xp: 50, resources: [
        { type: 'practice', title: "Une formule nouvelle par semaine (VLOOKUP, INDEX/MATCH, FILTER, Pivot)" },
        { type: 'book',     title: "Storytelling with Data — Cole Nussbaumer Knaflic" },
      ]},
      { label: "Automation", xp: 50, resources: [
        { type: 'practice', title: "Identifier une tâche répétitive par semaine et l'automatiser (script, Zapier, IFTTT)" },
      ]},
      { label: "Git & versionning", xp: 80, resources: [
        { type: 'practice', title: "Un commit par logique atomique avec message clair — pas de 'WIP' vague" },
        { type: 'article',  title: "Pro Git book (gratuit, git-scm.com)" },
      ]},
      { label: "Programmation", xp: 80, resources: [
        { type: 'practice', title: "Scripter un outil qu'on utilisera vraiment (pas un todo-app d'entraînement)" },
        { type: 'book',     title: "Automate the Boring Stuff with Python — Al Sweigart" },
      ]},
      { label: "Cybersécurité personnelle", xp: 80, resources: [
        { type: 'practice', title: "Password manager + 2FA partout + sauvegarde 3-2-1" },
        { type: 'article',  title: "EFF Surveillance Self-Defense (ssd.eff.org)" },
      ]},
    ],
  },
];
