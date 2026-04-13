/**
 * labDataExtra.js — Modèles mentaux supplémentaires
 *
 * Usage dans labData.js :
 *   import { EXTRA_FRAMEWORKS } from './labDataExtra';
 *   export const FRAMEWORKS = [...existingFrameworks, ...EXTRA_FRAMEWORKS];
 *
 * Les themeKeys référencés doivent exister dans votre objet THEMES.
 * Les icônes sont importées depuis lucide-react.
 */

import {
  Clock,         // Regret Minimization
  Search,        // 5 Pourquoi
  Layers,        // First Principles
  AlertTriangle, // Pré-Mortem
  Target,        // Cercle d'Influence
  Brain,         // Restructuration ABC
  Eye,           // Visualisation Négative
  TrendingUp,    // Analyse 80/20
} from 'lucide-react';

export const EXTRA_FRAMEWORKS = [

  // ─────────────────────────────────────────────────────────────────────────
  // 1. REGRET MINIMIZATION — Jeff Bezos
  // Usage : grande décision, saut dans l'inconnu, peur de regretter
  // ─────────────────────────────────────────────────────────────────────────
  {
    id:       'regret-minimization',
    title:    'Regret Minimization',
    author:   'Jeff Bezos',
    desc:     'Se projeter à 80 ans pour clarifier ses décisions audacieuses.',
    themeKey: 'indigo',
    Icon:     Clock,
    steps: [
      {
        label:       'La décision',
        question:    'Quelle décision difficile hésitez-vous à prendre ?',
        placeholder: 'Décrivez la situation clairement : qu\'est-ce que vous envisagez de faire ?',
      },
      {
        label:       'Le test des 80 ans',
        question:    'Imaginez-vous à 80 ans. Regretteriez-vous de ne pas avoir tenté ?',
        placeholder: 'Que vous diriez-vous à vous-même en regardant en arrière ?',
      },
      {
        label:       'Le vrai coût de l\'échec',
        question:    'Si vous tentez et que ça échoue, quel est le coût réel et concret ?',
        placeholder: 'L\'échec serait-il irréversible ? Rebondir serait-il possible ?',
      },
      {
        label:       'Le coût de l\'inaction',
        question:    'Si vous ne faites rien, que perdez-vous dans 5 ou 10 ans ?',
        placeholder: 'L\'inaction a aussi un prix — quel est-il exactement ?',
      },
      {
        label:       'La décision',
        question:    'En vous projetant à 80 ans, quelle est votre décision ?',
        placeholder: 'Ce que le vous de 80 ans vous conseillerait de faire...',
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 2. LES 5 POURQUOI — Taiichi Ohno / Toyota
  // Usage : problème récurrent, blocage, situation frustrante
  // ─────────────────────────────────────────────────────────────────────────
  {
    id:       'cinq-pourquoi',
    title:    'Les 5 Pourquoi',
    author:   'Taiichi Ohno · Toyota',
    desc:     'Creuser jusqu\'à la cause racine d\'un problème en se demandant "pourquoi" cinq fois.',
    themeKey: 'amber',
    Icon:     Search,
    steps: [
      {
        label:       'Le problème',
        question:    'Décrivez le problème en une phrase précise et factuelle.',
        placeholder: 'Évitez les jugements — que se passe-t-il concrètement ?',
      },
      {
        label:       'Pourquoi #1',
        question:    'Pourquoi ce problème existe-t-il ?',
        placeholder: 'Première cause apparente — ne vous arrêtez pas là',
      },
      {
        label:       'Pourquoi #2',
        question:    'Pourquoi cette cause existe-t-elle ?',
        placeholder: 'Creusez encore une couche sous la surface',
      },
      {
        label:       'Pourquoi #3',
        question:    'Et pourquoi cela ?',
        placeholder: 'Résistez à l\'envie de vous arrêter — le vrai problème est plus profond',
      },
      {
        label:       'Pourquoi #4',
        question:    'Encore pourquoi ?',
        placeholder: 'Vous approchez d\'une cause systémique',
      },
      {
        label:       'Cause racine',
        question:    'Quelle est la vraie cause profonde ? Si vous la réglez, le problème disparaît-il ?',
        placeholder: 'La cause sur laquelle agir pour que le problème ne revienne pas',
      },
      {
        label:       'L\'action',
        question:    'Quelle action concrète s\'attaque à cette cause racine ?',
        placeholder: 'Pas un palliatif — une vraie solution à la source',
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 3. FIRST PRINCIPLES — Aristote / Elon Musk
  // Usage : créativité bloquée, contraintes supposées, innovation
  // ─────────────────────────────────────────────────────────────────────────
  {
    id:       'first-principles',
    title:    'First Principles',
    author:   'Aristote · Elon Musk',
    desc:     'Déconstruire jusqu\'aux vérités fondamentales. Raisonner depuis zéro plutôt que par analogie.',
    themeKey: 'blue',
    Icon:     Layers,
    steps: [
      {
        label:       'La croyance à challenger',
        question:    'Quelle hypothèse ou contrainte tenez-vous pour vraie sans vraiment la questionner ?',
        placeholder: 'Quelle "règle du jeu" remettez-vous en question ? Ex : "on ne peut pas..."',
      },
      {
        label:       'Démontage',
        question:    'Quels sont les éléments constitutifs de cette croyance ?',
        placeholder: 'Décomposez-la en briques élémentaires — comme on décomposerait une voiture en matériaux',
      },
      {
        label:       'Le tri',
        question:    'Parmi ces éléments, lesquels sont vraiment vrais et prouvables ?',
        placeholder: 'Quelles briques survivent à un examen rigoureux ? Quelles hypothèses tombent ?',
      },
      {
        label:       'La reconstruction',
        question:    'En repartant uniquement de ces vérités, quelle solution nouvelle émerge ?',
        placeholder: 'Construisez depuis zéro — sans l\'héritage des habitudes et du "on a toujours fait comme ça"',
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 4. PRÉ-MORTEM — Gary Klein
  // Usage : projet important, décision risquée, équipe
  // ─────────────────────────────────────────────────────────────────────────
  {
    id:       'pre-mortem',
    title:    'Le Pré-Mortem',
    author:   'Gary Klein',
    desc:     'Imaginer l\'échec avant qu\'il arrive pour l\'anticiper et le prévenir.',
    themeKey: 'rose',
    Icon:     AlertTriangle,
    steps: [
      {
        label:       'Le projet',
        question:    'Décrivez le projet ou la décision en jeu.',
        placeholder: 'Enjeux, parties prenantes, objectifs attendus...',
      },
      {
        label:       'L\'échec imaginé',
        question:    'Nous sommes dans 12 mois et le projet a échoué. Que s\'est-il passé ?',
        placeholder: 'Soyez précis et pessimiste — c\'est le but de l\'exercice. Entrez dans les détails.',
      },
      {
        label:       'Les causes d\'échec',
        question:    'Quelles sont les principales raisons de cet échec ?',
        placeholder: 'Listez au moins 5 causes, des plus probables aux plus improbables',
      },
      {
        label:       'Les signaux d\'alerte',
        question:    'Quels signaux auraient pu vous alerter en amont si vous les aviez vus ?',
        placeholder: 'Comment les reconnaître tôt ? Qui aurait pu les voir en premier ?',
      },
      {
        label:       'Les actions préventives',
        question:    'Que mettez-vous en place dès maintenant pour éviter ces scénarios ?',
        placeholder: 'Actions concrètes, responsables, délais — pas des vœux pieux',
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 5. CERCLE D'INFLUENCE — Stephen Covey
  // Usage : stress, sentiment d'impuissance, situation hors de contrôle
  // ─────────────────────────────────────────────────────────────────────────
  {
    id:       'cercle-influence',
    title:    'Cercle d\'Influence',
    author:   'Stephen Covey',
    desc:     'Distinguer ce que vous contrôlez de ce qui vous préoccupe pour diriger votre énergie efficacement.',
    themeKey: 'emerald',
    Icon:     Target,
    steps: [
      {
        label:       'La situation',
        question:    'Quelle situation vous préoccupe ou vous stresse en ce moment ?',
        placeholder: 'Décrivez-la sans filtre — professionnelle, personnelle, relationnelle...',
      },
      {
        label:       'Ce qui vous inquiète',
        question:    'Quels sont tous les aspects de cette situation qui vous inquiètent ?',
        placeholder: 'Listez tout, même ce qui semble irrationnel ou hors de portée',
      },
      {
        label:       'Ce que vous contrôlez',
        question:    'Sur quoi avez-vous un impact direct et immédiat ?',
        placeholder: 'Soyez strict : contrôle direct seulement, pas simple influence ou espoir',
      },
      {
        label:       'Ce que vous ne contrôlez pas',
        question:    'Qu\'est-ce qui dépasse votre cercle de contrôle ?',
        placeholder: 'Reconnaître cela n\'est pas de la capitulation — c\'est de la lucidité',
      },
      {
        label:       'L\'action proactive',
        question:    'Quelle action concrète allez-vous prendre sur ce que vous contrôlez ?',
        placeholder: 'Une action précise, un délai, un premier pas aujourd\'hui',
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 6. RESTRUCTURATION ABC — Aaron Beck / Thérapie Cognitive
  // Usage : émotion forte, réaction automatique, confiance en soi
  // ─────────────────────────────────────────────────────────────────────────
  {
    id:       'restructuration-abc',
    title:    'Restructuration ABC',
    author:   'Aaron Beck · TCC',
    desc:     'Identifier et reprogrammer le lien entre événement déclencheur, croyance et émotion.',
    themeKey: 'purple',
    Icon:     Brain,
    steps: [
      {
        label:       'A — Antécédent',
        question:    'Quel événement déclencheur a eu lieu ?',
        placeholder: 'Factuel uniquement : que s\'est-il passé objectivement ? Pas votre interprétation.',
      },
      {
        label:       'B — Beliefs (croyance automatique)',
        question:    'Quelle pensée automatique est apparue immédiatement après ?',
        placeholder: 'Ce flash de pensée qui surgit avant même que vous réfléchissiez. "Je suis...", "Ils pensent que...", "Ça veut dire..."',
      },
      {
        label:       'C — Conséquences',
        question:    'Quelles émotions et comportements ont suivi cette pensée ?',
        placeholder: 'Comment votre corps, vos actions, vos paroles ont réagi ? Intensité de 0 à 10 ?',
      },
      {
        label:       'D — Dispute (questionnement)',
        question:    'Cette croyance est-elle vraiment fondée ? Quelles preuves contraires existent ?',
        placeholder: 'Que dirait un avocat de la défense ? Qu\'est-ce qu\'un ami bienveillant vous dirait ?',
      },
      {
        label:       'E — Effet nouveau',
        question:    'Quelle pensée plus juste et équilibrée pourrait remplacer la croyance initiale ?',
        placeholder: 'Réaliste, pas naïvement positif — juste plus accurate. "Je pourrais..." "Il est possible que..."',
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 7. VISUALISATION NÉGATIVE — Stoïcisme / Marc Aurèle
  // Usage : insatisfaction, ingratitude, manque de perspective
  // ─────────────────────────────────────────────────────────────────────────
  {
    id:       'visualisation-negative',
    title:    'Visualisation Négative',
    author:   'Marc Aurèle · Épictète',
    desc:     'Contempler la perte pour apprécier ce qu\'on a et se préparer sereinement aux revers.',
    themeKey: 'teal',
    Icon:     Eye,
    steps: [
      {
        label:       'Ce qu\'on tient pour acquis',
        question:    'Qu\'est-ce que vous tenez pour acquis dans votre vie en ce moment ?',
        placeholder: 'Relations, santé, travail, liberté, confort quotidien, personnes chères...',
      },
      {
        label:       'La perte imaginée',
        question:    'Imaginez que vous le perdiez demain. Comment serait votre journée ?',
        placeholder: 'Entrez dans les détails concrets. Pas de sentiment de culpabilité — c\'est un exercice.',
      },
      {
        label:       'Ce que vous ressentez',
        question:    'Quelles émotions surgissent en imaginant cette perte ?',
        placeholder: 'Pas de jugement. Laissez venir ce qui vient — manque, gratitude, peur, tristesse...',
      },
      {
        label:       'La valeur révélée',
        question:    'Quelle valeur ou priorité cette réflexion vous révèle-t-elle ?',
        placeholder: 'Ce qui compte vraiment n\'est pas toujours ce qu\'on croit avant l\'exercice',
      },
      {
        label:       'L\'action concrète',
        question:    'Qu\'allez-vous faire différemment aujourd\'hui avec cette prise de conscience ?',
        placeholder: 'Une action concrète, pas une résolution abstraite. Aujourd\'hui, pas "un jour".',
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 8. PRINCIPE DE PARETO 80/20 — Vilfredo Pareto
  // Usage : surcharge, productivité, priorisation, simplification
  // ─────────────────────────────────────────────────────────────────────────
  {
    id:       'pareto-80-20',
    title:    'Principe de Pareto',
    author:   'Vilfredo Pareto',
    desc:     'Identifier les 20% d\'actions qui produisent 80% des résultats.',
    themeKey: 'orange',
    Icon:     TrendingUp,
    steps: [
      {
        label:       'Le domaine',
        question:    'Dans quel domaine voulez-vous être plus efficace ou plus satisfait ?',
        placeholder: 'Travail, relations, santé, finances, apprentissage, création...',
      },
      {
        label:       'L\'inventaire',
        question:    'Listez vos principales activités dans ce domaine (visez 8 à 10 minimum).',
        placeholder: 'Tout ce que vous faites régulièrement — y compris ce qui semble anodin',
      },
      {
        label:       'Les 20% qui comptent',
        question:    'Lesquelles produisent 80% de vos résultats, de votre satisfaction ou de votre impact ?',
        placeholder: 'Soyez honnête — pas ce qui vous plaît le plus, ce qui produit vraiment',
      },
      {
        label:       'Les 80% parasites',
        question:    'Qu\'est-ce que vous faites beaucoup sans résultat proportionnel ?',
        placeholder: 'Ce que vous pourriez éliminer, déléguer ou réduire drastiquement sans vraiment perdre',
      },
      {
        label:       'La décision',
        question:    'Qu\'allez-vous éliminer, déléguer ou réduire dans les 30 prochains jours ?',
        placeholder: 'Concret, daté, irréversible si possible — sinon vous y reviendrez par habitude',
      },
    ],
  },

];