import React, { useState, useEffect, useRef, useCallback } from 'react';
import { BookOpen, Compass, Save, Check, X } from 'lucide-react';
import { useCloudSyncedValue } from '../../hooks/useCloudSyncedValue';
import { journalSync, weeklyReviewSync } from '../../lib/disciplineCloudSync';
import { STORAGE_KEYS } from '../../constants/storageKeys';

const JOURNAL_MAX = 2000;
const REVIEW_MAX  = 500;

// ─── Modale abandon de draft — remplace window.confirm ───────────────────────
// FIX — window.confirm bloque le thread UI, inaccessible aux lecteurs d'écran
const DiscardDraftModal = ({ onConfirm, onCancel }) => {
  const cancelRef = useRef(null);

  useEffect(() => {
    cancelRef.current?.focus();
  }, []);

  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onCancel(); };
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/30 dark:bg-black/60 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onCancel}
      aria-hidden="true"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="discard-title"
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl p-6 max-w-sm w-full mx-4 animate-in zoom-in-95 duration-150 transition-colors"
        onClick={e => e.stopPropagation()}
      >
        <p id="discard-title" className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-1">
          Abandonner les modifications ?
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 leading-relaxed">
          Votre rétroviseur non sauvegardé sera perdu si vous changez d'onglet maintenant.
        </p>
        <div className="flex gap-3">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="flex-1 px-4 py-2.5 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Continuer la saisie
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-700 dark:hover:bg-white transition-colors cursor-pointer"
          >
            Abandonner
          </button>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────

