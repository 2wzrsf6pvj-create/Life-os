/**
 * src/data/foodList.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Liste exhaustive d'aliments pour l'autocomplétion du ShoppingPlanner.
 * Chaque article a : name, icon (emoji), category, unit (unité par défaut)
 *
 * Catégories :
 *   Fruits · Légumes · Viandes · Poissons · Produits laitiers · Épicerie
 *   Boulangerie · Boissons · Surgelés · Hygiène · Entretien · Bébé · Divers
 */

export const FOOD_CATEGORIES = [
  { id: 'Fruits',            color: 'text-yellow-500',  bg: 'bg-yellow-50  dark:bg-yellow-900/20'  },
  { id: 'Légumes',           color: 'text-green-600',   bg: 'bg-green-50   dark:bg-green-900/20'   },
  { id: 'Viandes',           color: 'text-red-500',     bg: 'bg-red-50     dark:bg-red-900/20'     },
  { id: 'Poissons',          color: 'text-blue-500',    bg: 'bg-blue-50    dark:bg-blue-900/20'    },
  { id: 'Produits laitiers', color: 'text-sky-500',     bg: 'bg-sky-50     dark:bg-sky-900/20'     },
  { id: 'Épicerie',          color: 'text-amber-500',   bg: 'bg-amber-50   dark:bg-amber-900/20'   },
  { id: 'Boulangerie',       color: 'text-orange-500',  bg: 'bg-orange-50  dark:bg-orange-900/20'  },
  { id: 'Boissons',          color: 'text-teal-500',    bg: 'bg-teal-50    dark:bg-teal-900/20'    },
  { id: 'Surgelés',          color: 'text-indigo-500',  bg: 'bg-indigo-50  dark:bg-indigo-900/20'  },
  { id: 'Hygiène',           color: 'text-pink-500',    bg: 'bg-pink-50    dark:bg-pink-900/20'    },
  { id: 'Entretien',         color: 'text-slate-500',   bg: 'bg-slate-50   dark:bg-slate-800'      },
  { id: 'Bébé',              color: 'text-orange-400',  bg: 'bg-orange-50  dark:bg-orange-900/20'  },
  { id: 'Divers',            color: 'text-slate-400',   bg: 'bg-slate-50   dark:bg-slate-800'      },
];

