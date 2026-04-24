// Catalogue de domaines de connaissance — points de départ que l'utilisateur
// peut importer (entièrement ou à la carte). Couvre un spectre large des
// savoirs humains, pas seulement le profil dev/juriste. Les chapitres sont
// des suggestions structurées d'un parcours d'apprentissage, pas des vérités
// figées — chacun peut personnaliser après import.
//
// Un "domain" : { title, description, icon, color, chapters: string[] }

export const KNOWLEDGE_CATALOG = [
  // ─────────────────────────────────────────────────────────────────────────
  // 💻 INFORMATIQUE — fondamentaux + survol des langages
  // ─────────────────────────────────────────────────────────────────────────
  {
    title: "Informatique",
    description: "Des fondamentaux aux principaux langages",
    icon: "database",
    color: "bg-slate-700",
    chapters: [
      "Architecture d'un ordinateur",
      "Algorithmique (complexité, tri, recherche)",
      "Structures de données (arbres, hash, piles)",
      "Paradigmes : orienté objet vs fonctionnel",
      "JavaScript moderne (ES6+, async, modules)",
      "Python (data, async, types)",
      "Rust (ownership, traits, safety)",
      "Réseaux & protocoles (TCP/IP, HTTP, REST, DNS)",
      "Bases de données (SQL, NoSQL)",
      "Sécurité & cryptographie",
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 🤖 IA & DONNÉES — topic actuel, large portée
  // ─────────────────────────────────────────────────────────────────────────
  {
    title: "IA & Données",
    description: "Machine learning, LLM, statistiques appliquées",
    icon: "brain-circuit",
    color: "bg-indigo-600",
    chapters: [
      "Fondamentaux du machine learning",
      "Apprentissage supervisé vs non-supervisé",
      "Réseaux de neurones & deep learning",
      "LLM & prompt engineering",
      "Computer vision",
      "NLP classique & traitement du texte",
      "Statistiques pour la data science",
      "Visualisation & storytelling",
      "Éthique & biais algorithmiques",
      "MLOps & mise en production",
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 🔬 SCIENCES NATURELLES — vue d'ensemble (physique/chimie/bio)
  // ─────────────────────────────────────────────────────────────────────────
  {
    title: "Sciences naturelles",
    description: "Physique, chimie, biologie — panorama général",
    icon: "flask",
    color: "bg-emerald-600",
    chapters: [
      "Méthode scientifique & épistémologie",
      "Physique classique (mécanique, thermo, ondes)",
      "Physique moderne (relativité, quantique)",
      "Chimie : atomes, molécules, réactions",
      "Biologie cellulaire & ADN",
      "Évolution & génétique",
      "Écologie & biodiversité",
      "Astronomie & cosmologie",
      "Géologie & climat terrestre",
      "Neurosciences — le cerveau en bref",
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 📐 MATHÉMATIQUES
  // ─────────────────────────────────────────────────────────────────────────
  {
    title: "Mathématiques",
    description: "Des fondations logiques aux outils quotidiens",
    icon: "compass",
    color: "bg-blue-600",
    chapters: [
      "Logique & preuves mathématiques",
      "Théorie des ensembles",
      "Algèbre linéaire (vecteurs, matrices)",
      "Calcul différentiel & intégral",
      "Probabilités (Bayes, distributions)",
      "Statistiques descriptives & inférentielles",
      "Théorie des graphes",
      "Nombres complexes",
      "Équations différentielles",
      "Topologie de base",
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 💪 SANTÉ & NUTRITION — vue savoir (pas pratique)
  // ─────────────────────────────────────────────────────────────────────────
  {
    title: "Santé & Nutrition",
    description: "Corps, alimentation, sommeil, prévention",
    icon: "heart",
    color: "bg-red-500",
    chapters: [
      "Anatomie : les grands systèmes du corps",
      "Physiologie (digestion, circulation, respiration)",
      "Macronutriments (protéines, glucides, lipides)",
      "Micronutriments & vitamines",
      "Sommeil & rythmes circadiens",
      "Activité physique — effets physiologiques",
      "Microbiote intestinal",
      "Santé mentale & stress",
      "Prévention & dépistage par âge",
      "Médicaments : bases de pharmacologie",
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 🧠 PSYCHOLOGIE
  // ─────────────────────────────────────────────────────────────────────────
  {
    title: "Psychologie",
    description: "Comprendre l'esprit, soi et les autres",
    icon: "brain",
    color: "bg-purple-600",
    chapters: [
      "Courants (psychanalyse, cognitif, comportemental)",
      "Biais cognitifs (confirmation, ancrage, etc.)",
      "Développement de l'enfant (Piaget, Bowlby)",
      "Théories de la personnalité (Big Five, Jung)",
      "Émotions & régulation émotionnelle",
      "Traumatismes & résilience",
      "Thérapies (TCC, EMDR, ACT, psychanalyse)",
      "Psychologie sociale (influence, conformité)",
      "Neurosciences cognitives",
      "Psychologie positive & flow",
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 💭 PHILOSOPHIE — occidentale + orientale fusionnées
  // ─────────────────────────────────────────────────────────────────────────
  {
    title: "Philosophie",
    description: "Des pré-socratiques aux pensées orientales",
    icon: "book-open",
    color: "bg-amber-600",
    chapters: [
      "Philosophie antique (pré-socratiques, Socrate, Platon, Aristote)",
      "Stoïcisme (Sénèque, Marc Aurèle, Épictète)",
      "Taoïsme & pensée chinoise (Lao Tseu, Confucius)",
      "Bouddhisme (4 nobles vérités, méditation)",
      "Philosophies indiennes (Vedanta, yoga, Advaita, jaïnisme)",
      "Scolastique & Saint Thomas d'Aquin",
      "Descartes, Spinoza, Lumières",
      "Kant & critique de la raison",
      "Nietzsche",
      "Phénoménologie & existentialisme (Heidegger, Sartre, Camus)",
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 📜 HISTOIRE — mondiale, pas franco-centrée
  // ─────────────────────────────────────────────────────────────────────────
  {
    title: "Histoire",
    description: "Des premières civilisations au monde contemporain",
    icon: "landmark",
    color: "bg-orange-600",
    chapters: [
      "Préhistoire & premières civilisations",
      "Antiquité (Égypte, Grèce, Rome)",
      "Moyen Âge (Europe, Islam, Chine)",
      "Renaissance & grandes découvertes",
      "Révolutions (américaine, française, industrielle)",
      "XIXᵉ siècle (colonialisme, nationalismes)",
      "Première Guerre mondiale",
      "Deuxième Guerre mondiale",
      "Guerre froide & décolonisation",
      "Monde contemporain (1989 → aujourd'hui)",
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 💰 ÉCONOMIE & FINANCE PERSONNELLE
  // ─────────────────────────────────────────────────────────────────────────
  {
    title: "Économie & Finance",
    description: "Des mécanismes de marché à la finance personnelle",
    icon: "briefcase",
    color: "bg-emerald-700",
    chapters: [
      "Micro vs macroéconomie (offre, demande, équilibre)",
      "Économie comportementale (Kahneman, Thaler, biais)",
      "Monnaie, inflation, banques centrales",
      "Marchés financiers (actions, obligations)",
      "Budget & épargne personnels",
      "Investissement long terme (ETF, PEA, assurance-vie)",
      "Immobilier (achat, crédit, fiscalité)",
      "Fiscalité personnelle (IR, PFU, dons)",
      "Crypto & blockchain",
      "Retraite & anticipation financière",
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // ⚖️ DROIT & SOCIÉTÉ — accessible, vie quotidienne
  // ─────────────────────────────────────────────────────────────────────────
  {
    title: "Droit & Société",
    description: "Principes juridiques et droit du quotidien",
    icon: "shield",
    color: "bg-slate-600",
    chapters: [
      "Organisation de l'État (Constitution, pouvoirs)",
      "Droit civil (contrats, responsabilité)",
      "Droit du travail (bases)",
      "Droit pénal (bases)",
      "Droit de la famille (mariage, succession)",
      "Droit de la consommation",
      "RGPD & vie privée",
      "Propriété intellectuelle",
      "Système judiciaire & voies de recours",
      "Droits de l'homme & libertés fondamentales",
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 🎨 ARTS & CULTURE — peinture, cinéma, musique, littérature
  // ─────────────────────────────────────────────────────────────────────────
  {
    title: "Arts & Culture",
    description: "Peinture, cinéma, musique, littérature",
    icon: "palette",
    color: "bg-pink-500",
    chapters: [
      "Histoire de l'art (Antiquité → aujourd'hui)",
      "Courants artistiques (impressionnisme, cubisme, abstraction, street art)",
      "Histoire du cinéma (Lumière à Netflix)",
      "Grammaire du cinéma (plans, montage, narration)",
      "Musique classique (baroque → XXᵉ)",
      "Jazz, rock, musiques du monde",
      "Littérature française & occidentale",
      "Littératures non-occidentales (Asie, Afrique, Amérique latine)",
      "Architecture : des temples aux gratte-ciel",
      "Photographie : histoire & grands courants",
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 🌍 GÉOGRAPHIE & VOYAGE
  // ─────────────────────────────────────────────────────────────────────────
  {
    title: "Géographie & Voyage",
    description: "Comprendre le monde et ses peuples",
    icon: "globe",
    color: "bg-cyan-600",
    chapters: [
      "Géographie physique & cartographie (continents, climats, projections)",
      "Géopolitique & relations internationales",
      "Démographie mondiale",
      "Villes & urbanisme",
      "Europe : régions et patrimoine",
      "Asie : diversité culturelle",
      "Afrique : géographie & civilisations",
      "Amérique du Nord (USA, Canada, Mexique)",
      "Amérique latine (Brésil, hispanique, Caraïbes)",
      "Océanie & Pacifique",
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 🗣 LANGUES — méthode + apprentissage multi-langues
  // ─────────────────────────────────────────────────────────────────────────
  {
    title: "Langues",
    description: "Apprendre, pratiquer, maîtriser plusieurs langues",
    icon: "file-text",
    color: "bg-teal-600",
    chapters: [
      "Méthode : immersion vs cours structuré",
      "Phonétique & prononciation",
      "Acquisition du vocabulaire (spaced repetition)",
      "Grammaire : patterns universels",
      "Lecture en langue étrangère",
      "Écoute & compréhension orale",
      "Production orale (fluency, shadowing)",
      "Écriture (niveaux B2 → C1+)",
      "Linguistique comparée (familles de langues, typologie)",
      "Apprendre plusieurs langues en parallèle",
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 🍳 CUISINE & GASTRONOMIE
  // ─────────────────────────────────────────────────────────────────────────
  {
    title: "Cuisine & Gastronomie",
    description: "Techniques, cultures culinaires, œnologie",
    icon: "coffee",
    color: "bg-rose-500",
    chapters: [
      "Techniques de base (couper, saisir, mijoter, rôtir)",
      "Science de la cuisine (Maillard, émulsions, fermentations)",
      "Cuisine française : grands principes",
      "Cuisine italienne",
      "Cuisines méditerranéennes & moyen-orientales (Grèce, Liban, Maroc, Turquie)",
      "Cuisines asiatiques (Chine, Japon, Inde, Thaïlande)",
      "Cuisines d'Amérique latine (Mexique, Pérou, Brésil)",
      "Cuisines africaines (subsaharienne, éthiopienne, sénégalaise)",
      "Boulangerie & pâtisserie (pains, levains, crèmes, chocolat)",
      "Œnologie : cépages, régions, accords",
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 🎨 DESIGN & UX
  // ─────────────────────────────────────────────────────────────────────────
  {
    title: "Design numérique",
    description: "Interfaces, UX, typographie, design system",
    icon: "layers",
    color: "bg-fuchsia-500",
    chapters: [
      "User research (interviews, personas, JTBD)",
      "Information architecture",
      "Wireframing — du low-fi au hi-fi",
      "Typographie (échelle, hiérarchie, lisibilité)",
      "Couleur (palettes, contraste, accessibilité)",
      "Grilles & spacing systems",
      "Design system (tokens, composants, docs)",
      "Accessibilité (WCAG, ARIA)",
      "Prototypage (Figma, Framer)",
      "Motion design — principes (easing, timing)",
    ],
  },
];
