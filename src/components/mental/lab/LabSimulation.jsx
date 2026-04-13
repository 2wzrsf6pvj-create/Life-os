import React, { useState, useEffect, useRef } from 'react';
import { X, Check, RotateCcw, History, RotateCw, Save } from 'lucide-react';
import { THEMES } from './labData';

const LabSimulation = ({
  activeFramework,
  frameworkInputs,
  handleFrameworkInput,
  requestClose,
  saveAndClose,
  hasUnsavedInput,
  confirmClose,
  setConfirmClose,
  discardAndClose,
  previousSession = null,
}) => {
  const theme = THEMES[activeFramework.themeKey];
  const isComparison = !!previousSession;
  const DRAFT_KEY = `lab_draft_${activeFramework.id}`;

  // ── Autosave brouillon ─────────────────────────────────────────────────────
  const autosaveTimer = useRef(null);
  const [showRestorePrompt, setShowRestorePrompt] = useState(null); // null | { inputs, timestamp }
  const [savedAt,           setSavedAt]           = useState(null);

  // Au montage : chercher un brouillon existant (hors mode comparaison)
  useEffect(() => {
    if (isComparison) return;
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw);
      const hasContent = Object.values(draft.inputs || {}).some(v => v?.trim?.().length > 0);
      if (hasContent) setShowRestorePrompt(draft);
    } catch {}
    return () => clearTimeout(autosaveTimer.current);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Debounce autosave 1s après la dernière frappe
  useEffect(() => {
    if (isComparison) return;
    clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(() => {
      const hasContent = Object.values(frameworkInputs).some(v => v?.trim?.().length > 0);
      if (hasContent) {
        try {
          localStorage.setItem(DRAFT_KEY, JSON.stringify({ inputs: frameworkInputs, timestamp: Date.now() }));
          setSavedAt(new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }));
        } catch {}
      }
    }, 1000);
  }, [frameworkInputs, isComparison, DRAFT_KEY]);

  const restoreDraft = () => {
    if (!showRestorePrompt) return;
    Object.entries(showRestorePrompt.inputs).forEach(([idx, val]) => {
      handleFrameworkInput(Number(idx), val);
    });
    setShowRestorePrompt(null);
  };

  const discardDraft = () => {
    try { localStorage.removeItem(DRAFT_KEY); } catch {}
    setShowRestorePrompt(null);
  };

  const formatDraftTime = (ts) => {
    if (!ts) return '';
    const diff = Date.now() - ts;
    if (diff < 60000) return 'il y a moins d\'une minute';
    if (diff < 3600000) return `il y a ${Math.floor(diff / 60000)} min`;
    const d = new Date(ts);
    const now = new Date();
    if (d.toDateString() === now.toDateString())
      return `aujourd'hui à ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  };

  // ── Comparaison ────────────────────────────────────────────────────────────
  const getPreviousAnswer = (idx, label) => {
    if (!previousSession?.steps) return null;
    const byIndex = previousSession.steps.find(s => s.stepIndex === idx);
    if (byIndex) return byIndex.answer;
    return previousSession.steps.find(s => s.label === label)?.answer || null;
  };

  return (
    <section className="animate-in zoom-in-95 duration-300">
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl shadow-slate-200 dark:shadow-none border border-slate-100 dark:border-slate-800 overflow-hidden transition-colors">

        {/* HEADER */}
        <div className={`${theme.bg} p-6 md:p-8 border-b ${theme.border} flex justify-between items-start transition-colors`}>
          <div className="flex gap-4">
            <div className={`p-3 bg-white dark:bg-slate-800 rounded-2xl shadow-sm ${theme.text} border border-slate-100 dark:border-slate-700 transition-colors`}>
              <activeFramework.Icon size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <h3 className={`text-2xl font-black ${theme.textDark} transition-colors`}>{activeFramework.title}</h3>
                {isComparison ? (
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold px-2 py-0.5 bg-white dark:bg-slate-800 rounded-md ${theme.text} border ${theme.border} flex items-center gap-1 transition-colors`}>
                      <RotateCcw size={9} strokeWidth={3} /> RE-SIMULATION
                    </span>
                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 flex items-center gap-1 transition-colors">
                      <History size={9} /> {previousSession.date}
                    </span>
                  </div>
                ) : (
                  <span className={`text-[10px] font-bold px-2 py-0.5 bg-white dark:bg-slate-800 rounded-md ${theme.text} border ${theme.border} transition-colors`}>
                    SIMULATION EN COURS
                  </span>
                )}
              </div>
              <p className={`text-sm ${theme.textDark} font-medium opacity-80 transition-colors`}>{activeFramework.desc}</p>
            </div>
          </div>
          <button type="button" onClick={requestClose}
            className="cursor-pointer p-2 bg-white/50 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700 rounded-full text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 transition-colors">
            <X size={24} />
          </button>
        </div>

        {/* Bannière restauration brouillon */}
        {showRestorePrompt && (
          <div className={`${theme.bgSoft} border-b ${theme.border} px-6 py-3 flex items-center justify-between gap-4 animate-in slide-in-from-top-2 duration-200 transition-colors`}>
            <div className="flex items-center gap-2 min-w-0">
              <RotateCw size={14} className={`${theme.text} shrink-0`} />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300 transition-colors truncate">
                Brouillon trouvé — {formatDraftTime(showRestorePrompt.timestamp)}
              </p>
            </div>
            <div className="flex gap-2 shrink-0">
              <button type="button" onClick={discardDraft}
                className="cursor-pointer px-3 py-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
                Ignorer
              </button>
              <button type="button" onClick={restoreDraft}
                className={`cursor-pointer px-3 py-1.5 text-xs font-black text-white ${theme.button} rounded-lg active:scale-95 transition-all`}>
                Reprendre
              </button>
            </div>
          </div>
        )}

        {/* ÉTAPES */}
        <div className="p-6 md:p-8 space-y-8">
          {activeFramework.steps.map((step, idx) => {
            const prevAnswer = getPreviousAnswer(idx, step.label);
            const charCount  = (frameworkInputs[idx] || '').length;

            return (
              <div key={idx} className="relative pl-8 md:pl-12 border-l-2 border-slate-100 dark:border-slate-800 last:border-0 pb-2 transition-colors">
                <div className={`absolute -left-[9px] top-0 w-4 h-4 rounded-full border-2 border-white dark:border-slate-900 shadow-sm ${theme.bgDot} transition-colors`} />
                <div className="mb-3">
                  <span className={`text-xs font-bold ${theme.text} uppercase tracking-widest transition-colors`}>Étape {idx + 1}</span>
                  <h4 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5 transition-colors">{step.label}</h4>
                  <p className="text-sm text-slate-500 dark:text-slate-400 font-medium mt-1 transition-colors">{step.question}</p>
                </div>

                {isComparison && (
                  <div className="mb-3">
                    {prevAnswer ? (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden transition-colors">
                        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-700/50 transition-colors">
                          <History size={10} className="text-slate-400 dark:text-slate-500 shrink-0" />
                          <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">{previousSession.date}</span>
                        </div>
                        <div className="px-3 py-2.5 bg-white dark:bg-slate-900/50 transition-colors">
                          <p className="text-sm text-slate-400 dark:text-slate-500 italic leading-relaxed">{prevAnswer}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="px-3 py-2 border border-dashed border-slate-100 dark:border-slate-800 rounded-xl transition-colors">
                        <span className="text-[10px] text-slate-300 dark:text-slate-600 italic">Pas de réponse précédente pour cette étape</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2 my-2">
                      <div className="flex-1 h-px bg-slate-100 dark:bg-slate-800 transition-colors" />
                      <span className="text-[9px] font-black text-slate-300 dark:text-slate-600 uppercase tracking-widest whitespace-nowrap">Aujourd'hui</span>
                      <div className="flex-1 h-px bg-slate-100 dark:bg-slate-800 transition-colors" />
                    </div>
                  </div>
                )}

                <div className="relative">
                  <textarea
                    className={`w-full p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:bg-white dark:focus:bg-slate-800 ${theme.borderFocus} outline-none transition-all resize-none h-24 text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500`}
                    placeholder={isComparison && prevAnswer ? "Qu'est-ce qui a changé depuis ?" : step.placeholder}
                    value={frameworkInputs[idx] || ''}
                    onChange={e => handleFrameworkInput(idx, e.target.value)}
                  />
                  {/* Compteur de caractères — visible au-delà de 200 */}
                  {charCount > 200 && (
                    <span className={`absolute bottom-2 right-3 text-[9px] font-mono pointer-events-none transition-colors ${charCount > 500 ? 'text-amber-400 dark:text-amber-500' : 'text-slate-300 dark:text-slate-600'}`}>
                      {charCount}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* FOOTER */}
        <div className="bg-slate-50 dark:bg-slate-800/50 p-6 flex flex-col md:flex-row justify-between items-center gap-4 border-t border-slate-100 dark:border-slate-800 transition-colors">
          <p className="text-xs text-slate-400 dark:text-slate-500 font-medium italic transition-colors flex items-center gap-1.5">
            {hasUnsavedInput ? (
              savedAt && !isComparison
                ? <><Save size={11} /> Brouillon sauvegardé à {savedAt}</>
                : isComparison ? 'Comparaison non sauvegardée.' : 'Brouillon en cours...'
            ) : 'Commencez à écrire...'}
          </p>
          <div className="flex gap-3 w-full md:w-auto">
            <button type="button" onClick={requestClose}
              className="cursor-pointer flex-1 md:flex-none px-5 py-2.5 text-slate-500 dark:text-slate-400 font-bold text-sm hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors">
              Annuler
            </button>
            <button type="button" onClick={saveAndClose} disabled={!hasUnsavedInput}
              className={`cursor-pointer flex-1 md:flex-none px-6 py-2.5 ${theme.button} text-white font-bold text-sm rounded-xl ${theme.shadow} shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed`}>
              <Check size={16} />
              {isComparison ? 'Archiver la comparaison' : 'Conclure et archiver'}
            </button>
          </div>
        </div>
      </div>

      {/* MODALE DE CONFIRMATION */}
      {confirmClose && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 p-8 max-w-sm w-full mx-4 animate-in zoom-in-95 duration-200 transition-colors">
            <h4 className="font-black text-slate-900 dark:text-white text-lg mb-2 transition-colors">Quitter sans sauvegarder ?</h4>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-1 transition-colors">Ta réflexion en cours sera perdue définitivement.</p>
            {!isComparison && (
              <p className="text-xs text-slate-400 dark:text-slate-500 mb-5 italic transition-colors">Le brouillon localStorage sera également supprimé.</p>
            )}
            {isComparison && <div className="mb-5" />}
            <div className="flex gap-3">
              <button type="button" onClick={() => setConfirmClose(false)}
                className="cursor-pointer flex-1 py-3 rounded-xl font-bold text-sm border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                Continuer
              </button>
              <button type="button" onClick={discardAndClose}
                className="cursor-pointer flex-1 py-3 rounded-xl font-bold text-sm bg-rose-600 text-white hover:bg-rose-700 transition-colors">
                Quitter
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default LabSimulation;