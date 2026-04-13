import {
  // Icônes existantes
  ShieldAlert, RotateCcw, Microscope,
  // Nouvelles icônes
  Clock, Layers, AlertTriangle, Target, Brain, Eye, TrendingUp,
} from 'lucide-react';

// ─── THÈMES ────────────────────────────────────────────────────────────────
// Chaque thème expose : bg, bgSoft, bgDot, bgBar, border, borderFocus,
//                       text, textDark, button, hoverBtn, shadow

export const THEMES = {

  // ── Thèmes existants (inchangés) ──────────────────────────────────────
  rose: {
    bg:          'bg-rose-50 dark:bg-rose-900/20',
    bgSoft:      'bg-rose-50/50 dark:bg-rose-900/10',
    bgDot:       'bg-rose-500 dark:bg-rose-400',
    bgBar:       'bg-rose-500 dark:bg-rose-500',
    border:      'border-rose-100 dark:border-rose-800/50',
    borderFocus: 'focus:border-rose-400 dark:focus:border-rose-500',
    text:        'text-rose-600 dark:text-rose-400',
    textDark:    'text-rose-900 dark:text-rose-300',
    button:      'bg-rose-600 hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-600',
    hoverBtn:    'hover:bg-rose-600 hover:text-white dark:hover:bg-rose-500',
    shadow:      'shadow-rose-200 dark:shadow-none',
  },
  indigo: {
    bg:          'bg-indigo-50 dark:bg-indigo-900/20',
    bgSoft:      'bg-indigo-50/50 dark:bg-indigo-900/10',
    bgDot:       'bg-indigo-500 dark:bg-indigo-400',
    bgBar:       'bg-indigo-500 dark:bg-indigo-500',
    border:      'border-indigo-100 dark:border-indigo-800/50',
    borderFocus: 'focus:border-indigo-400 dark:focus:border-indigo-500',
    text:        'text-indigo-600 dark:text-indigo-400',
    textDark:    'text-indigo-900 dark:text-indigo-300',
    button:      'bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600',
    hoverBtn:    'hover:bg-indigo-600 hover:text-white dark:hover:bg-indigo-500',
    shadow:      'shadow-indigo-200 dark:shadow-none',
  },
  amber: {
    bg:          'bg-amber-50 dark:bg-amber-900/20',
    bgSoft:      'bg-amber-50/50 dark:bg-amber-900/10',
    bgDot:       'bg-amber-500 dark:bg-amber-400',
    bgBar:       'bg-amber-500 dark:bg-amber-500',
    border:      'border-amber-100 dark:border-amber-800/50',
    borderFocus: 'focus:border-amber-400 dark:focus:border-amber-500',
    text:        'text-amber-600 dark:text-amber-400',
    textDark:    'text-amber-900 dark:text-amber-300',
    button:      'bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600',
    hoverBtn:    'hover:bg-amber-600 hover:text-white dark:hover:bg-amber-500',
    shadow:      'shadow-amber-200 dark:shadow-none',
  },

  // ── Nouveaux thèmes (requis par les nouveaux frameworks) ──────────────
  blue: {
    bg:          'bg-blue-50 dark:bg-blue-900/20',
    bgSoft:      'bg-blue-50/50 dark:bg-blue-900/10',
    bgDot:       'bg-blue-500 dark:bg-blue-400',
    bgBar:       'bg-blue-500 dark:bg-blue-500',
    border:      'border-blue-100 dark:border-blue-800/50',
    borderFocus: 'focus:border-blue-400 dark:focus:border-blue-500',
    text:        'text-blue-600 dark:text-blue-400',
    textDark:    'text-blue-900 dark:text-blue-300',
    button:      'bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600',
    hoverBtn:    'hover:bg-blue-600 hover:text-white dark:hover:bg-blue-500',
    shadow:      'shadow-blue-200 dark:shadow-none',
  },
  emerald: {
    bg:          'bg-emerald-50 dark:bg-emerald-900/20',
    bgSoft:      'bg-emerald-50/50 dark:bg-emerald-900/10',
    bgDot:       'bg-emerald-500 dark:bg-emerald-400',
    bgBar:       'bg-emerald-500 dark:bg-emerald-500',
    border:      'border-emerald-100 dark:border-emerald-800/50',
    borderFocus: 'focus:border-emerald-400 dark:focus:border-emerald-500',
    text:        'text-emerald-600 dark:text-emerald-400',
    textDark:    'text-emerald-900 dark:text-emerald-300',
    button:      'bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600',
    hoverBtn:    'hover:bg-emerald-600 hover:text-white dark:hover:bg-emerald-500',
    shadow:      'shadow-emerald-200 dark:shadow-none',
  },
  purple: {
    bg:          'bg-purple-50 dark:bg-purple-900/20',
    bgSoft:      'bg-purple-50/50 dark:bg-purple-900/10',
    bgDot:       'bg-purple-500 dark:bg-purple-400',
    bgBar:       'bg-purple-500 dark:bg-purple-500',
    border:      'border-purple-100 dark:border-purple-800/50',
    borderFocus: 'focus:border-purple-400 dark:focus:border-purple-500',
    text:        'text-purple-600 dark:text-purple-400',
    textDark:    'text-purple-900 dark:text-purple-300',
    button:      'bg-purple-600 hover:bg-purple-700 dark:bg-purple-500 dark:hover:bg-purple-600',
    hoverBtn:    'hover:bg-purple-600 hover:text-white dark:hover:bg-purple-500',
    shadow:      'shadow-purple-200 dark:shadow-none',
  },
  teal: {
    bg:          'bg-teal-50 dark:bg-teal-900/20',
    bgSoft:      'bg-teal-50/50 dark:bg-teal-900/10',
    bgDot:       'bg-teal-500 dark:bg-teal-400',
    bgBar:       'bg-teal-500 dark:bg-teal-500',
    border:      'border-teal-100 dark:border-teal-800/50',
    borderFocus: 'focus:border-teal-400 dark:focus:border-teal-500',
    text:        'text-teal-600 dark:text-teal-400',
    textDark:    'text-teal-900 dark:text-teal-300',
    button:      'bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-600',
    hoverBtn:    'hover:bg-teal-600 hover:text-white dark:hover:bg-teal-500',
    shadow:      'shadow-teal-200 dark:shadow-none',
  },
  orange: {
    bg:          'bg-orange-50 dark:bg-orange-900/20',
    bgSoft:      'bg-orange-50/50 dark:bg-orange-900/10',
    bgDot:       'bg-orange-500 dark:bg-orange-400',
    bgBar:       'bg-orange-500 dark:bg-orange-500',
    border:      'border-orange-100 dark:border-orange-800/50',
    borderFocus: 'focus:border-orange-400 dark:focus:border-orange-500',
    text:        'text-orange-600 dark:text-orange-400',
    textDark:    'text-orange-900 dark:text-orange-300',
    button:      'bg-orange-600 hover:bg-orange-700 dark:bg-orange-500 dark:hover:bg-orange-600',
    hoverBtn:    'hover:bg-orange-600 hover:text-white dark:hover:bg-orange-500',
    shadow:      'shadow-orange-200 dark:shadow-none',
  },

  // ── Thèmes supplémentaires — éliminent les doublons rose×2 et indigo×2 ──
  red: {
    bg:          'bg-red-50 dark:bg-red-900/20',
    bgSoft:      'bg-red-50/50 dark:bg-red-900/10',
    bgDot:       'bg-red-600 dark:bg-red-500',
    bgBar:       'bg-red-600 dark:bg-red-500',
    border:      'border-red-100 dark:border-red-800/50',
    borderFocus: 'focus:border-red-400 dark:focus:border-red-500',
    text:        'text-red-600 dark:text-red-400',
    textDark:    'text-red-900 dark:text-red-300',
    button:      'bg-red-600 hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-600',
    hoverBtn:    'hover:bg-red-600 hover:text-white dark:hover:bg-red-500',
    shadow:      'shadow-red-200 dark:shadow-none',
  },
  violet: {
    bg:          'bg-violet-50 dark:bg-violet-900/20',
    bgSoft:      'bg-violet-50/50 dark:bg-violet-900/10',
    bgDot:       'bg-violet-500 dark:bg-violet-400',
    bgBar:       'bg-violet-500 dark:bg-violet-500',
    border:      'border-violet-100 dark:border-violet-800/50',
    borderFocus: 'focus:border-violet-400 dark:focus:border-violet-500',
    text:        'text-violet-600 dark:text-violet-400',
    textDark:    'text-violet-900 dark:text-violet-300',
    button:      'bg-violet-600 hover:bg-violet-700 dark:bg-violet-500 dark:hover:bg-violet-600',
    hoverBtn:    'hover:bg-violet-600 hover:text-white dark:hover:bg-violet-500',
    shadow:      'shadow-violet-200 dark:shadow-none',
  },
};

