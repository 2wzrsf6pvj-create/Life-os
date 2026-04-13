import React, { useState, useRef } from 'react';
import { Plus, Sparkles, Tag, Save, RefreshCw, AlertCircle, Upload, Check, X, Download } from 'lucide-react';
import { parseCSV, exportToCSV } from './dojoUtils';

const DojoAdd = ({ flashcards = [], setFlashcards, setMode }) => {
  const [addTab,     setAddTab]     = useState('manual');
  const [newCard,    setNewCard]    = useState({ front: '', back: '' });

  const [selectedTags,     setSelectedTags]     = useState([]);
  const [tagInput,         setTagInput]         = useState('');
  const [showTagDropdown,  setShowTagDropdown]  = useState(false);
  // FIX — état pour afficher l'erreur tags vides quand l'utilisateur tente de soumettre
  const [showTagError,     setShowTagError]     = useState(false);

  const [aiText,     setAiText]     = useState('');
  const [aiLoading,  setAiLoading]  = useState(false);
  const [aiError,    setAiError]    = useState(null);

  const [importMsg,  setImportMsg]  = useState(null);
  const fileInputRef = useRef(null);

  const existingTags = [...new Set(flashcards.flatMap(c => c.tags || [c.category || 'General']))].sort();
  const availableTags = existingTags.filter(t =>
    !selectedTags.includes(t) &&
    t.toLowerCase().includes(tagInput.toLowerCase())
  );

  const handleAddTag = (tag) => {
    const cleanTag = tag.trim();
    if (cleanTag && !selectedTags.includes(cleanTag)) {
      setSelectedTags(prev => [...prev, cleanTag]);
      setShowTagError(false);
    }
    setTagInput('');
    setShowTagDropdown(false);
  };

  const handleRemoveTag = (tagToRemove) => {
    setSelectedTags(prev => prev.filter(t => t !== tagToRemove));
  };

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (tagInput.trim()) handleAddTag(tagInput);
    } else if (e.key === 'Backspace' && !tagInput && selectedTags.length > 0) {
      handleRemoveTag(selectedTags[selectedTags.length - 1]);
    }
  };

  const addManualCard = (e) => {
    e.preventDefault();
    // FIX — validation explicite avec message d'erreur visible
    if (selectedTags.length === 0) {
      setShowTagError(true);
      document.getElementById('tag-input')?.focus();
      return;
    }
    if (!newCard.front.trim() || !newCard.back.trim()) return;

    const finalTags = selectedTags;
    setFlashcards(prev => [{
      id: Date.now(),
      tags: finalTags,
      category: finalTags[0] || 'General',
      front: newCard.front.trim(),
      back: newCard.back.trim(),
      nextReview: Date.now(),
      level: 1, repetitions: 0, easeFactor: 2.5, interval: 1, suspended: false,
    }, ...prev]);

    setNewCard({ front: '', back: '' });
    setSelectedTags([]);
    setShowTagError(false);
    setMode('manage');
  };

  const generateAICards = async () => {
    if (!aiText.trim()) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const resp = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000,
          system: `Expert pédagogie. Génère exactement 5 flashcards JSON depuis le texte.
Réponds UNIQUEMENT avec un tableau JSON valide, sans markdown.
Format: [{"tags":["Tag"],"front":"Question ?","back":"Réponse concise."}]
Questions courtes, réponses < 30 mots.`,
          messages: [{ role: 'user', content: `Texte:\n${aiText}` }],
        }),
      });
      const data = await resp.json();
      const raw = (data.content?.[0]?.text || '').replace(/```json|```/g, '').trim();
      const cards = JSON.parse(raw);
      if (!Array.isArray(cards)) throw new Error('Format invalide');
      setFlashcards(prev => [...cards.map(c => ({
        id: Date.now() + Math.random(),
        tags: c.tags || ['IA'],
        category: (c.tags || ['IA'])[0],
        front: c.front, back: c.back,
        nextReview: Date.now(), level: 1, repetitions: 0,
        easeFactor: 2.5, interval: 1, suspended: false,
      })), ...prev]);
      setAiText('');
      setMode('manage');
    } catch {
      setAiError('Erreur lors de la génération. Vérifie ta connexion ou raccourcis le texte.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const cards = parseCSV(ev.target.result);
      if (!cards.length) {
        setImportMsg({ type: 'error', text: 'Aucune carte valide dans le fichier.' });
        return;
      }
      setFlashcards(prev => {
        const ids = new Set(prev.map(c => String(c.id)));
        return [...cards.filter(c => !ids.has(String(c.id))), ...prev];
      });
      setImportMsg({ type: 'success', text: `${cards.length} carte(s) importée(s) avec succès.` });
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <div className="max-w-2xl mx-auto w-full animate-in fade-in duration-300">

      {/* Sélecteur d'onglets */}
      <div className="flex gap-2 bg-white dark:bg-slate-900 p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm mb-6 w-full sm:w-fit transition-colors overflow-x-auto">
        {[
          { id: 'manual', label: 'Manuel',        Icon: Plus     },
          { id: 'ai',     label: 'Générer par IA', Icon: Sparkles },
          { id: 'import', label: 'Importer CSV',   Icon: Upload   },
        ].map(tab => (
          // FIX — cursor-pointer
          <button
            key={tab.id}
            type="button"
            onClick={() => setAddTab(tab.id)}
            className={`cursor-pointer flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
              addTab === tab.id
                ? 'bg-slate-900 dark:bg-slate-700 text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <tab.Icon size={14} className={addTab === tab.id ? 'text-white' : 'text-slate-400'} /> {tab.label}
          </button>
        ))}
      </div>

      {/* ONGLET : AJOUT MANUEL */}
      {addTab === 'manual' && (
        <form onSubmit={addManualCard} className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-5 animate-in slide-in-from-bottom-2 duration-200 transition-colors">
          <h3 className="font-bold text-lg text-slate-800 dark:text-white flex items-center gap-2 transition-colors">
            <Plus size={20} className="text-purple-500 dark:text-purple-400" /> Créer une flashcard
          </h3>

          {/* Tags */}
          <div className="relative">
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 transition-colors">
              <Tag size={12} className="inline mr-1" />Tags *
            </label>
            <div
              className={`min-h-[48px] p-2 bg-slate-50 dark:bg-slate-800 border rounded-xl flex flex-wrap gap-2 focus-within:bg-white dark:focus-within:bg-slate-900 transition-colors cursor-text ${
                showTagError
                  ? 'border-red-300 dark:border-red-700 focus-within:border-red-400'
                  : 'border-slate-200 dark:border-slate-700 focus-within:border-purple-400 dark:focus-within:border-purple-500'
              }`}
              onClick={() => document.getElementById('tag-input').focus()}
            >
              {selectedTags.map(tag => (
                <span key={tag} className="flex items-center gap-1 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 px-2.5 py-1 rounded-lg text-xs font-bold border border-purple-200 dark:border-purple-800/50 transition-colors">
                  {tag}
                  <X size={12} className="cursor-pointer hover:text-purple-900 dark:hover:text-purple-200" onClick={(e) => { e.stopPropagation(); handleRemoveTag(tag); }} />
                </span>
              ))}
              <input
                id="tag-input"
                type="text"
                placeholder={selectedTags.length === 0 ? "Sélectionner ou taper un tag..." : ""}
                className="flex-1 bg-transparent border-none outline-none text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 min-w-[150px]"
                value={tagInput}
                onChange={e => { setTagInput(e.target.value); setShowTagDropdown(true); setShowTagError(false); }}
                onFocus={() => setShowTagDropdown(true)}
                onBlur={() => setTimeout(() => setShowTagDropdown(false), 200)}
                onKeyDown={handleTagKeyDown}
              />
            </div>
            {/* FIX — message d'erreur explicite quand tags vides et tentative de submit */}
            {showTagError ? (
              <p className="text-xs font-bold text-red-500 dark:text-red-400 mt-1.5 flex items-center gap-1">
                <AlertCircle size={12} /> Au moins un tag est requis pour enregistrer la carte.
              </p>
            ) : (
              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1.5 transition-colors">
                Requis — sélectionne un tag existant ou tape-en un nouveau puis appuie sur "Entrée".
              </p>
            )}

            {showTagDropdown && (availableTags.length > 0 || tagInput.trim()) && (
              <div className="absolute top-[calc(100%+4px)] left-0 right-0 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 max-h-48 overflow-y-auto animate-in fade-in slide-in-from-top-1">
                {availableTags.map(tag => (
                  <div key={tag} onClick={() => handleAddTag(tag)} className="cursor-pointer px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm text-slate-700 dark:text-slate-300 font-medium transition-colors border-b border-slate-100 dark:border-slate-700/50 last:border-0">
                    {tag}
                  </div>
                ))}
                {tagInput.trim() && !availableTags.includes(tagInput.trim()) && (
                  <div onClick={() => handleAddTag(tagInput)} className="cursor-pointer px-4 py-2.5 hover:bg-purple-50 dark:hover:bg-purple-900/20 text-sm text-purple-600 dark:text-purple-400 font-bold transition-colors flex items-center gap-2">
                    <Plus size={14} /> Créer "{tagInput.trim()}"
                  </div>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 transition-colors">Question (Face) *</label>
            <textarea required placeholder="Quelle est la règle pour..."
              className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 dark:focus:border-purple-500 outline-none transition-colors resize-none h-24 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              value={newCard.front} onChange={e => setNewCard({ ...newCard, front: e.target.value })} />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 transition-colors">Réponse (Dos) *</label>
            <textarea required placeholder="La réponse est..."
              className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 dark:focus:border-purple-500 outline-none transition-colors resize-none h-28 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              value={newCard.back} onChange={e => setNewCard({ ...newCard, back: e.target.value })} />
          </div>

          <div className="flex gap-3 justify-end pt-2 border-t border-slate-100 dark:border-slate-800 mt-4 transition-colors">
            {/* FIX — cursor-pointer */}
            <button type="button" onClick={() => setMode('manage')}
              className="cursor-pointer px-5 py-3 rounded-xl font-bold text-sm border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
              Annuler
            </button>
            <button type="submit"
              className="cursor-pointer bg-slate-900 dark:bg-slate-700 text-white px-8 py-3 rounded-xl font-bold text-sm hover:bg-slate-800 dark:hover:bg-slate-600 shadow-md flex items-center gap-2 active:scale-95 transition-colors">
              <Save size={16} /> Enregistrer
            </button>
          </div>
        </form>
      )}

      {/* ONGLET : GÉNÉRATION IA */}
      {addTab === 'ai' && (
        <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm animate-in slide-in-from-bottom-2 duration-200 space-y-5 transition-colors">
          <div>
            <h3 className="font-bold text-lg text-slate-800 dark:text-white flex items-center gap-2 mb-1 transition-colors">
              <Sparkles size={20} className="text-purple-500 dark:text-purple-400" /> Générer par IA
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 transition-colors">Colle un extrait de cours. L'IA génère 5 flashcards prêtes à réviser.</p>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 transition-colors">Texte source</label>
            <textarea placeholder="Colle ici un extrait de cours, une fiche..."
              className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 dark:focus:border-purple-500 outline-none resize-none h-48 transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-500"
              value={aiText} onChange={e => setAiText(e.target.value)} />
            <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 transition-colors">
              {aiText.length} caractères — Recommandé : 200-1500 car.
            </p>
          </div>
          {aiError && (
            <div className="flex items-start gap-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-xl p-4 transition-colors">
              <AlertCircle size={16} className="text-red-500 dark:text-red-400 shrink-0 mt-0.5" />
              <p className="text-sm text-red-700 dark:text-red-300 font-medium transition-colors">{aiError}</p>
            </div>
          )}
          {/* FIX — cursor-pointer */}
          <button type="button" onClick={generateAICards} disabled={aiLoading || !aiText.trim()}
            className="cursor-pointer w-full py-3 bg-purple-600 dark:bg-purple-500 text-white rounded-xl font-bold text-sm hover:bg-purple-700 dark:hover:bg-purple-600 shadow-md flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
            {aiLoading
              ? <><RefreshCw size={16} className="animate-spin" /> Génération en cours...</>
              : <><Sparkles size={16} /> Générer 5 flashcards</>}
          </button>
        </div>
      )}

      {/* ONGLET : IMPORT CSV */}
      {addTab === 'import' && (
        <div className="space-y-4 animate-in slide-in-from-bottom-2 duration-200">
          {importMsg && (
            <div className={`flex items-start gap-3 p-4 rounded-xl border animate-in fade-in duration-200 transition-colors ${
              importMsg.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800/50 text-emerald-700 dark:text-emerald-400'
                : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800/50 text-red-700 dark:text-red-400'
            }`}>
              {importMsg.type === 'success' ? <Check size={16} className="shrink-0 mt-0.5" /> : <AlertCircle size={16} className="shrink-0 mt-0.5" />}
              <p className="text-sm font-bold">{importMsg.text}</p>
              {/* FIX — cursor-pointer */}
              <button type="button" onClick={() => setImportMsg(null)} className="cursor-pointer ml-auto opacity-70 hover:opacity-100 transition-opacity">
                <X size={14} />
              </button>
            </div>
          )}

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm transition-colors">
            <h3 className="font-bold text-slate-800 dark:text-white mb-1 flex items-center gap-2 transition-colors">
              <Upload size={18} className="text-purple-500 dark:text-purple-400" /> Importer un CSV
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 transition-colors">
              Format requis : <code className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-slate-700 dark:text-slate-300 transition-colors">id, tags, front, back, level, easeFactor, interval, nextReview</code>
            </p>
            <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={handleImport} />
            {/* FIX — cursor-pointer */}
            <button type="button" onClick={() => fileInputRef.current?.click()}
              className="cursor-pointer w-full py-4 border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-purple-300 dark:hover:border-purple-600 rounded-2xl text-sm font-bold text-slate-500 dark:text-slate-400 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50/30 dark:hover:bg-purple-900/20 transition-all flex flex-col items-center gap-2">
              <Upload size={24} className="text-slate-300 dark:text-slate-600 transition-colors" /> Choisir un fichier CSV
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm transition-colors">
            <h3 className="font-bold text-slate-800 dark:text-white mb-1 flex items-center gap-2 transition-colors">
              <Download size={18} className="text-emerald-500 dark:text-emerald-400" /> Exporter mes cartes
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 transition-colors">
              {flashcards.length} carte(s) — Les niveaux d'apprentissage SM-2 sont inclus, parfaitement compatible pour un réimport futur.
            </p>
            {/* FIX — cursor-pointer */}
            <button type="button" onClick={() => exportToCSV(flashcards)} disabled={!flashcards.length}
              className="cursor-pointer w-full py-3 bg-emerald-600 dark:bg-emerald-500 text-white rounded-xl font-bold text-sm hover:bg-emerald-700 dark:hover:bg-emerald-600 shadow-md flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
              <Download size={16} /> Télécharger la sauvegarde (CSV)
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DojoAdd;