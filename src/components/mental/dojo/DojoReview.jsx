import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Keyboard, Check, Undo2, Plus } from 'lucide-react';
import {
  sm2, isCloseEnough, incDailyCount, getDailyCount, setDailyCountRaw,
  recordReview, getReviewHistory, getDailyLimit, parseMarkdown, fireConfetti,
} from './dojoUtils';

const DojoReview = ({
  flashcards = [], setFlashcards, cardsToReview = [],
  reviewedCount = 0, setReviewedCount, totalToReview = 0,
  sessionStats = { hard: 0, good: 0, easy: 0, times: [] }, setSessionStats,
  dailyCount = 0, setDailyCount, setReviewHistory, successRate = 0, avgTime = 0,
}) => {
  const [flippedCard,  setFlippedCard]  = useState(false);
  const [typedMode,    setTypedMode]    = useState(false);
  const [typedAnswer,  setTypedAnswer]  = useState('');
  const [answerResult, setAnswerResult] = useState(null);
  const [lastAction,   setLastAction]   = useState(null);

  const cardStartTime = useRef(Date.now());
  const touchStartX   = useRef(0);
  const touchStartY   = useRef(0);

  const handleFlip = useCallback(() => {
    if (flippedCard) return;
    if (typedMode) setAnswerResult(isCloseEnough(typedAnswer, cardsToReview[0]?.back || ''));
    setFlippedCard(true);
  }, [flippedCard, typedMode, typedAnswer, cardsToReview]);

  const handleCardReview = useCallback((cardId, quality) => {
    const card = flashcards.find(c => c.id === cardId);
    if (!card) return;
    setLastAction({
      cardId:          card.id,
      oldCard:         { ...card },
      oldSessionStats: { ...sessionStats },
      oldDailyCount:   dailyCount,
      wasNew:          (card.repetitions || 0) === 0,
    });
    const updates = sm2(card, quality);
    setFlashcards(prev => prev.map(c => c.id === cardId ? { ...c, ...updates } : c));
    const elapsed = (Date.now() - cardStartTime.current) / 1000;
    const key = quality === 1 ? 'hard' : quality === 3 ? 'good' : 'easy';
    setSessionStats(s => ({ ...s, [key]: s[key] + 1, times: [...s.times, elapsed] }));
    if ((card.repetitions || 0) === 0) {
      incDailyCount();
      setDailyCount(getDailyCount());
    }
    recordReview();
    setReviewHistory(getReviewHistory());
    setReviewedCount(n => n + 1);
    if (cardsToReview.length === 1) fireConfetti();
    setFlippedCard(false);
    setTypedAnswer('');
    setAnswerResult(null);
    cardStartTime.current = Date.now();
  }, [flashcards, sessionStats, dailyCount, cardsToReview, setFlashcards, setSessionStats, setDailyCount, setReviewHistory, setReviewedCount]);

  const handleUndo = useCallback(() => {
    if (!lastAction) return;
    setFlashcards(prev => prev.map(c => c.id === lastAction.cardId ? lastAction.oldCard : c));
    setSessionStats(lastAction.oldSessionStats);
    setReviewedCount(r => Math.max(0, r - 1));
    if (lastAction.wasNew) {
      setDailyCountRaw(lastAction.oldDailyCount);
      setDailyCount(lastAction.oldDailyCount);
    }
    setLastAction(null);
    setFlippedCard(true);
  }, [lastAction, setFlashcards, setSessionStats, setReviewedCount, setDailyCount]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (cardsToReview.length === 0 || document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') return;
      if (!flippedCard && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        handleFlip();
      } else if (flippedCard) {
        if (e.key === '1') handleCardReview(cardsToReview[0].id, 1);
        if (e.key === '2') handleCardReview(cardsToReview[0].id, 3);
        if (e.key === '3') handleCardReview(cardsToReview[0].id, 5);
      }
      if (e.ctrlKey && e.key === 'z') handleUndo();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [flippedCard, cardsToReview, handleFlip, handleCardReview, handleUndo]);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e) => {
    if (!flippedCard) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > 70)       handleCardReview(cardsToReview[0].id, 5);
      else if (dx < -70) handleCardReview(cardsToReview[0].id, 1);
    } else {
      if (dy < -70) handleCardReview(cardsToReview[0].id, 3);
    }
  };

  const dailyLimit = getDailyLimit();

  return (
    <div className="flex-1 flex flex-col items-center justify-center min-h-[400px] animate-in fade-in duration-300">
      {cardsToReview.length > 0 ? (
        <div className="w-full max-w-lg">

          {/* Header */}
          <div className="mb-5 flex items-center gap-3">
            {/* FIX — cursor-pointer sur l'état actif du bouton Undo */}
            <button type="button" onClick={handleUndo} disabled={!lastAction} title="Annuler (Ctrl+Z)"
              className={`p-2 rounded-xl border text-xs font-bold transition-all ${
                lastAction
                  ? 'cursor-pointer bg-white dark:bg-slate-800 text-slate-700 dark:text-white border-slate-300 dark:border-slate-700 hover:shadow-sm'
                  : 'cursor-not-allowed bg-slate-50 dark:bg-slate-900 text-slate-300 dark:text-slate-700 border-slate-100 dark:border-slate-800'
              }`}>
              <Undo2 size={16} />
            </button>

            <div className="flex-1">
              <div className="flex justify-between text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1.5 transition-colors">
                <span>{reviewedCount} / {totalToReview} révisions</span>
                {reviewedCount > 0 && <span className="text-purple-500 dark:text-purple-400">{successRate}% réussi</span>}
              </div>
              <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden transition-colors">
                <div className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 dark:from-purple-400 dark:to-indigo-400 rounded-full transition-all duration-500"
                  style={{ width: `${totalToReview > 0 ? (reviewedCount / totalToReview) * 100 : 0}%` }} />
              </div>
            </div>

            {/* FIX — cursor-pointer */}
            <button type="button"
              onClick={() => { setTypedMode(t => !t); setFlippedCard(false); setAnswerResult(null); setTypedAnswer(''); }}
              title={typedMode ? 'Mode retournement' : 'Mode saisie'}
              className={`cursor-pointer p-2 rounded-xl border text-xs font-bold transition-all ${
                typedMode
                  ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800/50'
                  : 'bg-white dark:bg-slate-900 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}>
              <Keyboard size={16} />
            </button>
          </div>

          {/* Carte */}
          <div onClick={typedMode ? undefined : handleFlip}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className={`min-h-[300px] rounded-3xl relative shadow-lg border bg-white dark:bg-slate-900 flex flex-col items-center justify-center p-8 text-center group transition-all duration-300 ${
              !typedMode && !flippedCard ? 'cursor-pointer hover:shadow-xl dark:hover:shadow-none' : ''
            } ${flippedCard ? 'border-purple-200 dark:border-purple-800/50' : 'border-slate-200 dark:border-slate-800'}`}>

            <div className="absolute left-0 top-8 bottom-8 w-1 rounded-r-full transition-all duration-300"
              style={{ background: flippedCard ? '#a855f7' : '#475569' }} />

            <div className="absolute top-5 left-0 right-0 flex justify-center gap-1 flex-wrap px-8">
              {(cardsToReview[0].tags || [cardsToReview[0].category || 'General']).map(tag => (
                <span key={tag} className="text-[9px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 rounded-full border border-slate-100 dark:border-slate-700 transition-colors">{tag}</span>
              ))}
            </div>

            <div className="absolute top-5 right-5 flex gap-0.5">
              {Array.from({ length: 7 }).map((_, i) => (
                <div key={i} className={`w-1.5 h-1.5 rounded-full transition-colors ${i < (cardsToReview[0].level || 1) ? 'bg-purple-400 dark:bg-purple-500' : 'bg-slate-200 dark:bg-slate-700'}`} />
              ))}
            </div>

            <div className={`text-xl md:text-2xl font-medium leading-relaxed mt-6 mb-4 transition-all duration-200 ${flippedCard ? 'text-slate-500 dark:text-slate-400 text-base' : 'text-slate-800 dark:text-white'}`}>
              {cardsToReview[0].front}
            </div>

            {typedMode && !flippedCard && (
              <div className="w-full max-w-sm mt-2 animate-in fade-in duration-200">
                <input autoFocus type="text" placeholder="Ta réponse..."
                  value={typedAnswer}
                  onChange={e => setTypedAnswer(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleFlip(); }}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium focus:outline-none focus:border-purple-400 dark:focus:border-purple-500 focus:ring-2 focus:ring-purple-50 dark:focus:ring-purple-900/20 text-center text-slate-800 dark:text-slate-200 transition-colors"
                />
                {/* FIX — cursor-pointer */}
                <button type="button" onClick={handleFlip}
                  className="cursor-pointer mt-2 w-full py-2 bg-purple-600 dark:bg-purple-500 text-white rounded-xl text-sm font-bold hover:bg-purple-700 dark:hover:bg-purple-600 transition-colors">
                  Vérifier
                </button>
              </div>
            )}

            {flippedCard && (
              <div className="w-full animate-in fade-in slide-in-from-bottom-2 duration-200">
                {typedMode && answerResult && (
                  <div className={`mb-3 px-4 py-2 rounded-xl text-sm font-bold text-center border transition-colors ${
                    answerResult === 'perfect' ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50' :
                    answerResult === 'close'   ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/50' :
                                                 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800/50'
                  }`}>
                    {answerResult === 'perfect' ? 'Parfait !' : answerResult === 'close' ? `Proche ! Tu as écrit: "${typedAnswer}"` : `Raté. Tu as écrit: "${typedAnswer}"`}
                  </div>
                )}
                <div className="text-lg font-medium text-slate-800 dark:text-slate-200 bg-purple-50/50 dark:bg-purple-900/20 px-6 py-5 rounded-2xl border border-purple-100/50 dark:border-purple-800/30 text-left transition-colors"
                  dangerouslySetInnerHTML={parseMarkdown(cardsToReview[0].back)} />
              </div>
            )}

            {!typedMode && !flippedCard && (
              <span className="text-xs font-bold text-slate-300 dark:text-slate-600 absolute bottom-5 hidden md:block opacity-0 group-hover:opacity-100 transition-opacity">
                Cliquer ou Espace pour retourner
              </span>
            )}
          </div>

          {(flippedCard || (typedMode && answerResult)) && (
            <div className="flex flex-col md:flex-row gap-3 mt-5 animate-in slide-in-from-bottom-4 fade-in duration-200">
              <span className="block md:hidden text-[10px] text-slate-400 dark:text-slate-500 text-center w-full pb-1 uppercase tracking-widest transition-colors">Gérer : Swipe Gauche/Haut/Droite</span>
              {[
                { q: 1, label: 'Difficile', emoji: '😓', delay: '1min',                                                                                   shortcut: '[1]', style: 'bg-red-50 dark:bg-red-900/10 hover:bg-red-100 dark:hover:bg-red-900/30 text-red-700 dark:text-red-400 border-red-100 dark:border-red-800/50'         },
                { q: 3, label: 'Bon',       emoji: '👍', delay: `${cardsToReview[0].interval||1}j`,                                                        shortcut: '[2]', style: 'bg-blue-50 dark:bg-blue-900/10 hover:bg-blue-100 dark:hover:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-blue-100 dark:border-blue-800/50'       },
                { q: 5, label: 'Facile',    emoji: '⚡', delay: `${Math.round((cardsToReview[0].interval||1)*(cardsToReview[0].easeFactor||2.5))}j`,       shortcut: '[3]', style: 'bg-emerald-50 dark:bg-emerald-900/10 hover:bg-emerald-100 dark:hover:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800/50' },
              ].map(({ q, label, emoji, delay, shortcut, style }) => (
                // FIX — cursor-pointer
                <button key={q} type="button" onClick={() => handleCardReview(cardsToReview[0].id, q)}
                  className={`cursor-pointer flex-1 py-3 md:py-4 ${style} rounded-xl font-bold text-sm transition-all border shadow-sm dark:shadow-none active:scale-95 flex flex-col items-center gap-0.5`}>
                  <span className="text-base">{emoji} {label}</span>
                  <div className="flex items-center gap-1 opacity-60 hidden md:flex">
                    <span className="text-[10px] font-mono">{shortcut}</span>
                    <span className="text-[9px]">— {q === 1 ? '1min' : delay}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="text-center bg-white dark:bg-slate-900 p-10 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm max-w-md w-full transition-colors">
          {flashcards.length === 0 ? (
            // Cas 1 : bibliothèque vide — l'utilisateur n'a pas encore de cartes
            <>
              <div className="w-20 h-20 bg-purple-50 dark:bg-purple-900/20 rounded-full flex items-center justify-center text-purple-400 dark:text-purple-500 mx-auto mb-5 transition-colors">
                <Plus size={36} strokeWidth={1.5} />
              </div>
              <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2 transition-colors">
                Aucune carte dans la bibliothèque
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 transition-colors">
                Crée ta première flashcard pour commencer à réviser.
              </p>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('dojo_goto_add'))}
                className="cursor-pointer inline-flex items-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white text-sm font-black uppercase tracking-widest rounded-xl shadow-md active:scale-95 transition-all"
              >
                <Plus size={16} strokeWidth={3} /> Créer une flashcard
              </button>
            </>
          ) : (
            // Cas 2 : toutes les cartes sont à jour pour aujourd'hui
            <>
              <div className="w-20 h-20 bg-emerald-50 dark:bg-emerald-900/20 rounded-full flex items-center justify-center text-emerald-500 dark:text-emerald-400 mx-auto mb-5 transition-colors">
                <Check size={40} />
              </div>
              <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2 transition-colors">
                {dailyCount >= dailyLimit ? 'Limite quotidienne atteinte !' : 'Tout est à jour !'}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-4 transition-colors">
                {dailyCount >= dailyLimit
                  ? `${dailyLimit} nouvelles cartes vues aujourd'hui. Reviens demain.`
                  : 'Ton cerveau te remercie. Reviens demain.'}
              </p>
              {reviewedCount > 0 && (
                <div className="grid grid-cols-3 gap-3 mt-5">
                  {[
                    { label: 'Révisions', val: reviewedCount,     color: 'text-slate-700 dark:text-slate-200'     },
                    { label: 'Réussite',  val: `${successRate}%`, color: 'text-emerald-600 dark:text-emerald-400' },
                    { label: 'Moy/carte', val: `${avgTime}s`,     color: 'text-purple-600 dark:text-purple-400'   },
                  ].map(s => (
                    <div key={s.label} className="bg-slate-50 dark:bg-slate-800 rounded-2xl p-3 border border-slate-100 dark:border-slate-700 transition-colors">
                      <div className={`text-xl font-black ${s.color} transition-colors`}>{s.val}</div>
                      <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide mt-0.5 transition-colors">{s.label}</div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default DojoReview;