// ─── FRAMEWORKS ────────────────────────────────────────────────────────────

export const FRAMEWORKS = [

  // ── Frameworks existants (inchangés) ──────────────────────────────────
  {
    id:       'fear-setting',
    title:    'Fear Setting',
    author:   'Tim Ferriss',
    Icon:     ShieldAlert,
    desc:     "Ne définissez pas vos objectifs, définissez vos peurs pour détruire la paralysie.",
    themeKey: 'rose',
    steps: [
      { label: 'Définir (Le Pire)',  question: "Quelle est la pire chose absolue qui puisse arriver si je passe à l'action ?",           placeholder: 'Scénario catastrophe...' },
      { label: 'Prévenir',           question: "Que puis-je faire dès maintenant pour empêcher ce scénario ou diminuer sa probabilité ?", placeholder: 'Actions préventives...' },
      { label: 'Réparer',            question: "Si le pire arrive, que pourrais-je faire pour réparer les dégâts ?",                     placeholder: 'Plan de secours...' },
      { label: "Coût de l'inaction", question: "Si je ne fais RIEN, où en serai-je dans 1 an (physiquement, financièrement, émotionnellement) ?", placeholder: 'Le prix à payer...' },
    ],
  },
  {
    id:       'inversion',
    title:    "L'Inversion",
    author:   'Charlie Munger',
    Icon:     RotateCcw,
    desc:     "Pour réussir, apprenez d'abord à échouer. Pensez le problème à l'envers.",
    themeKey: 'indigo',
    steps: [
      { label: "L'Objectif",      question: "Quel est le but ultime que je veux atteindre ?",                             placeholder: 'Mon objectif...' },
      { label: "L'Anti-Objectif", question: "Quelles actions garantiraient à 100% que j'ÉCHOUE lamentablement ?",         placeholder: 'Liste des erreurs fatales...' },
      { label: 'La Solution',     question: "Comment puis-je créer un système pour éviter ces actions 'fatales' ?",       placeholder: "Ma stratégie d'évitement..." },
    ],
  },
  {
    id:       '5whys',
    title:    'Les 5 Pourquoi',
    author:   'Sakichi Toyoda',
    Icon:     Microscope,
    desc:     "Trouvez la cause racine d'un problème en creusant 5 niveaux de profondeur.",
    themeKey: 'amber',
    steps: [
      { label: 'Le Problème',     question: 'Quel est le problème observable ?',    placeholder: 'La voiture ne démarre pas...' },
      { label: 'Pourquoi #1',     question: 'Pourquoi cela arrive-t-il ?',          placeholder: "Parce que la batterie est morte..." },
      { label: 'Pourquoi #2',     question: 'Mais pourquoi (réponse précédente) ?', placeholder: "L'alternateur ne fonctionne pas..." },
      { label: 'Pourquoi #3',     question: 'Mais pourquoi ?',                      placeholder: 'La courroie a cassé...' },
      { label: 'Pourquoi #4',     question: 'Mais pourquoi ?',                      placeholder: 'Elle était usée et jamais remplacée...' },
      { label: 'La Cause Racine', question: 'Pourquoi (Cause Ultime) ?',            placeholder: "Je n'ai pas respecté le calendrier d'entretien..." },
    ],
  },

  // ── Nouveaux frameworks ────────────────────────────────────────────────

  {
    id:       'regret-minimization',
    title:    'Regret Minimization',
    author:   'Jeff Bezos',
    Icon:     Clock,
    desc:     "Se projeter à 80 ans pour clarifier ses décisions audacieuses.",
    themeKey: 'violet',
    steps: [
      { label: 'La décision',            question: "Quelle décision difficile hésitez-vous à prendre ?",                                    placeholder: "Décrivez la situation clairement : qu'est-ce que vous envisagez de faire ?" },
      { label: 'Le test des 80 ans',     question: "Imaginez-vous à 80 ans. Regretteriez-vous de ne pas avoir tenté ?",                     placeholder: "Que vous diriez-vous à vous-même en regardant en arrière ?" },
      { label: "Le vrai coût de l'échec", question: "Si vous tentez et que ça échoue, quel est le coût réel et concret ?",                   placeholder: "L'échec serait-il irréversible ? Rebondir serait-il possible ?" },
      { label: "Le coût de l'inaction",  question: "Si vous ne faites rien, que perdez-vous dans 5 ou 10 ans ?",                            placeholder: "L'inaction a aussi un prix — quel est-il exactement ?" },
      { label: 'La décision',            question: "En vous projetant à 80 ans, quelle est votre décision ?",                               placeholder: "Ce que le vous de 80 ans vous conseillerait de faire..." },
    ],
  },

  {
    id:       'first-principles',
    title:    'First Principles',
    author:   'Aristote · Elon Musk',
    Icon:     Layers,
    desc:     "Déconstruire jusqu'aux vérités fondamentales. Raisonner depuis zéro plutôt que par analogie.",
    themeKey: 'blue',
    steps: [
      { label: 'La croyance à challenger', question: "Quelle hypothèse ou contrainte tenez-vous pour vraie sans vraiment la questionner ?", placeholder: "Quelle 'règle du jeu' remettez-vous en question ? Ex : 'on ne peut pas...'" },
      { label: 'Démontage',               question: "Quels sont les éléments constitutifs de cette croyance ?",                            placeholder: "Décomposez-la en briques élémentaires — comme on décomposerait une voiture en matériaux" },
      { label: 'Le tri',                  question: "Parmi ces éléments, lesquels sont vraiment vrais et prouvables ?",                    placeholder: "Quelles briques survivent à un examen rigoureux ? Quelles hypothèses tombent ?" },
      { label: 'La reconstruction',       question: "En repartant uniquement de ces vérités, quelle solution nouvelle émerge ?",           placeholder: "Construisez depuis zéro — sans l'héritage des habitudes et du 'on a toujours fait comme ça'" },
    ],
  },

  {
    id:       'pre-mortem',
    title:    'Le Pré-Mortem',
    author:   'Gary Klein',
    Icon:     AlertTriangle,
    desc:     "Imaginer l'échec avant qu'il arrive pour l'anticiper et le prévenir.",
    themeKey: 'red',
    steps: [
      { label: 'Le projet',               question: "Décrivez le projet ou la décision en jeu.",                                                placeholder: "Enjeux, parties prenantes, objectifs attendus..." },
      { label: "L'échec imaginé",         question: "Nous sommes dans 12 mois et le projet a échoué. Que s'est-il passé ?",                     placeholder: "Soyez précis et pessimiste — c'est le but de l'exercice. Entrez dans les détails." },
      { label: "Les causes d'échec",      question: "Quelles sont les principales raisons de cet échec ?",                                      placeholder: "Listez au moins 5 causes, des plus probables aux plus improbables" },
      { label: "Les signaux d'alerte",    question: "Quels signaux auraient pu vous alerter en amont si vous les aviez vus ?",                   placeholder: "Comment les reconnaître tôt ? Qui aurait pu les voir en premier ?" },
      { label: 'Les actions préventives', question: "Que mettez-vous en place dès maintenant pour éviter ces scénarios ?",                      placeholder: "Actions concrètes, responsables, délais — pas des vœux pieux" },
    ],
  },

  {
    id:       'cercle-influence',
    title:    "Cercle d'Influence",
    author:   'Stephen Covey',
    Icon:     Target,
    desc:     "Distinguer ce que vous contrôlez de ce qui vous préoccupe pour diriger votre énergie efficacement.",
    themeKey: 'emerald',
    steps: [
      { label: 'La situation',         question: "Quelle situation vous préoccupe ou vous stresse en ce moment ?",              placeholder: "Décrivez-la sans filtre — professionnelle, personnelle, relationnelle..." },
      { label: 'Ce qui vous inquiète', question: "Quels sont tous les aspects de cette situation qui vous inquiètent ?",        placeholder: "Listez tout, même ce qui semble irrationnel ou hors de portée" },
      { label: 'Ce que vous contrôlez', question: "Sur quoi avez-vous un impact direct et immédiat ?",                         placeholder: "Soyez strict : contrôle direct seulement, pas simple influence ou espoir" },
      { label: 'Ce hors de contrôle',  question: "Qu'est-ce qui dépasse votre cercle de contrôle ?",                          placeholder: "Reconnaître cela n'est pas de la capitulation — c'est de la lucidité" },
      { label: "L'action proactive",   question: "Quelle action concrète allez-vous prendre sur ce que vous contrôlez ?",      placeholder: "Une action précise, un délai, un premier pas aujourd'hui" },
    ],
  },

  {
    id:       'restructuration-abc',
    title:    'Restructuration ABC',
    author:   'Aaron Beck · TCC',
    Icon:     Brain,
    desc:     "Identifier et reprogrammer le lien entre événement déclencheur, croyance et émotion.",
    themeKey: 'purple',
    steps: [
      { label: 'A — Antécédent',           question: "Quel événement déclencheur a eu lieu ?",                                           placeholder: "Factuel uniquement : que s'est-il passé objectivement ? Pas votre interprétation." },
      { label: 'B — Croyance automatique', question: "Quelle pensée automatique est apparue immédiatement après ?",                      placeholder: "Ce flash de pensée qui surgit avant même que vous réfléchissiez. 'Je suis...', 'Ça veut dire...'" },
      { label: 'C — Conséquences',         question: "Quelles émotions et comportements ont suivi cette pensée ?",                       placeholder: "Comment votre corps, vos actions, vos paroles ont réagi ? Intensité de 0 à 10 ?" },
      { label: 'D — Dispute',              question: "Cette croyance est-elle vraiment fondée ? Quelles preuves contraires existent ?",   placeholder: "Que dirait un avocat de la défense ? Qu'est-ce qu'un ami bienveillant vous dirait ?" },
      { label: 'E — Effet nouveau',        question: "Quelle pensée plus juste et équilibrée peut remplacer la croyance initiale ?",     placeholder: "Réaliste, pas naïvement positif — juste plus accurate. 'Il est possible que...'" },
    ],
  },

  {
    id:       'visualisation-negative',
    title:    'Visualisation Négative',
    author:   'Marc Aurèle · Épictète',
    Icon:     Eye,
    desc:     "Contempler la perte pour apprécier ce qu'on a et se préparer sereinement aux revers.",
    themeKey: 'teal',
    steps: [
      { label: "Ce qu'on tient pour acquis", question: "Qu'est-ce que vous tenez pour acquis dans votre vie en ce moment ?",   placeholder: "Relations, santé, travail, liberté, confort quotidien, personnes chères..." },
      { label: 'La perte imaginée',           question: "Imaginez que vous le perdiez demain. Comment serait votre journée ?",  placeholder: "Entrez dans les détails concrets. Pas de sentiment de culpabilité — c'est un exercice." },
      { label: 'Ce que vous ressentez',       question: "Quelles émotions surgissent en imaginant cette perte ?",               placeholder: "Pas de jugement. Laissez venir ce qui vient — manque, gratitude, peur, tristesse..." },
      { label: 'La valeur révélée',           question: "Quelle valeur ou priorité cette réflexion vous révèle-t-elle ?",       placeholder: "Ce qui compte vraiment n'est pas toujours ce qu'on croit avant l'exercice" },
      { label: "L'action concrète",           question: "Qu'allez-vous faire différemment aujourd'hui avec cette prise de conscience ?", placeholder: "Une action concrète, pas une résolution abstraite. Aujourd'hui, pas 'un jour'." },
    ],
  },

  {
    id:       'pareto-80-20',
    title:    'Principe de Pareto',
    author:   'Vilfredo Pareto',
    Icon:     TrendingUp,
    desc:     "Identifier les 20% d'actions qui produisent 80% des résultats.",
    themeKey: 'orange',
    steps: [
      { label: 'Le domaine',           question: "Dans quel domaine voulez-vous être plus efficace ou plus satisfait ?",          placeholder: "Travail, relations, santé, finances, apprentissage, création..." },
      { label: "L'inventaire",         question: "Listez vos principales activités dans ce domaine (visez 8 à 10 minimum).",     placeholder: "Tout ce que vous faites régulièrement — y compris ce qui semble anodin" },
      { label: 'Les 20% qui comptent', question: "Lesquelles produisent 80% de vos résultats, satisfaction ou impact ?",         placeholder: "Soyez honnête — pas ce qui vous plaît le plus, ce qui produit vraiment" },
      { label: 'Les 80% parasites',    question: "Qu'est-ce que vous faites beaucoup sans résultat proportionnel ?",             placeholder: "Ce que vous pourriez éliminer, déléguer ou réduire drastiquement sans vraiment perdre" },
      { label: 'La décision',          question: "Qu'allez-vous éliminer, déléguer ou réduire dans les 30 prochains jours ?",   placeholder: "Concret, daté, irréversible si possible — sinon vous y reviendrez par habitude" },
    ],
  },

];