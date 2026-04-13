import React, { useState, useRef, useCallback } from 'react';
import { TreePine, Plus, Search, Network, LayoutGrid } from 'lucide-react';

// Import des sous-composants et utilitaires
import { STATUS_CONFIG } from './gardenUtils';
import GardenGrid from './GardenGrid';
import GardenGraph from './GardenGraph';
import GardenEditor from './GardenEditor';

const Garden = ({ gardenNotes, setGardenNotes }) => {
  // ─── ÉTATS GLOBAUX DU JARDIN ───
  const [searchTerm,    setSearchTerm]    = useState('');
  const [isEditing,     setIsEditing]     = useState(false);
  const [currentNote,   setCurrentNote]   = useState({ id: null, title: '', content: '', status: 'seed', tags: '' });
  const [viewMode,      setViewMode]      = useState('grid');
  const [confirmDelete, setConfirmDelete] = useState(false);

  // ─── ÉTATS DE L'ÉDITEUR ───
  const textareaRef  = useRef(null);
  const [mentionState, setMentionState] = useState({ isOpen: false, search: '', startIndex: -1 });

  // ─── ACTIONS ───
  const openEditor = useCallback((note = null) => {
    const n = note || { id: Date.now(), title: '', content: '', status: 'seed', tags: '' };
    setCurrentNote(n);
    setIsEditing(true);
    setConfirmDelete(false);
    setMentionState({ isOpen: false, search: '', startIndex: -1 });
  }, []);

  const saveNote = useCallback(() => {
    if (!currentNote.title.trim()) { 
      setIsEditing(false); 
      return; 
    }
    let result;
    setGardenNotes(prev => {
      const exists = prev.find(n => n.id === currentNote.id);
      result = exists 
        ? prev.map(n => n.id === currentNote.id ? currentNote : n) 
        : [currentNote, ...prev];
      return result;
    });
    setIsEditing(false);
    return result;
  }, [currentNote, setGardenNotes]);

  const deleteNote = useCallback((id) => {
    setGardenNotes(prev => prev.filter(n => n.id !== id));
    setIsEditing(false);
    setConfirmDelete(false);
  }, [setGardenNotes]);

  const navigateToTitle = useCallback((title) => {
    const saved = saveNote() || gardenNotes;
    const target = (saved || gardenNotes).find(n => n.title.toLowerCase() === title.toLowerCase());
    if (target) setTimeout(() => openEditor(target), 50);
  }, [saveNote, gardenNotes, openEditor]);

  // ─── GESTION DES WIKI-LINKS DANS L'ÉDITEUR ───
  const handleContentChange = (e) => {
    const val = e.target.value;
    setCurrentNote(prev => ({ ...prev, content: val }));
    
    // Détection de la saisie de "[["
    const cursor = e.target.selectionStart;
    const before = val.slice(0, cursor);
    const match  = before.match(/\[\[([^\]\[]*)$/);
    
    if (match) {
      setMentionState({ isOpen: true, search: match[1], startIndex: match.index });
    } else {
      setMentionState({ isOpen: false, search: '', startIndex: -1 });
    }
  };

  const insertLink = (linkedTitle) => {
    if (!textareaRef.current) return;
    const cursor  = textareaRef.current.selectionStart;
    const val     = currentNote.content || '';
    const before  = val.slice(0, mentionState.startIndex);
    const after   = val.slice(cursor);
    const newText = `${before}[[${linkedTitle}]]${after}`;
    
    setCurrentNote(prev => ({ ...prev, content: newText }));
    setMentionState({ isOpen: false, search: '', startIndex: -1 });
    
    // Repositionne le curseur après l'insertion
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        const pos = before.length + linkedTitle.length + 4;
        textareaRef.current.setSelectionRange(pos, pos);
      }
    }, 0);
  };

  // ─── DONNÉES DÉRIVÉES ───
  const filteredNotes = gardenNotes.filter(n =>
    (n.title  || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (n.tags   || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const counts = {
    seed:    gardenNotes.filter(n => n.status === 'seed').length,
    sapling: gardenNotes.filter(n => n.status === 'sapling').length,
    tree:    gardenNotes.filter(n => n.status === 'tree').length,
  };

  return (
    <div className="space-y-6 md:space-y-8 animate-in fade-in duration-500">

      {/* ─── HEADER PREMIUM (Seulement affiché hors de l'éditeur) ─── */}
      {!isEditing && (
        // DARK MODE : Fond et bordure de la carte d'en-tête
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 bg-white dark:bg-slate-900 p-6 md:p-8 rounded-[2.5rem] shadow-sm border border-slate-200/60 dark:border-slate-800 relative overflow-hidden group transition-colors">
          
          {/* Halo vert émeraude (Animation Premium) */}
          <div className="absolute -left-10 -top-10 w-40 h-40 bg-emerald-50 dark:bg-emerald-900/10 rounded-full blur-3xl pointer-events-none group-hover:scale-150 transition-transform duration-1000" />
          
          <div className="relative z-10 animate-in fade-in slide-in-from-left-4 duration-500">
            <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-widest flex items-center gap-4 transition-colors">
              {/* DARK MODE : Icône du Jardin */}
              <div className="p-3 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-500 dark:text-emerald-400 rounded-2xl shadow-inner border border-emerald-100 dark:border-emerald-800/30 group-hover:scale-110 group-hover:-rotate-6 transition-all duration-300">
                <TreePine size={24} strokeWidth={2.5} />
              </div>
              Jardin Numérique
            </h2>
            <p className="text-xs font-bold text-slate-400 dark:text-slate-500 mt-2 transition-colors">
              Plantez, connectez et faites grandir vos idées. <span className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded-md text-slate-500 dark:text-slate-400 ml-1 font-mono transition-colors">[[Lien]]</span>
            </p>

            {/* Compteurs de statuts (Animation en cascade) */}
            {gardenNotes.length > 0 && (
              <div className="flex items-center gap-4 mt-4 flex-wrap">
                {Object.entries(STATUS_CONFIG).map(([key, { label, dot }], i) => counts[key] > 0 && (
                  // DARK MODE : Pastilles de compteurs
                  <span 
                    key={key} 
                    style={{ animationDelay: `${i * 100}ms` }}
                    className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 px-3 py-1.5 rounded-xl border border-slate-100 dark:border-slate-700/50 shadow-sm animate-in fade-in slide-in-from-bottom-2 fill-mode-both transition-colors"
                  >
                    <span className={`w-2 h-2 rounded-full ${dot} shadow-sm`} />
                    {counts[key]} {label}{counts[key] > 1 ? 's' : ''}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Outils de contrôle (Animation en cascade) */}
          <div className="flex flex-wrap md:flex-nowrap items-center gap-3 relative z-10 w-full xl:w-auto animate-in fade-in slide-in-from-right-4 duration-500">
            
            {/* Toggle Vue Premium (Grille / Graphe) */}
            {/* DARK MODE : Contrôle des vues */}
            <div className="flex items-center bg-slate-50 dark:bg-slate-950 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-inner shrink-0 transition-colors">
              <button type="button" onClick={() => setViewMode('grid')} className={`flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-300 ${viewMode === 'grid' ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-sm border border-slate-100 dark:border-slate-700 scale-105' : 'text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`} title="Vue Grille">
                <LayoutGrid size={18} strokeWidth={2.5} />
              </button>
              <button type="button" onClick={() => setViewMode('graph')} className={`flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-300 ${viewMode === 'graph' ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-sm border border-slate-100 dark:border-slate-700 scale-105' : 'text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`} title="Vue Graphe">
                <Network size={18} strokeWidth={2.5} />
              </button>
            </div>

            {/* Barre de Recherche */}
            <div className="relative flex-1 xl:w-72 group">
              <Search size={16} strokeWidth={2.5} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 dark:text-slate-500 transition-colors group-focus-within:text-emerald-500 dark:group-focus-within:text-emerald-400" />
              {/* DARK MODE : Input de recherche */}
              <input 
                type="text" 
                value={searchTerm} 
                onChange={e => setSearchTerm(e.target.value)} 
                placeholder="Chercher une note ou un #tag..."
                className="w-full pl-11 pr-4 h-14 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-black text-slate-700 dark:text-slate-200 focus:outline-none focus:border-emerald-400 dark:focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50 dark:focus:ring-emerald-900/20 transition-all shadow-sm placeholder:text-slate-300 dark:placeholder:text-slate-500 placeholder:font-bold hover:border-slate-300 dark:hover:border-slate-600"
              />
            </div>

            {/* Bouton de Création ("Semer") */}
            <button type="button" onClick={() => openEditor()}
              className="flex items-center justify-center h-14 gap-2 bg-slate-900 dark:bg-emerald-600 text-white px-6 rounded-2xl text-xs uppercase tracking-widest font-black hover:bg-emerald-500 dark:hover:bg-emerald-500 hover:shadow-emerald-500/20 transition-all duration-300 shadow-md hover:shadow-xl hover:-translate-y-0.5 active:scale-95 shrink-0 group/btn">
              <Plus size={18} strokeWidth={2.5} className="group-hover/btn:rotate-90 transition-transform duration-300" /> 
              <span className="hidden sm:inline">Semer</span>
            </button>
          </div>
        </div>
      )}

      {/* ─── ROUTAGE DES 3 VUES ─── */}
      <div className="animate-in slide-in-from-bottom-4 duration-500">
        {isEditing ? (
          <GardenEditor
            currentNote={currentNote}        setCurrentNote={setCurrentNote}
            saveNote={saveNote}              deleteNote={deleteNote}
            gardenNotes={gardenNotes}
            mentionState={mentionState}      setMentionState={setMentionState}
            textareaRef={textareaRef}
            insertLink={insertLink}          handleContentChange={handleContentChange}
            onNavigateTitle={navigateToTitle}
            confirmDelete={confirmDelete}    setConfirmDelete={setConfirmDelete}
          />
        ) : viewMode === 'graph' ? (
          <GardenGraph 
            gardenNotes={gardenNotes} 
            onNavigate={(title) => {
              const note = gardenNotes.find(n => n.title.toLowerCase() === title.toLowerCase());
              if (note) openEditor(note);
            }} 
          />
        ) : (
          <GardenGrid 
            filteredNotes={filteredNotes} 
            openEditor={openEditor} 
            gardenNotes={gardenNotes} 
          />
        )}
      </div>
      
    </div>
  );
};

export default Garden;