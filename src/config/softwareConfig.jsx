import React from 'react';
import {
  Database, Calendar, Mail, MessageSquare, PieChart,
  Music, Shield, Folder, Box, Briefcase, Zap,
  Layout, Smartphone, Camera, Wallet, Heart,
  Gamepad2, Plane, ShoppingCart,
} from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// PALETTE COULEURS
// ─────────────────────────────────────────────────────────────────────────────
export const colorPalette = [
  { id: 'slate',   class: 'bg-slate-100 text-slate-600',     border: 'border-slate-300' },
  { id: 'blue',    class: 'bg-blue-100 text-blue-600',       border: 'border-blue-400'  },
  { id: 'emerald', class: 'bg-emerald-100 text-emerald-600', border: 'border-emerald-400' },
  { id: 'orange',  class: 'bg-orange-100 text-orange-600',   border: 'border-orange-400' },
  { id: 'sky',     class: 'bg-sky-100 text-sky-600',         border: 'border-sky-400'   },
  { id: 'purple',  class: 'bg-purple-100 text-purple-600',   border: 'border-purple-400' },
  { id: 'rose',    class: 'bg-rose-100 text-rose-600',       border: 'border-rose-400'  },
  { id: 'dark',    class: 'bg-slate-800 text-emerald-400',   border: 'border-slate-900' },
];

// ─────────────────────────────────────────────────────────────────────────────
// ICON MAP
// Bug #2 : on stocke les COMPOSANTS (pas les éléments JSX instanciés)
// → permet de passer size/className dynamiquement depuis AppCard
// Bug #1 : clé 'Gamepad2' alignée sur le nom Lucide réel
// ─────────────────────────────────────────────────────────────────────────────
export const iconComponents = {
  Database,
  Calendar,
  Mail,
  MessageSquare,
  PieChart,
  Music,
  Shield,
  Folder,
  Box,
  Briefcase,
  Zap,
  Layout,
  Smartphone,
  Camera,
  Wallet,
  Heart,
  Gamepad2,   // Bug #1 : était 'Gamepad' → lookup 'Gamepad2' retournait undefined
  Plane,
  ShoppingCart,
};

// Helper pour récupérer un composant par nom — retourne Box en fallback
export const getIconComponent = (name) => iconComponents[name] ?? Box;

// Rétrocompatibilité : iconMap avec éléments JSX pour les composants
// qui utilisent encore l'ancienne API {iconMap[app.icon]}
// À supprimer quand tous les appelants utilisent getIconComponent
export const iconMap = Object.fromEntries(
  Object.entries(iconComponents).map(([key, Icon]) => [key, <Icon key={key} size={24} />])
);

// ─────────────────────────────────────────────────────────────────────────────
// CATÉGORIES
// Amélioration : séparation emoji / label → comparaison propre, affichage flexible
// Bug #3 : première entrée = valeur par défaut de EMPTY_APP dans Software.jsx
// ─────────────────────────────────────────────────────────────────────────────
export const CATEGORIES = [
  { emoji: '⚡', label: 'Productivité'       },
  { emoji: '💼', label: 'Entreprise'         },
  { emoji: '🛠️', label: 'Utilitaires'       },
  { emoji: '👨‍💻', label: 'Développement'   },
  { emoji: '🎨', label: 'Graphisme & Design' },
  { emoji: '📸', label: 'Photo & Vidéo'      },
  { emoji: '💰', label: 'Finance'            },
  { emoji: '💬', label: 'Réseaux sociaux'    },
  { emoji: '🎵', label: 'Musique'            },
  { emoji: '🍿', label: 'Divertissement'     },
  { emoji: '🏃‍♂️', label: 'Santé & Forme'  },
  { emoji: '🛋️', label: 'Style de vie'      },
  { emoji: '🎓', label: 'Éducation'          },
  { emoji: '📚', label: 'Référence'          },
  { emoji: '📰', label: 'Actualités'         },
  { emoji: '✈️', label: 'Voyage'            },
  { emoji: '🗺️', label: 'Navigation'        },
  { emoji: '🛒', label: 'Achats'             },
  { emoji: '⚽', label: 'Sports'             },
  { emoji: '☀️', label: 'Météo'             },
  { emoji: '⚕️', label: 'Médical'           },
  { emoji: '🎮', label: 'Jeux'               },
];

// Valeur par défaut pour EMPTY_APP — première catégorie de la liste
// Bug #3 : 'Cœur de système' n'existait pas dans categoriesList
export const DEFAULT_CATEGORY = CATEGORIES[0].label; // 'Productivité'

// Helper affichage : "⚡ Productivité"
export const getCategoryDisplay = (label) => {
  const cat = CATEGORIES.find(c => c.label === label);
  return cat ? `${cat.emoji} ${cat.label}` : label;
};

// Rétrocompatibilité : tableau de strings pour les composants
// qui itèrent encore sur categoriesList
// Bug #3 : les valeurs sont maintenant de purs labels sans emoji
// → comparaison app.category === activeCategory fonctionne sans emoji parasite
export const categoriesList = CATEGORIES.map(c => c.label);