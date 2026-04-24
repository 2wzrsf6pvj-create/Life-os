import React, { useState, useEffect } from 'react';
import { X, Check } from 'lucide-react';

const COLORS = [
  'bg-blue-600', 'bg-emerald-600', 'bg-purple-600', 'bg-rose-600',
  'bg-amber-600', 'bg-red-600', 'bg-indigo-600', 'bg-slate-700',
];

const ICONS = [
  { key: 'book-open',    label: 'Livre'    },
  { key: 'brain',        label: 'Pensée'   },
  { key: 'globe',        label: 'Monde'    },
  { key: 'landmark',     label: 'Institutions' },
  { key: 'flask',        label: 'Science'  },
  { key: 'database',     label: 'Tech'     },
  { key: 'palette',      label: 'Art'      },
  { key: 'briefcase',    label: 'Business' },
  { key: 'compass',      label: 'Exploration' },
];

const AddDomainModal = ({ isOpen, onClose, onSubmit, getIcon }) => {
  const [title, setTitle]       = useState('');
  const [description, setDesc]  = useState('');
  const [icon, setIcon]         = useState('book-open');
  const [color, setColor]       = useState('bg-blue-600');

  useEffect(() => {
    if (!isOpen) return;
    setTitle(''); setDesc(''); setIcon('book-open'); setColor('bg-blue-600');
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const canSubmit = !!title.trim();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    onSubmit({ title: title.trim(), description: description.trim(), icon, color });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/40 dark:bg-slate-950/80 backdrop-blur-sm"
        onClick={onClose}
      />
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl shadow-2xl relative z-10 overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-transparent dark:border-slate-800"
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-bold text-lg text-slate-800 dark:text-white">
            Nouveau domaine de connaissance
          </h3>
          <button
            type="button" onClick={onClose} aria-label="Fermer"
            className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <div>
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5 block">
              Titre
            </label>
            <input
              type="text" autoFocus value={title} onChange={(e) => setTitle(e.target.value)}
              placeholder="Rust, Droit fiscal, Physique quantique..."
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg outline-none focus:border-blue-400 dark:focus:border-blue-500 text-slate-800 dark:text-white placeholder:text-slate-400 transition-colors"
            />
          </div>

          <div>
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5 block">
              Description (optionnel)
            </label>
            <input
              type="text" value={description} onChange={(e) => setDesc(e.target.value)}
              placeholder="Une phrase pour te rappeler pourquoi"
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg outline-none focus:border-blue-400 dark:focus:border-blue-500 text-slate-800 dark:text-white placeholder:text-slate-400 transition-colors"
            />
          </div>

          {/* Icon picker */}
          <div>
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5 block">
              Icône
            </label>
            <div className="grid grid-cols-5 gap-2">
              {ICONS.map((opt) => (
                <button
                  key={opt.key} type="button" onClick={() => setIcon(opt.key)}
                  title={opt.label}
                  className={`p-2.5 rounded-lg border transition-all flex items-center justify-center ${
                    icon === opt.key
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 text-slate-400 hover:border-blue-300'
                  }`}
                >
                  {getIcon(opt.key, 16)}
                </button>
              ))}
            </div>
          </div>

          {/* Color picker */}
          <div>
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5 block">
              Couleur
            </label>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <button
                  key={c} type="button" onClick={() => setColor(c)}
                  aria-label={c}
                  className={`w-8 h-8 rounded-lg ${c} transition-all flex items-center justify-center shadow-sm ${
                    color === c ? 'ring-2 ring-offset-2 ring-blue-400 dark:ring-offset-slate-900' : 'opacity-80 hover:opacity-100'
                  }`}
                >
                  {color === c && <Check size={14} strokeWidth={3} className="text-white" />}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex gap-2 justify-end">
          <button
            type="button" onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            Annuler
          </button>
          <button
            type="submit" disabled={!canSubmit}
            className="px-4 py-2 text-xs font-bold bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Créer le domaine
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddDomainModal;
