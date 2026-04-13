import { ICONS } from '../utils/icons';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import MentalDashboard from '../components/mental/MentalDashboard';
import Library from '../components/mental/Library';
import Journal from '../components/mental/Journal';
import Dojo from '../components/mental/Dojo';
import Lab from '../components/mental/Lab';
import Garden from '../components/mental/garden/Garden';
import ConfirmModal from '../components/mental/ConfirmModal';

const {
  Brain, ChevronLeft, BookOpen, PenTool, Target, FlaskConical, TreePine, LayoutDashboard, ChevronDown,
} = ICONS;
const useLocalStorage = (key, initialValue) => {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) { return initialValue; }
  });
  const setValue = useCallback((value) => {
    try {
      setStoredValue(prev => {
        const valueToStore = value instanceof Function ? value(prev) : value;
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
        return valueToStore;
      });
    } catch (error) { console.error(error); }
  }, [key]);
  return [storedValue, setValue];
};

const SOUNDS = {
  rain:  'https://cdn.pixabay.com/download/audio/2021/08/04/audio_0625c1539c.mp3',
  cafe:  'https://cdn.pixabay.com/download/audio/2021/08/09/audio_d08dc9791d.mp3',
  waves: 'https://cdn.pixabay.com/download/audio/2022/02/07/audio_651a5c6d59.mp3',
};

