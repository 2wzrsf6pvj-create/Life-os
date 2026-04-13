import React from 'react';
import { Briefcase, Plus } from 'lucide-react';
import Card from '../../ui/Card';

const STAGE_LABELS = {
  audit: 'Audit', closing: 'Closing', col2: 'En cours',
  col3: 'Sécurisé', prospect: 'Prospect', col1: 'Contact',
};
const ACTIVE_STAGES = new Set(['audit', 'closing', 'col2', 'col3']);

export const CareerCard = ({ data = {} }) => {
  const activeDeals = data?.deals ? data.deals.filter(d => ACTIVE_STAGES.has(d.stage)) : [];

  const totalVolume = activeDeals.reduce((sum, deal) => {
    const raw = (deal.price || '0').replace(/[^\d.,MkK]/g, '');
    const num = parseFloat(raw.replace(',', '.')) || 0;
    const isMillions  = /M/i.test(deal.price || '');
    const isThousands = /k/i.test(deal.price || '');
    return sum + (isMillions ? num * 1_000_000 : isThousands ? num * 1_000 : num);
  }, 0);

  const formatVolume = (v) => {
    if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
    if (v >= 1_000)     return `${(v / 1_000).toFixed(0)}k`;
    return `${v}`;
  };

  const prospectCount = data?.deals ? data.deals.filter(d => d.stage === 'prospect' || d.stage === 'col1').length : 0;

  return (
    <Card title="Carrière" icon={<Briefcase />} color="blue" to="/career">
      
      {/* 3 BLOCS DE STATISTIQUES */}
      <div className="flex flex-wrap gap-2 my-5">
        {[
          { label: 'Cibles', value: prospectCount },
          { label: 'Actifs',  value: activeDeals.length },
          { label: 'Vol. €',  value: formatVolume(totalVolume) },
        ].map(({ label, value }) => (
          // DARK MODE : Fond bleu nuit, bordures adaptées
          <div key={label} className="flex-1 min-w-[80px] p-2 rounded-lg bg-blue-50/50 dark:bg-blue-900/20 text-center border border-blue-50 dark:border-blue-800/30 hover:border-blue-200 dark:hover:border-blue-700/50 transition-colors duration-300">
            <div className="text-xl font-bold text-blue-600 dark:text-blue-400 leading-none transition-colors duration-300">{value}</div>
            <div className="text-[9px] uppercase tracking-wider text-blue-400 dark:text-blue-300/70 font-bold mt-1 transition-colors duration-300">{label}</div>
          </div>
        ))}
      </div>

      {/* LISTE DES AFFAIRES ACTIVES */}
      <div className="space-y-2 max-h-[120px] overflow-y-auto pr-1">
        {activeDeals.length > 0 ? (
          activeDeals.slice(0, 3).map((deal) => (
            // DARK MODE : Ligne grise foncée au lieu de blanche/grise claire
            <div key={deal.id} className="flex justify-between items-center text-sm p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100/50 dark:border-slate-700/50 hover:bg-white dark:hover:bg-slate-700/50 transition-colors duration-300">
              {/* DARK MODE : Nom de l'affaire en blanc cassé */}
              <span className="font-bold text-slate-700 dark:text-slate-200 text-xs truncate max-w-[120px] transition-colors duration-300">{deal.name}</span>
              
              {/* DARK MODE : Badge de statut (ex: CLOSING) optimisé pour la nuit */}
              <span className="text-[9px] font-bold text-blue-600 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/40 px-1.5 py-0.5 rounded border border-blue-100 dark:border-blue-800/50 uppercase transition-colors duration-300">
                {STAGE_LABELS[deal.stage] || deal.stage}
              </span>
            </div>
          ))
        ) : (
          /* ÉTAT VIDE : Bouton "Ajouter une affaire" */
          <div className="flex flex-col items-center justify-center py-5 bg-slate-50/50 dark:bg-slate-800/30 rounded-xl border border-dashed border-slate-200 dark:border-slate-700/50 hover:bg-blue-50/50 dark:hover:bg-blue-900/20 hover:border-blue-300 dark:hover:border-blue-700/50 transition-all cursor-pointer group">
            <Plus size={20} className="text-slate-300 dark:text-slate-500 group-hover:text-blue-500 dark:group-hover:text-blue-400 mb-1 group-hover:scale-110 transition-all" />
            <span className="text-xs font-bold text-slate-400 dark:text-slate-400/80 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors duration-300">Ajouter une affaire</span>
          </div>
        )}
      </div>
    </Card>
  );
};