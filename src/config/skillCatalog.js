// resources : tableau de { type, title } — les IDs sont générés à l'import
// types : 'book' | 'video' | 'article' | 'course' | 'practice'

export const SKILL_CATALOG = [
  {
    title: "Relationnel & Communication", icon: "handshake", color: "bg-indigo-600",
    subSkills: [
      { label: "Politesse", xp: 20, resources: [
        { type: 'practice', title: "Écoute active : reformuler ce que l'autre dit avant de répondre" },
      ]},
      { label: "Empathie", xp: 50, resources: [
        { type: 'book',     title: "L'intelligence émotionnelle — Daniel Goleman" },
        { type: 'practice', title: "Identifier les émotions dans chaque interaction du jour" },
      ]},
      { label: "Communication", xp: 50, resources: [
        { type: 'book',     title: "Crucial Conversations — Kerry Patterson" },
        { type: 'practice', title: "Préparer 3 points clés avant chaque réunion importante" },
      ]},
      { label: "Authenticité", xp: 50, resources: [
        { type: 'practice', title: "Journal réflexif hebdo : noter les moments où on a agi contre ses valeurs" },
      ]},
      { label: "Orientation client", xp: 50, resources: [
        { type: 'book',     title: "The Mom Test — Rob Fitzpatrick" },
        { type: 'practice', title: "Conduire 5 interviews utilisateurs" },
      ]},
      { label: "Diplomatie", xp: 50, resources: [
        { type: 'practice', title: "Reformuler les désaccords en besoins communs lors des conflits" },
      ]},
      { label: "Négociation", xp: 80, resources: [
        { type: 'book',     title: "Never Split the Difference — Chris Voss" },
        { type: 'practice', title: "Pratiquer le mirroring dans 3 conversations cette semaine" },
      ]},
      { label: "Leadership", xp: 80, resources: [
        { type: 'book',     title: "The Coaching Habit — Michael Bungay Stanier" },
        { type: 'practice', title: "Poser des questions plutôt que donner des solutions pendant 30 jours" },
      ]},
      { label: "Influence", xp: 80, resources: [
        { type: 'book',     title: "Influence — Robert Cialdini" },
        { type: 'practice', title: "Observer et noter les biais cognitifs dans ses propres décisions" },
      ]},
      { label: "Coaching", xp: 80, resources: [
        { type: 'book',     title: "Co-Active Coaching — Kimsey-House" },
        { type: 'course',   title: "Certification ICF niveau 1" },
      ]},
    ],
  },
  {
    title: "Gestion & Organisation", icon: "clock", color: "bg-slate-700",
    subSkills: [
      { label: "Organisation", xp: 20, resources: [
        { type: 'practice', title: "Vider sa tête chaque soir en 5 min dans un système de capture" },
      ]},
      { label: "Gestion du temps", xp: 50, resources: [
        { type: 'book',     title: "Deep Work — Cal Newport" },
        { type: 'practice', title: "Bloquer des créneaux de travail profond chaque matin" },
      ]},
      { label: "Priorisation", xp: 50, resources: [
        { type: 'article',  title: "Matrice Eisenhower — guide pratique" },
        { type: 'practice', title: "Limiter sa liste à 3 tâches prioritaires par jour" },
      ]},
      { label: "Planification", xp: 50, resources: [
        { type: 'book',     title: "Getting Things Done — David Allen" },
        { type: 'practice', title: "Faire une revue hebdomadaire systématique" },
      ]},
      { label: "Prise de décision", xp: 50, resources: [
        { type: 'book',     title: "Thinking, Fast and Slow — Daniel Kahneman" },
        { type: 'practice', title: "Tenir un journal de décisions pour analyser ses erreurs" },
      ]},
      { label: "Responsabilité", xp: 50, resources: [
        { type: 'practice', title: "Partager ses objectifs avec quelqu'un pour créer une obligation externe" },
      ]},
      { label: "Gestion de projet", xp: 80, resources: [
        { type: 'course',   title: "Formation Scrum / Agile (Scrum.org)" },
        { type: 'article',  title: "Guide officiel Scrum (scrumguides.org)" },
      ]},
      { label: "Suivi des objectifs", xp: 50, resources: [
        { type: 'article',  title: "Framework OKR — guide de John Doerr" },
        { type: 'practice', title: "Revue mensuelle de ses objectifs clés" },
      ]},
      { label: "Pensée stratégique", xp: 80, resources: [
        { type: 'book',     title: "Good Strategy, Bad Strategy — Richard Rumelt" },
        { type: 'practice', title: "Second-order thinking : aller jusqu'au 3ème niveau sur chaque décision" },
      ]},
      { label: "Vision globale", xp: 80, resources: [
        { type: 'book',     title: "The Art of the Long View — Peter Schwartz" },
        { type: 'practice', title: "Cartographier les dépendances d'un problème complexe chaque semaine" },
      ]},
    ],
  },
  {
    title: "Adaptabilité", icon: "brain", color: "bg-rose-600",
    subSkills: [
      { label: "Ouverture d'esprit", xp: 20, resources: [
        { type: 'practice', title: "Lire un livre hors de son domaine chaque trimestre" },
      ]},
      { label: "Patience", xp: 20, resources: [
        { type: 'course',   title: "App Petit Bambou — 10 min de méditation / jour pendant 30 jours" },
      ]},
      { label: "Polyvalence", xp: 50, resources: [
        { type: 'practice', title: "Prendre en charge une tâche hors périmètre chaque mois" },
      ]},
      { label: "Flexibilité", xp: 50, resources: [
        { type: 'practice', title: "Journal des plans modifiés : noter ce qui s'est bien passé malgré tout" },
      ]},
      { label: "Gestion du stress", xp: 50, resources: [
        { type: 'book',     title: "The Upside of Stress — Kelly McGonigal" },
        { type: 'practice', title: "Cohérence cardiaque 3-6-5 (3 fois/jour, 6 respirations/min, 5 min)" },
      ]},
      { label: "Autonomie", xp: 50, resources: [
        { type: 'practice', title: "Mener un projet personnel de A à Z sans aide, documenter les blocages" },
      ]},
      { label: "Initiative", xp: 50, resources: [
        { type: 'practice', title: "Proposer une amélioration non demandée chaque semaine" },
      ]},
      { label: "Résilience", xp: 80, resources: [
        { type: 'book',     title: "Option B — Sheryl Sandberg" },
        { type: 'practice', title: "Reframing : noter 3 apprentissages après chaque échec" },
      ]},
      { label: "Agilité émotionnelle", xp: 80, resources: [
        { type: 'book',     title: "Emotional Agility — Susan David" },
        { type: 'practice', title: "Observer ses pensées sans s'y identifier (defusion)" },
      ]},
      { label: "Adaptabilité", xp: 80, resources: [
        { type: 'practice', title: "Se soumettre volontairement à l'inconfort : nouveau rôle ou méthode" },
        { type: 'article',  title: "The Adaptability Quotient — MIT Sloan Management Review" },
      ]},
    ],
  },
  {
    title: "Ingéniosité", icon: "bulb", color: "bg-amber-500",
    subSkills: [
      { label: "Curiosité", xp: 20, resources: [
        { type: 'practice', title: "Poser au moins une question 'pourquoi' par jour" },
        { type: 'article',  title: "S'abonner à une newsletter hors de son domaine" },
      ]},
      { label: "Esprit de synthèse", xp: 50, resources: [
        { type: 'practice', title: "Résumer chaque livre/article en 3 points clés en moins de 5 min" },
      ]},
      { label: "Capacité de recherche", xp: 50, resources: [
        { type: 'article',  title: "Guide des opérateurs de recherche avancée Google" },
        { type: 'course',   title: "Google Scholar — recherche académique avancée" },
      ]},
      { label: "Pensée critique", xp: 50, resources: [
        { type: 'book',     title: "Asking the Right Questions — Browne & Keeley" },
        { type: 'practice', title: "Identifier les biais dans 3 articles d'opinion par semaine" },
      ]},
      { label: "Esprit d'analyse", xp: 50, resources: [
        { type: 'practice', title: "Découper chaque problème complexe en sous-problèmes indépendants" },
      ]},
      { label: "Créativité", xp: 50, resources: [
        { type: 'book',     title: "Steal Like an Artist — Austin Kleon" },
        { type: 'practice', title: "Carnet d'idées : noter 10 idées par jour sans filtre pendant 30 jours" },
      ]},
      { label: "Déduction logique", xp: 50, resources: [
        { type: 'course',   title: "chess.com — puzzles logiques quotidiens" },
        { type: 'book',     title: "The Art of Problem Solving — Sandor Lehoczky" },
      ]},
      { label: "Capacité d'apprentissage", xp: 80, resources: [
        { type: 'article',  title: "Méthode Feynman — expliqué par son auteur" },
        { type: 'practice', title: "Enseigner ce qu'on vient d'apprendre à quelqu'un sans jargon" },
      ]},
      { label: "Résolution de problèmes", xp: 80, resources: [
        { type: 'article',  title: "Les 5 Pourquoi — outil Toyota Production System" },
        { type: 'book',     title: "Are Your Lights On? — Gause & Weinberg" },
      ]},
      { label: "Innovation", xp: 80, resources: [
        { type: 'book',     title: "The Innovator's Dilemma — Clayton Christensen" },
        { type: 'practice', title: "Lancer un side-project ou participer à un hackathon en 48h" },
      ]},
    ],
  },
  {
    title: "Professionnalisme", icon: "briefcase", color: "bg-blue-600",
    subSkills: [
      { label: "Positivité", xp: 20, resources: [
        { type: 'practice', title: "Gratitude : noter 3 choses positives chaque soir" },
      ]},
      { label: "Humilité", xp: 20, resources: [
        { type: 'practice', title: "Laisser l'autre finir sa pensée complètement avant de répondre" },
      ]},
      { label: "Enthousiasme", xp: 20, resources: [
        { type: 'practice', title: "Tenir un journal des victoires — petites et grandes" },
      ]},
      { label: "Travail en équipe", xp: 50, resources: [
        { type: 'book',     title: "The Five Dysfunctions of a Team — Patrick Lencioni" },
        { type: 'practice', title: "Rétroaction positive publique après chaque projet d'équipe" },
      ]},
      { label: "Intégrité", xp: 50, resources: [
        { type: 'practice', title: "Se définir 3 valeurs non-négociables et tester chaque décision contre elles" },
      ]},
      { label: "Fiabilité", xp: 50, resources: [
        { type: 'practice', title: "Log des engagements : noter et cocher chaque engagement pris" },
      ]},
      { label: "Intelligence émotionnelle", xp: 80, resources: [
        { type: 'book',     title: "Emotional Intelligence 2.0 — Travis Bradberry" },
        { type: 'course',   title: "Évaluation EQ-i — identifier ses 3 triggers émotionnels" },
      ]},
      { label: "Confiance", xp: 50, resources: [
        { type: 'book',     title: "The Six Pillars of Self-Esteem — Nathaniel Branden" },
        { type: 'practice', title: "Tenir les petits engagements envers soi-même chaque jour" },
      ]},
      { label: "Discrétion", xp: 50, resources: [
        { type: 'practice', title: "Avant de partager : ai-je la permission ? Est-ce utile ? Est-ce le bon moment ?" },
      ]},
      { label: "Persévérance", xp: 80, resources: [
        { type: 'book',     title: "Grit — Angela Duckworth" },
        { type: 'practice', title: "Objectif à 12 semaines avec journal de progression hebdomadaire" },
      ]},
    ],
  },
  {
    title: "Fiabilité & Rigueur", icon: "shield", color: "bg-emerald-600",
    subSkills: [
      { label: "Ponctualité", xp: 20, resources: [
        { type: 'practice', title: "Règle des -5 min : toujours arriver 5 min avant. Anticiper les imprévus." },
      ]},
      { label: "Concentration", xp: 50, resources: [
        { type: 'practice', title: "Sessions Pomodoro 25/5 — désactiver toutes les notifications" },
        { type: 'book',     title: "Deep Work — Cal Newport" },
      ]},
      { label: "Attention aux détails", xp: 50, resources: [
        { type: 'practice', title: "Créer des checklists pour les tâches récurrentes et relire avant livraison" },
      ]},
      { label: "Respect des délais", xp: 50, resources: [
        { type: 'article',  title: "Loi de Hofstadter et estimation réaliste" },
        { type: 'practice', title: "Multiplier ses estimations par 1,5 et découper en jalons intermédiaires" },
      ]},
      { label: "Sens de la responsabilité", xp: 50, resources: [
        { type: 'book',     title: "Extreme Ownership — Jocko Willink" },
        { type: 'practice', title: "Considérer chaque problème d'équipe comme sa propre responsabilité" },
      ]},
      { label: "Engagement", xp: 50, resources: [
        { type: 'practice', title: "Définir une 'definition of done' claire avant chaque tâche" },
      ]},
      { label: "Proactivité", xp: 50, resources: [
        { type: 'practice', title: "Identifier une friction récurrente et implémenter une solution sans qu'on le demande" },
      ]},
      { label: "Rigueur", xp: 80, resources: [
        { type: 'practice', title: "Documenter ses processus. Pour chaque erreur répétée, créer une règle définitive." },
      ]},
      { label: "Autodiscipline", xp: 80, resources: [
        { type: 'book',     title: "Atomic Habits — James Clear" },
        { type: 'practice', title: "Construire un système d'habitudes plutôt que de compter sur la motivation" },
      ]},
      { label: "Gestion des priorités", xp: 80, resources: [
        { type: 'article',  title: "Loi de Pareto — identifier les 20% qui produisent 80% des résultats" },
        { type: 'practice', title: "Protéger les créneaux des tâches à fort impact dans son agenda" },
      ]},
    ],
  },
];