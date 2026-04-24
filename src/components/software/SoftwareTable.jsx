import React from 'react';
import { Edit3, Trash2, ExternalLink, AlertCircle, AlertTriangle, Check } from 'lucide-react';
import { getMonthlyCost, nextRenewalDate } from '../../hooks/useSoftwareEngine';
import { sanitizeUrl } from '../../lib/sanitizeUrl';

// #17 — Vue tableau dense pour un grand nombre d'apps
const daysUntil = (dateStr) => {
  if (!dateStr) return null;
  const target = new Date(dateStr + 'T00:00:00');
  const today  = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today) / 86400000);
};

const STATUS_CLS = {
  'actif'   : 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400',
  'archivé' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400',
  'à tester': 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400',
};

const SoftwareTable = ({
  apps, getActiveSub, onEdit, onDelete,
  selectable, selectedIds, onToggleSelect, onSelectAll,
}) => {
  const allSelected = apps.length > 0 && apps.every(a => selectedIds?.has(a.id));

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700">
            <tr className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
              {selectable && (
                <th className="w-8 p-3">
                  <button
                    type="button"
                    onClick={() => onSelectAll?.(allSelected ? [] : apps.map(a => a.id))}
                    aria-label={allSelected ? 'Tout désélectionner' : 'Tout sélectionner'}
                    className={`w-4 h-4 rounded flex items-center justify-center border-2 transition-all cursor-pointer ${
                      allSelected
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {allSelected && <Check size={10} strokeWidth={3} />}
                  </button>
                </th>
              )}
              <th className="text-left px-4 py-3">Application</th>
              <th className="text-left px-4 py-3 hidden md:table-cell">Catégorie</th>
              <th className="text-left px-4 py-3 hidden lg:table-cell">Rôle</th>
              <th className="text-right px-4 py-3">Coût</th>
              <th className="text-left px-4 py-3 hidden sm:table-cell">Statut</th>
              <th className="text-right px-4 py-3 hidden xl:table-cell">Expire</th>
              <th className="w-24 p-3"></th>
            </tr>
          </thead>
          <tbody>
            {apps.map(app => {
              const sub = getActiveSub(app.name);
              const monthly = sub ? getMonthlyCost(sub.cost, sub.billingCycle) : 0;
              // Pour la sub : on auto-roll la date d'ancrage selon le billingCycle.
              // Pour la licence : date brute (pas de cycle).
              const nextSub = (app.hasSub !== false && app.subExpiry)
                ? nextRenewalDate(app.subExpiry, app.billingCycle || 'monthly')
                : null;
              const expiry = nextSub
                ? nextSub.toISOString().slice(0, 10)
                : (app.licenseExpiry || null);
              const days   = expiry ? daysUntil(expiry) : null;
              const isSelected = selectedIds?.has(app.id);
              const href = sanitizeUrl(app.url);

              return (
                <tr key={app.id}
                  className={`border-b border-slate-100 dark:border-slate-800/60 transition-colors ${
                    isSelected
                      ? 'bg-indigo-50/50 dark:bg-indigo-900/10'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                  }`}
                >
                  {selectable && (
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => onToggleSelect?.(app.id)}
                        aria-pressed={isSelected}
                        aria-label={`${isSelected ? 'Désélectionner' : 'Sélectionner'} ${app.name}`}
                        className={`w-4 h-4 rounded flex items-center justify-center border-2 transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 hover:border-indigo-400'
                        }`}
                      >
                        {isSelected && <Check size={10} strokeWidth={3} />}
                      </button>
                    </td>
                  )}

                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-black text-slate-800 dark:text-slate-100 truncate">
                        {app.name}
                      </span>
                      {days !== null && days < 0 && (
                        <AlertCircle size={11} className="text-red-500 shrink-0" aria-label="Expiré" />
                      )}
                      {days !== null && days >= 0 && days <= 30 && (
                        <AlertTriangle size={11} className="text-amber-500 shrink-0" aria-label="Expire bientôt" />
                      )}
                    </div>
                  </td>

                  <td className="px-4 py-3 hidden md:table-cell">
                    <span className="text-[10px] font-black uppercase tracking-widest text-indigo-500 dark:text-indigo-400">
                      {app.category}
                    </span>
                  </td>

                  <td className="px-4 py-3 hidden lg:table-cell text-xs text-slate-500 dark:text-slate-400 font-medium truncate max-w-xs">
                    {app.role || '—'}
                  </td>

                  <td className="px-4 py-3 text-right tabular-nums">
                    {sub ? (
                      <span className="font-black text-emerald-600 dark:text-emerald-400">
                        {monthly.toFixed(2)} €
                      </span>
                    ) : (
                      <span className="text-slate-300 dark:text-slate-600">—</span>
                    )}
                  </td>

                  <td className="px-4 py-3 hidden sm:table-cell">
                    <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-md ${STATUS_CLS[app.status || 'actif']}`}>
                      {app.status || 'actif'}
                    </span>
                  </td>

                  <td className="px-4 py-3 hidden xl:table-cell text-right text-[10px] font-bold text-slate-400 dark:text-slate-500">
                    {expiry ? new Date(expiry + 'T00:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '—'}
                  </td>

                  <td className="p-3">
                    <div className="flex items-center justify-end gap-0.5">
                      {href && (
                        <a href={href} target="_blank" rel="noopener noreferrer"
                          aria-label={`Ouvrir ${app.name}`}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-lg transition-all cursor-pointer">
                          <ExternalLink size={12} />
                        </a>
                      )}
                      <button type="button" onClick={() => onEdit(app)}
                        aria-label={`Modifier ${app.name}`}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-lg transition-all cursor-pointer">
                        <Edit3 size={12} />
                      </button>
                      <button type="button" onClick={() => onDelete(app.id, app.name)}
                        aria-label={`Supprimer ${app.name}`}
                        className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all cursor-pointer">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default SoftwareTable;
