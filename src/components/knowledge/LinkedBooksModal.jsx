import React, { useState, useEffect, useMemo } from 'react';
import { X, BookOpen, Check, Search, Sparkles } from 'lucide-react';
import { useLocalStorage } from '../../hooks/useLocalStorage';

const STATUS_COLORS = {
  'À lire':   'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400',
  'En cours': 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400',
  'Lu':       'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400',
};

const LinkedBooksModal = ({ isOpen, onClose, domain, onSave }) => {
  // Lecture directe du mental_library — source unique avec le module Mental
  const [library] = useLocalStorage('mental_library', []);

  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(new Set());

  // Init la sélection aux IDs déjà liés
  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setSelected(new Set(domain?.linkedBookIds ?? []));

    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, onClose, domain]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return library;
    return library.filter((b) =>
      (b.title || '').toLowerCase().includes(q) ||
      (b.author || '').toLowerCase().includes(q) ||
      (b.tag || '').toLowerCase().includes(q),
    );
  }, [library, query]);

  if (!isOpen) return null;

  const toggle = (bookId) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(bookId)) next.delete(bookId);
      else next.add(bookId);
      return next;
    });
  };

  const handleSave = () => {
    onSave(Array.from(selected));
    onClose();
  };

  const selectedCount = selected.size;
  const hasLibrary = library.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/40 dark:bg-slate-950/80 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-2xl shadow-2xl relative z-10 overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[85vh] flex flex-col border border-transparent dark:border-slate-800">

        {/* Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 shrink-0">
          <div className="flex justify-between items-start mb-3">
            <div>
              <h3 className="font-bold text-lg text-slate-800 dark:text-white flex items-center gap-2">
                <BookOpen size={18} className="text-blue-600 dark:text-blue-400" />
                Livres liés à <span className="text-blue-600 dark:text-blue-400">{domain?.title}</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Sélectionne les livres de ta bibliothèque pertinents pour ce domaine.
              </p>
            </div>
            <button
              type="button" onClick={onClose} aria-label="Fermer"
              className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500"
            >
              <X size={18} />
            </button>
          </div>

          {hasLibrary && (
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filtrer par titre, auteur, tag..."
                className="w-full pl-9 pr-4 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:border-blue-400 text-slate-800 dark:text-slate-200 placeholder:text-slate-400"
              />
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-2">
          {!hasLibrary ? (
            <div className="text-center py-10">
              <Sparkles size={32} className="text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-500 dark:text-slate-400">
                Ta bibliothèque est vide
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-xs mx-auto">
                Ajoute des livres depuis le module <strong>Mental</strong> → <strong>L'Atelier</strong>, ils apparaîtront ici.
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-8">
              Aucun livre ne correspond à «&nbsp;{query}&nbsp;».
            </p>
          ) : (
            filtered.map((book) => {
              const isSelected = selected.has(book.id);
              const statusColor = STATUS_COLORS[book.status] ?? STATUS_COLORS['À lire'];
              return (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => toggle(book.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition-all ${
                    isSelected
                      ? 'border-blue-400 dark:border-blue-600 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-800/50 hover:border-blue-200 dark:hover:border-blue-700/50'
                  }`}
                >
                  <div className={`shrink-0 w-4 h-4 rounded border-2 flex items-center justify-center transition-all ${
                    isSelected
                      ? 'border-blue-500 bg-blue-500 text-white'
                      : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                  }`}>
                    {isSelected && <Check size={10} strokeWidth={3.5} />}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">
                        {book.title}
                      </span>
                      {book.author && (
                        <span className="text-[11px] text-slate-500 dark:text-slate-500 truncate">
                          · {book.author}
                        </span>
                      )}
                    </div>
                    {book.tag && (
                      <span className="text-[10px] text-slate-400 dark:text-slate-500">
                        {book.tag}
                      </span>
                    )}
                  </div>

                  <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusColor}`}>
                    {book.status || 'À lire'}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex items-center justify-between gap-3 shrink-0">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            {selectedCount} livre{selectedCount > 1 ? 's' : ''} lié{selectedCount > 1 ? 's' : ''}
          </span>

          <div className="flex gap-2">
            <button
              type="button" onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              Annuler
            </button>
            <button
              type="button" onClick={handleSave}
              className="px-4 py-2 text-xs font-bold bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
            >
              Enregistrer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LinkedBooksModal;