export const FOOD_LIST = [

  // ── FRUITS ──────────────────────────────────────────────────────────────────
  { name: 'Pommes',          icon: '🍎', category: 'Fruits',            unit: 'kg'  },
  { name: 'Poires',          icon: '🍐', category: 'Fruits',            unit: 'kg'  },
  { name: 'Bananes',         icon: '🍌', category: 'Fruits',            unit: 'kg'  },
  { name: 'Oranges',         icon: '🍊', category: 'Fruits',            unit: 'kg'  },
  { name: 'Citrons',         icon: '🍋', category: 'Fruits',            unit: 'pcs' },
  { name: 'Citrons verts',   icon: '🍋', category: 'Fruits',            unit: 'pcs' },
  { name: 'Fraises',         icon: '🍓', category: 'Fruits',            unit: 'barq'},
  { name: 'Framboises',      icon: '🫐', category: 'Fruits',            unit: 'barq'},
  { name: 'Myrtilles',       icon: '🫐', category: 'Fruits',            unit: 'barq'},
  { name: 'Raisins',         icon: '🍇', category: 'Fruits',            unit: 'kg'  },
  { name: 'Mangue',          icon: '🥭', category: 'Fruits',            unit: 'pcs' },
  { name: 'Ananas',          icon: '🍍', category: 'Fruits',            unit: 'pcs' },
  { name: 'Pastèque',        icon: '🍉', category: 'Fruits',            unit: 'pcs' },
  { name: 'Melon',           icon: '🍈', category: 'Fruits',            unit: 'pcs' },
  { name: 'Kiwis',           icon: '🥝', category: 'Fruits',            unit: 'pcs' },
  { name: 'Pêches',          icon: '🍑', category: 'Fruits',            unit: 'kg'  },
  { name: 'Nectarines',      icon: '🍑', category: 'Fruits',            unit: 'kg'  },
  { name: 'Cerises',         icon: '🍒', category: 'Fruits',            unit: 'kg'  },
  { name: 'Prunes',          icon: '🍑', category: 'Fruits',            unit: 'kg'  },
  { name: 'Abricots',        icon: '🍑', category: 'Fruits',            unit: 'kg'  },
  { name: 'Figues',          icon: '🍈', category: 'Fruits',            unit: 'pcs' },
  { name: 'Avocat',          icon: '🥑', category: 'Fruits',            unit: 'pcs' },
  { name: 'Noix de coco',    icon: '🥥', category: 'Fruits',            unit: 'pcs' },
  { name: 'Grenade',         icon: '🍎', category: 'Fruits',            unit: 'pcs' },
  { name: 'Litchi',          icon: '🍈', category: 'Fruits',            unit: 'kg'  },

  // ── LÉGUMES ─────────────────────────────────────────────────────────────────
  { name: 'Tomates',         icon: '🍅', category: 'Légumes',           unit: 'kg'  },
  { name: 'Tomates cerises', icon: '🍅', category: 'Légumes',           unit: 'barq'},
  { name: 'Salade verte',    icon: '🥬', category: 'Légumes',           unit: 'pcs' },
  { name: 'Épinards',        icon: '🥬', category: 'Légumes',           unit: 'sac' },
  { name: 'Roquette',        icon: '🥬', category: 'Légumes',           unit: 'sac' },
  { name: 'Carottes',        icon: '🥕', category: 'Légumes',           unit: 'kg'  },
  { name: 'Pommes de terre', icon: '🥔', category: 'Légumes',           unit: 'kg'  },
  { name: 'Oignons',         icon: '🧅', category: 'Légumes',           unit: 'kg'  },
  { name: 'Ail',             icon: '🧄', category: 'Légumes',           unit: 'tête'},
  { name: 'Poireaux',        icon: '🧅', category: 'Légumes',           unit: 'botte'},
  { name: 'Courgettes',      icon: '🥒', category: 'Légumes',           unit: 'pcs' },
  { name: 'Aubergines',      icon: '🍆', category: 'Légumes',           unit: 'pcs' },
  { name: 'Poivrons',        icon: '🫑', category: 'Légumes',           unit: 'pcs' },
  { name: 'Brocoli',         icon: '🥦', category: 'Légumes',           unit: 'pcs' },
  { name: 'Chou-fleur',      icon: '🥦', category: 'Légumes',           unit: 'pcs' },
  { name: 'Chou blanc',      icon: '🥬', category: 'Légumes',           unit: 'pcs' },
  { name: 'Chou rouge',      icon: '🥬', category: 'Légumes',           unit: 'pcs' },
  { name: 'Haricots verts',  icon: '🫘', category: 'Légumes',           unit: 'kg'  },
  { name: 'Petits pois',     icon: '🫛', category: 'Légumes',           unit: 'kg'  },
  { name: 'Champignons',     icon: '🍄', category: 'Légumes',           unit: 'barq'},
  { name: 'Concombre',       icon: '🥒', category: 'Légumes',           unit: 'pcs' },
  { name: 'Céleri',          icon: '🥬', category: 'Légumes',           unit: 'pcs' },
  { name: 'Radis',           icon: '🌱', category: 'Légumes',           unit: 'botte'},
  { name: 'Betteraves',      icon: '🟣', category: 'Légumes',           unit: 'kg'  },
  { name: 'Maïs',            icon: '🌽', category: 'Légumes',           unit: 'pcs' },
  { name: 'Asperges',        icon: '🌿', category: 'Légumes',           unit: 'botte'},
  { name: 'Artichauts',      icon: '🌿', category: 'Légumes',           unit: 'pcs' },
  { name: 'Fenouil',         icon: '🌿', category: 'Légumes',           unit: 'pcs' },
  { name: 'Navet',           icon: '🥔', category: 'Légumes',           unit: 'kg'  },
  { name: 'Patate douce',    icon: '🍠', category: 'Légumes',           unit: 'kg'  },
  { name: 'Gingembre',       icon: '🫚', category: 'Légumes',           unit: 'pcs' },
  { name: 'Piment',          icon: '🌶️', category: 'Légumes',           unit: 'pcs' },

  // ── VIANDES ─────────────────────────────────────────────────────────────────
  { name: 'Poulet entier',   icon: '🍗', category: 'Viandes',           unit: 'pcs' },
  { name: 'Filets de poulet',icon: '🍗', category: 'Viandes',           unit: 'kg'  },
  { name: 'Cuisses de poulet',icon:'🍗', category: 'Viandes',           unit: 'kg'  },
  { name: 'Steak haché',     icon: '🥩', category: 'Viandes',           unit: 'kg'  },
  { name: 'Bœuf à braiser',  icon: '🥩', category: 'Viandes',           unit: 'kg'  },
  { name: 'Côtes de bœuf',   icon: '🥩', category: 'Viandes',           unit: 'kg'  },
  { name: 'Côtelettes porc', icon: '🥩', category: 'Viandes',           unit: 'kg'  },
  { name: 'Rôti de porc',    icon: '🥩', category: 'Viandes',           unit: 'kg'  },
  { name: 'Lardons',         icon: '🥓', category: 'Viandes',           unit: 'pkt' },
  { name: 'Jambon blanc',    icon: '🍖', category: 'Viandes',           unit: 'trch'},
  { name: 'Jambon cru',      icon: '🍖', category: 'Viandes',           unit: 'trch'},
  { name: 'Saucisses',       icon: '🌭', category: 'Viandes',           unit: 'pkt' },
  { name: 'Merguez',         icon: '🌭', category: 'Viandes',           unit: 'kg'  },
  { name: 'Chipolatas',      icon: '🌭', category: 'Viandes',           unit: 'pkt' },
  { name: 'Agneau',          icon: '🥩', category: 'Viandes',           unit: 'kg'  },
  { name: 'Veau',            icon: '🥩', category: 'Viandes',           unit: 'kg'  },
  { name: 'Dinde',           icon: '🍗', category: 'Viandes',           unit: 'kg'  },
  { name: 'Canard',          icon: '🍗', category: 'Viandes',           unit: 'pcs' },

  // ── POISSONS & FRUITS DE MER ─────────────────────────────────────────────────
  { name: 'Saumon',          icon: '🐟', category: 'Poissons',          unit: 'kg'  },
  { name: 'Cabillaud',       icon: '🐟', category: 'Poissons',          unit: 'kg'  },
  { name: 'Thon en boîte',   icon: '🐟', category: 'Poissons',          unit: 'boîte'},
  { name: 'Sardines en boîte',icon:'🐟', category: 'Poissons',          unit: 'boîte'},
  { name: 'Maquereau',       icon: '🐟', category: 'Poissons',          unit: 'kg'  },
  { name: 'Lieu',            icon: '🐟', category: 'Poissons',          unit: 'kg'  },
  { name: 'Sole',            icon: '🐟', category: 'Poissons',          unit: 'pcs' },
  { name: 'Dorade',          icon: '🐟', category: 'Poissons',          unit: 'pcs' },
  { name: 'Bar',             icon: '🐟', category: 'Poissons',          unit: 'pcs' },
  { name: 'Truite',          icon: '🐟', category: 'Poissons',          unit: 'pcs' },
  { name: 'Crevettes',       icon: '🦐', category: 'Poissons',          unit: 'kg'  },
  { name: 'Moules',          icon: '🦪', category: 'Poissons',          unit: 'kg'  },
  { name: 'Calamars',        icon: '🦑', category: 'Poissons',          unit: 'kg'  },
  { name: 'Seiches',         icon: '🦑', category: 'Poissons',          unit: 'kg'  },
  { name: 'Homard',          icon: '🦞', category: 'Poissons',          unit: 'pcs' },
  { name: 'Crabe',           icon: '🦀', category: 'Poissons',          unit: 'pcs' },
  { name: 'Huîtres',         icon: '🦪', category: 'Poissons',          unit: 'dz'  },

  // ── PRODUITS LAITIERS ────────────────────────────────────────────────────────
  { name: 'Lait entier',     icon: '🥛', category: 'Produits laitiers', unit: 'L'   },
  { name: 'Lait demi-écrémé',icon: '🥛', category: 'Produits laitiers', unit: 'L'   },
  { name: 'Lait végétal',    icon: '🥛', category: 'Produits laitiers', unit: 'L'   },
  { name: 'Beurre',          icon: '🧈', category: 'Produits laitiers', unit: 'pkt' },
  { name: 'Crème fraîche',   icon: '🥛', category: 'Produits laitiers', unit: 'pot' },
  { name: 'Crème liquide',   icon: '🥛', category: 'Produits laitiers', unit: 'brik'},
  { name: 'Yaourts nature',  icon: '🥛', category: 'Produits laitiers', unit: 'pkt' },
  { name: 'Yaourts aromatisés',icon:'🥛',category: 'Produits laitiers', unit: 'pkt' },
  { name: 'Fromage blanc',   icon: '🧀', category: 'Produits laitiers', unit: 'pot' },
  { name: 'Emmental râpé',   icon: '🧀', category: 'Produits laitiers', unit: 'pkt' },
  { name: 'Camembert',       icon: '🧀', category: 'Produits laitiers', unit: 'pcs' },
  { name: 'Brie',            icon: '🧀', category: 'Produits laitiers', unit: 'pcs' },
  { name: 'Comté',           icon: '🧀', category: 'Produits laitiers', unit: 'trch'},
  { name: 'Parmesan',        icon: '🧀', category: 'Produits laitiers', unit: 'pkt' },
  { name: 'Mozzarella',      icon: '🧀', category: 'Produits laitiers', unit: 'pcs' },
  { name: 'Feta',            icon: '🧀', category: 'Produits laitiers', unit: 'pkt' },
  { name: 'Chèvre frais',    icon: '🧀', category: 'Produits laitiers', unit: 'pcs' },
  { name: 'Roquefort',       icon: '🧀', category: 'Produits laitiers', unit: 'trch'},
  { name: 'Œufs',            icon: '🥚', category: 'Produits laitiers', unit: 'dz'  },
  { name: 'Mascarpone',      icon: '🧀', category: 'Produits laitiers', unit: 'pot' },

  // ── ÉPICERIE ─────────────────────────────────────────────────────────────────
  { name: 'Pâtes',           icon: '🍝', category: 'Épicerie',          unit: 'pkt' },
  { name: 'Riz',             icon: '🍚', category: 'Épicerie',          unit: 'kg'  },
  { name: 'Semoule',         icon: '🍚', category: 'Épicerie',          unit: 'pkt' },
  { name: 'Quinoa',          icon: '🌾', category: 'Épicerie',          unit: 'pkt' },
  { name: 'Lentilles',       icon: '🫘', category: 'Épicerie',          unit: 'pkt' },
  { name: 'Pois chiches',    icon: '🫘', category: 'Épicerie',          unit: 'boîte'},
  { name: 'Haricots rouges', icon: '🫘', category: 'Épicerie',          unit: 'boîte'},
  { name: 'Farine',          icon: '🌾', category: 'Épicerie',          unit: 'kg'  },
  { name: 'Sucre',           icon: '🍬', category: 'Épicerie',          unit: 'kg'  },
  { name: 'Sel',             icon: '🧂', category: 'Épicerie',          unit: 'pkt' },
  { name: 'Poivre',          icon: '🧂', category: 'Épicerie',          unit: 'pkt' },
  { name: 'Huile olive',     icon: '🫙', category: 'Épicerie',          unit: 'bot' },
  { name: 'Huile tournesol', icon: '🫙', category: 'Épicerie',          unit: 'bot' },
  { name: 'Vinaigre',        icon: '🫙', category: 'Épicerie',          unit: 'bot' },
  { name: 'Moutarde',        icon: '🫙', category: 'Épicerie',          unit: 'pot' },
  { name: 'Ketchup',         icon: '🍅', category: 'Épicerie',          unit: 'bot' },
  { name: 'Mayonnaise',      icon: '🫙', category: 'Épicerie',          unit: 'pot' },
  { name: 'Sauce soja',      icon: '🫙', category: 'Épicerie',          unit: 'bot' },
  { name: 'Sauce tomate',    icon: '🍅', category: 'Épicerie',          unit: 'boîte'},
  { name: 'Concentré tomate',icon: '🍅', category: 'Épicerie',          unit: 'pot' },
  { name: 'Bouillon cube',   icon: '🟡', category: 'Épicerie',          unit: 'pkt' },
  { name: 'Chocolat noir',   icon: '🍫', category: 'Épicerie',          unit: 'pkt' },
  { name: 'Chocolat au lait',icon: '🍫', category: 'Épicerie',          unit: 'pkt' },
  { name: 'Pépites chocolat',icon: '🍫', category: 'Épicerie',          unit: 'pkt' },
  { name: 'Confiture',       icon: '🫙', category: 'Épicerie',          unit: 'pot' },
  { name: 'Nutella',         icon: '🫙', category: 'Épicerie',          unit: 'pot' },
  { name: 'Miel',            icon: '🍯', category: 'Épicerie',          unit: 'pot' },
  { name: 'Café',            icon: '☕', category: 'Épicerie',          unit: 'pkt' },
  { name: 'Thé',             icon: '🍵', category: 'Épicerie',          unit: 'boîte'},
  { name: 'Céréales',        icon: '🌾', category: 'Épicerie',          unit: 'pkt' },
  { name: 'Flocons avoine',  icon: '🌾', category: 'Épicerie',          unit: 'pkt' },
  { name: 'Chips',           icon: '🥔', category: 'Épicerie',          unit: 'pkt' },
  { name: 'Biscottes',       icon: '🍞', category: 'Épicerie',          unit: 'pkt' },
  { name: 'Crackers',        icon: '🍞', category: 'Épicerie',          unit: 'pkt' },
  { name: 'Soupe en boîte',  icon: '🥣', category: 'Épicerie',          unit: 'boîte'},
  { name: 'Levure',          icon: '🌾', category: 'Épicerie',          unit: 'pkt' },
  { name: 'Maïzena',         icon: '🌾', category: 'Épicerie',          unit: 'pkt' },
  { name: 'Amandes',         icon: '🥜', category: 'Épicerie',          unit: 'pkt' },
  { name: 'Noix',            icon: '🥜', category: 'Épicerie',          unit: 'pkt' },
  { name: 'Noisettes',       icon: '🥜', category: 'Épicerie',          unit: 'pkt' },
  { name: 'Graines chia',    icon: '🌱', category: 'Épicerie',          unit: 'pkt' },
  { name: 'Raisins secs',    icon: '🍇', category: 'Épicerie',          unit: 'pkt' },

  // ── BOULANGERIE ──────────────────────────────────────────────────────────────
  { name: 'Pain de mie',     icon: '🍞', category: 'Boulangerie',       unit: 'pkt' },
  { name: 'Baguette',        icon: '🥖', category: 'Boulangerie',       unit: 'pcs' },
  { name: 'Pain complet',    icon: '🍞', category: 'Boulangerie',       unit: 'pcs' },
  { name: 'Croissants',      icon: '🥐', category: 'Boulangerie',       unit: 'pcs' },
  { name: 'Pains au chocolat',icon:'🥐', category: 'Boulangerie',       unit: 'pcs' },
  { name: 'Brioche',         icon: '🥐', category: 'Boulangerie',       unit: 'pcs' },
  { name: 'Pitas',           icon: '🫓', category: 'Boulangerie',       unit: 'pkt' },
  { name: 'Tortillas',       icon: '🫓', category: 'Boulangerie',       unit: 'pkt' },
  { name: 'Galettes',        icon: '🫓', category: 'Boulangerie',       unit: 'pkt' },

  // ── BOISSONS ─────────────────────────────────────────────────────────────────
  { name: 'Eau minérale',    icon: '💧', category: 'Boissons',          unit: 'pack'},
  { name: 'Eau gazeuse',     icon: '💧', category: 'Boissons',          unit: 'pack'},
  { name: "Jus d'orange",   icon: '🍊', category: 'Boissons',          unit: 'L'   },
  { name: 'Jus de pomme',    icon: '🍎', category: 'Boissons',          unit: 'L'   },
  { name: 'Jus multifruits', icon: '🧃', category: 'Boissons',          unit: 'L'   },
  { name: 'Limonade',        icon: '🥤', category: 'Boissons',          unit: 'bot' },
  { name: 'Cola',            icon: '🥤', category: 'Boissons',          unit: 'bot' },
  { name: 'Bière',           icon: '🍺', category: 'Boissons',          unit: 'pack'},
  { name: 'Vin rouge',       icon: '🍷', category: 'Boissons',          unit: 'bot' },
  { name: 'Vin blanc',       icon: '🍾', category: 'Boissons',          unit: 'bot' },
  { name: 'Champagne',       icon: '🍾', category: 'Boissons',          unit: 'bot' },
  { name: 'Sirop',           icon: '🧴', category: 'Boissons',          unit: 'bot' },
  { name: 'Smoothie',        icon: '🥤', category: 'Boissons',          unit: 'bot' },

  // ── SURGELÉS ─────────────────────────────────────────────────────────────────
  { name: 'Légumes surgelés',icon: '🧊', category: 'Surgelés',          unit: 'sac' },
  { name: 'Petits pois surgelés',icon:'🧊',category:'Surgelés',         unit: 'sac' },
  { name: 'Poisson pané',    icon: '🧊', category: 'Surgelés',          unit: 'pkt' },
  { name: 'Pizza surgelée',  icon: '🍕', category: 'Surgelés',          unit: 'pcs' },
  { name: 'Frites surgelées',icon: '🍟', category: 'Surgelés',          unit: 'sac' },
  { name: 'Glace',           icon: '🍦', category: 'Surgelés',          unit: 'pot' },
  { name: 'Sorbet',          icon: '🍧', category: 'Surgelés',          unit: 'pot' },
  { name: 'Poulet surgelé',  icon: '🧊', category: 'Surgelés',          unit: 'pkt' },
  { name: 'Crevettes surgelées',icon:'🧊',category:'Surgelés',          unit: 'pkt' },
  { name: 'Plat cuisiné',    icon: '🍱', category: 'Surgelés',          unit: 'pcs' },

  // ── HYGIÈNE ──────────────────────────────────────────────────────────────────
  { name: 'Shampoing',       icon: '🧴', category: 'Hygiène',           unit: 'bot' },
  { name: 'Après-shampoing', icon: '🧴', category: 'Hygiène',           unit: 'bot' },
  { name: 'Gel douche',      icon: '🧴', category: 'Hygiène',           unit: 'bot' },
  { name: 'Savon',           icon: '🧼', category: 'Hygiène',           unit: 'pcs' },
  { name: 'Dentifrice',      icon: '🪥', category: 'Hygiène',           unit: 'pcs' },
  { name: 'Brosse à dents',  icon: '🪥', category: 'Hygiène',           unit: 'pcs' },
  { name: 'Déodorant',       icon: '🧴', category: 'Hygiène',           unit: 'pcs' },
  { name: 'Rasoir',          icon: '🪒', category: 'Hygiène',           unit: 'pcs' },
  { name: 'Coton-tiges',     icon: '🌱', category: 'Hygiène',           unit: 'pkt' },
  { name: 'Mouchoirs',       icon: '🧻', category: 'Hygiène',           unit: 'pkt' },
  { name: 'Crème hydratante',icon: '🧴', category: 'Hygiène',           unit: 'pot' },
  { name: 'Crème solaire',   icon: '🧴', category: 'Hygiène',           unit: 'bot' },
  { name: 'Serviettes hygiéniques',icon:'🌸',category:'Hygiène',        unit: 'pkt' },
  { name: 'Tampons',         icon: '🌸', category: 'Hygiène',           unit: 'pkt' },

  // ── ENTRETIEN ────────────────────────────────────────────────────────────────
  { name: 'Papier toilette', icon: '🧻', category: 'Entretien',         unit: 'pkt' },
  { name: 'Essuie-tout',     icon: '🧻', category: 'Entretien',         unit: 'pkt' },
  { name: 'Lessive',         icon: '🧺', category: 'Entretien',         unit: 'bot' },
  { name: 'Liquide vaisselle',icon:'🧴', category: 'Entretien',         unit: 'bot' },
  { name: 'Pastilles lave-vaisselle',icon:'✨',category:'Entretien',    unit: 'pkt' },
  { name: 'Produit ménager', icon: '🧹', category: 'Entretien',         unit: 'bot' },
  { name: 'WC canard',       icon: '🚽', category: 'Entretien',         unit: 'bot' },
  { name: 'Sacs poubelle',   icon: '🗑️', category: 'Entretien',         unit: 'pkt' },
  { name: 'Film alimentaire',icon: '🧻', category: 'Entretien',         unit: 'roul'},
  { name: 'Papier cuisson',  icon: '🧻', category: 'Entretien',         unit: 'roul'},
  { name: 'Aluminium',       icon: '🧻', category: 'Entretien',         unit: 'roul'},
  { name: 'Éponges',         icon: '🧽', category: 'Entretien',         unit: 'pkt' },
  { name: 'Ampoule',         icon: '💡', category: 'Entretien',         unit: 'pcs' },
  { name: 'Piles',           icon: '🔋', category: 'Entretien',         unit: 'pkt' },

  // ── BÉBÉ ─────────────────────────────────────────────────────────────────────
  { name: 'Couches',         icon: '👶', category: 'Bébé',              unit: 'pkt' },
  { name: 'Lingettes bébé',  icon: '👶', category: 'Bébé',              unit: 'pkt' },
  { name: 'Lait maternisé',  icon: '🍼', category: 'Bébé',              unit: 'boîte'},
  { name: 'Petits pots',     icon: '🍼', category: 'Bébé',              unit: 'pcs' },
  { name: 'Compotes bébé',   icon: '🍼', category: 'Bébé',              unit: 'pkt' },

  // ── DIVERS ───────────────────────────────────────────────────────────────────
  { name: 'Papier aluminium',icon: '🔲', category: 'Divers',            unit: 'roul'},
  { name: 'Ficelle cuisine', icon: '🧶', category: 'Divers',            unit: 'pcs' },
  { name: 'Cure-dents',      icon: '🦷', category: 'Divers',            unit: 'pkt' },
];

/**
 * Recherche rapide dans FOOD_LIST
 * @param {string} query
 * @returns {Array} items filtrés
 */
export const searchFood = (query) => {
  if (!query || query.length < 1) return [];
  const q = query.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return FOOD_LIST.filter(f =>
    f.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q)
  ).slice(0, 10);
};

/**
 * Articles groupés par catégorie
 */
export const FOOD_BY_CATEGORY = FOOD_LIST.reduce((acc, item) => {
  if (!acc[item.category]) acc[item.category] = [];
  acc[item.category].push(item);
  return acc;
}, {});

export default FOOD_LIST;