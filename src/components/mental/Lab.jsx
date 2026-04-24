import React, { useState, useCallback, useRef, useEffect } from 'react';
import { FlaskConical, ShieldAlert, BrainCircuit, BookOpen, Check, ChevronRight, Sparkles } from 'lucide-react';

import LabBeliefs    from './lab/LabBeliefs';
import LabModels     from './lab/LabModels';
import LabSessions   from './lab/LabSessions';
import LabSimulation from './lab/LabSimulation';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { FRAMEWORKS } from './lab/labData';

const Lab = ({ beliefs = [], setBeliefs }) => {
  const [activeTab,       setActiveTab]       = useState('models');
  const [activeFramework, setActiveFramework] = useState(null);
  const [frameworkInputs, setFrameworkInputs] = useState({});
  const [confirmClose,    setConfirmClose]    = useState(false);
  const [savedSessions,   setSavedSessions]   = useLocalStorage('lab_sessions', []);
  const [justSaved,       setJustSaved]       = useState(false);
  const [previousSession, setPreviousSession] = useState(null);

  // FIX — timer justSaved référencé pour cleanup propre au démontage
  const justSavedTimer = useRef(null);
  useEffect(() => () => clearTimeout(justSavedTimer.current), []);

  // Pont Réflexion → Croyances : après une simulation, proposer de créer une croyance
  const [beliefPrompt,  setBeliefPrompt]  = useState(false);
  // Déclenche l'ouverture automatique du form d'ajout dans LabBeliefs
  const [autoOpenBelief, setAutoOpenBelief] = useState(false);
  // Traçabilité : dernière réflexion sauvée, propagée à LabBeliefs pour source
  const [lastSavedSession, setLastSavedSession] = useState(null);

  const handleFrameworkInput = (stepIndex, value) => {
    setFrameworkInputs(prev => ({ ...prev, [stepIndex]: value }));
  };

  const hasUnsavedInput = Object.values(frameworkInputs).some(v => v.trim().length > 0);

  const saveAndClose = useCallback(() => {
    if (hasUnsavedInput && activeFramework) {
      const session = {
        id:             Date.now(),
        frameworkId:    activeFramework.id,
        frameworkTitle: activeFramework.title,
        date: new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }),
        steps: activeFramework.steps.map((step, i) => ({
          stepIndex: i,
          label:     step.label,
          question:  step.question,
          answer:    frameworkInputs[i] || '',
        })).filter(s => s.answer.trim()),
      };

      // FIX — update fonctionnel : évite la closure stale sur savedSessions
      setSavedSessions(prev => [session, ...prev]);

      // Mémorise la session pour le pont → croyances (traçabilité)
      setLastSavedSession({ id: session.id, frameworkTitle: session.frameworkTitle, date: session.date });

      setJustSaved(true);
      // FIX — timer référencé + clearTimeout avant set
      clearTimeout(justSavedTimer.current);
      justSavedTimer.current = setTimeout(() => {
        setJustSaved(false);
        setBeliefPrompt(false);
      }, 4000);

      // Pont réflexion → croyances : UNIQUEMENT pour les frameworks marqués
      // `producesBelief: true` dans labData.js (ex: Fear Setting, Restructuration ABC).
      // Les frameworks analytiques (Pareto, First Principles, 5 Whys…) archivent
      // silencieusement sans polluer l'utilisateur avec un prompt de croyance.
      if (activeFramework.producesBelief) {
        setBeliefPrompt(true);
      }

      setActiveTab('sessions');
    }
    // Nettoyer le brouillon localStorage pour ce framework
    if (activeFramework) {
      try { localStorage.removeItem(`lab_draft_${activeFramework.id}`); } catch {}
    }
    setActiveFramework(null);
    setFrameworkInputs({});
    setConfirmClose(false);
    setPreviousSession(null);
  }, [hasUnsavedInput, activeFramework, frameworkInputs, setSavedSessions]);

  const requestClose = () => {
    if (hasUnsavedInput) setConfirmClose(true);
    else {
      // Nettoyer le brouillon si abandon sans contenu
      if (activeFramework) {
        try { localStorage.removeItem(`lab_draft_${activeFramework.id}`); } catch {}
      }
      setActiveFramework(null);
      setFrameworkInputs({});
      setPreviousSession(null);
    }
  };

  const discardAndClose = () => {
    if (activeFramework) {
      try { localStorage.removeItem(`lab_draft_${activeFramework.id}`); } catch {}
    }
    setActiveFramework(null);
    setFrameworkInputs({});
    setConfirmClose(false);
    setPreviousSession(null);
  };

  const resimuler = useCallback((session) => {
    const fw = FRAMEWORKS.find(f => f.id === session.frameworkId);
    if (!fw) return;
    setPreviousSession(session);
    setActiveFramework(fw);
    setFrameworkInputs({});
    setConfirmClose(false);
  }, []);

  // Callback déclenché par LabSimulation : ouvre LabBeliefs avec form auto-ouvert
  const handleTriggerBelief = useCallback(() => {
    setBeliefPrompt(false);
    setAutoOpenBelief(true);
    setActiveTab('beliefs');
    // Reset après navigation pour ne pas rouvrir à chaque retour
    setTimeout(() => setAutoOpenBelief(false), 500);
  }, []);

  // Extraction de croyance depuis N'IMPORTE QUELLE réflexion archivée
  // (pas seulement dans la fenêtre de 4s post-archivage).
  const handleExtractBelief = useCallback((session) => {
    setLastSavedSession({ id: session.id, frameworkTitle: session.frameworkTitle, date: session.date });
    setAutoOpenBelief(true);
    setActiveTab('beliefs');
    setTimeout(() => setAutoOpenBelief(false), 500);
  }, []);

  // Navigation Croyance → Réflexion source : scroll + highlight
  const handleOpenSourceSession = useCallback((sessionId) => {
    setActiveTab('sessions');
    // Retry car la card peut ne pas être montée au premier tick
    let attempts = 0;
    const scroll = () => {
      const el = document.getElementById(`session-${sessionId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        el.classList.add('ring-2', 'ring-indigo-400', 'ring-offset-2');
        setTimeout(() => el.classList.remove('ring-2', 'ring-indigo-400', 'ring-offset-2'), 2000);
        return;
      }
      if (attempts++ < 20) setTimeout(scroll, 50);
    };
    scroll();
  }, []);

  const TABS = [
    { id: 'models',   icon: BrainCircuit, label: 'Modèles Mentaux', count: null,                activeColor: 'text-violet-600 dark:text-violet-400' },
    { id: 'sessions', icon: BookOpen,     label: 'Réflexions',      count: savedSessions.length, activeColor: 'text-indigo-600 dark:text-indigo-400' },
    { id: 'beliefs',  icon: ShieldAlert,  label: 'Croyances',       count: beliefs.length,       activeColor: 'text-purple-600 dark:text-purple-400' },
  ];

  return (
    <div className="max-w-5xl mx-auto pb-20 animate-in fade-in duration-500 min-h-screen">

      {/* Toast de confirmation sauvegarde */}
      {justSaved && (
        <div className="fixed bottom-8 right-8 z-50 flex flex-col items-end gap-2 animate-in slide-in-from-bottom-4 duration-300">
          <div className="flex items-center gap-3 bg-slate-900 dark:bg-emerald-600 text-white px-5 py-3 rounded-2xl shadow-2xl shadow-slate-900/30 dark:shadow-emerald-900/20">
            <Check size={16} className="text-emerald-400 dark:text-white shrink-0" />
            <span className="text-sm font-bold">{previousSession ? 'Re-simulation archivée' : 'Réflexion sauvegardée'}</span>
          </div>
          {/* Pont Session → Croyances */}
          {beliefPrompt && (
            <button
              type="button"
              onClick={handleTriggerBelief}
              className="cursor-pointer flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-black uppercase tracking-widest px-4 py-2.5 rounded-xl shadow-lg active:scale-95 transition-all animate-in fade-in slide-in-from-bottom-2 duration-300"
            >
              <Sparkles size={13} /> Une croyance a émergé ?
            </button>
          )}
        </div>
      )}

      <div className="mb-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <h2 className="text-3xl font-black text-slate-900 dark:text-white flex items-center gap-3 tracking-tight transition-colors">
              <FlaskConical size={32} strokeWidth={2} className="text-purple-600 dark:text-purple-400" /> Le Laboratoire
            </h2>
            <p className="text-slate-500 dark:text-slate-400 font-medium mt-2 transition-colors">
              Zone d'expérimentation mentale et de restructuration cognitive.
            </p>
          </div>

          {!activeFramework && (
            <div className="bg-slate-100/80 dark:bg-slate-800/80 p-1.5 rounded-2xl flex items-center w-full md:w-auto border border-slate-200/50 dark:border-slate-700/50 transition-colors">
              {TABS.map(({ id, icon: Icon, label, count, activeColor }, index) => (
                <React.Fragment key={id}>
                  <button type="button" onClick={() => setActiveTab(id)}
                    className={`cursor-pointer flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 ${
                      activeTab === id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm ring-1 ring-black/5 dark:ring-white/10'
                        : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
                    }`}
                  >
                    <Icon size={16} strokeWidth={2.5} className={activeTab === id ? activeColor : 'opacity-50'} />
                    <span className="hidden sm:inline">{label}</span>
                    {count !== null && count > 0 && (
                      <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full transition-colors ${
                        activeTab === id
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                      }`}>{count}</span>
                    )}
                  </button>
                  {index < TABS.length - 1 && (
                    <ChevronRight size={14} strokeWidth={2} className="text-slate-300 dark:text-slate-600 shrink-0 mx-0.5" aria-hidden="true" />
                  )}
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="w-full">
        {!activeFramework && activeTab === 'models' && (
          <LabModels
            setActiveFramework={setActiveFramework}
            setFrameworkInputs={setFrameworkInputs}
            savedSessions={savedSessions}
          />
        )}
        {!activeFramework && activeTab === 'sessions' && (
          <LabSessions
            savedSessions={savedSessions}
            setSavedSessions={setSavedSessions}
            onGoToModels={() => setActiveTab('models')}
            onResimuler={resimuler}
            onExtractBelief={handleExtractBelief}
          />
        )}
        {!activeFramework && activeTab === 'beliefs' && (
          <LabBeliefs
            beliefs={beliefs}
            setBeliefs={setBeliefs}
            autoOpenAdd={autoOpenBelief}
            prefillSource={autoOpenBelief ? lastSavedSession : null}
            onOpenSource={handleOpenSourceSession}
          />
        )}
        {activeFramework && (
          <LabSimulation
            activeFramework={activeFramework}
            frameworkInputs={frameworkInputs}
            handleFrameworkInput={handleFrameworkInput}
            requestClose={requestClose}
            saveAndClose={saveAndClose}
            hasUnsavedInput={hasUnsavedInput}
            confirmClose={confirmClose}
            setConfirmClose={setConfirmClose}
            discardAndClose={discardAndClose}
            previousSession={previousSession}
          />
        )}
      </div>
    </div>
  );
};

export default Lab;