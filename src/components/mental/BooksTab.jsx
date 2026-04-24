import { ICONS } from '../../utils/icons';
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import Dropdown from '../shared/LearningDropdown';
import { genLearningId as genId } from '../../lib/learningShared';
import { reconcileLinkedDomain, resolveItemTag } from '../../lib/learningTaxonomy';

const {
  Search, LayoutGrid, List, Plus, Sparkles, X, Target, Trash2,
  BookOpen, Edit3, Zap, Check, Loader2, AlertCircle, Filter, ChevronDown,
  Download,
} = ICONS;


const _booksCache = new Map();

// ── Statuts ───────────────────────────────────────────────────────────────────
const STATUSES = [
  { id: 'À lire',   label: 'À lire',        emoji: '📚', color: 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700' },
  { id: 'En cours', label: 'En cours',       emoji: '⏳', color: 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800/50' },
  { id: 'Lu',       label: 'Lu & Intégré',   emoji: '✓',  color: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50' },
];

const StatusBadge = ({ status, size = 'sm' }) => {
  const s = STATUSES.find(x => x.id === status) ?? STATUSES[0];
  return (
    <span className={`shrink-0 text-[9px] font-black px-2 py-1 rounded-md uppercase tracking-widest shadow-sm border ${s.color}`}>
      {s.emoji} {size === 'lg' ? s.label : status}
    </span>
  );
};


// ── Catégories prédéfinies ────────────────────────────────────────────────────
const BOOK_CATEGORIES = [
  { id: 'Business',       emoji: '💼' },
  { id: 'Développement personnel', emoji: '🧠' },
  { id: 'Finance',        emoji: '💰' },
  { id: 'Négociation',    emoji: '🤝' },
  { id: 'Marketing',      emoji: '📣' },
  { id: 'Leadership',     emoji: '🎯' },
  { id: 'Philosophie',    emoji: '🪐' },
  { id: 'Psychologie',    emoji: '🔬' },
  { id: 'Histoire',       emoji: '📜' },
  { id: 'Sciences',       emoji: '⚗️' },
  { id: 'Technologie',    emoji: '💻' },
  { id: 'Biographie',     emoji: '👤' },
  { id: 'Fiction',        emoji: '📖' },
  { id: 'Spiritualité',   emoji: '✨' },
  { id: 'Santé',          emoji: '🏃' },
  { id: 'Général',        emoji: '📚' },
];

// ── Composant Dropdown réutilisable ──────────────────────────────────────────
const BooksTab = ({ library, setLibrary, setFlashcards, flashcards }) => {
  const [viewMode,    setViewMode]    = useLocalStorage('life_os_library_view', 'grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter,setStatusFilter]= useState('Tout');
  const [sortKey,      setSortKey]      = useState('recent');

  // Lecture des domaines Knowledge pour afficher les liaisons inverses
  // (pour chaque livre : quels domaines le référencent via linkedBookIds)
  const [knowledgeDomains] = useLocalStorage('life_os_knowledge_v1', []);
  const linkedDomainsByBookId = useMemo(() => {
    const map = new Map();
    (knowledgeDomains || []).forEach(d => {
      (d.linkedBookIds || []).forEach(bookId => {
        if (!map.has(bookId)) map.set(bookId, []);
        map.get(bookId).push({ id: d.id, title: d.title });
      });
    });
    return map;
  }, [knowledgeDomains]);

  // Formulaire
  const [isFormOpen,        setIsFormOpen]        = useState(false);
  const [formMode,          setFormMode]          = useState('add');
  const [bookSearchQuery,   setBookSearchQuery]   = useState('');
  const [bookSearchResults, setBookSearchResults] = useState([]);
  const [isSearching,       setIsSearching]       = useState(false);
  const [searchDone,        setSearchDone]        = useState(false);
  const [searchError,       setSearchError]       = useState(null);
  const [currentBook,       setCurrentBook]       = useState({
    id: null, title: '', author: '', tag: '', linkedDomainId: null, status: 'À lire',
    summary: '', cover: '', action: '', coverFromApi: false,
  });
  const [confirmDeleteBookId, setConfirmDeleteBookId] = useState(null);
  const [showCustomTag, setShowCustomTag] = useState(false);

  // Dojo modal
  const [isDojoModalOpen, setIsDojoModalOpen] = useState(false);
  const [dojoCard,        setDojoCard]        = useState({ bookTitle: '', category: '', front: '', back: '' });
  const [dojoAdded,       setDojoAdded]       = useState(false);

  // Toast
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);
  const dojoTimerRef  = useRef(null);
  const searchResultsRef = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => setToast(null), 2500);
  }, []);

  useEffect(() => {
    const handler = e => {
      if (searchResultsRef.current && !searchResultsRef.current.contains(e.target)) {
        setBookSearchResults([]); setSearchDone(false); setSearchError(null);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    const handler = e => {
      if (e.key !== 'Escape') return;
      if (isDojoModalOpen) { setIsDojoModalOpen(false); return; }
      if (isFormOpen)      { setIsFormOpen(false);      return; }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isDojoModalOpen, isFormOpen]);

  // ── Google Books ───────────────────────────────────────────────────────────
  const searchGoogleBooks = async (query) => {
    if (!query.trim()) return;
    const cacheKey = query.trim().toLowerCase();
    if (_booksCache.has(cacheKey)) {
      setBookSearchResults(_booksCache.get(cacheKey));
      setSearchDone(true); setSearchError(null); return;
    }
    setIsSearching(true); setSearchDone(false); setSearchError(null); setBookSearchResults([]);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const apiKey = import.meta.env.VITE_GOOGLE_BOOKS_KEY;
    const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=3${apiKey ? `&key=${apiKey}` : ''}`;
    try {
      const resp = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      const data = await resp.json();
      if (!resp.ok) {
        const msg = data?.error?.message || `HTTP ${resp.status}`;
        setSearchError(resp.status === 429 ? 'Quota dépassé. Ajoutez VITE_GOOGLE_BOOKS_KEY dans .env.'
          : resp.status === 403 ? 'Accès refusé (403). Clé API requise.'
          : `Erreur API (${resp.status}) : ${msg}`);
        setSearchDone(true); return;
      }
      const results = data.items?.length
        ? data.items.map(item => ({
            title:        item.volumeInfo.title || '',
            author:       item.volumeInfo.authors?.[0] || 'Inconnu',
            cover:        item.volumeInfo.imageLinks?.thumbnail?.replace('http:', 'https:') || '',
            coverFromApi: !!(item.volumeInfo.imageLinks?.thumbnail),
            summary:      item.volumeInfo.description ? item.volumeInfo.description.substring(0, 300) + '…' : '',
            tag:          item.volumeInfo.categories?.[0]?.split(' ')[0] || 'Général',
            status:       'À lire',
            action:       '',
          }))
        : [];
      _booksCache.set(cacheKey, results);
      setBookSearchResults(results); setSearchDone(true);
    } catch (err) {
      clearTimeout(timeout);
      setSearchError(err.name === 'AbortError' ? 'Délai dépassé (8s). Réessayez.' : 'Erreur réseau.');
      setSearchDone(true);
    } finally { setIsSearching(false); }
  };

  // ── Handlers ───────────────────────────────────────────────────────────────
  const openAddBookForm = () => {
    setCurrentBook({ id: null, title: '', author: '', tag: '', linkedDomainId: null, status: 'À lire', summary: '', cover: '', action: '', coverFromApi: false });
    setShowCustomTag(false);
    setFormMode('add'); setBookSearchQuery(''); setBookSearchResults([]); setSearchDone(false); setIsFormOpen(true);
  };
  const openEditBookForm = (book) => {
    setCurrentBook(book); setFormMode('edit');
    setShowCustomTag(book.tag && !BOOK_CATEGORIES.find(c => c.id === book.tag) ? true : false); setBookSearchResults([]); setSearchDone(false); setSearchError(null); setIsFormOpen(true);
  };
  const saveBook = () => {
    if (!currentBook.title.trim()) return;
    if (formMode === 'add') {
      const now = Date.now();
      setLibrary(prev => [{ ...currentBook, id: genId(), createdAt: now, lastActivity: now }, ...prev]);
      showToast('Livre ajouté à la bibliothèque');
    } else {
      setLibrary(prev => prev.map(b => b.id === currentBook.id ? { ...currentBook, lastActivity: Date.now() } : b));
      showToast('Modifications enregistrées');
    }
    setIsFormOpen(false);
  };
  const deleteBook = (id) => { setLibrary(prev => prev.filter(b => b.id !== id)); setConfirmDeleteBookId(null); showToast('Livre supprimé.', 'error'); };

  const exportBook = (book) => {
    const lines = [];
    lines.push(`# ${book.title}`);
    if (book.author) lines.push(`**Auteur** : ${book.author}  `);
    if (book.tag)    lines.push(`**Catégorie** : ${book.tag}  `);
    if (book.status) lines.push(`**Statut** : ${book.status}  `);
    const linked = linkedDomainsByBookId.get(book.id);
    if (linked?.length) lines.push(`**Domaines Knowledge** : ${linked.map(d => d.title).join(', ')}  `);
    lines.push('');
    if (book.summary) {
      lines.push('## 📖 Résumé');
      lines.push(book.summary);
      lines.push('');
    }
    if (book.action) {
      lines.push('## ⚡ Pépite');
      lines.push(`> ${book.action}`);
      lines.push('');
    }
    const content = lines.join('\n');
    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), {
      href: url,
      download: `${book.title.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.md`,
    });
    a.click();
    URL.revokeObjectURL(url);
    showToast('Livre exporté en Markdown');
  };
  const openDojoModal = (book) => {
    setDojoCard({ bookTitle: book.title, category: book.tag || 'Lecture', front: `Idée clé de : ${book.title} ?`, back: book.action || book.summary || '' });
    setDojoAdded(false); setIsDojoModalOpen(true);
  };
  const submitDojoCard = e => {
    e.preventDefault();
    setFlashcards(prev => [{ id: genId(), tags: [dojoCard.category], category: dojoCard.category, front: dojoCard.front, back: dojoCard.back, nextReview: Date.now(), level: 1, repetitions: 0, easeFactor: 2.5, interval: 1, suspended: false, source: { type: 'book', title: dojoCard.bookTitle } }, ...prev]);
    setDojoAdded(true);
    if (dojoTimerRef.current) clearTimeout(dojoTimerRef.current);
    dojoTimerRef.current = setTimeout(() => { setIsDojoModalOpen(false); setDojoAdded(false); }, 1500);
  };

  const filteredLibrary = useMemo(() => {
    let list = library.filter(b => {
      const matchQ = !searchQuery || b.title.toLowerCase().includes(searchQuery.toLowerCase()) || b.author.toLowerCase().includes(searchQuery.toLowerCase()) || (b.tag||'').toLowerCase().includes(searchQuery.toLowerCase());
      const matchS = statusFilter === 'Tout' || b.status === statusFilter;
      return matchQ && matchS;
    });
    if (sortKey === 'alpha-asc')  list = [...list].sort((a,b) => a.title.localeCompare(b.title, 'fr'));
    if (sortKey === 'alpha-desc') list = [...list].sort((a,b) => b.title.localeCompare(a.title, 'fr'));
    if (sortKey === 'status') {
      const order = { 'En cours': 0, 'À lire': 1, 'Lu': 2 };
      list = [...list].sort((a,b) => (order[a.status]??3) - (order[b.status]??3));
    }
    if (sortKey === 'recent') {
      list = [...list].sort((a,b) => (b.lastActivity ?? b.createdAt ?? 0) - (a.lastActivity ?? a.createdAt ?? 0));
    }
    return list;
  }, [library, searchQuery, statusFilter, sortKey]);

  // Compteurs par statut
  const statusCounts = useMemo(() => {
    const counts = { Tout: library.length };
    STATUSES.forEach(s => { counts[s.id] = library.filter(b => b.status === s.id).length; });
    return counts;
  }, [library]);

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">

      {/* TOAST — FIX : z-110 → z-[110] (classe Tailwind invalide — n'applique aucun style) */}
      {toast && (
        <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[110] flex items-center gap-3 px-5 py-3 rounded-2xl border shadow-xl text-xs font-black uppercase tracking-widest animate-in slide-in-from-bottom-4 duration-300 ${
          toast.type === 'error'
            ? 'bg-red-50 border-red-200 text-red-700 dark:bg-red-900/30 dark:border-red-800 dark:text-red-400'
            : 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-900/30 dark:border-emerald-800 dark:text-emerald-400'
        }`}>
          {toast.type === 'error' ? <AlertCircle size={14} className="shrink-0" /> : <Check size={14} className="shrink-0" />}
          <p>{toast.message}</p>
        </div>
      )}

      {/* BARRE D'OUTILS */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4 bg-white dark:bg-slate-900 p-2 rounded-2xl shadow-sm border border-slate-200/60 dark:border-slate-800">
        <div className="relative w-full md:w-96 group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 group-focus-within:text-purple-500 transition-colors" size={18} />
          <input type="text" placeholder="Chercher un livre, un auteur..."
            className="w-full pl-10 pr-8 py-2.5 bg-slate-50 dark:bg-slate-800/50 border-transparent rounded-xl text-sm outline-none focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-purple-100 dark:focus:ring-purple-900/30 transition-all font-medium text-slate-700 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500"
            value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
          {searchQuery && (
            <button type="button" onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors cursor-pointer">
              <X size={14} />
            </button>
          )}
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <div className="bg-slate-50 dark:bg-slate-800/50 p-1 rounded-xl border border-slate-100 dark:border-slate-800 hidden sm:flex">
            {[['grid', LayoutGrid, 'Vue grille'], ['list', List, 'Vue liste']].map(([mode, Icon, label]) => (
              <button key={mode} type="button" onClick={() => setViewMode(mode)} aria-label={label}
                className={`p-2 rounded-lg transition-all cursor-pointer ${viewMode === mode ? 'bg-white dark:bg-slate-700 shadow-sm text-purple-600 dark:text-purple-400' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'}`}>
                <Icon size={18} />
              </button>
            ))}
          </div>
          <button type="button" onClick={openAddBookForm}
            className="flex-1 md:flex-none bg-slate-900 dark:bg-purple-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-purple-600 dark:hover:bg-purple-500 transition-colors shadow-sm active:scale-95 cursor-pointer">
            <Plus size={18} strokeWidth={2.5} /> Ajouter un livre
          </button>
        </div>
      </div>

      {/* FILTRES + TRI */}
      {library.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap mb-6">
          <Dropdown
            value={statusFilter}
            onChange={setStatusFilter}
            icon={Filter}
            prefix="Statut"
            options={[
              { value: 'Tout',     label: 'Tous les livres', count: statusCounts['Tout']     ?? 0 },
              { value: 'À lire',   label: 'À lire',          count: statusCounts['À lire']   ?? 0 },
              { value: 'En cours', label: 'En cours',        count: statusCounts['En cours'] ?? 0 },
              { value: 'Lu',       label: 'Lu & Intégré',    count: statusCounts['Lu']       ?? 0 },
            ]}
          />
          <Dropdown
            value={sortKey}
            onChange={setSortKey}
            prefix="Trier"
            options={[
              { value: 'recent',     label: 'Récent en premier' },
              { value: 'alpha-asc',  label: 'A → Z'             },
              { value: 'alpha-desc', label: 'Z → A'             },
              { value: 'status',     label: 'Par statut'        },
            ]}
          />
        </div>
      )}

      {/* FORMULAIRE */}
      {isFormOpen && (
        <div className="mb-8 bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl shadow-lg border border-purple-100 dark:border-slate-800 relative animate-in slide-in-from-top-4 duration-300">
          <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-purple-400 to-indigo-500 rounded-t-3xl" />
          <div className="flex justify-between items-start mb-6 pt-2">
            <div>
              <h3 className="text-lg md:text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                {formMode === 'add'
                  ? <><Plus size={20} className="text-purple-500 dark:text-purple-400" /> Ajouter à l'Atelier</>
                  : <><Edit3 size={20} className="text-purple-500 dark:text-purple-400" /> Modifier la Fiche</>}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">
                {formMode === 'add'
                  ? 'Remplissez ou utilisez la recherche automatique.'
                  : 'Mettez à jour les infos, ajoutez vos notes et votre pépite.'}
              </p>
            </div>
            <button type="button" onClick={() => setIsFormOpen(false)}
              className="p-2 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 rounded-xl transition-colors cursor-pointer">
              <X size={18} strokeWidth={2.5} />
            </button>
          </div>

          {/* Google Books */}
          {formMode === 'add' && (
            <div ref={searchResultsRef} className="bg-purple-50/50 dark:bg-purple-900/10 border border-purple-100 dark:border-purple-800/30 rounded-2xl p-4 mb-6">
              <div className="flex items-center gap-2 mb-3 text-xs font-bold text-purple-700 dark:text-purple-400 uppercase tracking-widest">
                <Sparkles size={14} /> Auto-complétion via Google Books
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input type="text" placeholder="Taper un titre (ex: Atomic Habits)..."
                  className="flex-1 p-3 bg-white dark:bg-slate-900 border border-purple-200/60 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100 dark:focus:ring-purple-900/30 font-medium text-slate-800 dark:text-white placeholder:text-slate-400 transition-colors"
                  value={bookSearchQuery}
                  onChange={e => setBookSearchQuery(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); searchGoogleBooks(bookSearchQuery); } }} />
                <button type="button" onClick={() => searchGoogleBooks(bookSearchQuery)} disabled={isSearching}
                  className="bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 border border-transparent dark:border-purple-800/50 px-6 py-3 rounded-xl text-sm font-bold hover:bg-purple-200 transition-colors active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 min-w-27.5 cursor-pointer">
                  {isSearching ? <><Loader2 size={14} className="animate-spin" /> Recherche…</> : 'Chercher'}
                </button>
              </div>
              {searchDone && !isSearching && searchError && <p className="mt-3 text-xs text-red-400 dark:text-red-500 italic">{searchError}</p>}
              {searchDone && !isSearching && !searchError && bookSearchResults.length === 0 && <p className="mt-3 text-xs text-slate-400 italic">Aucun résultat pour «&nbsp;{bookSearchQuery}&nbsp;».</p>}
              {bookSearchResults.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 animate-in fade-in duration-300">
                  {bookSearchResults.map((book, i) => (
                    <button key={`${book.title}-${i}`} type="button"
                      onClick={() => { setCurrentBook(prev => ({ ...prev, ...book })); setBookSearchResults([]); setSearchDone(false); }}
                      className="p-3 border border-purple-100 dark:border-slate-700 rounded-xl cursor-pointer hover:border-purple-400 dark:hover:border-purple-500 hover:shadow-md bg-white dark:bg-slate-800 flex items-center gap-3 transition-all text-left w-full">
                      {book.cover
                        ? <img src={book.cover} className="w-10 h-14 object-cover rounded shadow-sm" alt="" />
                        : <div className="w-10 h-14 bg-slate-100 dark:bg-slate-700 rounded flex items-center justify-center shrink-0"><BookOpen size={16} className="text-slate-300 dark:text-slate-500" /></div>}
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate leading-tight mb-0.5">{book.title}</p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{book.author}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Champs */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mb-6">
            <div className="md:col-span-6 space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase ml-1">Titre *</label>
              <input type="text" placeholder="Ex : Atomic Habits"
                className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-slate-800 dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 outline-none transition-colors placeholder:text-slate-300 dark:placeholder:text-slate-600"
                value={currentBook.title || ''} onChange={e => setCurrentBook({ ...currentBook, title: e.target.value })} />
            </div>
            <div className="md:col-span-6 space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase ml-1">Auteur</label>
              <input type="text" placeholder="Ex : James Clear"
                className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-300 focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 outline-none transition-colors placeholder:text-slate-300 dark:placeholder:text-slate-600"
                value={currentBook.author || ''} onChange={e => setCurrentBook({ ...currentBook, author: e.target.value })} />
            </div>

            <div className="md:col-span-12 space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase ml-1 flex items-center gap-1.5">
                Catégorie
                {formMode === 'edit' && (
                  <span className="text-[8px] font-bold text-slate-300 dark:text-slate-600 normal-case tracking-normal">(non modifiable)</span>
                )}
              </label>
              {formMode === 'edit' ? (
                <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 w-fit">
                  {(() => {
                    const catMeta = BOOK_CATEGORIES.find(c => c.id === currentBook.tag);
                    return (
                      <>
                        <span className="text-base">{catMeta?.emoji ?? '📚'}</span>
                        <span className="text-sm font-bold text-slate-600 dark:text-slate-300">{currentBook.tag || 'Général'}</span>
                      </>
                    );
                  })()}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {BOOK_CATEGORIES.map(cat => (
                      <button key={cat.id} type="button"
                        onClick={() => setCurrentBook({ ...currentBook, tag: currentBook.tag === cat.id ? '' : cat.id, linkedDomainId: null })}
                        className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[10px] font-bold border transition-all cursor-pointer ${
                          currentBook.tag === cat.id
                            ? 'bg-purple-600 text-white border-purple-600 shadow-sm scale-[1.03]'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-purple-300 dark:hover:border-purple-500'
                        }`}>
                        <span className="text-xs">{cat.emoji}</span> {cat.id}
                      </button>
                    ))}
                  </div>
                  {knowledgeDomains?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest self-center">Depuis Knowledge :</span>
                      {knowledgeDomains.map(d => (
                        <button key={d.id} type="button"
                          onClick={() => setCurrentBook({
                            ...currentBook,
                            ...reconcileLinkedDomain(currentBook, d, { toggle: true }),
                          })}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition-all cursor-pointer ${
                            currentBook.linkedDomainId === d.id
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-white dark:bg-slate-900 border-blue-200 dark:border-blue-800/50 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20'
                          }`}>
                          {d.title}
                        </button>
                      ))}
                    </div>
                  )}
                  {showCustomTag ? (
                    <div className="flex items-center gap-2">
                      <input type="text" placeholder="Catégorie personnalisée…" autoFocus
                        className="flex-1 p-2 bg-slate-50 dark:bg-slate-800/50 border border-purple-200 dark:border-purple-800/40 rounded-xl text-xs font-mono text-purple-600 dark:text-purple-400 focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 outline-none transition-colors"
                        value={BOOK_CATEGORIES.find(c => c.id === currentBook.tag) ? '' : (currentBook.tag || '')}
                        onChange={e => setCurrentBook({ ...currentBook, tag: e.target.value, linkedDomainId: null })} />
                      <button type="button" onClick={() => { setShowCustomTag(false); setCurrentBook({ ...currentBook, tag: '', linkedDomainId: null }); }}
                        className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors cursor-pointer">
                        <X size={13} />
                      </button>
                    </div>
                  ) : (
                    <button type="button"
                      onClick={() => { setShowCustomTag(true); setCurrentBook({ ...currentBook, tag: '', linkedDomainId: null }); }}
                      className="text-[10px] font-bold text-slate-400 hover:text-purple-500 transition-colors cursor-pointer">
                      + Catégorie personnalisée
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Statut — pills custom */}
            <div className="md:col-span-12 space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase ml-1">Statut</label>
              <div className="flex gap-2">
                {STATUSES.map(s => (
                  <button key={s.id} type="button" onClick={() => setCurrentBook({ ...currentBook, status: s.id })}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      currentBook.status === s.id
                        ? s.color + ' shadow-sm scale-[1.02]'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-400 hover:border-purple-300 dark:hover:border-purple-500'
                    }`}>
                    <span>{s.emoji}</span> {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* URL couverture — masquée si fournie par API */}
            {!currentBook.coverFromApi && (
              <div className="md:col-span-12 space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase ml-1">URL Couverture <span className="normal-case font-normal">(optionnel)</span></label>
                <input type="url" placeholder="https://…"
                  className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-500 dark:text-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 outline-none transition-colors placeholder:text-slate-300 dark:placeholder:text-slate-600"
                  value={currentBook.cover || ''} onChange={e => setCurrentBook({ ...currentBook, cover: e.target.value })} />
              </div>
            )}
            {currentBook.coverFromApi && currentBook.cover && (
              <div className="md:col-span-12 flex items-center gap-3 p-3 bg-emerald-50/50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-800/30 rounded-xl">
                <img src={currentBook.cover} alt="" className="w-8 h-12 object-cover rounded shadow-sm" />
                <div>
                  <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Couverture récupérée automatiquement</p>
                  <button type="button" onClick={() => setCurrentBook({ ...currentBook, cover: '', coverFromApi: false })}
                    className="text-[10px] text-slate-400 hover:text-rose-500 transition-colors cursor-pointer mt-0.5">
                    Retirer
                  </button>
                </div>
              </div>
            )}

            {/* Résumé + Pépite — uniquement en mode édition */}
            {formMode === 'edit' && (
              <>
                <div className="md:col-span-12">
                  <div className="flex items-center gap-3 py-2">
                    <div className="flex-1 h-px bg-slate-100 dark:bg-slate-800" />
                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 shrink-0">📝 Notes de lecture</span>
                    <div className="flex-1 h-px bg-slate-100 dark:bg-slate-800" />
                  </div>
                </div>
                <div className="md:col-span-12 space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase ml-1">Résumé / Notes de lecture</label>
                  <textarea placeholder="Ce livre traite de… / Ce que j'en retiens…"
                    className="w-full p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-300 focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 outline-none resize-none min-h-22.5 transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-600"
                    value={currentBook.summary || ''} onChange={e => setCurrentBook({ ...currentBook, summary: e.target.value })} />
                </div>
                <div className="md:col-span-12 space-y-1.5">
                  <label className="text-[10px] font-bold text-amber-500 dark:text-amber-400 uppercase ml-1 flex items-center gap-1">
                    <Zap size={12} fill="currentColor" /> La Pépite — Savoir Actionnable
                  </label>
                  <textarea placeholder="Quelle est la chose n°1 que vous allez appliquer ?"
                    className="w-full p-4 bg-amber-50/30 dark:bg-amber-900/10 border border-amber-200/60 dark:border-amber-800/30 rounded-xl text-sm text-slate-800 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:border-amber-400 outline-none resize-none min-h-17.5 transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-600"
                    value={currentBook.action || ''} onChange={e => setCurrentBook({ ...currentBook, action: e.target.value })} />
                </div>
              </>
            )}
          </div>

          <div className="flex justify-end pt-5 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={saveBook} disabled={!currentBook.title?.trim()}
              className="bg-purple-600 dark:bg-purple-500 text-white px-8 py-3 rounded-xl font-bold text-sm hover:bg-purple-700 dark:hover:bg-purple-600 shadow-md active:scale-95 flex items-center gap-2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer">
              <Check size={18} strokeWidth={2.5} />
              {formMode === 'add' ? 'Ajouter à la bibliothèque' : 'Enregistrer les modifications'}
            </button>
          </div>
        </div>
      )}

      {/* GRILLE */}
      <div className={`grid gap-5 ${viewMode === 'grid' ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'}`}>
        {filteredLibrary.length === 0 && !isFormOpen ? (
          <div className="col-span-full text-center py-20 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800">
            <BookOpen size={48} className="mx-auto text-slate-200 dark:text-slate-700 mb-4" strokeWidth={1} />
            <p className="text-slate-500 dark:text-slate-400 font-medium">
              {searchQuery || statusFilter !== 'Tout' ? 'Aucun livre ne correspond.' : 'Votre bibliothèque est vide.'}
            </p>
            {(searchQuery || statusFilter !== 'Tout') && (
              <button type="button" onClick={() => { setSearchQuery(''); setStatusFilter('Tout'); }}
                className="mt-3 text-xs text-purple-600 dark:text-purple-400 hover:underline cursor-pointer">
                Effacer les filtres
              </button>
            )}
          </div>
        ) : filteredLibrary.map(book => (
          <div key={book.id}
            role="button"
            tabIndex={0}
            onClick={() => openEditBookForm(book)}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') openEditBookForm(book); }}
            className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 hover:shadow-xl hover:shadow-purple-500/5 dark:hover:shadow-none dark:hover:border-slate-700 hover:-translate-y-1 transition-all duration-300 group flex flex-col h-full relative overflow-hidden cursor-pointer">

            {/* Header livre */}
            <div className="flex gap-4 mb-3">
              <div className="shrink-0">
                {book.cover
                  ? <img src={book.cover} alt="" className="w-16 h-24 object-cover rounded-lg shadow-md border border-slate-100 dark:border-slate-800" />
                  : <div className="w-16 h-24 bg-slate-100 dark:bg-slate-800 rounded-lg flex items-center justify-center text-slate-300 dark:text-slate-600 border border-slate-200 dark:border-slate-700 shadow-inner"><BookOpen size={24} strokeWidth={1.5} /></div>}
              </div>
              <div className="flex-1 min-w-0 flex flex-col">
                <div className="flex justify-between items-start gap-1.5 mb-2">
                  {(() => {
                    const resolvedTag = resolveItemTag(book, knowledgeDomains);
                    const isLinked = book.linkedDomainId != null && knowledgeDomains.some(d => d.id === book.linkedDomainId);
                    if (isLinked) {
                      return (
                        <Link to={`/knowledge#domain-${book.linkedDomainId}`}
                          onClick={e => e.stopPropagation()}
                          className="text-[10px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded border border-blue-100 dark:border-blue-800/50 truncate max-w-30 flex items-center gap-1 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors">
                          <BookOpen size={10} /> {resolvedTag}
                        </Link>
                      );
                    }
                    const catMeta = BOOK_CATEGORIES.find(c => c.id === book.tag);
                    return (
                      <span className="text-[10px] font-mono text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/30 px-2 py-0.5 rounded font-bold border border-purple-100 dark:border-purple-800/50 truncate max-w-30 flex items-center gap-1">
                        {catMeta && <span className="text-xs">{catMeta.emoji}</span>}
                        {resolvedTag || 'Livre'}
                      </span>
                    );
                  })()}
                  <StatusBadge status={book.status} />
                </div>
                <h3 className="font-black text-slate-900 dark:text-white text-sm leading-tight mb-1 line-clamp-2 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">{book.title}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate">{book.author}</p>
                {linkedDomainsByBookId.get(book.id)?.length > 0 && (() => {
                  const linked = linkedDomainsByBookId.get(book.id);
                  return (
                    <Link
                      to={`/knowledge#domain-${linked[0].id}`}
                      onClick={e => e.stopPropagation()}
                      className="mt-1.5 inline-flex items-center gap-1 text-[9px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/50 hover:bg-blue-100 dark:hover:bg-blue-900/40 rounded-md px-1.5 py-0.5 transition-colors"
                      title={`Ouvrir dans Knowledge : ${linked.map(d => d.title).join(', ')}`}
                    >
                      <BookOpen size={9} strokeWidth={3} />
                      {linked.length} domaine{linked.length > 1 ? 's' : ''}
                    </Link>
                  );
                })()}
              </div>
            </div>

            {/* Résumé */}
            {book.summary && (
              <div className="mb-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-3">{book.summary}</p>
              </div>
            )}

            {/* Pépite */}
            {book.action && (
              <div className="mb-3 p-3 bg-amber-50/50 dark:bg-amber-900/10 rounded-xl border border-amber-100/50 dark:border-amber-800/30 flex-1">
                <div className="flex items-center gap-1.5 mb-1.5 text-amber-600 dark:text-amber-400">
                  <Zap size={11} fill="currentColor" />
                  <span className="text-[9px] uppercase font-black tracking-widest">Pépite</span>
                </div>
                <p className="text-[11px] text-slate-700 dark:text-slate-300 font-medium leading-relaxed italic line-clamp-2">"{book.action}"</p>
              </div>
            )}

            {/* Actions */}
            <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between opacity-100 transition-all duration-200">
              <button type="button" onClick={e => { e.stopPropagation(); openDojoModal(book); }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 dark:bg-slate-800 hover:bg-purple-600 dark:hover:bg-purple-500 text-white rounded-lg text-xs font-bold transition-colors shadow-sm cursor-pointer">
                <Target size={13} strokeWidth={2.5} /> Vers le Dojo
              </button>
              <div className="flex gap-1.5">
                <button type="button" onClick={e => { e.stopPropagation(); exportBook(book); }}
                  title="Exporter en Markdown"
                  className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 rounded-lg transition-colors cursor-pointer">
                  <Download size={15} strokeWidth={2.5} />
                </button>
                <button type="button" onClick={e => { e.stopPropagation(); openEditBookForm(book); }}
                  className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition-colors cursor-pointer">
                  <Edit3 size={15} strokeWidth={2.5} />
                </button>
                {confirmDeleteBookId === book.id ? (
                  <div className="flex items-center gap-1 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-lg p-1 animate-in fade-in duration-150" onClick={e => e.stopPropagation()} role="group">
                    <span className="text-[10px] font-bold text-red-600 dark:text-red-400 px-1">Supprimer ?</span>
                    <button type="button" onClick={e => { e.stopPropagation(); deleteBook(book.id); }} className="p-1 bg-red-500 text-white rounded hover:bg-red-600 transition-colors cursor-pointer"><Check size={11} /></button>
                    <button type="button" onClick={e => { e.stopPropagation(); setConfirmDeleteBookId(null); }} className="p-1 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"><X size={11} /></button>
                  </div>
                ) : (
                  <button type="button" onClick={e => { e.stopPropagation(); setConfirmDeleteBookId(book.id); }}
                    className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition-colors cursor-pointer">
                    <Trash2 size={15} strokeWidth={2.5} />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* MODALE DOJO */}
      {isDojoModalOpen && (
        <div className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 shadow-2xl w-full max-w-lg border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-300">
            <div className="flex justify-between items-start mb-6 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Target size={24} className="text-rose-500 dark:text-rose-400" strokeWidth={2.5} /> Créer une Carte Dojo
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Ancrez une idée de <strong className="text-slate-700 dark:text-slate-300">{dojoCard.bookTitle}</strong></p>
              </div>
              <button type="button" onClick={() => setIsDojoModalOpen(false)}
                className="p-2 bg-slate-50 dark:bg-slate-800 text-slate-400 hover:text-slate-800 dark:hover:text-slate-300 rounded-xl transition-colors cursor-pointer">
                <X size={18} strokeWidth={2.5} />
              </button>
            </div>
            <form onSubmit={submitDojoCard} className="space-y-5">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-2">Face A — Question</label>
                <input required type="text"
                  className="w-full p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-slate-800 dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:border-rose-400 outline-none shadow-inner transition-colors"
                  value={dojoCard.front} onChange={e => setDojoCard({ ...dojoCard, front: e.target.value })} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-2">Face B — Réponse / Action</label>
                <textarea required
                  className="w-full p-4 bg-rose-50/30 dark:bg-rose-900/10 border border-rose-200/60 dark:border-rose-800/30 rounded-xl text-sm text-slate-800 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:border-rose-400 outline-none shadow-inner resize-none min-h-25 transition-colors"
                  value={dojoCard.back} onChange={e => setDojoCard({ ...dojoCard, back: e.target.value })} />
              </div>
              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setIsDojoModalOpen(false)}
                  className="flex-1 py-3 text-sm font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer">Annuler</button>
                <button type="submit" disabled={dojoAdded}
                  className={`flex-1 py-3 rounded-xl text-sm font-bold shadow-lg active:scale-95 flex items-center justify-center gap-2 transition-all cursor-pointer ${dojoAdded ? 'bg-emerald-500 text-white' : 'bg-slate-900 dark:bg-rose-600 hover:bg-rose-600 dark:hover:bg-rose-500 text-white'}`}>
                  {dojoAdded ? <><Check size={16} /> Ajouté au Dojo !</> : <><Target size={16} strokeWidth={2.5} /> Forger la carte</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BooksTab;