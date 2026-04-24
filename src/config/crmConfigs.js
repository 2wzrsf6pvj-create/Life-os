import {
  Briefcase, Video, ShoppingCart, Stethoscope, Users, PenTool, GraduationCap, Hammer,
  Phone, Mail, FileText, MessageSquare, Send, Target, Package, BarChart3,
} from 'lucide-react';

// Vocabulaire métier par profil : évite les termes "deal" / "Gagné/Perdu" / "Cibles"
// génériques et fait parler chaque interface avec le lexique du métier.
// Utilisé partout où l'UI nomme un objet du pipeline (liste, analytics, modale,
// bridge Finance, dashboard card).

export const CRM_CONFIGS = {
  transaction: {
    title: "Pipeline Fonds de Commerce",
    icon: Briefcase, colorTheme: "text-blue-600", bgButton: "bg-blue-600 hover:bg-blue-700",
    actionBtn: "Nouveau Dossier", metrics: "Dossier{s} actif{s}",
    itemSingular: 'dossier', itemPlural: 'dossiers', emptyLabel: 'Aucun dossier',
    archiveLabels: { won: 'Vendu', lost: 'Perdu' },
    revenueLabel: 'Vente fonds de commerce',
    dashboardLabels: { col1: 'Prospects', active: 'Actifs', volume: 'Vol. €' },
    nextActionPlaceholder: 'Ex: Visite du fonds, envoyer offre…',
    interactionTypes: [
      { id: 'call',    label: 'Appel',          icon: Phone },
      { id: 'visit',   label: 'Visite',         icon: Users },
      { id: 'email',   label: 'Email',          icon: Mail },
      { id: 'offer',   label: 'Offre envoyée',  icon: Send },
      { id: 'note',    label: 'Note',           icon: MessageSquare },
    ],
    cols: ["Prospection & Mandat", "Négociation & Offres", "Compromis & Financement"],
    colColors: ["bg-slate-200", "bg-blue-100", "bg-green-100"],
    formLabels: { name: "Nom de l'établissement", location: "Ville / Emplacement", price: "Prix FAI (€)" },
    customFields: [
      { id: 'mandat', label: 'Type de Mandat', type: 'select', options: ['Sans Mandat', 'Simple', 'Exclusif'] },
      { id: 'ca', label: 'Dernier CA HT (€)', type: 'number', placeholder: 'Ex: 450000' },
      { id: 'ebe', label: 'EBE Retraité (€)', type: 'number', placeholder: 'Ex: 85000' },
      { id: 'loyer', label: 'Loyer Annuel HT/HC (€)', type: 'number', placeholder: 'Ex: 24000' },
      { id: 'financement', label: 'Statut Financement', type: 'select', options: ['À valider', 'Accord de principe', 'Refusé', 'Cash / Sans clause'] }
    ]
  },

  createur: {
    title: "Pipeline Créateur",
    icon: Video, colorTheme: "text-purple-600", bgButton: "bg-purple-600 hover:bg-purple-700",
    actionBtn: "Nouveau Contenu", metrics: "Contenu{s} en production",
    itemSingular: 'contenu', itemPlural: 'contenus', emptyLabel: 'Aucun contenu',
    archiveLabels: { won: 'Publié', lost: 'Abandonné' },
    revenueLabel: 'Revenu contenu',
    dashboardLabels: { col1: 'Idées', active: 'En prod.', volume: 'Vol. €' },
    nextActionPlaceholder: 'Ex: Finaliser script, tourner, publier…',
    interactionTypes: [
      { id: 'call',    label: 'Call sponsor', icon: Phone },
      { id: 'brief',   label: 'Brief',        icon: FileText },
      { id: 'shoot',   label: 'Shoot',        icon: Video },
      { id: 'publish', label: 'Publication',  icon: Send },
      { id: 'note',    label: 'Note',         icon: MessageSquare },
    ],
    cols: ["Idéation & Script", "Production (Tournage/Montage)", "Planifié / Publié"],
    colColors: ["bg-slate-200", "bg-purple-100", "bg-emerald-100"],
    formLabels: { name: "Titre / Concept (Hook)", location: "Plateforme (YT, Insta...)", price: "Budget ou Revenu estimé (€)" },
    customFields: [
      { id: 'format', label: 'Format visé', type: 'select', options: ['Vidéo Longue', 'Short / Reel', 'Post Écrit', 'Newsletter'] },
      { id: 'miniature', label: 'Statut Miniature', type: 'select', options: ['À penser', 'Brief fait', 'Validée'] },
      { id: 'drive', label: 'Lien Script / Drive', type: 'url', placeholder: 'https://docs.google.com/...' },
      { id: 'sponsor', label: 'Marque Sponsor', type: 'text', placeholder: 'Ex: NordVPN' },
      { id: 'facturation', label: 'Facturation Sponso', type: 'select', options: ['Non applicable', 'Devis envoyé', 'Facturé', 'Encaissé'] },
      { id: 'deadline', label: 'Date de publication', type: 'date' }
    ]
  },

  commerce: {
    title: "Pipeline E-Commerce",
    icon: ShoppingCart, colorTheme: "text-amber-600", bgButton: "bg-amber-600 hover:bg-amber-700",
    actionBtn: "Nouveau Produit", metrics: "Produit{s} sourcé{s}",
    itemSingular: 'produit', itemPlural: 'produits', emptyLabel: 'Aucun produit',
    archiveLabels: { won: 'Scalé', lost: 'Abandonné' },
    revenueLabel: 'Produit rentable',
    dashboardLabels: { col1: 'Sourcing', active: 'Actifs', volume: 'Vol. €' },
    nextActionPlaceholder: 'Ex: Commander échantillon, lancer ads…',
    interactionTypes: [
      { id: 'test',     label: 'Test ads',      icon: Target },
      { id: 'order',    label: 'Commande',      icon: Package },
      { id: 'supplier', label: 'Fournisseur',   icon: Mail },
      { id: 'data',     label: 'Analyse data',  icon: BarChart3 },
      { id: 'note',     label: 'Note',          icon: MessageSquare },
    ],
    cols: ["Sourcing & Échantillon", "Test & Acquisition (Ads)", "Scaling & Logistique"],
    colColors: ["bg-slate-200", "bg-amber-100", "bg-green-100"],
    formLabels: { name: "Nom du produit", location: "Niche / Catégorie", price: "Prix de vente unitaire (€)" },
    customFields: [
      { id: 'cogs', label: "Coût d'Achat & Livraison (€)", type: 'number', placeholder: 'Ex: 15.50' },
      { id: 'fournisseur', label: 'Lien Usine / Fournisseur', type: 'url', placeholder: 'https://...' },
      { id: 'roas', label: 'ROAS Min ciblé', type: 'number', placeholder: 'Ex: 2.5' },
      { id: 'cpa', label: 'CPA Max toléré (€)', type: 'number', placeholder: 'Ex: 12.50' },
      { id: 'delai', label: 'Délai Livraison Estimé (Jours)', type: 'number', placeholder: 'Ex: 7' },
      { id: 'stock', label: 'Statut du Stock', type: 'select', options: ['Flux tendu (Drop)', 'Stock initial commandé', 'En rupture', 'Stock OK'] }
    ]
  },

  service: {
    title: "Pipeline Prestations",
    icon: Users, colorTheme: "text-indigo-600", bgButton: "bg-indigo-600 hover:bg-indigo-700",
    actionBtn: "Nouvelle Mission", metrics: "Mission{s} active{s}",
    itemSingular: 'mission', itemPlural: 'missions', emptyLabel: 'Aucune mission',
    archiveLabels: { won: 'Facturée', lost: 'Perdue' },
    revenueLabel: 'Mission facturée',
    dashboardLabels: { col1: 'Leads', active: 'Actives', volume: 'Vol. €' },
    nextActionPlaceholder: 'Ex: Envoyer devis, planifier RDV…',
    interactionTypes: [
      { id: 'discovery', label: 'Appel découverte', icon: Phone },
      { id: 'meeting',   label: 'Rendez-vous',       icon: Users },
      { id: 'email',     label: 'Email',             icon: Mail },
      { id: 'quote',     label: 'Devis envoyé',      icon: FileText },
      { id: 'note',      label: 'Note',              icon: MessageSquare },
    ],
    cols: ["Leads & Prospection", "Négociation & Devis", "Production & Livraison"],
    colColors: ["bg-slate-200", "bg-indigo-100", "bg-green-100"],
    formLabels: { name: "Nom du Client / Entreprise", location: "Type de mission (Dev, Design...)", price: "Montant du Devis HT (€)" },
    customFields: [
      { id: 'facturation', label: 'Modèle de facturation', type: 'select', options: ['Forfait (Fixe)', 'Régie (TJM)', 'Retainer (Mensuel)'] },
      { id: 'source', label: 'Source d\'acquisition', type: 'select', options: ['Inbound (Site/Mailing)', 'Outbound (Cold Call)', 'Recommandation', 'Plateforme (Malt...)'] },
      { id: 'temps', label: 'Temps estimé (Jours)', type: 'number', placeholder: 'Ex: 5' },
      { id: 'acompte', label: 'Statut Acompte', type: 'select', options: ['Devis en cours', 'En attente de paiement', 'Acompte encaissé (Go !)'] },
      { id: 'livraison', label: 'Date de livraison cible', type: 'date' }
    ]
  },

  sante: {
    title: "Pipeline Patientèle",
    icon: Stethoscope, colorTheme: "text-emerald-600", bgButton: "bg-emerald-600 hover:bg-emerald-700",
    actionBtn: "Nouveau Dossier Patient", metrics: "Patient{s} en cours",
    itemSingular: 'patient', itemPlural: 'patients', emptyLabel: 'Aucun patient',
    archiveLabels: { won: 'Dossier clôturé', lost: 'Perdu de vue' },
    revenueLabel: 'Acte facturé',
    dashboardLabels: { col1: 'Nouveaux', active: 'En suivi', volume: 'Vol. €' },
    nextActionPlaceholder: 'Ex: Consultation de suivi, envoyer CR…',
    interactionTypes: [
      { id: 'consult',  label: 'Consultation',     icon: Stethoscope },
      { id: 'teleconsult', label: 'Téléconsult.',  icon: Video },
      { id: 'report',   label: 'Compte-rendu',     icon: FileText },
      { id: 'call',     label: 'Appel',            icon: Phone },
      { id: 'note',     label: 'Note',             icon: MessageSquare },
    ],
    cols: ["Nouveaux (Attente Bilan)", "Diagnostic & Traitement", "Suivi & Chronique"],
    colColors: ["bg-slate-200", "bg-emerald-100", "bg-teal-100"],
    formLabels: { name: "Nom et Prénom du patient", location: "Motif principal", price: "Cotation / Tarif (€)" },
    customFields: [
      { id: 'type', label: 'Parcours de soin', type: 'select', options: ['Urgence', 'Consultation', 'Bilan Complet', 'Chirurgie'] },
      { id: 'adresseur', label: 'Médecin Adresseur', type: 'text', placeholder: 'Ex: Dr. Martin...' },
      { id: 'antecedents', label: 'Antécédents majeurs', type: 'text', placeholder: 'Allergies, Diabète...' },
      { id: 'cr', label: 'Statut Compte-Rendu', type: 'select', options: ['À dicter/rédiger', 'Rédigé', 'Envoyé au confrère'] },
      { id: 'nextRdv', label: 'Prochain Rendez-vous', type: 'date' }
    ]
  },

  infopreneur: {
    title: "Pipeline Coaching & Formation",
    icon: GraduationCap, colorTheme: "text-rose-600", bgButton: "bg-rose-600 hover:bg-rose-700",
    actionBtn: "Nouveau Lead / Élève", metrics: "Élève{s} actif{s}",
    itemSingular: 'élève', itemPlural: 'élèves', emptyLabel: 'Aucun élève',
    archiveLabels: { won: 'Inscrit', lost: 'Refus' },
    revenueLabel: 'Formation vendue',
    dashboardLabels: { col1: 'Leads', active: 'Actifs', volume: 'Vol. €' },
    nextActionPlaceholder: 'Ex: Relancer, envoyer offre, kick-off…',
    interactionTypes: [
      { id: 'discovery', label: 'Appel découverte', icon: Phone },
      { id: 'webinar',   label: 'Webinaire',        icon: Video },
      { id: 'coaching',  label: 'Session coaching', icon: Users },
      { id: 'email',     label: 'Email',            icon: Mail },
      { id: 'note',      label: 'Note',             icon: MessageSquare },
    ],
    cols: ["Leads (Appel Découverte)", "Décision & Relance", "Onboarding & Actif"],
    colColors: ["bg-slate-200", "bg-rose-100", "bg-green-100"],
    formLabels: { name: "Nom du Prospect / Élève", location: "Programme visé", price: "Prix du Ticket (€)" },
    customFields: [
      { id: 'type', label: 'Format de vente', type: 'select', options: ['Coaching 1to1', 'Mastermind / Groupe', 'Formation en ligne'] },
      { id: 'source', label: 'Source du Lead', type: 'select', options: ['Webinaire', 'Instagram', 'Setter / Closer', 'Organique'] },
      { id: 'paiement', label: 'Statut du Paiement', type: 'select', options: ['En attente', 'Paiement en X fois', 'Payé comptant'] },
      { id: 'kickoff', label: 'Date de Kick-off', type: 'date' }
    ]
  },

  artisan: {
    title: "Pipeline Artisanat & BTP",
    icon: Hammer, colorTheme: "text-orange-600", bgButton: "bg-orange-600 hover:bg-orange-700",
    actionBtn: "Nouveau Chantier", metrics: "Chantier{s} en cours",
    itemSingular: 'chantier', itemPlural: 'chantiers', emptyLabel: 'Aucun chantier',
    archiveLabels: { won: 'Livré', lost: 'Annulé' },
    revenueLabel: 'Chantier livré',
    dashboardLabels: { col1: 'Devis', active: 'En cours', volume: 'Vol. €' },
    nextActionPlaceholder: 'Ex: Commander matériaux, facturer…',
    interactionTypes: [
      { id: 'visit',    label: 'Visite chantier', icon: Hammer },
      { id: 'call',     label: 'Appel client',    icon: Phone },
      { id: 'quote',    label: 'Devis envoyé',    icon: FileText },
      { id: 'material', label: 'Matériaux',       icon: Package },
      { id: 'note',     label: 'Note',            icon: MessageSquare },
    ],
    cols: ["Demandes & Devis", "Préparation & Chantier", "Livraison & Facturation"],
    colColors: ["bg-slate-200", "bg-orange-100", "bg-emerald-100"],
    formLabels: { name: "Nom du Client", location: "Adresse du chantier / Atelier", price: "Montant du Devis HT (€)" },
    customFields: [
      { id: 'projet', label: 'Type de Projet', type: 'select', options: ['Dépannage / Urgence', 'Création sur-mesure', 'Rénovation complète'] },
      { id: 'materiaux', label: 'Coût estimé Matériaux (€)', type: 'number', placeholder: 'Ex: 1250' },
      { id: 'acompte', label: 'Acompte (30/40%)', type: 'select', options: ['Non demandé', 'Envoyé', 'Encaissé (Matériaux OK)'] },
      { id: 'intervention', label: 'Date d\'intervention', type: 'date' }
    ]
  },

  autre: {
    title: "Gestion de Projets",
    icon: PenTool, colorTheme: "text-slate-700", bgButton: "bg-slate-800 hover:bg-slate-900",
    actionBtn: "Nouveau Projet", metrics: "Tâche{s} en cours",
    itemSingular: 'projet', itemPlural: 'projets', emptyLabel: 'Aucun projet',
    archiveLabels: { won: 'Terminé', lost: 'Abandonné' },
    revenueLabel: 'Revenu projet',
    dashboardLabels: { col1: 'Backlog', active: 'En cours', volume: 'Vol. €' },
    nextActionPlaceholder: 'Ex: Relancer, finaliser, livrer…',
    interactionTypes: [
      { id: 'call',    label: 'Appel',     icon: Phone },
      { id: 'meeting', label: 'Réunion',   icon: Users },
      { id: 'email',   label: 'Email',     icon: Mail },
      { id: 'note',    label: 'Note',      icon: MessageSquare },
    ],
    cols: ["Backlog (À faire)", "Doing (En cours)", "Done (Terminé)"],
    colColors: ["bg-slate-200", "bg-slate-200", "bg-slate-200"],
    formLabels: { name: "Nom de la Tâche / Projet", location: "Département ou Contexte", price: "Valeur ou Budget estimé" },
    customFields: [
      { id: 'priorite', label: 'Niveau de priorité', type: 'select', options: ['Basse', 'Moyenne', 'Haute', 'Critique'] },
      { id: 'responsable', label: 'Responsable', type: 'text', placeholder: 'Nom du membre de l\'équipe...' },
      { id: 'ressource', label: 'Lien ressource (Drive, Jira...)', type: 'url', placeholder: 'https://...' },
      { id: 'deadline', label: 'Échéance stricte', type: 'date' }
    ]
  }
};
