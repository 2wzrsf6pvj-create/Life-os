import React, { useMemo, useState, useEffect } from 'react';
import { X, Zap, Coffee, Trash2, Filter, Check } from 'lucide-react';
import { POMODORO_MODES, uniqueTags } from '../../../lib/pomodoro';

const formatDuration = (sec) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m === 0) return `${s}s`;
  if (s === 0) return `${m} min`;
  return `${m}m${s < 10 ? '0' : ''}${s}`;
};

const formatDayLabel = (timestamp) => {
  const d = new Date(timestamp);
  const today = new Date();
  const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
  const isSameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  if (isSameDay(d, today))     return "Aujourd'hui";
  if (isSameDay(d, yesterday)) return 'Hier';
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
};

const dayKey = (timestamp) => {
  const d = new Date(timestamp);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

const PomodoroHistoryModal = ({ isOpen, onClose, sessions, setSessions }) => {
  const [tagFilter,          setTagFilter]          = useState(null);
  const [confirmClearAll,    setConfirmClearAll]    = useState(false);

  const tags = useMemo(() => uniqueTags(sessions), [sessions]);

  const filtered = useMemo(() => {
    if (!tagFilter) return sessions;
    return sessions.filter(s => s.tag === tagFilter);
  }, [sessions, tagFilter]);

  const grouped = useMemo(() => {
    const byDay = new Map();
    [...filtered].sort((a, b) => b.startedAt - a.startedAt).forEach(s => {
      const key = dayKey(s.startedAt);
      if (!byDay.has(key)) byDay.set(key, []);
      byDay.get(key).push(s);
    });
    return Array.from(byDay.entries()).map(([key, sess]) => ({
      key,
      label: formatDayLabel(sess[0].startedAt),
      sessions: sess,
      workCount: sess.filter(s => s.mode === POMODORO_MODES.WORK && s.completed).length,
      workSeconds: sess.filter(s => s.mode === POMODORO_MODES.WORK && s.completed).reduce((a, s) => a + s.durationSec, 0),
    }));
  }, [filtered]);

  const deleteSession = (id) => setSessions(prev => prev.filter(s => s.id !== id));
  const clearAll = () => {
    setSessions([]);
    setConfirmClearAll(false);
  };

  // Reset l'état de confirmation quand la modale se referme
  useEffect(() => {
    if (!isOpen) setConfirmClearAll(false);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-lg max-h-[85vh] border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-200 flex flex-col overflow-hidden">

        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div>
            <h2 className="font-black text-slate-900 dark:text-white">Historique Pomodoro</h2>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">{sessions.length} session{sessions.length > 1 ? 's' : ''} enregistrée{sessions.length > 1 ? 's' : ''}</p>
          </div>
          <button type="button" onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer">
            <X size={16} />
          </button>
        </div>

        {/* Filtre par tag */}
        {tags.length > 0 && (
          <div className="px-6 py-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                <Filter size={10} /> Tag :
              </span>
              <button type="button" onClick={() => setTagFilter(null)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                  !tagFilter
                    ? 'bg-slate-900 dark:bg-slate-700 text-white border-slate-900 dark:border-slate-600'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-slate-400'
                }`}>
                Tous
              </button>
              {tags.map(tag => (
                <button key={tag} type="button" onClick={() => setTagFilter(tagFilter === tag ? null : tag)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                    tagFilter === tag
                      ? 'bg-purple-600 text-white border-purple-600'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-purple-300 dark:hover:border-purple-700'
                  }`}>
                  {tag}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {grouped.length === 0 ? (
            <div className="text-center py-12 text-sm text-slate-400 dark:text-slate-500">
              {sessions.length === 0
                ? 'Aucune session enregistrée. Lance ton premier Pomodoro.'
                : 'Aucune session ne correspond à ce filtre.'}
            </div>
          ) : (
            grouped.map(group => (
              <div key={group.key} className="mb-6 last:mb-0">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-widest">{group.label}</h3>
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">
                    {group.workCount} pomodori · {Math.round(group.workSeconds / 60)} min
                  </span>
                </div>
                <div className="space-y-1.5">
                  {group.sessions.map(s => {
                    const isWork  = s.mode === POMODORO_MODES.WORK;
                    const Icon    = isWork ? Zap : Coffee;
                    const time    = new Date(s.startedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
                    return (
                      <div key={s.id} className={`group flex items-center gap-3 p-2.5 rounded-xl border transition-colors ${
                        !s.completed
                          ? 'bg-slate-50/50 dark:bg-slate-800/30 border-slate-100 dark:border-slate-800'
                          : isWork
                            ? 'bg-amber-50/50 dark:bg-amber-900/10 border-amber-100 dark:border-amber-800/30'
                            : 'bg-emerald-50/50 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-800/30'
                      }`}>
                        <div className={`p-1.5 rounded-lg shrink-0 ${
                          !s.completed
                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500'
                            : isWork
                              ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400'
                              : 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'
                        }`}>
                          <Icon size={11} strokeWidth={2.5} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{formatDuration(s.durationSec)}</span>
                            {s.tag && (
                              <span className="text-[9px] font-bold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20 border border-purple-100 dark:border-purple-800/30 rounded px-1.5 py-0.5 truncate max-w-36">
                                {s.tag}
                              </span>
                            )}
                            {s.completed && <Check size={10} className="text-emerald-500 dark:text-emerald-400 shrink-0" />}
                          </div>
                          <p className="text-[10px] text-slate-400 dark:text-slate-500">{time} · {isWork ? 'Focus' : s.mode === POMODORO_MODES.LONG_BREAK ? 'Pause longue' : 'Pause courte'}{!s.completed && ' · interrompu'}</p>
                        </div>
                        <button type="button" onClick={() => deleteSession(s.id)}
                          title="Supprimer"
                          className="p-1.5 text-slate-300 dark:text-slate-600 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg opacity-0 group-hover:opacity-100 transition-all cursor-pointer">
                          <Trash2 size={12} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {sessions.length > 0 && (
          <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex items-center justify-end shrink-0">
            {confirmClearAll ? (
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Effacer {sessions.length} session{sessions.length > 1 ? 's' : ''} ?</span>
                <button type="button" onClick={() => setConfirmClearAll(false)}
                  className="text-[11px] font-bold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 px-3 py-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer">
                  Annuler
                </button>
                <button type="button" onClick={clearAll}
                  className="text-[11px] font-bold text-white bg-rose-500 hover:bg-rose-600 px-3 py-1.5 rounded-lg transition-colors cursor-pointer">
                  Confirmer
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirmClearAll(true)}
                className="text-[11px] font-bold text-rose-500 hover:text-rose-600 dark:text-rose-400 dark:hover:text-rose-300 transition-colors cursor-pointer">
                Effacer tout l'historique
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PomodoroHistoryModal;
