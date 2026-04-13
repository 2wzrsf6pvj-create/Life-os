import { Briefcase, Video, ShoppingCart, Stethoscope, Users, PenTool, GraduationCap, Hammer } from 'lucide-react';

export const CRM_CONFIGS = {
  transaction: {
    title: "Pipeline Fonds de Commerce", 
    icon: Briefcase, colorTheme: "text-blue-600", bgButton: "bg-blue-600 hover:bg-blue-700 shadow-blue-200",
    actionBtn: "Nouveau Dossier", metrics: "Dossiers actifs",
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
    icon: Video, colorTheme: "text-purple-600", bgButton: "bg-purple-600 hover:bg-purple-700 shadow-purple-200",
    actionBtn: "Nouveau Contenu", metrics: "Contenus en production",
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
    icon: ShoppingCart, colorTheme: "text-amber-600", bgButton: "bg-amber-600 hover:bg-amber-700 shadow-amber-200",
    actionBtn: "Nouveau Produit", metrics: "Produits sourcés",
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
    icon: Users, colorTheme: "text-indigo-600", bgButton: "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200",
    actionBtn: "Nouvelle Mission", metrics: "Missions actives",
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
    icon: Stethoscope, colorTheme: "text-emerald-600", bgButton: "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200",
    actionBtn: "Nouveau Dossier Patient", metrics: "Patients en cours",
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
    icon: GraduationCap, colorTheme: "text-rose-600", bgButton: "bg-rose-600 hover:bg-rose-700 shadow-rose-200",
    actionBtn: "Nouveau Lead / Élève", metrics: "Élèves actifs",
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
    icon: Hammer, colorTheme: "text-orange-600", bgButton: "bg-orange-600 hover:bg-orange-700 shadow-orange-200",
    actionBtn: "Nouveau Chantier", metrics: "Chantiers en cours",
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
    icon: PenTool, colorTheme: "text-slate-700", bgButton: "bg-slate-800 hover:bg-slate-900 shadow-slate-200",
    actionBtn: "Nouveau Projet", metrics: "Tâches en cours",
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