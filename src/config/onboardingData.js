import { 
  Briefcase, ShoppingBag, Building2, PenTool, 
  Target, Brain, Wallet, Activity, Layers,
  Dumbbell, Timer, Users, Heart,
  Home, Globe, Calendar, ListTodo, Zap, User
} from 'lucide-react';

export const professions = [
  { id: 'service', icon: Briefcase, title: 'Service & Conseil', desc: 'Freelance, Consultant, Coach, Agence' },
  { id: 'commerce', icon: ShoppingBag, title: 'Commerce & Artisanat', desc: 'Boutique physique, E-commerce, Création' },
  { id: 'transaction', icon: Building2, title: 'Transaction & Négociation', desc: 'Immobilier, Fonds de commerce (CHR), Courtage' },
  { id: 'health', icon: Activity, title: 'Santé & Bien-être', desc: 'Thérapeute, Praticien, Santé douce' },
  { id: 'creator', icon: PenTool, title: 'Création & Médias', desc: 'Créateur de contenu, Artiste, Influence' },
  { id: 'other', icon: Layers, title: 'Pluri-actif / Autre', desc: 'Investisseur, Holding, Multi-projets' }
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