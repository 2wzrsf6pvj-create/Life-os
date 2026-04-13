import { useState, useCallback, useEffect } from 'react';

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
        const val = value instanceof Function ? value(prev) : value;
        window.localStorage.setItem(key, JSON.stringify(val));
        return val;
      });
    } catch (error) { console.error(error); }
  }, [key]);
  return [storedValue, setValue];
};

// --- MOTEUR DE L'AGENDA ---
export const useAgendaEngine = () => {
  const [healthData, setHealthData] = useLocalStorage('life_os_health_v22', {
    weekProgram: [], history: [], nutrition: {}, endurance: {}
  });
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [activeSession, setActiveSession] = useState(null);
  const [sessionNote, setSessionNote] = useState("");

  const daysName = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
  const selectedDayName = daysName[selectedDate.getDay()];

  // Format robuste pour les comparaisons
  const isoDateString = selectedDate.toLocaleDateString('en-CA');
  const isToday = isoDateString === new Date().toLocaleDateString('en-CA');

  const historyForDate = (healthData.history || []).find(h => h.date === isoDateString);
  const templateForDay = (healthData.weekProgram || []).find(w => w.day === selectedDayName)
    || { type: 'rest', focus: 'Repos', exercises: [] };

  // Garde-fou si tentative de fermer l'onglet pendant une séance
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (isSessionActive) { e.preventDefault(); e.returnValue = ''; }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isSessionActive]);

  const startSession = useCallback(() => {
    setActiveSession(JSON.parse(JSON.stringify(templateForDay)));
    setIsSessionActive(true);
  }, [templateForDay]);

  const startCustomSession = useCallback((type) => {
    const initialExercise = type === 'muscu'
      ? { id: Date.now(), type: "muscu", name: "", target: "", set1: "", set2: "", set3: "" }
      : { id: Date.now(), type: "cardio", name: "", target: "", distance: "", time: "", pace: "", hr: "", elevation: "", cadence: "" };

    setActiveSession({
      focus: type === 'muscu' ? "Séance Force (Libre)" : "Séance Cardio (Libre)",
      type,
      exercises: [initialExercise]
    });
    setIsSessionActive(true);
  }, []);

  const finishAndSaveSession = useCallback(() => {
    const newHistoryEntry = {
      id: Date.now(),
      date: isoDateString,
      focus: activeSession.focus,
      dayType: activeSession.type,
      exercises: (activeSession.exercises || []).map((e, index) => {
        let perfStr = "";
        if (e.type === 'muscu') {
          perfStr = `${e.set1 || '-'} / ${e.set2 || '-'} / ${e.set3 || '-'}`;
        } else {
          perfStr = `${e.distance || '-'}km en ${e.time || '-'}`;
          const details = [];
          if (e.pace) details.push(e.pace);
          if (e.hr) details.push(`${e.hr}bpm`);
          if (e.elevation) details.push(`D+${e.elevation}`);
          if (e.cadence) details.push(`${e.cadence}spm`);
          if (details.length > 0) perfStr += ` (${details.join(' | ')})`;
        }
        const defaultName = e.type === 'cardio' ? "Cardio / Course" : `Exercice ${index + 1}`;
        const finalName = (e.name || "").trim() !== "" ? e.name : defaultName;
        return { name: finalName, perf: perfStr };
      }),
      note: sessionNote
    };

    setHealthData(prev => ({ ...prev, history: [newHistoryEntry, ...(prev.history || [])] }));
    setIsSessionActive(false);
    setActiveSession(null);
    setSessionNote("");
  }, [activeSession, isoDateString, sessionNote, setHealthData]);

  return {
    healthData, selectedDate, setSelectedDate,
    isSessionActive, setIsSessionActive, activeSession, setActiveSession,
    sessionNote, setSessionNote, isToday, historyForDate, templateForDay,
    startSession, startCustomSession, finishAndSaveSession
  };
};