const ReflectionCard = () => {
  const [activeTab,     setActiveTab]     = useState('journal');
  const today = new Date().toLocaleDateString('en-CA');

  const [journalEntries, setJournalEntries] = useCloudSyncedValue(STORAGE_KEYS.JOURNAL, {},                                         journalSync);
  const [savedReview,    setSavedReview]    = useCloudSyncedValue(STORAGE_KEYS.REVIEW,  { wins: '', blocks: '', focus: '' },       weeklyReviewSync);
  const [reviewDraft,    setReviewDraft]    = useState(null);
  const [journalText,    setJournalText]    = useState('');
  const [isSaved,        setIsSaved]        = useState(false);
  const [isSavedReview,  setIsSavedReview]  = useState(false);

  // FIX — state pour la modale d'abandon (remplace window.confirm)
  // discardTarget = id du tab vers lequel l'utilisateur veut naviguer
  const [discardTarget, setDiscardTarget] = useState(null);

  // FIX — useRef pour les timers → cleanup propre à l'unmount
  const savedTimer       = useRef(null);
  const savedReviewTimer = useRef(null);
  const autosaveTimer    = useRef(null);

  // Cleanup global à l'unmount
  useEffect(() => () => {
    clearTimeout(savedTimer.current);
    clearTimeout(savedReviewTimer.current);
    clearTimeout(autosaveTimer.current);
  }, []);

  useEffect(() => {
    setJournalText(journalEntries[today] || '');
  }, [today]); // eslint-disable-line react-hooks/exhaustive-deps

  // Autosave journal 2s après la dernière frappe
  useEffect(() => {
    clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(() => {
      setJournalEntries(prev => {
        if ((prev[today] || '') === journalText) return prev;
        return { ...prev, [today]: journalText };
      });
    }, 2000);
    return () => clearTimeout(autosaveTimer.current);
  }, [journalText, today, setJournalEntries]);

  const review    = reviewDraft ?? savedReview;
  const setReview = setReviewDraft;
  const hasDraft  = reviewDraft !== null;

  const saveReview = () => {
    setSavedReview(review);
    setReviewDraft(null);
    setIsSavedReview(true);
    // FIX — clearTimeout avant set + timer référencé
    clearTimeout(savedReviewTimer.current);
    savedReviewTimer.current = setTimeout(() => setIsSavedReview(false), 2000);
  };

  const saveJournal = () => {
    clearTimeout(autosaveTimer.current);
    setJournalEntries(prev => ({ ...prev, [today]: journalText }));
    setIsSaved(true);
    // FIX — clearTimeout avant set + timer référencé
    clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setIsSaved(false), 2000);
  };

  // FIX — Remplace window.confirm par l'ouverture de DiscardDraftModal
  const handleTabChange = useCallback((id) => {
    if (id !== 'review' && hasDraft) {
      setDiscardTarget(id); // → ouvre la modale
      return;
    }
    setActiveTab(id);
  }, [hasDraft]);

  // Confirme l'abandon : navigue vers le tab cible
  const handleConfirmDiscard = useCallback(() => {
    setReviewDraft(null);
    setActiveTab(discardTarget);
    setDiscardTarget(null);
  }, [discardTarget]);

  return (
    <>
      {/* Modale abandon draft — en dehors du card pour éviter le clipping */}
      {discardTarget !== null && (
        <DiscardDraftModal
          onConfirm={handleConfirmDiscard}
          onCancel={() => setDiscardTarget(null)}
        />
      )}

      <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-3xl p-6 shadow-sm border border-slate-200/60 dark:border-slate-800/60 flex flex-col transition-colors duration-300">

        {/* ── Tabs ── */}
        <div className="flex items-center gap-1 mb-6 border-b border-slate-100 dark:border-slate-800 transition-colors duration-300">
          {[
            { id: 'journal', icon: BookOpen, label: 'Journal du jour'    },
            { id: 'review',  icon: Compass,  label: 'Rétroviseur Hebdo' },
          ].map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => handleTabChange(id)}
              className={`cursor-pointer flex items-center gap-2 px-1 pb-3 mr-3 text-sm font-bold border-b-2 -mb-px transition-all duration-200 ${
                activeTab === id
                  ? 'text-indigo-600 dark:text-indigo-400 border-indigo-500 dark:border-indigo-400'
                  : 'text-slate-400 dark:text-slate-500 border-transparent hover:text-slate-600 dark:hover:text-slate-300'
              }`}
            >
              <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
              {label}
              {/* Indicateur : draft non sauvegardé */}
              {id === 'review' && hasDraft && (
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 dark:bg-amber-500 shrink-0" aria-label="modifications non sauvegardées" />
              )}
            </button>
          ))}
        </div>

        {/* ── VUE 1 : Journal ── */}
        {activeTab === 'journal' && (
          <div className="flex flex-col animate-in fade-in zoom-in-95 duration-300">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[11px] text-slate-500 dark:text-slate-400 uppercase tracking-widest font-bold transition-colors duration-200">
                Vider la RAM mentale
              </p>
              <span className={`text-[10px] font-bold transition-colors duration-200 ${
                journalText.length > JOURNAL_MAX * 0.9 ? 'text-amber-500 dark:text-amber-400' : 'text-slate-300 dark:text-slate-600'
              }`}>
                {journalText.length}/{JOURNAL_MAX}
              </span>
            </div>
            <textarea
              value={journalText}
              onChange={e => setJournalText(e.target.value.slice(0, JOURNAL_MAX))}
              placeholder="Une idée fulgurante sur le terrain ? Une leçon apprise aujourd'hui ? Une frustration à évacuer ? Écrivez ici..."
              aria-label="Journal du jour"
              className="w-full bg-slate-50/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl p-4 text-sm text-slate-700 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 outline-none focus:border-indigo-400 dark:focus:border-indigo-500 transition-colors duration-200 resize-none min-h-[150px]"
            />
            <div className="mt-4 flex items-center justify-between">
              <span className="text-[10px] text-slate-400 dark:text-slate-600 italic">
                {isSaved ? '' : 'Sauvegarde auto dans 2 s'}
              </span>
              <button
                type="button"
                onClick={saveJournal}
                className={`cursor-pointer flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 ${
                  isSaved
                    ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50'
                    : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white shadow-sm'
                }`}
              >
                {isSaved ? <Check size={14} strokeWidth={2} /> : <Save size={14} strokeWidth={2} />}
                {isSaved ? 'Sauvegardé' : 'Verrouiller la note'}
              </button>
            </div>
          </div>
        )}

        {/* ── VUE 2 : Rétroviseur hebdo ── */}
        {activeTab === 'review' && (
          <div className="flex flex-col space-y-4 animate-in fade-in zoom-in-95 duration-300">

            <div>
              <label htmlFor="review-wins" className="block text-[10px] font-bold text-emerald-500 dark:text-emerald-400 uppercase mb-1.5 ml-1 transition-colors duration-200">
                1. Qu'est-ce qui a bien fonctionné ? (Victoires)
              </label>
              <textarea
                id="review-wins"
                value={review.wins}
                maxLength={REVIEW_MAX}
                onChange={e => setReview({ ...review, wins: e.target.value })}
                placeholder="Ex: J'ai tenu mon système de prospection 4 jours sur 5."
                className="w-full bg-emerald-50/30 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-800/40 rounded-xl p-3 text-xs text-slate-700 dark:text-slate-300 placeholder-slate-400 dark:placeholder-slate-600 outline-none focus:border-emerald-400 dark:focus:border-emerald-500 transition-colors duration-200 resize-none h-16"
              />
            </div>

            <div>
              <label htmlFor="review-blocks" className="block text-[10px] font-bold text-rose-500 dark:text-rose-400 uppercase mb-1.5 ml-1 transition-colors duration-200">
                2. Quel a été le blocage principal ? (Frictions)
              </label>
              <textarea
                id="review-blocks"
                value={review.blocks}
                maxLength={REVIEW_MAX}
                onChange={e => setReview({ ...review, blocks: e.target.value })}
                placeholder="Ex: J'ai perdu trop de temps sur l'administratif le matin."
                className="w-full bg-rose-50/30 dark:bg-rose-900/10 border border-rose-100 dark:border-rose-800/40 rounded-xl p-3 text-xs text-slate-700 dark:text-slate-300 placeholder-slate-400 dark:placeholder-slate-600 outline-none focus:border-rose-400 dark:focus:border-rose-500 transition-colors duration-200 resize-none h-16"
              />
            </div>

            <div>
              <label htmlFor="review-focus" className="block text-[10px] font-bold text-indigo-500 dark:text-indigo-400 uppercase mb-1.5 ml-1 transition-colors duration-200">
                3. Focus Unique de la semaine prochaine
              </label>
              <input
                id="review-focus"
                type="text"
                maxLength={150}
                value={review.focus}
                onChange={e => setReview({ ...review, focus: e.target.value })}
                placeholder="Ex: Déléguer la paperasse et doubler les appels."
                className="w-full bg-indigo-50/30 dark:bg-indigo-900/10 border border-indigo-200 dark:border-indigo-800/40 rounded-xl p-3 text-sm font-bold text-indigo-900 dark:text-indigo-100 placeholder-indigo-300 dark:placeholder-indigo-700 outline-none focus:border-indigo-500 dark:focus:border-indigo-400 transition-colors duration-200"
              />
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={saveReview}
                className={`cursor-pointer flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 ${
                  isSavedReview
                    ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50'
                    : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white shadow-sm'
                }`}
              >
                {isSavedReview ? <Check size={14} strokeWidth={2} /> : <Save size={14} strokeWidth={2} />}
                {isSavedReview ? 'Sauvegardé' : 'Sauvegarder la revue'}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default ReflectionCard;