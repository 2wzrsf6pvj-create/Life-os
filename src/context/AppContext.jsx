import React, { createContext, useState, useContext, useEffect } from 'react';

const AppContext = createContext();

const CARD_ORDER_KEY = 'life_os_card_order';
const CARD_COLORS_KEY = 'life_os_card_colors';
const CARD_GLOWS_KEY = 'life_os_card_glows';
const THEME_KEY = 'life_os_theme'; 
const DEFAULT_CARD_ORDER = ['health', 'career', 'finance', 'logistics', 'network', 'mental', 'software'];

// Profil complet
const DEFAULT_PROFILE = {
  name:         '',
  email:        '',
  profession:   'transaction',
  plan:         'free',
  weightStart:  null,   
  weightTarget: null,   
  financeGoal:  10000,  
  unreadNotifs: 0,      
};

// Visibilité des cartes
const DEFAULT_MODULES = {
  health:    true,
  career:    true,
  finance:   true,
  logistics: true,
  network:   true,
  mental:    true,
  software:  true,
};

// Couleurs par défaut
const DEFAULT_CARD_COLORS = {
  health:    'bg-white',
  career:    'bg-white',
  finance:   'bg-white',
  logistics: 'bg-white',
  network:   'bg-white',
  mental:    'bg-white',
  software:  'bg-white',
};

// Halos lumineux par défaut
const DEFAULT_CARD_GLOWS = {
  health:    'hover:shadow-slate-300/50 hover:border-slate-300',
  career:    'hover:shadow-slate-300/50 hover:border-slate-300',
  finance:   'hover:shadow-slate-300/50 hover:border-slate-300',
  logistics: 'hover:shadow-slate-300/50 hover:border-slate-300',
  network:   'hover:shadow-slate-300/50 hover:border-slate-300',
  mental:    'hover:shadow-slate-300/50 hover:border-slate-300',
  software:  'hover:shadow-indigo-300/50 hover:border-indigo-300',
};

export const AppProvider = ({ children }) => {

  const [userProfile, setUserProfile] = useState(() => {
    try {
      const saved = window.localStorage.getItem('userProfile');
      if (saved) return { ...DEFAULT_PROFILE, ...JSON.parse(saved) };
    } catch (e) { console.error('Erreur lecture profil :', e); }
    return DEFAULT_PROFILE;
  });

  const [modules, setModules] = useState(() => {
    try {
      const saved = window.localStorage.getItem('life_os_modules');
      return saved ? { ...DEFAULT_MODULES, ...JSON.parse(saved) } : DEFAULT_MODULES;
    } catch (e) { return DEFAULT_MODULES; }
  });

  const [cardOrder, setCardOrder] = useState(() => {
    try {
      const saved = window.localStorage.getItem(CARD_ORDER_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return [
          ...parsed,
          ...DEFAULT_CARD_ORDER.filter(id => !parsed.includes(id)),
        ];
      }
    } catch (e) { console.error('Erreur lecture ordre des cartes :', e); }
    return DEFAULT_CARD_ORDER;
  });

  const [cardColors, setCardColors] = useState(() => {
    try {
      const saved = window.localStorage.getItem(CARD_COLORS_KEY);
      return saved ? { ...DEFAULT_CARD_COLORS, ...JSON.parse(saved) } : DEFAULT_CARD_COLORS;
    } catch (e) { return DEFAULT_CARD_COLORS; }
  });

  const [cardGlows, setCardGlows] = useState(() => {
    try {
      const saved = window.localStorage.getItem(CARD_GLOWS_KEY);
      return saved ? { ...DEFAULT_CARD_GLOWS, ...JSON.parse(saved) } : DEFAULT_CARD_GLOWS;
    } catch (e) { return DEFAULT_CARD_GLOWS; }
  });

  const [theme, setTheme] = useState(() => {
    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      if (saved) return saved;
    } catch (e) { console.error('Erreur lecture thème :', e); }
    return 'system';
  });

  // =======================================================================
  // ─── NOTIFICATIONS GLOBALES (TOAST) ───
  // =======================================================================
  const [notification, setNotification] = useState(null);

  const showNotification = (message, actionLabel = null, actionPath = null) => {
    setNotification({ message, actionLabel, actionPath });
    // Fait disparaître la notif après 5 secondes
    setTimeout(() => setNotification(null), 5000);
  };

  // --- Sauvegardes automatiques (UI & Profil) ---
  useEffect(() => { try { window.localStorage.setItem('userProfile', JSON.stringify(userProfile)); } catch (e) {} }, [userProfile]);
  useEffect(() => { try { window.localStorage.setItem('life_os_modules', JSON.stringify(modules)); } catch (e) {} }, [modules]);
  useEffect(() => { try { window.localStorage.setItem(CARD_ORDER_KEY, JSON.stringify(cardOrder)); } catch (e) {} }, [cardOrder]);
  useEffect(() => { try { window.localStorage.setItem(CARD_COLORS_KEY, JSON.stringify(cardColors)); } catch (e) {} }, [cardColors]);
  useEffect(() => { try { window.localStorage.setItem(CARD_GLOWS_KEY, JSON.stringify(cardGlows)); } catch (e) {} }, [cardGlows]);

  // Mode Sombre 
  useEffect(() => {
    try {
      window.localStorage.setItem(THEME_KEY, theme);
      const root = window.document.documentElement;
      root.classList.remove('dark');

      if (theme === 'system') {
        const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        if (systemPrefersDark) root.classList.add('dark');
      } else if (theme === 'dark') {
        root.classList.add('dark');
      }
    } catch (e) {}
  }, [theme]);

  useEffect(() => {
    if (theme !== 'system') return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e) => {
      const root = window.document.documentElement;
      if (e.matches) root.classList.add('dark');
      else root.classList.remove('dark');
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme]);

  return (
    <AppContext.Provider value={{
      userProfile, setUserProfile,
      modules, setModules,
      cardOrder, setCardOrder,
      cardColors, setCardColors,    
      cardGlows, setCardGlows,        
      theme, setTheme,
      
      // EXPORT DES NOTIFICATIONS :
      notification, setNotification, showNotification
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => useContext(AppContext);