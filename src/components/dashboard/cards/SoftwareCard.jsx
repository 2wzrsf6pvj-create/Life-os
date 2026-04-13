import React, { useMemo } from 'react';
import { MonitorSmartphone, AlertOctagon, CreditCard } from 'lucide-react';
import Card from '../../ui/Card';
import useSoftwareEngine from '../../../hooks/useSoftwareEngine';

// #21 — Widget dashboard : coût mensuel + nombre d'apps + alertes d'expiration
export const SoftwareCard = () => {
  const { apps, totalMonthlyCost, totalAnnualCost, expirationStats } = useSoftwareEngine();

  const activeCount = useMemo(
    () => apps.filter(a => a.status !== 'archivé').length,
    [apps]
  );

  return (
    <Card title="Software" icon={<MonitorSmartphone />} color="indigo" to="/software">

      {/* Coût mensuel */}
      <div className="flex justify-between items-start mb-4">
        <div>
          <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 transition-colors duration-300">
            {totalMonthlyCost.toFixed(2)} €
          </div>
          <div className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold mt-0.5">
            Coût mensuel
          </div>
        </div>

        <div className="text-right">
          <div className="text-sm font-black text-indigo-600 dark:text-indigo-400">
            {activeCount}
          </div>
          <div className="text-[9px] text-slate-400 dark:text-slate-500 uppercase font-bold">
            actives
          </div>
        </div>
      </div>

      {/* Projection annuelle */}
      <div className="mb-3 flex items-center justify-between px-2 py-1.5 bg-slate-50 dark:bg-slate-800/30 rounded-lg border border-slate-100 dark:border-slate-700/40 transition-colors duration-300">
        <div className="flex items-center gap-1.5">
          <CreditCard size={11} className="text-slate-400" />
          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
            Projection annuelle
          </span>
        </div>
        <span className="text-xs font-black text-slate-700 dark:text-slate-300 tabular-nums">
          {totalAnnualCost.toFixed(0)} €
        </span>
      </div>

      {/* Alertes expirations */}
      {expirationStats.total > 0 ? (
        <div className={`mt-auto p-2 rounded-lg border flex items-center justify-between gap-2 transition-colors ${
          expirationStats.expired > 0
            ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800/50'
            : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800/50'
        }`}>
          <div className="flex items-center gap-1.5 min-w-0">
            <AlertOctagon size={12} className={expirationStats.expired > 0 ? 'text-red-600 dark:text-red-400' : 'text-amber-600 dark:text-amber-400'} />
            <span className={`text-[10px] font-black uppercase tracking-widest truncate ${
              expirationStats.expired > 0 ? 'text-red-700 dark:text-red-300' : 'text-amber-700 dark:text-amber-300'
            }`}>
              {expirationStats.expired > 0
                ? `${expirationStats.expired} expirée${expirationStats.expired > 1 ? 's' : ''}`
                : `${expirationStats.soon} expire${expirationStats.soon > 1 ? 'nt' : ''} bientôt`}
            </span>
          </div>
          <span className={`text-[9px] font-bold shrink-0 ${
            expirationStats.expired > 0 ? 'text-red-600 dark:text-red-400' : 'text-amber-600 dark:text-amber-400'
          }`}>
            ≤ 30j
          </span>
        </div>
      ) : (
        <div className="mt-auto p-2 bg-slate-50 dark:bg-slate-800/30 rounded-lg border border-dashed border-slate-200 dark:border-slate-700/50 flex justify-center items-center">
          <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            Aucune expiration proche
          </span>
        </div>
      )}

    </Card>
  );
};
