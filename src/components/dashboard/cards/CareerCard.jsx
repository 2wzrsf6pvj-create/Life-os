import React from 'react';
import { Briefcase, Plus, AlertCircle, Bell, Clock } from 'lucide-react';
import Card from '../../ui/Card';
import { countOverdueDeals, nextFollowUp, parseDealPrice } from '../../../lib/dealHelpers';
import { useAppContext } from '../../../context/AppContext';
import { CRM_CONFIGS } from '../../../config/crmConfigs';

const ACTIVE_STAGES = new Set(['col2', 'col3']);

export const CareerCard = ({ data = {} }) => {
  // Lecture du profil métier pour adapter le vocabulaire (itemPlural, dashboardLabels…).
  const { userProfile } = useAppContext();
  const config = CRM_CONFIGS[userProfile?.profession] || CRM_CONFIGS.autre;

  const nonArchived = data?.deals ? data.deals.filter(d => !d.archived) : [];
  const activeDeals = nonArchived.filter(d => ACTIVE_STAGES.has(d.stage));
  const overdueCount = countOverdueDeals(nonArchived);
  const followUp = nextFollowUp(nonArchived, 7);

  const totalVolume = activeDeals.reduce((sum, d) => sum + parseDealPrice(d.price), 0);
  const formatVolume = (v) => {
    if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
    if (v >= 1_000)     return `${(v / 1_000).toFixed(0)}k`;
    return `${v}`;
  };
  const prospectCount = nonArchived.filter(d => d.stage === 'col1').length;
  const dashLabels = config.dashboardLabels || { col1: 'Cibles', active: 'Actifs', volume: 'Vol. €' };

  return (
    <Card title="Carrière" icon={<Briefcase />} color="blue" to="/career">

      {/* Alerte en retard — vocabulaire métier */}
      {overdueCount > 0 && (
        <div className="mt-2 flex items-center gap-2 px-3 py-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-lg">
          <AlertCircle size={14} className="text-red-500 shrink-0" />
          <p className="text-[11px] font-bold text-red-600 dark:text-red-400">
            {overdueCount} {overdueCount > 1 ? config.itemPlural : config.itemSingular} en retard
          </p>
        </div>
      )}

      {/* 3 BLOCS DE STATISTIQUES — labels par profil */}
      <div className="flex flex-wrap gap-2 my-5">
        {[
          { label: dashLabels.col1,    value: prospectCount },
          { label: dashLabels.active,  value: activeDeals.length },
          { label: dashLabels.volume,  value: formatVolume(totalVolume) },
        ].map(({ label, value }) => (
          <div key={label} className="flex-1 min-w-[80px] p-2 rounded-lg bg-blue-50/50 dark:bg-blue-900/20 text-center border border-blue-50 dark:border-blue-800/30 hover:border-blue-200 dark:hover:border-blue-700/50 transition-colors duration-300">
            <div className="text-xl font-bold text-blue-600 dark:text-blue-400 leading-none transition-colors duration-300">{value}</div>
            <div className="text-[9px] uppercase tracking-wider text-blue-400 dark:text-blue-300/70 font-bold mt-1 transition-colors duration-300">{label}</div>
          </div>
        ))}
      </div>

      {/* PROCHAIN À RELANCER — prioritaire sur la liste générique */}
      {followUp ? (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40 transition-colors">
          <div className="flex items-center gap-1.5 mb-1">
            <Bell size={11} className="text-amber-600 dark:text-amber-400" />
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400">À relancer</span>
          </div>
          <p className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">{followUp.deal.name}</p>
          <p className="text-[11px] text-amber-700 dark:text-amber-400/80 flex items-center gap-1 mt-0.5">
            <Clock size={10} /> {followUp.days}j sans contact
          </p>
        </div>
      ) : nonArchived.length === 0 ? (
        /* ÉTAT VIDE : CTA avec libellé métier */
        <div className="flex flex-col items-center justify-center py-5 bg-slate-50/50 dark:bg-slate-800/30 rounded-xl border border-dashed border-slate-200 dark:border-slate-700/50 hover:bg-blue-50/50 dark:hover:bg-blue-900/20 hover:border-blue-300 dark:hover:border-blue-700/50 transition-all cursor-pointer group">
          <Plus size={20} className="text-slate-300 dark:text-slate-500 group-hover:text-blue-500 dark:group-hover:text-blue-400 mb-1 group-hover:scale-110 transition-all" />
          <span className="text-xs font-bold text-slate-400 dark:text-slate-400/80 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors duration-300">{config.actionBtn}</span>
        </div>
      ) : (
        <div className="p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-900/10 border border-emerald-200/50 dark:border-emerald-800/30 text-center">
          <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">Tous les {config.itemPlural} sont à jour</p>
        </div>
      )}
    </Card>
  );
};