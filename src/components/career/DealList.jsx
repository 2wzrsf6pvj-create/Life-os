import React from 'react';
import { AlertCircle, Calendar, MessageSquare, MapPin, ArrowUpDown, Archive, Trophy, XCircle, Heart } from 'lucide-react';
import { isOverdue, formatDueDate, daysSinceLastTouch, dealHealthScore, healthScoreCategory } from '../../lib/dealHelpers';

const HEALTH_DOT = {
  good:   'bg-emerald-500',
  warn:   'bg-amber-500',
  danger: 'bg-rose-500',
};

// Classes couleur par stage. Le label vient de config.cols pour respecter le
// vocabulaire métier (ex. "Nouveaux (Attente Bilan)" pour sante vs "Backlog" pour autre).
const STAGE_CLS = {
  col1: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700',
  col2: 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/50',
  col3: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50',
};
const STAGE_IDX = { col1: 0, col2: 1, col3: 2 };

const SortHeader = ({ label, field, sortBy, sortDir, onSort }) => {
  const active = sortBy === field;
  return (
    <button
      type="button"
      onClick={() => onSort(field)}
      className={`inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider transition-colors ${
        active
          ? 'text-slate-800 dark:text-slate-100'
          : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
      }`}
    >
      {label}
      <ArrowUpDown size={10} className={active ? 'opacity-100' : 'opacity-30'} />
      {active && <span className="text-[9px]">{sortDir === 'asc' ? '↑' : '↓'}</span>}
    </button>
  );
};

const DealList = ({ deals, config, sortBy, sortDir, onSort, onOpenDeal, healthContext }) => {
  if (!deals || deals.length === 0) {
    return (
      <div className="text-center py-16 text-slate-400 dark:text-slate-500">
        <Archive size={28} className="mx-auto mb-2 opacity-50" />
        <p className="text-sm font-bold">{config.emptyLabel} ne correspond aux filtres</p>
      </div>
    );
  }

  const archiveWon  = config.archiveLabels?.won  || 'Gagné';
  const archiveLost = config.archiveLabels?.lost || 'Perdu';
  // Label court par stage = prend les premiers mots de config.cols pour tenir dans un badge
  const shortStageLabel = (stage) => {
    const full = config.cols?.[STAGE_IDX[stage]] || stage;
    // Coupe après " & ", " (", ou 14 caractères pour tenir dans le badge
    return full.split(/\s*[&(]/)[0].trim().slice(0, 14);
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
      {/* Header colonnes — Santé en tête pour pousser au tri par urgence */}
      <div className="hidden md:grid grid-cols-[0.5fr_2fr_1fr_0.8fr_1fr_0.8fr_1fr] gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50">
        <SortHeader label="Santé" field="score"   sortBy={sortBy} sortDir={sortDir} onSort={onSort} />
        <SortHeader label="Nom"   field="name"    sortBy={sortBy} sortDir={sortDir} onSort={onSort} />
        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">Stage</span>
        <SortHeader label="Prix"  field="price"   sortBy={sortBy} sortDir={sortDir} onSort={onSort} />
        <SortHeader label="Échéance"  field="dueDate"   sortBy={sortBy} sortDir={sortDir} onSort={onSort} />
        <SortHeader label="Dernier contact" field="lastTouch" sortBy={sortBy} sortDir={sortDir} onSort={onSort} />
        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 text-right">Action</span>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {deals.map(deal => {
          const badge = deal.archived
            ? deal.archivedAs === 'won'
              ? { label: archiveWon,  cls: 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50', Icon: Trophy }
              : { label: archiveLost, cls: 'bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800/50', Icon: XCircle }
            : { label: shortStageLabel(deal.stage), cls: STAGE_CLS[deal.stage] || STAGE_CLS.col1, Icon: null };
          const overdue = !deal.archived && isOverdue(deal.dueDate);
          const days = daysSinceLastTouch(deal);
          const Icon = badge.Icon;
          const score = dealHealthScore(deal, healthContext);
          const scoreCat = healthScoreCategory(score);

          return (
            <button
              key={deal.id}
              type="button"
              onClick={() => onOpenDeal(deal)}
              className="w-full text-left grid grid-cols-1 md:grid-cols-[0.5fr_2fr_1fr_0.8fr_1fr_0.8fr_1fr] gap-1 md:gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
            >
              {/* Pastille santé */}
              <div className="self-center flex items-center gap-1.5">
                {scoreCat ? (
                  <>
                    <span className={`w-2 h-2 rounded-full ${HEALTH_DOT[scoreCat]}`} />
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">{score}</span>
                  </>
                ) : (
                  <span className="text-slate-300 dark:text-slate-600 text-[11px]">—</span>
                )}
              </div>

              {/* Nom + location mobile */}
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">{deal.name}</p>
                {deal.location && (
                  <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 dark:text-slate-500">
                    <MapPin size={9} /> {deal.location}
                  </span>
                )}
              </div>

              {/* Stage badge */}
              <div>
                <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md border ${badge.cls}`}>
                  {Icon && <Icon size={10} />}
                  {badge.label}
                </span>
              </div>

              {/* Prix */}
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 self-center">
                {deal.price || <span className="text-slate-300 dark:text-slate-600">—</span>}
              </div>

              {/* Échéance */}
              <div className="text-xs self-center">
                {deal.dueDate ? (
                  <span className={`inline-flex items-center gap-1 font-bold ${overdue ? 'text-red-600 dark:text-red-400' : 'text-slate-500 dark:text-slate-400'}`}>
                    {overdue ? <AlertCircle size={11} /> : <Calendar size={11} />}
                    {formatDueDate(deal.dueDate)}
                  </span>
                ) : (
                  <span className="text-slate-300 dark:text-slate-600">—</span>
                )}
              </div>

              {/* Dernier contact */}
              <div className="text-xs self-center flex items-center gap-1.5">
                <span className={`text-[11px] ${
                  days >= 14 ? 'text-red-500 dark:text-red-400 font-bold'
                  : days >= 7 ? 'text-amber-600 dark:text-amber-400 font-semibold'
                  : 'text-slate-400 dark:text-slate-500'
                }`}>
                  {days === 0 ? "Aujourd'hui" : `${days}j`}
                </span>
                {(deal.interactions?.length || 0) > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-400 dark:text-slate-500">
                    <MessageSquare size={9} /> {deal.interactions.length}
                  </span>
                )}
              </div>

              {/* Action courte */}
              <div className="text-xs text-slate-500 dark:text-slate-400 text-left md:text-right self-center truncate">
                {deal.nextAction || <span className="text-slate-300 dark:text-slate-600">—</span>}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default DealList;
