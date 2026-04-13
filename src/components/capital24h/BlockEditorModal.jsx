import React, { useEffect, useRef } from 'react';
import { Edit3, X, Check, Trash2, Clock } from 'lucide-react';

const addMinutes = (timeStr, minsToAdd) => {
  const [h, m] = timeStr.split(':').map(Number);
  let newM = m + minsToAdd;
  let newH = h + Math.floor(newM / 60);
  newM = newM % 60;
  if (newM < 0) { newM += 60; newH -= 1; }
  newH = newH % 24;
  if (newH < 0) { newH += 24; }
  return `${String(newH).padStart(2, '0')}:${String(newM).padStart(2, '0')}`;
};

// ── Map couleurs statiques (Tailwind purge-safe) ─────────────────
const DOT_COLORS = {
  slate:   'bg-slate-500',   red:     'bg-red-500',
  orange:  'bg-orange-500',  amber:   'bg-amber-500',
  emerald: 'bg-emerald-500', teal:    'bg-teal-500',
  blue:    'bg-blue-500',    indigo:  'bg-indigo-500',
  purple:  'bg-purple-500',  rose:    'bg-rose-500',
};

const ICON_TEXT = {
  slate:   'text-slate-600 dark:text-slate-400',
  red:     'text-red-600 dark:text-red-400',
  orange:  'text-orange-600 dark:text-orange-400',
  amber:   'text-amber-600 dark:text-amber-400',
  emerald: 'text-emerald-600 dark:text-emerald-400',
  teal:    'text-teal-600 dark:text-teal-400',
  blue:    'text-blue-600 dark:text-blue-400',
  indigo:  'text-indigo-600 dark:text-indigo-400',
  purple:  'text-purple-600 dark:text-purple-400',
  rose:    'text-rose-600 dark:text-rose-400',
};

const ICON_RING = {
  slate:   'ring-slate-400',   red:     'ring-red-400',
  orange:  'ring-orange-400',  amber:   'ring-amber-400',
  emerald: 'ring-emerald-400', teal:    'ring-teal-400',
  blue:    'ring-blue-400',    indigo:  'ring-indigo-400',
  purple:  'ring-purple-400',  rose:    'ring-rose-400',
};

