import { useState, useEffect, useRef, useCallback } from 'react';

// --- HOOK PERSISTANCE ---
export const useLocalStorage = (key, initialValue) => {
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

export const useMentalEngine = () => {
  // --- DONNÉES GLOBALES ---
  const [library,          setLibrary]          = useLocalStorage('mental_library',           []);
  const [journalEntries,   setJournalEntries]   = useLocalStorage('mental_journal',           []);
  const [flashcards,       setFlashcards]       = useLocalStorage('mental_flashcards',        []);
  const [beliefs,          setBeliefs]          = useLocalStorage('mental_beliefs',           [{ id: 1, limiting: "Je ne suis pas prêt.", empowering: "J'apprends en faisant." }]);
  const [gardenNotes,      setGardenNotes]      = useLocalStorage('mental_garden',            []);
  const [mood,             setMood]             = useLocalStorage('mental_mood',              '😁');
  const [inboxItems,       setInboxItems]       = useLocalStorage('mental_inbox',             []);
  const [deepWorkSeconds,  setDeepWorkSeconds]  = useLocalStorage('mental_deepwork_seconds',  0);

  const [brainDumpInput,   setBrainDumpInput]   = useState('');
  const [showArchiveModal, setShowArchiveModal] = useState(false);

  // ─── AUDIO ───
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

  const toggleSound = (soundKey) => {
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
  };

  // ─── TIMER ───
  const [timeLeft,         setTimeLeft]       = useState(25 * 60);
  const [isTimerRunning,   setIsTimerRunning] = useState(false);
  const expectedEndTimeRef = useRef(null);

  useEffect(() => {
    const handleBeforeUnload = (e) => { if (isTimerRunning) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isTimerRunning]);

  useEffect(() => {
    let interval = null;
    if (isTimerRunning && timeLeft > 0) {
      expectedEndTimeRef.current = Date.now() + timeLeft * 1000;
      interval = setInterval(() => {
        const now = Date.now();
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
    } else if (timeLeft === 0) {
      setIsTimerRunning(false);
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

  // ─── INBOX & ARCHIVE ───
  const addInboxItem = (e) => {
    e.preventDefault();
    if (!brainDumpInput.trim()) return;
    setInboxItems(prev => [{ id: Date.now(), text: brainDumpInput }, ...prev]);
    setBrainDumpInput('');
  };

  const deleteInboxItem = (id) => setInboxItems(prev => prev.filter(i => i.id !== id));

  return {
    library, setLibrary, journalEntries, setJournalEntries, flashcards, setFlashcards,
    beliefs, setBeliefs, gardenNotes, setGardenNotes, mood, setMood,
    inboxItems, setInboxItems, deepWorkSeconds, setDeepWorkSeconds,
    brainDumpInput, setBrainDumpInput, showArchiveModal, setShowArchiveModal,
    activeSound, toggleSound, timeLeft, setTimeLeft, isTimerRunning, setIsTimerRunning,
    formatTime, formatDeepWork, addInboxItem, deleteInboxItem
  };
};