import { Dumbbell, Wind, Coffee } from 'lucide-react';

export const RULE_COLORS = ['text-blue-400', 'text-red-500', 'text-emerald-400', 'text-amber-400', 'text-purple-400'];
export const getRuleColor = (id) => RULE_COLORS[id % RULE_COLORS.length];

export const TYPE_CONFIG = {
  muscu:  { icon: Dumbbell, bg: 'bg-red-50',   text: 'text-red-800',  border: 'border-red-200',  label: 'Muscu'  },
  cardio: { icon: Wind,     bg: 'bg-blue-50',   text: 'text-blue-700',  border: 'border-blue-200',  label: 'Cardio' },
  rest:   { icon: Coffee,   bg: 'bg-amber-50',  text: 'text-amber-700', border: 'border-amber-200', label: 'Repos'  },
};

export const DEFAULT_STRATEGY = {
  objective: "Définissez ici votre objectif principal d'entraînement pour ce cycle.",
  rules: [
    { id: 1, title: "Règle 1 (ex: Force, 5-8 Reps)", desc: "Décrivez le principe biomécanique ou la plage de répétitions associée." },
    { id: 2, title: "Règle 2 (ex: Tempo contrôlé)",  desc: "Ex: 3 secondes en excentrique, 1 seconde en concentrique." },
    { id: 3, title: "Règle 3 (ex: Récupération)",    desc: "Ex: 2-3 minutes entre les séries lourdes, 90s sur les accessoires." },
  ]
};