const Mental = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeView, setActiveView] = useState(searchParams.get('tab') || 'dashboard');

  useEffect(() => {
    setSearchParams({ tab: activeView }, { replace: true });
  }, [activeView, setSearchParams]);

  const [library,        setLibrary]        = useLocalStorage('mental_library',           []);
  const [journalEntries, setJournalEntries]  = useLocalStorage('mental_journal',           []);
  const [flashcards,     setFlashcards]      = useLocalStorage('mental_flashcards',        []);
  const [beliefs,        setBeliefs]         = useLocalStorage('mental_beliefs',           [{ id: 1, limiting: "Je ne suis pas prêt.", empowering: "J'apprends en faisant." }]);
  const [gardenNotes,    setGardenNotes]     = useLocalStorage('mental_garden',            []);
  const [mood,           setMood]            = useLocalStorage('mental_mood',              '😁');
  const [inboxItems,     setInboxItems]      = useLocalStorage('mental_inbox',             []);
  const [deepWorkSeconds, setDeepWorkSeconds]= useLocalStorage('mental_deepwork_seconds',  0);
  const [trainings,       setTrainings]       = useLocalStorage('mental_trainings',           []);
  const [weeklyGoal,      setWeeklyGoal]      = useLocalStorage('mental_weekly_goal',       { chapters: 3, books: 1, flashcards: 10 });
  const [dashboardVisible, setDashboardVisible] = useLocalStorage('dashboard_visible',        { weekly: true, inbox: true, lab: true, journal: true, timer: true });

  const [brainDumpInput,   setBrainDumpInput]   = useState('');
  const [showArchiveModal, setShowArchiveModal] = useState(false);

  // ─── AUDIO ───────────────────────────────────────────────────────────────
  const [activeSound, setActiveSound] = useState(null);
  const audioPlayerRef = useRef(null);

  useEffect(() => {
    audioPlayerRef.current = new Audio();
    audioPlayerRef.current.loop = true;
    return () => {
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
        audioPlayerRef.current = null;
      }
    };
  }, []);

  const toggleSound = useCallback((soundKey) => {
    if (!audioPlayerRef.current) return;
    if (activeSound === soundKey) {
      audioPlayerRef.current.pause();
      setActiveSound(null);
    } else {
      audioPlayerRef.current.pause();
      audioPlayerRef.current.src = SOUNDS[soundKey];
      audioPlayerRef.current.play()
        .then(() => setActiveSound(soundKey))
        .catch(err => { console.warn('Lecture bloquée :', err); setActiveSound(null); });
    }
  }, [activeSound]);

  // ─── TIMER ───────────────────────────────────────────────────────────────
  const [timeLeft,       setTimeLeft]       = useState(25 * 60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const expectedEndTimeRef = useRef(null);
  // FIX — ref qui mémorise si le timer tournait au render précédent.
  // Sans elle, expectedEndTimeRef est recalculé à chaque tick (timeLeft est
  // une dépendance du useEffect), ce qui annule la correction de drift.
  // Avec elle, expectedEndTimeRef n'est recalculé qu'au démarrage/reprise.
  const wasRunningRef = useRef(false);

  // Guard navigation si timer actif
  useEffect(() => {
    const handleBeforeUnload = (e) => { if (isTimerRunning) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isTimerRunning]);

  useEffect(() => {
    let interval = null;
    if (isTimerRunning && timeLeft > 0) {
      // FIX — ne recalculer expectedEndTimeRef que lors d'un vrai démarrage/reprise,
      // pas à chaque tick. Avant ce fix, timeLeft changeait chaque seconde →
      // l'effet re-tournait → expectedEndTimeRef se réinitialisait → drift infini.
      if (!wasRunningRef.current) {
        expectedEndTimeRef.current = Date.now() + timeLeft * 1000;
      }
      wasRunningRef.current = true;

      interval = setInterval(() => {
        const now      = Date.now();
        const distance = expectedEndTimeRef.current - now;

        if (distance <= 0) {
          clearInterval(interval);
          setIsTimerRunning(false);
          setTimeLeft(0);
        } else {
          setTimeLeft(Math.ceil(distance / 1000));
        }

        setDeepWorkSeconds(prev => {
          const next = prev + 1;
          const h = Math.floor(next / 3600);
          const m = Math.floor((next % 3600) / 60);
          const formatted = h > 0 ? `${h}h${m < 10 ? '0' : ''}${m}` : `${m} min`;
          localStorage.setItem('mental_deepwork', JSON.stringify(formatted));
          return next;
        });
      }, 1000);
    } else {
      // Timer arrêté ou pausé → réinitialiser le flag pour la prochaine reprise
      wasRunningRef.current = false;
      if (timeLeft === 0) setIsTimerRunning(false);
    }
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTimerRunning, timeLeft, setDeepWorkSeconds]);

  const formatTime = (s) => `${Math.floor(s / 60)}:${s % 60 < 10 ? '0' : ''}${s % 60}`;
  const formatDeepWork = (s) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return h > 0 ? `${h}h${m < 10 ? '0' : ''}${m}` : `${m} min`;
  };

  // ─── INBOX ───────────────────────────────────────────────────────────────
  const addInboxItem = useCallback((e) => {
    e.preventDefault();
    if (!brainDumpInput.trim()) return;
    setInboxItems(prev => [{ id: Date.now(), text: brainDumpInput }, ...prev]);
    setBrainDumpInput('');
  }, [brainDumpInput, setInboxItems]);

  const deleteInboxItem = useCallback((id) => {
    setInboxItems(prev => prev.filter(i => i.id !== id));
  }, [setInboxItems]);

  const plantToGarden = (item) => {
    setGardenNotes(prev => [{ id: Date.now(), title: 'Idée rapide (Inbox)', content: item.text, status: 'seed', tags: 'inbox' }, ...prev]);
    deleteInboxItem(item.id);
    setActiveView('garden');
  };

  // ─── ARCHIVE ─────────────────────────────────────────────────────────────
  const archiveDay = () => setShowArchiveModal(true);

  const confirmArchive = useCallback(() => {
    const todayString = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    setInboxItems(prev => {
      let content = `**Bilan de la journée (Humeur : ${mood})**\n\n`;
      if (prev.length > 0) {
        content += `### 🧠 Décharge Mentale (Tâches non soldées)\n`;
        prev.forEach(item => { content += `- ${item.text}\n`; });
      } else {
        content += `*Esprit clair, aucune tâche en attente.*\n`;
      }
      setJournalEntries(j => [{ id: Date.now(), date: todayString, title: 'Bilan de Clôture', content, mood, type: 'daily_review' }, ...j]);
      return [];
    });
    setDeepWorkSeconds(0);
    localStorage.removeItem('mental_deepwork');
    setShowArchiveModal(false);
    setActiveView('journal');
  }, [mood, setInboxItems, setJournalEntries, setDeepWorkSeconds]);

  // ─── NAV ─────────────────────────────────────────────────────────────────
  const cardsToReviewCount = flashcards.filter(card => card.nextReview <= Date.now()).length;
  const [isNavOpen, setIsNavOpen] = useState(false);

  const TABS = [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Synthèse',       count: null,                  color: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-50 dark:bg-purple-900/20'  },
    { id: 'garden',    icon: TreePine,         label: 'Le Jardin',      count: gardenNotes.length,    color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
    { id: 'library',   icon: BookOpen,         label: 'La Matrice',     count: library.length,        color: 'text-blue-600 dark:text-blue-400',    bg: 'bg-blue-50 dark:bg-blue-900/20'    },
    { id: 'journal',   icon: PenTool,          label: 'Journal Intime', count: null,                  color: 'text-slate-600 dark:text-slate-400',   bg: 'bg-slate-100 dark:bg-slate-800'  },
    { id: 'dojo',      icon: Target,           label: 'Dojo',           count: cardsToReviewCount, alert: cardsToReviewCount > 0, color: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-900/20' },
    { id: 'lab',       icon: FlaskConical,     label: 'Laboratoire',    count: null,                  color: 'text-indigo-600 dark:text-indigo-400',  bg: 'bg-indigo-50 dark:bg-indigo-900/20'  },
  ];

  const activeTab  = TABS.find(t => t.id === activeView) || TABS[0];
  const ActiveIcon = activeTab.icon;

  // Escape ferme la nav
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') setIsNavOpen(false); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-sans relative selection:bg-purple-200 dark:selection:bg-purple-900/50 transition-colors duration-150" translate="no">
      <div className="fixed inset-0 z-0 pointer-events-none opacity-40 dark:hidden transition-opacity duration-150 bg-[radial-gradient(#CBD5E1_1px,transparent_1px)] bg-[size:24px_24px]" />
      <div className="fixed inset-0 z-0 pointer-events-none hidden dark:block opacity-40 transition-opacity duration-150 bg-[radial-gradient(#1E293B_1px,transparent_1px)] bg-[size:24px_24px]" />

      {showArchiveModal && (
        <ConfirmModal
          message={inboxItems.length > 0
            ? `${inboxItems.length} pensée(s) non soldée(s) seront archivées dans le Journal.`
            : 'Votre Inbox est vide — journée bien gérée !'}
          onConfirm={confirmArchive}
          onCancel={() => setShowArchiveModal(false)}
        />
      )}

      <div className="max-w-[1400px] mx-auto relative z-10 p-4 md:p-8 animate-in fade-in duration-500">

        {/* HEADER */}
        <header className="flex flex-col lg:flex-row items-start lg:items-center justify-between mb-8 lg:mb-10 gap-6">
          <div className="flex items-center gap-4">
            <Link to="/dashboard" className="p-3 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-all duration-300 active:scale-95 group">
              <ChevronLeft size={20} className="group-hover:-translate-x-1 transition-transform" strokeWidth={2.5} />
            </Link>
            <div className="flex items-center gap-4">
              <div className="p-3 bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 rounded-2xl shadow-inner border border-purple-100 dark:border-purple-800/30 transition-colors">
                <Brain size={24} strokeWidth={2.5} />
              </div>
              <div>
                <h1 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-widest leading-none transition-colors">Mental</h1>
                <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 tracking-wider transition-colors">Dashboard Cognitif</p>
              </div>
            </div>
          </div>

          {/* DROPDOWN NAV */}
          <div className="relative w-full lg:w-auto z-50">
            <button
              type="button"
              onClick={() => setIsNavOpen(prev => !prev)}
              className={`w-full lg:w-auto flex items-center justify-between gap-4 px-6 py-4 border rounded-2xl text-sm font-black uppercase tracking-widest transition-all duration-300 active:scale-95 cursor-pointer ${
                isNavOpen ? 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 shadow-inner' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <ActiveIcon size={18} className={activeTab.color} strokeWidth={2.5} />
                <span className="text-slate-800 dark:text-slate-200 transition-colors">{activeTab.label}</span>
                {activeTab.count !== null && (
                  <span className={`ml-2 text-[10px] px-2 py-0.5 rounded-lg ${activeTab.alert ? 'bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 animate-pulse border border-rose-200 dark:border-rose-800/50' : 'bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 border border-purple-100 dark:border-purple-800/50'}`}>
                    {activeTab.count}
                  </span>
                )}
              </div>
              <ChevronDown size={16} className={`text-slate-400 dark:text-slate-500 transition-transform duration-300 ${isNavOpen ? 'rotate-180' : ''}`} />
            </button>

            {isNavOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setIsNavOpen(false)} aria-hidden="true" />
                <div className="absolute right-0 top-[calc(100%+12px)] w-full lg:w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl shadow-slate-900/10 dark:shadow-none overflow-hidden z-50 p-2 animate-in fade-in slide-in-from-top-4 duration-300 transition-colors">
                  {TABS.map((tab, i) => {
                    const TabIcon = tab.icon;
                    const isActive = activeView === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => { setActiveView(tab.id); setIsNavOpen(false); }}
                        style={{ animationDelay: `${i * 30}ms` }}
                        className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl text-xs uppercase tracking-widest font-black transition-all duration-200 animate-in fade-in slide-in-from-right-2 active:scale-95 cursor-pointer ${
                          isActive
                            ? `${tab.bg} ${tab.color} shadow-sm`
                            : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white hover:pl-6'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <TabIcon size={16} strokeWidth={2.5} className={isActive ? tab.color : 'text-slate-400'} />
                          {tab.label}
                        </div>
                        {tab.count !== null && (
                          <span className={`text-[10px] px-2 py-1 rounded-lg ${
                            tab.alert
                              ? 'bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 animate-pulse border border-rose-200 dark:border-rose-800/50'
                              : isActive
                                ? 'bg-white dark:bg-slate-800 text-purple-600 dark:text-purple-400 border border-purple-100 dark:border-purple-800/50 shadow-sm'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                          }`}>
                            {tab.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </header>

        {/* CONTENU */}
        <div className="flex flex-col">
          <div className="w-full min-w-0">
            {activeView === 'dashboard' && <MentalDashboard
              flashcards={flashcards} gardenNotes={gardenNotes} journalEntries={journalEntries}
              beliefs={beliefs} library={library} trainings={trainings}
              mood={mood} setMood={setMood}
              activeSound={activeSound} toggleSound={toggleSound}
              inboxItems={inboxItems} brainDumpInput={brainDumpInput} setBrainDumpInput={setBrainDumpInput}
              addInboxItem={addInboxItem} deleteInboxItem={deleteInboxItem}
              plantToGarden={plantToGarden} archiveDay={archiveDay}
              isTimerRunning={isTimerRunning} setIsTimerRunning={setIsTimerRunning}
              timeLeft={timeLeft} setTimeLeft={setTimeLeft}
              formatTime={formatTime} formatDeepWork={formatDeepWork} deepWorkSeconds={deepWorkSeconds}
              weeklyGoal={weeklyGoal} setWeeklyGoal={setWeeklyGoal}
              dashboardVisible={dashboardVisible} setDashboardVisible={setDashboardVisible}
              setActiveView={setActiveView}
            />}
            {activeView === 'garden'    && <Garden    gardenNotes={gardenNotes}   setGardenNotes={setGardenNotes} />}
            {activeView === 'library'   && <Library   library={library} setLibrary={setLibrary} flashcards={flashcards} setFlashcards={setFlashcards} trainings={trainings} setTrainings={setTrainings} />}
            {activeView === 'journal'   && <Journal   journalEntries={journalEntries} setJournalEntries={setJournalEntries} />}
            {activeView === 'dojo'      && <Dojo      flashcards={flashcards}     setFlashcards={setFlashcards} />}
            {activeView === 'lab'       && <Lab       beliefs={beliefs}           setBeliefs={setBeliefs} />}
          </div>
        </div>

      </div>
    </div>
  );
};

export default Mental;