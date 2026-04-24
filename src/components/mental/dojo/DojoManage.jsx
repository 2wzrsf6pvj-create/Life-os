import React, { useState, useMemo } from 'react';
import { Eye, EyeOff, Trash2, Check, X, AlertCircle, Edit2, Save, Plus, Tag, Search, Eraser, BrainCircuit } from 'lucide-react';

const DojoManage = ({ flashcards = [], setFlashcards }) => {
  const [filterTag,       setFilterTag]       = useState('all');
  const [showSuspended,   setShowSuspended]   = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [editingCard,     setEditingCard]     = useState(null);
  const [editTagInput,        setEditTagInput]        = useState('');
  const [editTagDropdownOpen, setEditTagDropdownOpen] = useState(false);

  // ── Recherche par texte ────────────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState('');

  // ── Confirmation purge suspendues ─────────────────────────────────────────
  const [confirmPurge, setConfirmPurge] = useState(false);

  const allTags = [...new Set(flashcards.flatMap(c => c.tags || [c.category || 'General']))].sort();

  // Cartes filtrées — suspendues, tag, et recherche plein-texte
  const filteredCards = useMemo(() => {
    let result = flashcards
      .filter(c => showSuspended ? true : !c.suspended)
      .filter(c => filterTag === 'all' ? true : (c.tags || [c.category || 'General']).includes(filterTag));

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      result = result.filter(c =>
        c.front?.toLowerCase().includes(q) ||
        c.back?.toLowerCase().includes(q) ||
        (c.tags || [c.category || 'General']).some(t => t.toLowerCase().includes(q))
      );
    }
    return result;
  }, [flashcards, showSuspended, filterTag, searchQuery]);

  const suspendedCount = flashcards.filter(c => c.suspended).length;

  const toggleSuspend = (id) =>
    setFlashcards(prev => prev.map(c => c.id === id ? { ...c, suspended: !c.suspended } : c));

  const deleteCard = (id) => {
    setFlashcards(prev => prev.filter(c => c.id !== id));
    setConfirmDeleteId(null);
  };

  // Purge de toutes les cartes suspendues
  const purgeSuspended = () => {
    setFlashcards(prev => prev.filter(c => !c.suspended));
    setConfirmPurge(false);
    setShowSuspended(false);
  };

  const openEdit = (card) => {
    setEditingCard({ ...card, tags: card.tags || [card.category || 'General'] });
    setEditTagInput('');
    setEditTagDropdownOpen(false);
  };

  const handleAddEditTag = (tag) => {
    const clean = tag.trim();
    if (!clean || (editingCard?.tags || []).includes(clean)) return;
    setEditingCard(prev => ({ ...prev, tags: [...(prev.tags || []), clean] }));
    setEditTagInput('');
    setEditTagDropdownOpen(false);
  };

  const handleRemoveEditTag = (tagToRemove) => {
    setEditingCard(prev => ({ ...prev, tags: (prev.tags || []).filter(t => t !== tagToRemove) }));
  };

  const handleEditTagKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (editTagInput.trim()) handleAddEditTag(editTagInput);
    } else if (e.key === 'Backspace' && !editTagInput && (editingCard?.tags || []).length > 0) {
      handleRemoveEditTag(editingCard.tags[editingCard.tags.length - 1]);
    }
  };

  const editAvailableTags = allTags.filter(t =>
    !(editingCard?.tags || []).includes(t) &&
    t.toLowerCase().includes(editTagInput.toLowerCase())
  );

  const saveEdit = (e) => {
    e.preventDefault();
    if (!editingCard.front.trim() || !editingCard.back.trim()) return;
    const tagsArray = (editingCard.tags || []).filter(Boolean);
    const finalTags = tagsArray.length ? tagsArray : ['General'];
    setFlashcards(prev => prev.map(c =>
      c.id === editingCard.id
        ? { ...c, front: editingCard.front, back: editingCard.back, tags: finalTags, category: finalTags[0] }
        : c
    ));
    setEditingCard(null);
  };

  const formatReviewDate = (timestamp) => {
    const date    = new Date(timestamp);
    const now     = new Date();
    const dateDay  = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const todayDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (dateDay.getTime() === todayDay.getTime()) return { text: "Aujourd'hui", isDue: true };
    if (dateDay.getTime() < todayDay.getTime())  return { text: "En retard",   isDue: true };
    return { text: date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }), isDue: false };
  };

  const isFiltered = searchQuery.trim() || filterTag !== 'all' || showSuspended;

  return (
    <div className="flex flex-col gap-4 animate-in fade-in duration-300 relative">

      {/* MODALE D'ÉDITION */}
      {editingCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 animate-in zoom-in-95">
            <div className="flex justify-between items-center mb-5">
              <h3 className="font-bold text-lg text-slate-800 dark:text-white flex items-center gap-2">
                <Edit2 size={18} className="text-purple-500" /> Modifier la carte
              </h3>
              {/* FIX — cursor-pointer */}
              <button type="button" onClick={() => setEditingCard(null)}
                className="cursor-pointer text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-1 rounded-lg transition-colors">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={saveEdit} className="space-y-4">
              {/* Tags */}
              <div className="relative">
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 transition-colors">
                  <Tag size={12} className="inline mr-1" />Tags *
                </label>
                <div className="min-h-[48px] p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl flex flex-wrap gap-2 focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:border-purple-400 dark:focus-within:border-purple-500 transition-colors cursor-text"
                  onClick={() => document.getElementById('edit-tag-input').focus()}>
                  {(editingCard.tags || []).map(tag => (
                    <span key={tag} className="flex items-center gap-1 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 px-2.5 py-1 rounded-lg text-xs font-bold border border-purple-200 dark:border-purple-800/50 transition-colors">
                      {tag}
                      <X size={12} className="cursor-pointer hover:text-purple-900 dark:hover:text-purple-200" onClick={(e) => { e.stopPropagation(); handleRemoveEditTag(tag); }} />
                    </span>
                  ))}
                  <input id="edit-tag-input" type="text"
                    placeholder={(editingCard.tags || []).length === 0 ? "Sélectionner ou taper un tag..." : ""}
                    className="flex-1 bg-transparent border-none outline-none text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 min-w-[120px]"
                    value={editTagInput}
                    onChange={e => { setEditTagInput(e.target.value); setEditTagDropdownOpen(true); }}
                    onFocus={() => setEditTagDropdownOpen(true)}
                    onBlur={() => setTimeout(() => setEditTagDropdownOpen(false), 200)}
                    onKeyDown={handleEditTagKeyDown}
                  />
                </div>
                {editTagDropdownOpen && (editAvailableTags.length > 0 || editTagInput.trim()) && (
                  <div className="absolute top-[calc(100%+4px)] left-0 right-0 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 max-h-48 overflow-y-auto animate-in fade-in slide-in-from-top-1">
                    {editAvailableTags.map(tag => (
                      <div key={tag} onClick={() => handleAddEditTag(tag)}
                        className="cursor-pointer px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm text-slate-700 dark:text-slate-300 font-medium transition-colors border-b border-slate-100 dark:border-slate-700/50 last:border-0">
                        {tag}
                      </div>
                    ))}
                    {editTagInput.trim() && !editAvailableTags.includes(editTagInput.trim()) && (
                      <div onClick={() => handleAddEditTag(editTagInput)}
                        className="cursor-pointer px-4 py-2.5 hover:bg-purple-50 dark:hover:bg-purple-900/20 text-sm text-purple-600 dark:text-purple-400 font-bold transition-colors flex items-center gap-2">
                        <Plus size={14} /> Créer "{editTagInput.trim()}"
                      </div>
                    )}
                  </div>
                )}
                <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1.5 transition-colors">Sélectionne un tag existant ou tape-en un nouveau puis appuie sur Entrée.</p>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Face (Question)</label>
                <textarea className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm dark:text-white outline-none focus:border-purple-400 resize-none h-20 transition-colors"
                  value={editingCard.front} onChange={e => setEditingCard({ ...editingCard, front: e.target.value })} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Dos (Réponse — Markdown supporté)</label>
                <textarea className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm dark:text-white outline-none focus:border-purple-400 resize-none h-32 font-mono transition-colors"
                  value={editingCard.back} onChange={e => setEditingCard({ ...editingCard, back: e.target.value })} />
              </div>

              <div className="flex gap-2 pt-2">
                {/* FIX — cursor-pointer */}
                <button type="button" onClick={() => setEditingCard(null)}
                  className="cursor-pointer flex-1 py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl font-bold text-sm transition-colors">
                  Annuler
                </button>
                <button type="submit" disabled={(editingCard.tags || []).length === 0}
                  className="cursor-pointer flex-1 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                  <Save size={16} /> Sauvegarder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRMATION PURGE */}
      {confirmPurge && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 animate-in zoom-in-95">
            <h3 className="font-black text-slate-900 dark:text-white text-lg mb-2">Purger les suspendues ?</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
              {suspendedCount} carte{suspendedCount > 1 ? 's' : ''} suspendue{suspendedCount > 1 ? 's' : ''} seront supprimées définitivement. Cette action est irréversible.
            </p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setConfirmPurge(false)}
                className="cursor-pointer flex-1 py-3 rounded-xl font-bold text-sm border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                Annuler
              </button>
              <button type="button" onClick={purgeSuspended}
                className="cursor-pointer flex-1 py-3 rounded-xl font-bold text-sm bg-rose-600 text-white hover:bg-rose-700 transition-colors">
                Purger
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BARRE DE RECHERCHE */}
      <div className="relative">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none" />
        <input type="text" placeholder="Rechercher une carte (question, réponse, tag)..."
          value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-9 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-700 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-purple-400 dark:focus:border-purple-500 transition-colors" />
        {searchQuery && (
          <button type="button" onClick={() => setSearchQuery('')}
            className="cursor-pointer absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
            <X size={14} />
          </button>
        )}
      </div>

      {/* FILTRES — Suspendues (toggle visibilité) | Tout + Tags (filtre catégoriel) */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* FIX — cursor-pointer */}
        <button type="button" onClick={() => setShowSuspended(s => !s)}
          className={`cursor-pointer flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
            showSuspended
              ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/50'
              : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
          }`}>
          <EyeOff size={13} /> Suspendues {suspendedCount > 0 && `(${suspendedCount})`}
        </button>

        {/* Divider vertical — Suspendues est un toggle, les suivants sont des filtres catégoriels */}
        <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-0.5 shrink-0" aria-hidden="true" />

        {['all', ...allTags].map(tag => (
          // FIX — "Tout" en slate (reset global), tags en purple (filtres catégoriels)
          <button key={tag} type="button" onClick={() => setFilterTag(tag)}
            className={`cursor-pointer px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
              filterTag === tag
                ? tag === 'all'
                  ? 'bg-slate-800 dark:bg-slate-700 text-white border-slate-800 dark:border-slate-600'
                  : 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800/50'
                : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            }`}>
            {tag === 'all' ? 'Tout' : tag}
          </button>
        ))}

        {/* Bouton Purge — visible seulement si des cartes suspendues existent */}
        {suspendedCount > 0 && showSuspended && (
          <button type="button" onClick={() => setConfirmPurge(true)}
            className="cursor-pointer ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/50 hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-all">
            <Eraser size={13} /> Purger les suspendues
          </button>
        )}
      </div>

      <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold">
        {filteredCards.length} carte{filteredCards.length !== 1 ? 's' : ''}
        {isFiltered && ` sur ${flashcards.length}`}
      </p>

      {/* GRILLE */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 overflow-y-auto pb-12 max-h-[600px]">
        {filteredCards.length === 0 ? (
          <p className="col-span-2 text-center text-slate-400 py-10 text-sm">
            {searchQuery ? 'Aucune carte ne correspond à cette recherche.' : 'Aucune carte pour ce filtre.'}
          </p>
        ) : filteredCards.map((card, index) => {
          const reviewStatus = formatReviewDate(card.nextReview);
          const delay        = Math.min(index * 50, 750);
          return (
            <div key={card.id} style={{ animationDelay: `${delay}ms` }}
              className={`bg-white dark:bg-slate-900 p-5 rounded-2xl border text-sm relative group shadow-sm animate-in fade-in slide-in-from-bottom-2 [animation-fill-mode:both] transition-all ${
                card.suspended
                  ? 'opacity-60 border-amber-200 dark:border-amber-800/50 bg-amber-50/30 dark:bg-amber-900/10'
                  : 'border-slate-200 dark:border-slate-800 hover:border-purple-200 dark:hover:border-purple-800/50'
              }`}>
              <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
                {/* FIX — cursor-pointer sur les 3 boutons */}
                <button type="button" onClick={() => toggleSuspend(card.id)} title={card.suspended ? 'Réactiver' : 'Suspendre'}
                  className="cursor-pointer p-1.5 bg-white dark:bg-slate-800 text-slate-400 hover:text-amber-500 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded-lg border border-transparent hover:border-amber-100 shadow-sm transition-all">
                  <Eye size={14} />
                </button>
                <button type="button" onClick={() => openEdit(card)} title="Modifier"
                  className="cursor-pointer p-1.5 bg-white dark:bg-slate-800 text-slate-400 hover:text-blue-500 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg border border-transparent hover:border-blue-100 shadow-sm transition-all">
                  <Edit2 size={14} />
                </button>
                {confirmDeleteId === card.id ? (
                  <div className="flex items-center gap-1 bg-red-50 dark:bg-red-900/20 border border-red-200 rounded-lg p-1 animate-in fade-in">
                    <span className="text-[10px] font-bold text-red-600 dark:text-red-400 px-1">Sûr ?</span>
                    {/* FIX — cursor-pointer */}
                    <button type="button" onClick={() => deleteCard(card.id)}
                      className="cursor-pointer p-1 bg-red-500 hover:bg-red-600 text-white rounded-md transition-colors">
                      <Check size={12} />
                    </button>
                    <button type="button" onClick={() => setConfirmDeleteId(null)}
                      className="cursor-pointer p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 transition-colors">
                      <X size={12} />
                    </button>
                  </div>
                ) : (
                  <button type="button" onClick={() => setConfirmDeleteId(card.id)} title="Supprimer"
                    className="cursor-pointer p-1.5 bg-white dark:bg-slate-800 text-slate-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg border border-transparent hover:border-red-100 shadow-sm transition-all">
                    <Trash2 size={14} />
                  </button>
                )}
              </div>

              <div className="flex gap-1 flex-wrap mb-2">
                {(card.tags || [card.category || 'General']).map(tag => (
                  <span key={tag} className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase bg-slate-50 dark:bg-slate-800 px-2 py-0.5 rounded-full border border-slate-100 dark:border-slate-700">
                    {tag}
                  </span>
                ))}
              </div>
              <div className="font-bold text-slate-900 dark:text-white mb-2 pr-24">{card.front}</div>
              <div className="text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-700 text-xs truncate">{card.back}</div>
              {card.source && (
                <div className="mt-2 text-[9px] font-bold text-slate-400 dark:text-slate-500 flex items-center gap-1">
                  <BrainCircuit size={10} strokeWidth={2.5} />
                  <span className="truncate">{card.source}</span>
                </div>
              )}
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-[10px] font-bold flex justify-between items-center uppercase tracking-wider">
                <span className="text-slate-400 dark:text-slate-500">Niv.{card.level||1}/7 <span className="opacity-50 mx-1">•</span> EF:{card.easeFactor?.toFixed(1)||'2.5'}</span>
                <span className={`flex items-center gap-1 ${reviewStatus.isDue && !card.suspended ? 'text-red-500 dark:text-red-400 font-black' : 'text-slate-400'}`}>
                  {reviewStatus.isDue && !card.suspended && <AlertCircle size={10} />}
                  {reviewStatus.text}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DojoManage;