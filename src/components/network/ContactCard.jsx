import React, { useState } from 'react';
import { ICONS } from '../../utils/icons';
import { getHealthScore, getHealthColor, getDaysSince } from '../../utils/networkUtils';

const { Phone, Mail, Check, AlertCircle, Trash2, CalendarHeart, User } = ICONS;

const ContactCard = ({ contact, theme, onClick, onDelete, onLogInteraction }) => {
  const [avatarError, setAvatarError] = useState(false);

  const lastInteractionDate = contact.interactions?.[contact.interactions.length - 1]?.date
    || contact.lastContact
    || 0;

  const score    = getHealthScore(lastInteractionDate, contact.frequency);
  const isUrgent = score < 30;

  let isMilestoneSoon = false;
  if (contact.milestone?.date) {
    const diffDays = (new Date(contact.milestone.date).getTime() - Date.now()) / 86400000;
    isMilestoneSoon = diffDays >= 0 && diffDays <= 14;
  }

  const stopProp = e => e.stopPropagation();

  // Afficher '—' si jamais contacté, sinon le nombre de jours
  const daysSinceDisplay = lastInteractionDate ? `${getDaysSince(lastInteractionDate)}j` : '—';
  const interactionCount = contact.interactions?.length || 0;

  return (
    <div
      onClick={() => onClick(contact)}
      className={`bg-white dark:bg-slate-900 rounded-3xl p-6 border transition-all duration-300 group flex flex-col h-full relative cursor-pointer hover:-translate-y-1 hover:shadow-xl ${
        isUrgent || isMilestoneSoon
          ? 'border-rose-200 dark:border-rose-800/50 shadow-md shadow-rose-100/50 dark:shadow-none hover:border-rose-300'
          : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700/50 hover:shadow-indigo-100/50'
      }`}
    >
      {/* Header */}
      <div className="flex justify-between items-start mb-4 gap-2">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="relative shrink-0">
            {/* Bug fix : fallback si avatar cassé */}
            {!avatarError && contact.avatar ? (
              <img
                src={contact.avatar}
                alt={contact.name}
                className="w-12 h-12 rounded-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-sm group-hover:border-indigo-100 transition-colors object-cover"
                onError={() => setAvatarError(true)}
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-sm">
                <User size={20} className="text-slate-400 dark:text-slate-500" aria-hidden="true" />
              </div>
            )}
            {isMilestoneSoon ? (
              <div className="absolute -top-1 -right-1 bg-white dark:bg-slate-900 rounded-full p-0.5 shadow-sm animate-bounce">
                <CalendarHeart size={18} className="text-rose-500 fill-rose-100" />
              </div>
            ) : isUrgent ? (
              <div className="absolute -top-1 -right-1 bg-white dark:bg-slate-900 rounded-full p-0.5 shadow-sm animate-pulse">
                <AlertCircle size={18} className="text-rose-500 fill-white" />
              </div>
            ) : null}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <div className={`w-2 h-2 rounded-full shrink-0 ${theme.dot}`} aria-hidden="true" />
              <h3 className="font-bold text-slate-900 dark:text-slate-100 leading-tight truncate group-hover:text-indigo-700 dark:group-hover:text-indigo-400 transition-colors">
                {contact.name}
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium ml-3.5 truncate">{contact.role}</p>
          </div>
        </div>
        <button type="button" onClick={e => { stopProp(e); onDelete(contact.id); }}
          title="Supprimer le contact" aria-label={`Supprimer ${contact.name}`}
          className="text-slate-300 hover:text-rose-500 bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-900/20 p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-all shrink-0 cursor-pointer">
          <Trash2 size={16} aria-hidden="true" />
        </button>
      </div>

      {/* Tags */}
      {(contact.tags || []).length > 0 && (
        <div className="flex flex-wrap gap-1 mb-4">
          {contact.tags.slice(0, 3).map(tag => (
            <span key={tag}
              className="text-[9px] font-black text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md uppercase tracking-wider group-hover:bg-indigo-50 dark:group-hover:bg-indigo-900/20 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
              #{tag}
            </span>
          ))}
          {contact.tags.length > 3 && (
            <span className="text-[9px] font-black text-slate-400 dark:text-slate-500">+{contact.tags.length - 3}</span>
          )}
        </div>
      )}

      {/* Santé / Milestone */}
      {isMilestoneSoon ? (
        <div className="mb-5 bg-rose-50 dark:bg-rose-900/20 rounded-2xl p-4 border border-rose-100 dark:border-rose-800/30 text-rose-700 dark:text-rose-400 pointer-events-none flex items-center gap-3">
          <CalendarHeart size={24} className="shrink-0 opacity-50" aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-[10px] uppercase font-black tracking-widest text-rose-500 mb-0.5">Événement Approche</div>
            <div className="text-sm font-bold truncate leading-tight">{contact.milestone.label}</div>
          </div>
        </div>
      ) : (
        <div className="mb-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4 border border-slate-100 dark:border-slate-700/50 pointer-events-none group-hover:bg-white dark:group-hover:bg-slate-800 group-hover:border-indigo-50 transition-colors">
          <div className="flex justify-between items-end mb-2">
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider">Santé</div>
              <div className={`text-xl font-black ${isUrgent ? 'text-rose-500' : 'text-slate-700 dark:text-slate-200'}`}>{score}%</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] text-slate-400 dark:text-slate-500">
                Dernier : <span className="text-slate-600 dark:text-slate-300 font-bold">{daysSinceDisplay}</span>
              </div>
              <div className="text-[10px] text-slate-400 dark:text-slate-500">
                Obj : <span className="text-slate-600 dark:text-slate-300 font-bold">{contact.frequency ? `${contact.frequency}j` : '—'}</span>
              </div>
              {/* Compteur interactions */}
              {interactionCount > 0 && (
                <div className="text-[9px] text-slate-300 dark:text-slate-600 mt-0.5">
                  {interactionCount} log{interactionCount > 1 ? 's' : ''}
                </div>
              )}
            </div>
          </div>
          <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
            <div className={`h-full transition-all duration-500 ${getHealthColor(score)}`} style={{ width: `${score}%` }} />
          </div>
        </div>
      )}

      {/* Footer actions */}
      <div className="mt-auto flex items-center gap-2">
        {contact.phone && (
          <a href={`tel:${contact.phone}`} onClick={stopProp} aria-label={`Appeler ${contact.name}`}
            className="flex items-center justify-center w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 hover:text-indigo-600 dark:hover:text-indigo-400 hover:border-indigo-200 transition-all shrink-0">
            <Phone size={16} aria-hidden="true" />
          </a>
        )}
        {contact.email && (
          <a href={`mailto:${contact.email}`} onClick={stopProp} aria-label={`Envoyer un email à ${contact.name}`}
            className="flex items-center justify-center w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 hover:text-indigo-600 dark:hover:text-indigo-400 hover:border-indigo-200 transition-all shrink-0">
            <Mail size={16} aria-hidden="true" />
          </a>
        )}
        <button type="button" onClick={e => { stopProp(e); onLogInteraction(contact); }}
          className="flex-1 flex items-center justify-center gap-2 h-10 rounded-xl text-xs font-bold bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 transition-all shadow-sm hover:shadow-indigo-200 active:scale-95 cursor-pointer">
          <Check size={16} strokeWidth={2.5} aria-hidden="true" />
          <span className="hidden sm:inline">Interaction</span>
          <span className="sm:hidden">Log</span>
        </button>
      </div>
    </div>
  );
};

export default ContactCard;