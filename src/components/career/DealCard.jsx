import React, { useState } from 'react';
import { MapPin, Shield, TrendingUp, Users, Calendar, AlertCircle, MessageSquare, Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { findLinkedContact } from '../../lib/careerNetworkBridge';
import { isOverdue, formatDueDate, dealHealthScore, healthScoreCategory } from '../../lib/dealHelpers';

// Classes de pastille santé — couleur selon la catégorie (good/warn/danger).
const HEALTH_CLASS = {
  good:   'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50',
  warn:   'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/50',
  danger: 'bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800/50',
};

const DealCard = ({ deal, active, secure, onMove, onClick, config, healthContext }) => {
  const score    = dealHealthScore(deal, healthContext);
  const category = healthScoreCategory(score);

  // Fix #3 : Détection du drag pour ne pas déclencher onClick après un glissement
  const [isDragging, setIsDragging] = useState(false);

  // Lien Career → Network : résout le contact courant (ou null si supprimé)
  const [contacts] = useLocalStorage('life_os_contacts_v2', []);
  const linkedContact = findLinkedContact(deal, contacts);

  const handleDragStart = (e) => {
    e.dataTransfer.setData('dealId', deal.id.toString());
    setIsDragging(true);
  };

  const handleDragEnd = () => {
    setIsDragging(false);
  };

  const handleClick = () => {
    if (!isDragging && onClick) onClick();
  };

  // Fix #2 : Couleur active footer calculée proprement sans double replace inutile
  const activeFooterClass = active && config.colColors?.[1]
    ? config.colColors[1].replace('100', '50') + ' -mx-4 -mb-4 p-4 rounded-b-xl'
    : '';

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onClick={handleClick}
      className="bg-white dark:bg-slate-900 p-4 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 hover:shadow-md dark:hover:border-slate-700 transition-all group relative animate-in fade-in slide-in-from-bottom-2 duration-300 cursor-pointer"
    >

      {/* Header : nom + pastille santé si actif (score null si archivé) */}
      <div className="flex justify-between items-start mb-2 gap-2">
        <div className="font-bold text-slate-800 dark:text-slate-100 transition-colors min-w-0 truncate">{linkedContact?.name || deal.name}</div>
        {category && (
          <span
            title={`Santé : ${score}/100`}
            className={`shrink-0 inline-flex items-center gap-1 text-[9px] font-black px-1.5 py-0.5 rounded-md border ${HEALTH_CLASS[category]}`}
          >
            <Heart size={8} className="fill-current" /> {score}
          </span>
        )}
      </div>

      {/* Badge contact lié (Network) */}
      {linkedContact && (
        <Link
          to="/network"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-900/30 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 border border-indigo-100 dark:border-indigo-800/50 rounded-md px-1.5 py-0.5 mb-2 transition-colors"
          title="Ouvrir dans Network"
        >
          <Users size={9} /> Contact lié
        </Link>
      )}

      {/* Info standard : masquée si location ET price sont vides */}
      {(deal.location || deal.price) && (
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-3 transition-colors">
          {deal.location && <><MapPin size={12} /> {deal.location}</>}
          {deal.location && deal.price && <span className="text-slate-300 dark:text-slate-600">•</span>}
          {deal.price && <span className="font-semibold text-slate-700 dark:text-slate-200">{deal.price}</span>}
        </div>
      )}

      {/* Champs sur-mesure du métier : rendu uniquement si au moins un champ est rempli */}
      {config.customFields?.some(f => deal[f.id]) && (
        <div className="flex flex-col gap-1.5 mb-3 bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-lg border border-slate-100 dark:border-slate-700/50 transition-colors">
          {config.customFields.map(field => {
            if (deal[field.id]) {
              return (
                <div key={field.id} className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase flex justify-between items-center">
                  <span>{field.label}</span>
                  <span className={`${config.colorTheme} text-right ml-2 truncate`}>{deal[field.id]}</span>
                </div>
              );
            }
            return null;
          })}
        </div>
      )}

      {/* Tags */}
      <div className="flex flex-wrap gap-1 mb-3">
        {deal.tags && deal.tags.map(tag => (
          <span key={tag} className="px-1.5 py-0.5 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-300 text-[10px] font-medium rounded border border-slate-200 dark:border-slate-700 shadow-sm transition-colors">
            {tag}
          </span>
        ))}
      </div>

      {/* Badges d'état : dueDate + interactions */}
      {(deal.dueDate || (deal.interactions?.length > 0)) && (
        <div className="flex flex-wrap items-center gap-1.5 mb-3 -mt-1">
          {deal.dueDate && (() => {
            const overdue = isOverdue(deal.dueDate);
            return (
              <span className={`inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-md border transition-colors ${
                overdue
                  ? 'bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 border-red-200 dark:border-red-800/50'
                  : 'bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
              }`}>
                {overdue ? <AlertCircle size={9} /> : <Calendar size={9} />}
                {formatDueDate(deal.dueDate)}
              </span>
            );
          })()}
          {deal.interactions?.length > 0 && (
            <span className="inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 transition-colors">
              <MessageSquare size={9} /> {deal.interactions.length}
            </span>
          )}
        </div>
      )}

      {/* Footer */}
      {/* Fix #2 : Classe active calculée proprement */}
      <div className={`mt-3 pt-3 border-t border-slate-50 dark:border-slate-800 flex justify-between items-center transition-colors ${activeFooterClass}`}>
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 min-w-0 transition-colors">
          {secure
            ? <Shield size={14} className="text-green-500 dark:text-green-400 shrink-0" />
            : deal.nextAction
              ? <TrendingUp size={14} className={active ? `${config.colorTheme} shrink-0` : 'text-slate-400 dark:text-slate-500 shrink-0'} />
              : null
          }
          {/* Fix #4 : Troncature relative plutôt que hardcodée */}
          {deal.nextAction && (
            <span className="truncate max-w-[40%] md:max-w-[120px]">{deal.nextAction}</span>
          )}
        </div>

        {!secure && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (onMove) onMove();
            }}
            className={`text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 hover:${config.colorTheme} px-2 py-1 rounded transition-colors`}
          >
            Suivant →
          </button>
        )}
      </div>
    </div>
  );
};

export default DealCard;