const BlockEditorModal = ({
  editingBlock,
  setEditingBlock,
  handleSaveBlock,
  handleDeleteBlock,
  AVAILABLE_COLORS,
  AVAILABLE_ICONS,
  ICON_MAP,
  calculateHours,
}) => {
  const titleInputRef = useRef(null);

  useEffect(() => {
    if (editingBlock?.isNew && titleInputRef.current) {
      titleInputRef.current.focus();
    }
  }, [editingBlock]);

  if (!editingBlock) return null;

  const currentDuration = calculateHours(editingBlock.startTime, editingBlock.endTime);

  const adjustEndTime = (mins) => {
    setEditingBlock({ ...editingBlock, endTime: addMinutes(editingBlock.endTime, mins) });
  };

  const activeColor = editingBlock.color || 'indigo';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm animate-in fade-in">
      {/* ✅ dark:bg-slate-900 ajouté */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 shadow-2xl w-full max-w-md mx-4 animate-in zoom-in-95 max-h-[90vh] overflow-y-auto border border-slate-100 dark:border-slate-800">

        {/* EN-TÊTE */}
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Edit3 size={20} className="text-indigo-500" />
            {editingBlock.isNew ? 'Créer un bloc' : 'Modifier le bloc'}
          </h3>
          <div className="flex items-center gap-2">
            {!editingBlock.isNew && editingBlock.type !== 'sport' && (
              <button type="button" onClick={handleDeleteBlock}
                className="p-2 text-rose-500 bg-rose-50 dark:bg-rose-900/20 hover:bg-rose-100 dark:hover:bg-rose-900/40 rounded-full transition-colors">
                <Trash2 size={16} />
              </button>
            )}
            <button type="button" onClick={() => setEditingBlock(null)}
              className="p-2 text-slate-400 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors">
              <X size={16} />
            </button>
          </div>
        </div>

        {/* FORMULAIRE */}
        <form onSubmit={handleSaveBlock} className="space-y-5">

          {/* TITRE */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1 block">
              Titre de l'activité
            </label>
            <input
              ref={titleInputRef}
              type="text"
              value={editingBlock.title}
              disabled={editingBlock.type === 'sport'}
              onChange={e => setEditingBlock({ ...editingBlock, title: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 transition-shadow"
            />
            {editingBlock.type === 'sport' && (
              <p className="text-[10px] text-slate-400 mt-1">
                Le titre de ce bloc est synchronisé automatiquement avec votre OS Santé.
              </p>
            )}
          </div>

          {/* HEURES */}
          <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/50">
            <div className="flex justify-between items-center mb-3">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                Créneau horaire
              </label>
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 rounded-lg text-xs font-black shadow-sm">
                <Clock size={14} /> {currentDuration}h allouées
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 mb-1 block">Début</span>
                <input type="time" value={editingBlock.startTime}
                  onChange={e => setEditingBlock({ ...editingBlock, startTime: e.target.value })}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
                />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 mb-1 block">Fin</span>
                <input type="time" value={editingBlock.endTime}
                  onChange={e => setEditingBlock({ ...editingBlock, endTime: e.target.value })}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
                />
                <div className="flex justify-between gap-1.5 mt-2">
                  {[15, 30, 60].map(m => (
                    <button key={m} type="button" onClick={() => adjustEndTime(m)}
                      className="flex-1 py-1 bg-indigo-50/50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800/40 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 rounded-md text-[10px] font-bold transition-colors">
                      +{m < 60 ? `${m}m` : '1h'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* COULEURS — ✅ classes statiques via DOT_COLORS */}
          {editingBlock.type !== 'sport' && (
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2 block">
                Couleur
              </label>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_COLORS.map(color => (
                  <button key={color} type="button"
                    onClick={() => setEditingBlock({ ...editingBlock, color })}
                    className={`w-8 h-8 rounded-full border-2 transition-all ${DOT_COLORS[color] ?? 'bg-slate-500'}
                      ${editingBlock.color === color
                        ? 'border-slate-900 dark:border-white scale-110 shadow-md'
                        : 'border-transparent hover:scale-105 opacity-50 hover:opacity-100'
                      }`}
                    title={color}
                  />
                ))}
              </div>
            </div>
          )}

          {/* ICÔNES — ✅ classes statiques via ICON_TEXT + ICON_RING */}
          {editingBlock.type !== 'sport' && (
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2 block">
                Icône
              </label>
              <div className="flex flex-wrap gap-2 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                {AVAILABLE_ICONS.map(iconName => {
                  const IconComponent = ICON_MAP[iconName];
                  if (!IconComponent) return null;
                  const isSelected = editingBlock.iconName === iconName;
                  return (
                    <button key={iconName} type="button"
                      onClick={() => setEditingBlock({ ...editingBlock, iconName })}
                      className={`p-2 rounded-xl transition-all ${
                        isSelected
                          ? `bg-white dark:bg-slate-900 ${ICON_TEXT[activeColor] ?? ICON_TEXT.indigo} ring-2 ${ICON_RING[activeColor] ?? ICON_RING.indigo} shadow-sm scale-110`
                          : 'text-slate-400 dark:text-slate-500 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-300 hover:shadow-sm'
                      }`}
                      title={iconName}
                    >
                      <IconComponent size={20} />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* BOUTON VALIDATION */}
          <div className="pt-2">
            <button type="submit"
              className="w-full py-3.5 bg-indigo-600 text-white font-black rounded-xl shadow-lg shadow-indigo-500/30 hover:bg-indigo-700 hover:scale-[1.02] active:scale-95 transition-all flex justify-center items-center gap-2">
              <Check size={18} strokeWidth={3} />
              {editingBlock.isNew ? 'Créer le bloc' : 'Valider les modifications'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BlockEditorModal;