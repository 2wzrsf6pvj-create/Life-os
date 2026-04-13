import React, { useState } from 'react';
import { Plus, Wallet, Briefcase, Users, Activity } from 'lucide-react';
import { Link } from 'react-router-dom';

const Fab = () => {
  const [isFabOpen, setIsFabOpen] = useState(false);

  // Liste centralisée de nos actions rapides
  const actions = [
    { id: 1, label: "Bilan Santé", icon: Activity, color: "text-red-600", bg: "bg-red-100", to: "/health" },
    { id: 2, label: "Nouveau Contact", icon: Users, color: "text-indigo-600", bg: "bg-indigo-100", to: "/network" },
    { id: 3, label: "Nouvelle Affaire", icon: Briefcase, color: "text-blue-600", bg: "bg-blue-100", to: "/career" },
    { id: 4, label: "Transaction", icon: Wallet, color: "text-emerald-600", bg: "bg-emerald-100", to: "/finance" },
  ];

  return (
    <>
      {/* 1. BACKDROP : Voile flou pour fermer le menu en cliquant à côté */}
      {isFabOpen && (
        <div 
          className="fixed inset-0 z-40 bg-slate-900/10 backdrop-blur-[2px] transition-all duration-300"
          onClick={() => setIsFabOpen(false)}
        />
      )}

      {/* 2. CONTENEUR PRINCIPAL DU BOUTON ET DU MENU */}
      <div className="fixed bottom-8 right-8 z-50 flex flex-col items-end gap-3">
        
        {/* LE MENU DÉROULANT (Vers le haut) */}
        {isFabOpen && (
          <div className="flex flex-col gap-3 animate-in slide-in-from-bottom-5 fade-in duration-200 mb-2">
            {actions.map((action, index) => {
              const Icon = action.icon;
              return (
                <Link 
                  key={action.id}
                  to={action.to}
                  onClick={() => setIsFabOpen(false)}
                  className="group flex items-center gap-4 pr-2 pl-5 py-2 bg-white text-slate-700 rounded-full shadow-lg border border-slate-100 hover:scale-105 hover:shadow-xl transition-all duration-200"
                  // Un petit décalage d'animation si on veut que ça apparaisse en cascade
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <span className="text-xs font-bold group-hover:text-slate-900 transition-colors tracking-wide">
                    {action.label}
                  </span>
                  <div className={`w-10 h-10 rounded-full ${action.bg} ${action.color} flex items-center justify-center shadow-inner group-hover:scale-110 transition-transform duration-200`}>
                    <Icon size={18} strokeWidth={2.5} />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
        
        {/* LE GROS BOUTON "+" */}
        <button 
          onClick={() => setIsFabOpen(!isFabOpen)}
          className={`w-14 h-14 rounded-full shadow-xl flex items-center justify-center text-white transition-all duration-300 hover:shadow-2xl ${
            isFabOpen 
              ? 'bg-slate-800 rotate-45 scale-105' // Se transforme en "X" quand c'est ouvert
              : 'bg-slate-900 hover:bg-slate-800 hover:scale-110'
          }`}
        >
          <Plus size={28} />
        </button>

      </div>
    </>
  );
};

export default Fab;