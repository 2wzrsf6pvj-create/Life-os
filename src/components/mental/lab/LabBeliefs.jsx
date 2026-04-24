import React, { useState, useMemo, useEffect } from 'react';
import {
  ShieldAlert, Plus, Sparkles, ArrowRight, Trash2, Check, X,
  ChevronRight, Edit3, History, ChevronDown, Search, BookOpen,
} from 'lucide-react';

const CONFIDENCE_LEVELS = [
  { key: 0, label: 'Non défini',   icon: null,  color: 'text-slate-300 dark:text-slate-600',     dot: 'bg-slate-200 dark:bg-slate-700'        },
  { key: 1, label: 'Naissant',     icon: '💭',  color: 'text-slate-500 dark:text-slate-400',     dot: 'bg-slate-300 dark:bg-slate-600'         },
  { key: 2, label: 'En progrès',   icon: '💡',  color: 'text-amber-600 dark:text-amber-400',     dot: 'bg-amber-400 dark:bg-amber-500'         },
  { key: 3, label: 'Ancré',        icon: '✨',  color: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-400 dark:bg-emerald-500'     },
];

const getConfidence = (key) => CONFIDENCE_LEVELS.find(c => c.key === (key ?? 0)) || CONFIDENCE_LEVELS[0];

const LabBeliefs = ({ beliefs = [], setBeliefs, autoOpenAdd = false, prefillSource = null, onOpenSource }) => {
  const [newBelief,       setNewBelief]       = useState({ limiting: '', empowering: '' });
  const [isAddingBelief,  setIsAddingBelief]  = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [editingId,       setEditingId]       = useState(null);
  const [editForm,        setEditForm]        = useState({ limiting: '', empowering: '' });
  const [expandedHistory, setExpandedHistory] = useState(new Set());

  // ── Recherche + filtre par conviction ─────────────────────────────────────
  const [searchQuery,      setSearchQuery]      = useState('');
  const [filterConfidence, setFilterConfidence] = useState(null); // null | 0 | 1 | 2 | 3

  // Prop autoOpenAdd : ouvre le formulaire automatiquement (pont Session → Croyances)
  useEffect(() => {
    if (autoOpenAdd) {
      setIsAddingBelief(true);
      setEditingId(null);
    }
  }, [autoOpenAdd]);

  const filteredBeliefs = useMemo(() => {
    let result = beliefs;
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      result = result.filter(b =>
        b.limiting?.toLowerCase().includes(q) ||
        b.empowering?.toLowerCase().includes(q)
      );
    }
    if (filterConfidence !== null) {
      result = result.filter(b => (b.confidence ?? 0) === filterConfidence);
    }
    return result;
  }, [beliefs, searchQuery, filterConfidence]);

  const addBelief = (e) => {
    e.preventDefault();
    if (!newBelief.limiting || !newBelief.empowering) return;
    const now = new Date().toISOString();
    setBeliefs(prev => [{
      id: Date.now(), ...newBelief,
      confidence: 1,
      createdAt: now, updatedAt: now, history: [],
      // Traçabilité : si la croyance est créée via le pont depuis une réflexion,
      // on garde l'ID + les métadonnées lisibles pour l'affichage même si la
      // réflexion est supprimée plus tard (fallback sur le snapshot).
      sourceSessionId:    prefillSource?.id ?? null,
      sourceFrameworkTitle: prefillSource?.frameworkTitle ?? null,
      sourceDate:         prefillSource?.date ?? null,
    }, ...prev]);
    setNewBelief({ limiting: '', empowering: '' });
    setIsAddingBelief(false);
  };

  const deleteBelief = (id) => {
    setBeliefs(prev => prev.filter(b => b.id !== id));
    setConfirmDeleteId(null);
  };

  const openEdit = (belief) => {
    setEditForm({ limiting: belief.limiting, empowering: belief.empowering });
    setEditingId(belief.id);
    setIsAddingBelief(false);
  };

  const saveEdit = (e) => {
    e.preventDefault();
    if (!editForm.limiting || !editForm.empowering) return;
    const now = new Date().toISOString();
    setBeliefs(prev => prev.map(b => {
      if (b.id !== editingId) return b;
      return {
        ...b,
        limiting:   editForm.limiting,
        empowering: editForm.empowering,
        updatedAt:  now,
        history:    [...(b.history || []), {
          limiting:   b.limiting,
          empowering: b.empowering,
          confidence: b.confidence ?? 0,
          date:       b.updatedAt || b.createdAt || now,
        }],
      };
    }));
    setEditingId(null);
  };

  const cancelEdit = () => { setEditingId(null); setEditForm({ limiting: '', empowering: '' }); };

  // FIX — cycle complet incluant le retour à 0 : 0 → 1 → 2 → 3 → 0
  const cycleConfidence = (id) => {
    setBeliefs(prev => prev.map(b => {
      if (b.id !== id) return b;
      const current = b.confidence ?? 0;
      const next    = current >= 3 ? 0 : current + 1;
      return { ...b, confidence: next };
    }));
  };

  const toggleHistory = (id) => {
    setExpandedHistory(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const formatDate = (iso) => {
    if (!iso) return '';
    try { return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }); }
    catch { return ''; }
  };

  const isFiltered = searchQuery.trim() || filterConfidence !== null;

  return (
    <section className="animate-in slide-in-from-left-4 duration-300">

      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest transition-colors">
          {isFiltered
            ? `${filteredBeliefs.length} / ${beliefs.length} croyance${beliefs.length !== 1 ? 's' : ''}`
            : `${beliefs.length} croyance${beliefs.length !== 1 ? 's' : ''} reprogrammée${beliefs.length !== 1 ? 's' : ''}`}
        </p>
        {!isAddingBelief && !editingId && (
          <button type="button" onClick={() => setIsAddingBelief(true)}
            className="cursor-pointer text-xs font-bold bg-purple-600 text-white px-4 py-2 rounded-xl hover:bg-purple-700 dark:bg-purple-500 dark:hover:bg-purple-600 transition-colors flex items-center gap-2 shadow-lg shadow-purple-200 dark:shadow-none active:scale-95">
            <Plus size={16} strokeWidth={3} /> Nouveau
          </button>
        )}
      </div>

      {/* Recherche + filtre par niveau */}
      {beliefs.length > 2 && !isAddingBelief && !editingId && (
        <div className="mb-5 space-y-3">
          <div className="relative">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none" />
            <input
              type="text"
              placeholder="Rechercher une croyance..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-9 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-700 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-purple-400 dark:focus:border-purple-500 transition-colors"
            />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery('')}
                className="cursor-pointer absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
                <X size={14} />
              </button>
            )}
          </div>

          {/* Filtre par niveau de conviction */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Conviction :</span>
            <button type="button" onClick={() => setFilterConfidence(null)}
              className={`cursor-pointer px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                filterConfidence === null
                  ? 'bg-slate-900 dark:bg-slate-700 text-white border-slate-900 dark:border-slate-600'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-slate-400'
              }`}>Toutes</button>
            {CONFIDENCE_LEVELS.map(c => (
              <button key={c.key} type="button" onClick={() => setFilterConfidence(filterConfidence === c.key ? null : c.key)}
                className={`cursor-pointer px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                  filterConfidence === c.key
                    ? 'bg-purple-600 text-white border-purple-600 scale-105'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-purple-300 dark:hover:border-purple-700'
                }`}>
                {c.icon ? `${c.icon} ` : ''}{c.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Formulaire d'ajout */}
      {isAddingBelief && (
        <form onSubmit={addBelief} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl shadow-purple-500/5 mb-8 animate-in zoom-in-95 duration-300 transition-colors">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white">Nouvelle Restructuration</h4>
              {prefillSource && (
                <p className="mt-1 text-[10px] font-bold text-indigo-500 dark:text-indigo-400 flex items-center gap-1">
                  <BookOpen size={10} strokeWidth={2.5} />
                  Dérivée de <span className="italic">{prefillSource.frameworkTitle}</span>{prefillSource.date ? <> · {prefillSource.date}</> : null}
                </p>
              )}
            </div>
            <button type="button" onClick={() => setIsAddingBelief(false)}
              className="cursor-pointer p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-400 transition-colors"><X size={18} /></button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
            <div className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 bg-white dark:bg-slate-900 p-1 rounded-full border border-slate-100 dark:border-slate-800 shadow-sm transition-colors">
              <ArrowRight size={20} className="text-slate-300 dark:text-slate-600" />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-rose-500 dark:text-rose-400 uppercase ml-1 flex items-center gap-1"><ShieldAlert size={12} /> Pensée Parasite</label>
              <textarea required className="w-full p-4 bg-rose-50/30 dark:bg-rose-900/10 border border-rose-100 dark:border-rose-800/50 rounded-2xl text-sm focus:bg-white dark:focus:bg-slate-900 focus:border-rose-400 dark:focus:border-rose-500 text-slate-800 dark:text-slate-200 outline-none resize-none h-32 transition-all placeholder:text-rose-300 dark:placeholder:text-rose-700" placeholder="Ce que je me raconte..." value={newBelief.limiting} onChange={e => setNewBelief({ ...newBelief, limiting: e.target.value })} />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-purple-500 dark:text-purple-400 uppercase ml-1 flex items-center gap-1"><Sparkles size={12} /> Réalité Objective</label>
              <textarea required className="w-full p-4 bg-purple-50/30 dark:bg-purple-900/10 border border-purple-100 dark:border-purple-800/50 rounded-2xl text-sm focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 dark:focus:border-purple-500 text-slate-800 dark:text-slate-200 outline-none resize-none h-32 transition-all placeholder:text-purple-300 dark:placeholder:text-purple-700" placeholder="La vérité nue et actionnable..." value={newBelief.empowering} onChange={e => setNewBelief({ ...newBelief, empowering: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end mt-6">
            <button type="submit"
              className="cursor-pointer px-8 py-3 bg-slate-900 dark:bg-purple-600 text-white font-bold rounded-xl hover:bg-purple-600 dark:hover:bg-purple-700 transition-colors shadow-lg shadow-purple-500/20 active:scale-95 flex items-center gap-2">
              <Sparkles size={18} /> Transmuter
            </button>
          </div>
        </form>
      )}

      {/* Résultat vide après filtre */}
      {isFiltered && filteredBeliefs.length === 0 && (
        <div className="text-center py-10 text-sm text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 mb-4 transition-colors">
          Aucune croyance ne correspond à ces critères.
        </div>
      )}

      {/* Liste */}
      <div className="space-y-4">
        {beliefs.length === 0 && !isAddingBelief ? (
          <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 transition-colors">
            <div className="w-16 h-16 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300 dark:text-slate-600"><ShieldAlert size={32} /></div>
            <p className="text-slate-500 dark:text-slate-400 font-medium">Aucune croyance limitante détectée.</p>
            <button type="button" onClick={() => setIsAddingBelief(true)}
              className="cursor-pointer mt-4 text-sm font-bold text-purple-600 dark:text-purple-400 hover:underline">
              Ajouter une pensée parasite
            </button>
          </div>
        ) : (
          filteredBeliefs.map(belief => {
            const conf          = getConfidence(belief.confidence);
            const hasHistory    = (belief.history || []).length > 0;
            const isHistoryOpen = expandedHistory.has(belief.id);

            return (
              <div key={belief.id}>
                {editingId === belief.id ? (
                  <form onSubmit={saveEdit} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border-2 border-purple-300 dark:border-purple-700 shadow-xl shadow-purple-500/10 animate-in zoom-in-95 duration-200 transition-colors">
                    <div className="flex justify-between items-center mb-4">
                      <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 transition-colors">
                        <Edit3 size={16} className="text-purple-500" /> Modifier la croyance
                      </h4>
                      <button type="button" onClick={cancelEdit}
                        className="cursor-pointer p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-400 transition-colors"><X size={18} /></button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
                      <div className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 bg-white dark:bg-slate-900 p-1 rounded-full border border-slate-100 dark:border-slate-800 shadow-sm transition-colors">
                        <ArrowRight size={20} className="text-slate-300 dark:text-slate-600" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-rose-500 dark:text-rose-400 uppercase ml-1 flex items-center gap-1"><ShieldAlert size={12} /> Pensée Parasite</label>
                        <textarea required autoFocus className="w-full p-4 bg-rose-50/30 dark:bg-rose-900/10 border border-rose-100 dark:border-rose-800/50 rounded-2xl text-sm focus:bg-white dark:focus:bg-slate-900 focus:border-rose-400 text-slate-800 dark:text-slate-200 outline-none resize-none h-32 transition-all" value={editForm.limiting} onChange={e => setEditForm({ ...editForm, limiting: e.target.value })} />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-purple-500 dark:text-purple-400 uppercase ml-1 flex items-center gap-1"><Sparkles size={12} /> Réalité Objective</label>
                        <textarea required className="w-full p-4 bg-purple-50/30 dark:bg-purple-900/10 border border-purple-100 dark:border-purple-800/50 rounded-2xl text-sm focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 text-slate-800 dark:text-slate-200 outline-none resize-none h-32 transition-all" value={editForm.empowering} onChange={e => setEditForm({ ...editForm, empowering: e.target.value })} />
                      </div>
                    </div>
                    <div className="flex justify-end mt-6 gap-3">
                      <button type="button" onClick={cancelEdit}
                        className="cursor-pointer px-4 py-2.5 text-sm font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-colors">Annuler</button>
                      <button type="submit"
                        className="cursor-pointer px-6 py-2.5 bg-purple-600 hover:bg-purple-700 dark:bg-purple-500 dark:hover:bg-purple-600 text-white text-sm font-bold rounded-xl shadow-md active:scale-95 transition-all flex items-center gap-2">
                        <Check size={15} strokeWidth={3} /> Sauvegarder
                      </button>
                    </div>
                  </form>
                ) : (
                  <div>
                    <div className="group flex flex-col md:flex-row bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-lg hover:shadow-purple-500/5 dark:hover:shadow-none hover:-translate-y-0.5 hover:border-purple-200 dark:hover:border-purple-800/50 transition-all relative">

                      <div className="flex-1 p-5 bg-slate-50/50 dark:bg-slate-800/30 border-b md:border-b-0 md:border-r border-slate-100 dark:border-slate-800 relative flex items-center transition-colors">
                        <div className="w-1 bg-rose-400 dark:bg-rose-500 absolute left-0 top-0 bottom-0 opacity-50" />
                        <p className="text-sm font-medium text-slate-500 dark:text-slate-400 italic pl-3">"{belief.limiting}"</p>
                      </div>

                      <div className="flex-1 p-5 bg-white dark:bg-slate-900 relative flex items-center transition-colors">
                        <div className="hidden md:flex absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-full items-center justify-center text-slate-300 dark:text-slate-500 z-10 shadow-sm group-hover:text-purple-500 dark:group-hover:text-purple-400 group-hover:scale-110 transition-all">
                          <ChevronRight size={14} strokeWidth={3} />
                        </div>
                        <div className="pl-2 md:pl-6 flex-1 min-w-0">
                          <p className="text-sm font-bold text-slate-800 dark:text-slate-200 transition-colors">{belief.empowering}</p>
                          {belief.sourceFrameworkTitle && (
                            belief.sourceSessionId && onOpenSource ? (
                              <button type="button"
                                onClick={() => onOpenSource(belief.sourceSessionId)}
                                title="Voir la réflexion source"
                                className="cursor-pointer mt-1 text-[10px] font-bold text-indigo-500 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 hover:underline flex items-center gap-1 transition-colors">
                                <BookOpen size={9} strokeWidth={2.5} />
                                Dérivée de <span className="italic">{belief.sourceFrameworkTitle}</span>{belief.sourceDate ? <> · {belief.sourceDate}</> : null}
                              </button>
                            ) : (
                              <p className="mt-1 text-[10px] font-bold text-indigo-500 dark:text-indigo-400 flex items-center gap-1">
                                <BookOpen size={9} strokeWidth={2.5} />
                                Dérivée de <span className="italic">{belief.sourceFrameworkTitle}</span>{belief.sourceDate ? <> · {belief.sourceDate}</> : null}
                              </p>
                            )
                          )}
                          {/* FIX — cycle 0→1→2→3→0 (inclut le retour à Non défini) + active:scale-90 */}
                          <button type="button" onClick={() => cycleConfidence(belief.id)}
                            title={`Conviction : ${conf.label}. Cliquer pour changer (cycle complet).`}
                            aria-label={`Conviction : ${conf.label}. Cliquer pour changer.`}
                            className={`cursor-pointer mt-1.5 flex items-center gap-1.5 text-[10px] font-bold transition-all hover:scale-105 active:scale-90 ${conf.color}`}>
                            {conf.icon && <span>{conf.icon}</span>}
                            <span className="uppercase tracking-widest">
                              {(belief.confidence ?? 0) > 0 ? conf.label : '+ Évaluer ma conviction'}
                            </span>
                            {(belief.confidence ?? 0) > 0 && (
                              <div className="flex gap-0.5 ml-1">
                                {[1, 2, 3].map(level => (
                                  <div key={level} className={`w-4 h-1 rounded-full transition-colors ${level <= (belief.confidence ?? 0) ? conf.dot : 'bg-slate-100 dark:bg-slate-800'}`} />
                                ))}
                              </div>
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Actions */}
                      {confirmDeleteId === belief.id ? (
                        <div className="absolute top-2 right-2 flex items-center gap-1 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-xl p-1.5 animate-in fade-in duration-150 shadow-md">
                          <span className="text-[10px] font-bold text-red-600 dark:text-red-400 px-1">Supprimer ?</span>
                          <button type="button" onClick={() => deleteBelief(belief.id)}
                            className="cursor-pointer p-1 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"><Check size={12} /></button>
                          <button type="button" onClick={() => setConfirmDeleteId(null)}
                            className="cursor-pointer p-1 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors"><X size={12} /></button>
                        </div>
                      ) : (
                        <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button type="button" onClick={() => openEdit(belief)}
                            className="cursor-pointer p-2 bg-white/80 dark:bg-slate-800/80 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 text-slate-300 dark:text-slate-600 hover:text-indigo-500 dark:hover:text-indigo-400 rounded-lg transition-all">
                            <Edit3 size={15} strokeWidth={2} />
                          </button>
                          <button type="button" onClick={() => setConfirmDeleteId(belief.id)}
                            className="cursor-pointer p-2 bg-white/80 dark:bg-slate-800/80 hover:bg-rose-50 dark:hover:bg-rose-900/30 text-slate-300 dark:text-slate-600 hover:text-rose-500 dark:hover:text-rose-400 rounded-lg transition-all">
                            <Trash2 size={16} strokeWidth={2} />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Historique des versions */}
                    {hasHistory && (
                      <div className="mt-1">
                        <button type="button" onClick={() => toggleHistory(belief.id)}
                          className="cursor-pointer flex items-center gap-1.5 text-[10px] font-bold text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 ml-3 transition-colors">
                          <History size={10} />
                          {belief.history.length} version{belief.history.length > 1 ? 's' : ''} précédente{belief.history.length > 1 ? 's' : ''}
                          <ChevronDown size={10} className={`transition-transform duration-200 ${isHistoryOpen ? 'rotate-180' : ''}`} />
                        </button>
                        <div className={`grid transition-all duration-300 ease-in-out ${isHistoryOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                          <div className="overflow-hidden">
                            <div className="mt-2 ml-3 pl-4 border-l-2 border-slate-100 dark:border-slate-800 space-y-2 transition-colors">
                              {[...belief.history].reverse().map((version, i) => {
                                const vConf = getConfidence(version.confidence);
                                return (
                                  <div key={i} className="bg-slate-50/50 dark:bg-slate-800/30 rounded-xl p-3 border border-slate-100 dark:border-slate-700/50 transition-colors">
                                    <div className="flex items-center gap-2 mb-1.5">
                                      <p className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                                        <History size={8} /> {formatDate(version.date)}
                                      </p>
                                      {(version.confidence ?? 0) > 0 && (
                                        <span className={`text-[8px] font-bold ${vConf.color}`}>{vConf.icon} {vConf.label}</span>
                                      )}
                                    </div>
                                    <div className="flex items-start gap-2">
                                      <p className="flex-1 text-xs text-slate-400 dark:text-slate-500 italic line-through opacity-70 transition-colors">"{version.limiting}"</p>
                                      <ChevronRight size={10} className="text-slate-300 dark:text-slate-600 shrink-0 mt-0.5" />
                                      <p className="flex-1 text-xs text-slate-500 dark:text-slate-400 font-medium transition-colors">{version.empowering}</p>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};

export default LabBeliefs;