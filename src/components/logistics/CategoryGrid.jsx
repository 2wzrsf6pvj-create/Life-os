import React from 'react';
import { 
  Package,    // Pour Logistique / Foyer
  Wallet,     // Pour Finances / Budget
  HeartPulse, // Pour Santé / Vitalité
  Briefcase,  // Pour Projets / Carrière
  Users,      // Pour Réseau / CRM
  BookOpen    // Pour Savoir / Notes
} from 'lucide-react';

const CATEGORIES = [
  { id: 'Logistique', label: 'Logistique', icon: Package },
  { id: 'Finances',   label: 'Finances',   icon: Wallet },
  { id: 'Santé',      label: 'Santé',      icon: HeartPulse },
  { id: 'Projets',    label: 'Projets',    icon: Briefcase },
  { id: 'Réseau',     label: 'Réseau',     icon: Users },
  { id: 'Savoir',     label: 'Savoir',     icon: BookOpen },
];

const CategoryGrid = ({ selected, onSelect }) => {
  return (
    <div className="grid grid-cols-3 gap-3">
      {CATEGORIES.map((cat) => {
        const Icon = cat.icon;
        const isSelected = selected === cat.id;
        
        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelect(cat.id)}
            className={`flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-all duration-300 group ${
              isSelected 
                ? 'bg-amber-50 border-amber-500 dark:bg-amber-900/20 dark:border-amber-500 shadow-sm' 
                : 'bg-slate-50 border-transparent dark:bg-slate-800/40 hover:border-slate-200 dark:hover:border-slate-700'
            }`}
          >
            <div className={`p-2.5 rounded-xl mb-2 transition-colors ${
              isSelected 
                ? 'bg-amber-500 text-white shadow-md shadow-amber-500/20' 
                : 'bg-white dark:bg-slate-700 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200 shadow-sm'
            }`}>
              <Icon size={20} strokeWidth={isSelected ? 2.5 : 2} />
            </div>
            <span className={`text-[10px] font-black uppercase tracking-wider ${
              isSelected ? 'text-amber-700 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'
            }`}>
              {cat.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default CategoryGrid;