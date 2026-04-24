import {
  Briefcase, ShoppingBag, Building2, PenTool,
  Target, Brain, Wallet, Activity, Layers,
  Dumbbell, Timer, Users, Heart,
  Home, Globe, Calendar, ListTodo, Zap, User,
  Hammer, GraduationCap, Stethoscope, Video, ShoppingCart,
} from 'lucide-react';

// IDs canoniques — alignés avec src/config/crmConfigs.js et src/components/settings/ProfileTab.jsx.
// Ces 8 clés sont la source unique de vérité pour le champ `userProfile.profession`.
export const professions = [
  { id: 'service',     icon: Users,        title: 'Prestation de service',      desc: 'Freelance, consultant, coach, agence' },
  { id: 'commerce',    icon: ShoppingCart, title: 'Commerce & E-commerce',      desc: 'Boutique physique, e-shop, marketplace' },
  { id: 'transaction', icon: Building2,    title: 'Transaction & Immo',          desc: 'Immobilier, fonds de commerce (CHR), courtage' },
  { id: 'sante',       icon: Stethoscope,  title: 'Santé & Patientèle',         desc: 'Thérapeute, médecin, praticien' },
  { id: 'createur',    icon: Video,        title: 'Créateur de contenu',        desc: 'YouTube, podcast, artiste, influence' },
  { id: 'infopreneur', icon: GraduationCap,title: 'Coaching & Formation',       desc: 'Infopreneur, coach business, formateur' },
  { id: 'artisan',     icon: Hammer,       title: 'Artisanat, BTP & Maker',     desc: 'Menuiserie, bâtiment, DIY, makerspace' },
  { id: 'autre',       icon: Layers,       title: 'Pluri-actif / Autre',        desc: 'Investisseur, holding, multi-projets' },
];

export const goals = [
  { id: 'mental', icon: Brain, title: 'Alléger ma charge mentale', desc: 'Centraliser mes tâches et mes notes.' },
  { id: 'finance', icon: Wallet, title: 'Maîtriser mes finances', desc: 'Suivre ma trésorerie et mes investissements.' },
  { id: 'career', icon: Target, title: 'Développer mon activité', desc: 'Gérer mon CRM et mes affaires en cours.' }
];

export const logisticsOptions = [
  { id: 'solo', icon: User, title: 'Solo', desc: 'Gestion simplifiée et minimaliste.' },
  { id: 'couple', icon: Heart, title: 'En couple', desc: 'Synchronisation et gestion à deux.' },
  { id: 'family', icon: Home, title: 'Vie de famille', desc: 'Organisation partagée et charge mentale.' },
  { id: 'nomad', icon: Globe, title: 'Nomade Digital', desc: 'Déplacements fréquents et flexibilité.' }
];

export const sports = [
  { id: 'fitness', icon: Dumbbell, title: 'Musculation & Fitness', desc: 'En salle, au poids du corps ou CrossFit.' },
  { id: 'endurance', icon: Timer, title: 'Course & Endurance', desc: 'Running, vélo, natation, triathlon.' },
  { id: 'team_combat', icon: Users, title: 'Sports Co. & Combat', desc: 'Foot, basket, tennis, boxe, arts martiaux.' },
  { id: 'wellness', icon: Heart, title: 'Yoga & Mobilité', desc: 'Pilates, étirements, marche, santé douce.' }
];

export const organizationOptions = [
  { id: 'strict', icon: Calendar, title: 'Cadré & Planifié', desc: 'Timeboxing et agendas stricts.' },
  { id: 'flexible', icon: ListTodo, title: 'Flexible & Intuitif', desc: 'Listes de tâches par priorité.' },
  { id: 'sprints', icon: Zap, title: 'Sprints & Focus', desc: 'Sessions Deep Work et Pomodoro.' }
];