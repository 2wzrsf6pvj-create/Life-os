import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const VARIANTS = {
  // --- NOUVELLE VARIANTE ROUGE SOMBRE ---
  red: { 
    bg: "bg-red-50", 
    text: "text-red-800 dark:text-red-400", 
    iconBg: "bg-red-100 dark:bg-red-900/40", 
    arrow: "text-red-700 dark:text-red-400",
    border: "border-red-100 dark:border-red-800/50" 
  },
  // --- ANCIENNES VARIANTES CONSERVÉES AVEC DARK MODE ---
  rose: { bg: "bg-rose-50", text: "text-rose-600 dark:text-rose-400", iconBg: "bg-rose-100 dark:bg-rose-900/40", arrow: "text-rose-400 dark:text-rose-400", border: "border-rose-100 dark:border-rose-800/50" },
  emerald: { bg: "bg-emerald-50", text: "text-emerald-600 dark:text-emerald-400", iconBg: "bg-emerald-100 dark:bg-emerald-900/40", arrow: "text-emerald-400 dark:text-emerald-400", border: "border-emerald-100 dark:border-emerald-800/50" },
  orange: { bg: "bg-orange-50", text: "text-orange-600 dark:text-orange-400", iconBg: "bg-orange-100 dark:bg-orange-900/40", arrow: "text-orange-400 dark:text-orange-400", border: "border-orange-100 dark:border-orange-800/50" },
  blue: { bg: "bg-blue-50", text: "text-blue-600 dark:text-blue-400", iconBg: "bg-blue-100 dark:bg-blue-900/40", arrow: "text-blue-400 dark:text-blue-400", border: "border-blue-100 dark:border-blue-800/50" },
  indigo: { bg: "bg-indigo-50", text: "text-indigo-600 dark:text-indigo-400", iconBg: "bg-indigo-100 dark:bg-indigo-900/40", arrow: "text-indigo-400 dark:text-indigo-400", border: "border-indigo-100 dark:border-indigo-800/50" },
  purple: { bg: "bg-purple-50", text: "text-purple-600 dark:text-purple-400", iconBg: "bg-purple-100 dark:bg-purple-900/40", arrow: "text-purple-400 dark:text-purple-400", border: "border-purple-100 dark:border-purple-800/50" }
};

const Card = ({ title, icon, children, color = "blue", to }) => {
  const theme = VARIANTS[color] || VARIANTS.blue;
  
  // Base des classes pour éviter la répétition : on remet le fond et l'ombre par défaut (sans animations hover)
  // AJOUT : dark:bg-slate-900/60 pour le fond sombre de la carte
  const baseClasses = `
    bg-white/80 dark:bg-slate-900/60 backdrop-blur-sm shadow-[0_4px_20px_-5px_rgba(0,0,0,0.05)] border ${theme.border}
    w-full h-full p-5 relative overflow-hidden flex flex-col rounded-[2rem] transition-colors duration-300
  `;
  
  // Si on passe une route (to="/..."), on rend la carte cliquable comme un lien
  if (to) {
      return (
          <Link to={to} className="block h-full group cursor-pointer">
            <div className={baseClasses}>
              {/* Le Chevron qui s'anime au survol (géré par le 'group' du Link parent) */}
              <div className={`absolute top-6 right-6 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-x-1 group-hover:translate-x-0 ${theme.arrow}`}>
                  <ChevronRight size={18} strokeWidth={2.5} />
              </div>

              <div className="flex items-center gap-3 mb-4 relative z-10">
                <div className={`p-2 rounded-xl ${theme.iconBg} ${theme.text}`}>
                  {React.cloneElement(icon, { size: 18 })}
                </div>
                {/* AJOUT : dark:text-slate-100 pour que le titre reste lisible */}
                <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">{title}</h3>
              </div>
              
              <div className="relative z-10 flex-1 flex flex-col">
                {children}
              </div>
            </div>
          </Link>
      );
  }

  // Si pas de lien, c'est une carte normale
  return (
    <div className={baseClasses}>
      <div className="flex items-center gap-3 mb-4 relative z-10">
        <div className={`p-2 rounded-xl ${theme.iconBg} ${theme.text}`}>
          {React.cloneElement(icon, { size: 18 })}
        </div>
        {/* AJOUT : dark:text-slate-100 pour que le titre reste lisible */}
        <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">{title}</h3>
      </div>
      <div className="relative z-10 flex-1 flex flex-col">
        {children}
      </div>
    </div>
  );
};

export default Card;