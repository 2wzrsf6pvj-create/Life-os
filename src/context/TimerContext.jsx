import React, { createContext, useState, useContext, useEffect, useRef } from 'react';

// 1. Création du contexte spécifique au Timer
const TimerContext = createContext();

export const TimerProvider = ({ children }) => {
  // ─── ÉTATS DU TIMER ───
  
  // Le total des secondes accumulées (sauvegardé pour les bilans)
  const [deepWorkSeconds, setDeepWorkSeconds] = useState(() => {
    try {
      const saved = window.localStorage.getItem('mental_deepwork_seconds');
      return saved ? JSON.parse(saved) : 0;
    } catch (e) { 
      return 0; 
    }
  });

  // Le temps restant pour la session en cours (Par défaut: 25 minutes)
  const [timeLeft, setTimeLeft] = useState(25 * 60); 
  
  // L'état d'activité du chronomètre
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  
  // Référence pour calculer le temps exact (évite les décalages du navigateur)
  const expectedEndTimeRef = useRef(null);

  // ─── SÉCURITÉ ───
  // Empêcher l'utilisateur de fermer l'onglet par erreur si le timer tourne
  useEffect(() => {
    const handleBeforeUnload = (e) => { 
      if (isTimerRunning) { 
        e.preventDefault(); 
        e.returnValue = ''; 
      } 
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isTimerRunning]);

  // ─── LE MOTEUR DU CHRONOMÈTRE ───
  useEffect(() => {
    let interval = null;
    
    if (isTimerRunning && timeLeft > 0) {
      // On fixe l'heure de fin prévue au lancement
      expectedEndTimeRef.current = Date.now() + timeLeft * 1000;
      
      interval = setInterval(() => {
        const now = Date.now();
        const distance = expectedEndTimeRef.current - now;

        if (distance <= 0) {
          // Le temps est écoulé
          clearInterval(interval);
          setIsTimerRunning(false);
          setTimeLeft(0);
        } else {
          // Mise à jour visuelle du temps restant
          setTimeLeft(Math.ceil(distance / 1000));
        }

        // Incrémentation et sauvegarde des statistiques globales
        setDeepWorkSeconds(prev => {
          const next = prev + 1;
          
          // Sauvegarde au format texte pour la rétrocompatibilité avec tes anciens composants
          const h = Math.floor(next / 3600);
          const m = Math.floor((next % 3600) / 60);
          const formatted = h > 0 ? `${h}h${m < 10 ? '0' : ''}${m}` : `${m} min`;
          window.localStorage.setItem('mental_deepwork', JSON.stringify(formatted));
          
          // Sauvegarde brute en secondes
          window.localStorage.setItem('mental_deepwork_seconds', JSON.stringify(next));
          
          return next;
        });
      }, 1000);
    } else if (timeLeft === 0) {
      setIsTimerRunning(false);
    }
    
    // Nettoyage de l'intervalle au démontage ou à la pause
    return () => clearInterval(interval);
  }, [isTimerRunning, timeLeft]);

  // ─── HELPERS DE FORMATAGE ───
  const formatTime = (s) => `${Math.floor(s / 60)}:${s % 60 < 10 ? '0' : ''}${s % 60}`;
  
  const formatDeepWork = (s) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return h > 0 ? `${h}h${m < 10 ? '0' : ''}${m}` : `${m} min`;
  };

  // ─── FOURNISSEUR DU CONTEXTE ───
  return (
    <TimerContext.Provider value={{
      deepWorkSeconds, setDeepWorkSeconds,
      timeLeft, setTimeLeft,
      isTimerRunning, setIsTimerRunning,
      formatTime, formatDeepWork
    }}>
      {children}
    </TimerContext.Provider>
  );
};

// Hook personnalisé pour l'utiliser facilement dans les composants
export const useTimerContext = () => useContext(TimerContext);