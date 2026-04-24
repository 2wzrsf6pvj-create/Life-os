import React, { createContext, useState, useContext, useEffect, useRef } from 'react';
import { initCardOrder } from './cardOrderInit';
import { DEFAULT_ADVANCED_FEATURES, getArchetype } from '../data/archetypes';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { DEFAULT_PALETTE, isValidPalette } from '../lib/colorPalettes';

const AppContext = createContext();

const CARD_ORDER_KEY = 'life_os_card_order';
const CARD_COLORS_KEY = 'life_os_card_colors';
const CARD_GLOWS_KEY = 'life_os_card_glows';
const THEME_KEY = 'life_os_theme';
const COLOR_PALETTE_KEY = 'life_os_color_palette';
const MODULE_PALETTES_KEY = 'life_os_module_palettes';
const ADVANCED_FEATURES_KEY = 'life_os_advanced_features';
const NOTIFS_READ_KEY = 'life_os_notifs_read_v1';
const NOTIFS_DISMISSED_KEY = 'life_os_notifs_dismissed_v1';
const SKILLS_BADGES_KEY = 'life_os_skills_badges_v1';
const KNOWLEDGE_BADGES_KEY = 'life_os_knowledge_badges_v1';
const FINANCE_BUDGET_LIMIT_KEY = 'life_os_budget_limit_v1';
const FINANCE_CAT_BUDGETS_KEY  = 'life_os_cat_budgets_v1';
const FINANCE_CA_MENSUEL_KEY   = 'life_os_ca_mensuel';
const FINANCE_TARGETS_KEY      = 'life_os_patrimoine_targets_v1';

const DEFAULT_TARGETS = { realestate: 20, stock: 40, crypto: 25, commodity: 5, other: 10 };
// Note : 'software' a été retiré — il est déjà accessible via l'icône du header,
// une carte dédiée faisait doublon. Les utilisateurs ayant 'software' dans leur
// cardOrder stocké voient la valeur filtrée à l'init par initCardOrder.
const DEFAULT_CARD_ORDER = ['health', 'career', 'finance', 'logistics', 'network', 'mental'];

// Profil complet
const DEFAULT_PROFILE = {
  name:         '',
  email:        '',
  profession:   'transaction',
  archetype:    null,       // 'salarie' | 'freelance' | 'entrepreneur' | 'etudiant' | 'transition' | 'explorateur'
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
};

// Couleurs par défaut
const DEFAULT_CARD_COLORS = {
  health:    'bg-white',
  career:    'bg-white',
  finance:   'bg-white',
  logistics: 'bg-white',
  network:   'bg-white',
  mental:    'bg-white',
};

// Halos lumineux par défaut
const DEFAULT_CARD_GLOWS = {
  health:    'hover:shadow-slate-300/50 hover:border-slate-300',
  career:    'hover:shadow-slate-300/50 hover:border-slate-300',
  finance:   'hover:shadow-slate-300/50 hover:border-slate-300',
  logistics: 'hover:shadow-slate-300/50 hover:border-slate-300',
  network:   'hover:shadow-slate-300/50 hover:border-slate-300',
  mental:    'hover:shadow-slate-300/50 hover:border-slate-300',
};

export const AppProvider = ({ children }) => {

  const [userProfile, setUserProfile] = useState(() => {
    try {
      const saved = window.localStorage.getItem('userProfile');
      if (saved) {
        const parsed = JSON.parse(saved);
        // Migration des anciens ids de profession (pré-alignement crmConfigs)
        // health → sante, creator → createur, other → autre
        // Sans cette migration, les users existants voient le pipeline générique.
        const LEGACY_PROFESSION_MAP = { health: 'sante', creator: 'createur', other: 'autre' };
        if (parsed.profession && LEGACY_PROFESSION_MAP[parsed.profession]) {
          parsed.profession = LEGACY_PROFESSION_MAP[parsed.profession];
        }
        return { ...DEFAULT_PROFILE, ...parsed };
      }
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
      const parsed = saved ? JSON.parse(saved) : null;
      // initCardOrder filtre les ids obsolètes (carte retirée) ET ajoute
      // les nouveaux defaults — voir src/context/cardOrderInit.js
      return initCardOrder(parsed, DEFAULT_CARD_ORDER);
    } catch (e) {
      console.error('Erreur lecture ordre des cartes :', e);
      return [...DEFAULT_CARD_ORDER];
    }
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

  // Flags de features avancées — contrôlés par l'archétype choisi à l'onboarding,
  // puis librement ajustables dans Settings → Modules.
  const [advancedFeatures, setAdvancedFeatures] = useState(() => {
    try {
      const saved = window.localStorage.getItem(ADVANCED_FEATURES_KEY);
      return saved ? { ...DEFAULT_ADVANCED_FEATURES, ...JSON.parse(saved) } : DEFAULT_ADVANCED_FEATURES;
    } catch (e) { return DEFAULT_ADVANCED_FEATURES; }
  });

  // State du Header (notifs lues / dismissées). Stockées comme tableau d'IDs
  // pour matcher le format JSONB côté Supabase. Les composants qui consomment
  // font leur conversion en Set à l'affichage.
  const [notifsRead, setNotifsRead] = useState(() => {
    try {
      const saved = window.localStorage.getItem(NOTIFS_READ_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch (e) { return []; }
  });

  const [notifsDismissed, setNotifsDismissed] = useState(() => {
    try {
      const saved = window.localStorage.getItem(NOTIFS_DISMISSED_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch (e) { return []; }
  });

  // Badges Skills débloqués — stockés dans user_profiles.skills_badges côté cloud
  // (même pattern que notifs : singleton par user, simple tableau d'IDs).
  const [skillsBadges, setSkillsBadges] = useState(() => {
    try {
      const saved = window.localStorage.getItem(SKILLS_BADGES_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch (e) { return []; }
  });

  // Badges Knowledge débloqués — même pattern que skillsBadges.
  const [knowledgeBadges, setKnowledgeBadges] = useState(() => {
    try {
      const saved = window.localStorage.getItem(KNOWLEDGE_BADGES_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch (e) { return []; }
  });

  // Singletons Finance (4) — stockés dans user_profiles côté cloud, même
  // pattern que les badges. Évite 4 tables mini à 1 ligne.
  const [financeBudgetLimit, setFinanceBudgetLimit] = useState(() => {
    try { const s = window.localStorage.getItem(FINANCE_BUDGET_LIMIT_KEY); return s ? JSON.parse(s) : null; }
    catch { return null; }
  });
  const [financeCatBudgets, setFinanceCatBudgets] = useState(() => {
    try { const s = window.localStorage.getItem(FINANCE_CAT_BUDGETS_KEY); return s ? JSON.parse(s) : {}; }
    catch { return {}; }
  });
  const [financeCaMensuel, setFinanceCaMensuel] = useState(() => {
    try { const s = window.localStorage.getItem(FINANCE_CA_MENSUEL_KEY); return s || ''; }
    catch { return ''; }
  });
  const [financeTargets, setFinanceTargets] = useState(() => {
    try { const s = window.localStorage.getItem(FINANCE_TARGETS_KEY); return s ? JSON.parse(s) : DEFAULT_TARGETS; }
    catch { return DEFAULT_TARGETS; }
  });

  // Applique un archétype : modifie userProfile.archetype, modules et advancedFeatures.
  // Appelé depuis l'onboarding (choix initial) ou depuis Settings (changement de profil).
  const applyArchetype = (archetypeId) => {
    const arch = getArchetype(archetypeId);
    if (!arch) return;
    setUserProfile(prev => ({ ...prev, archetype: archetypeId }));
    setModules(arch.modules);
    setAdvancedFeatures(arch.advancedFeatures);
  };

  const [theme, setTheme] = useState(() => {
    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      if (saved) return saved;
    } catch (e) { console.error('Erreur lecture thème :', e); }
    return 'system';
  });

  const [colorPalette, setColorPalette] = useState(() => {
    try {
      const saved = window.localStorage.getItem(COLOR_PALETTE_KEY);
      if (saved && isValidPalette(saved)) return saved;
    } catch (e) { console.error('Erreur lecture palette :', e); }
    return DEFAULT_PALETTE;
  });

  // Palettes par module (override local). Structure : { moduleId: paletteId | null }.
  // null/absent = le module suit la palette globale.
  const [modulePalettes, setModulePalettes] = useState(() => {
    try {
      const saved = window.localStorage.getItem(MODULE_PALETTES_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch (e) { return {}; }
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
  useEffect(() => { try { window.localStorage.setItem(ADVANCED_FEATURES_KEY, JSON.stringify(advancedFeatures)); } catch (e) {} }, [advancedFeatures]);
  useEffect(() => { try { window.localStorage.setItem(NOTIFS_READ_KEY, JSON.stringify(notifsRead)); } catch (e) {} }, [notifsRead]);
  useEffect(() => { try { window.localStorage.setItem(NOTIFS_DISMISSED_KEY, JSON.stringify(notifsDismissed)); } catch (e) {} }, [notifsDismissed]);
  useEffect(() => { try { window.localStorage.setItem(SKILLS_BADGES_KEY, JSON.stringify(skillsBadges)); } catch (e) {} }, [skillsBadges]);
  useEffect(() => { try { window.localStorage.setItem(KNOWLEDGE_BADGES_KEY, JSON.stringify(knowledgeBadges)); } catch (e) {} }, [knowledgeBadges]);
  useEffect(() => { try { window.localStorage.setItem(FINANCE_BUDGET_LIMIT_KEY, JSON.stringify(financeBudgetLimit)); } catch (e) {} }, [financeBudgetLimit]);
  useEffect(() => { try { window.localStorage.setItem(FINANCE_CAT_BUDGETS_KEY,  JSON.stringify(financeCatBudgets));  } catch (e) {} }, [financeCatBudgets]);
  useEffect(() => { try { window.localStorage.setItem(FINANCE_CA_MENSUEL_KEY,   financeCaMensuel || '');              } catch (e) {} }, [financeCaMensuel]);
  useEffect(() => { try { window.localStorage.setItem(FINANCE_TARGETS_KEY,      JSON.stringify(financeTargets));      } catch (e) {} }, [financeTargets]);

  // =======================================================================
  // ─── SYNC SUPABASE — userProfile + préférences UI ───
  // =======================================================================
  // Stratégie hybride :
  //   - localStorage reste la source d'affichage UI (vitesse au boot)
  //   - Au login, on pull Supabase → si la row est vide et qu'on a du local,
  //     on push le local (migration). Sinon on écrase l'état avec Supabase.
  //   - À chaque mutation d'état pertinent, on push vers Supabase (debounced).
  //
  // Les pushes sont skippés tant qu'on n'a pas terminé le pull initial, pour
  // éviter d'écraser les données serveur avec les defaults locaux.
  const { user } = useAuth();
  const [cloudHydrated, setCloudHydrated] = useState(false);
  const pushTimeoutRef = useRef(null);

  // PULL : quand un user se connecte, on lit sa row user_profiles.
  useEffect(() => {
    if (!isSupabaseConfigured) { setCloudHydrated(false); return; }
    if (!user) { setCloudHydrated(false); return; }

    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (cancelled) return;
      if (error && error.code !== 'PGRST116') {
        // PGRST116 = no rows found, OK (sera créé par le trigger). Autre = warn.
        console.warn('[supabase] pull user_profiles failed:', error);
        setCloudHydrated(true); // on continue en mode local
        return;
      }

      // La row est "vide" si l'archetype n'est pas défini et le name vide.
      // Dans ce cas, on pousse le localStorage existant pour migrer.
      const cloudEmpty = !data || (!data.archetype && (!data.name || data.name === ''));
      const localHasData = userProfile.archetype || userProfile.name;

      if (cloudEmpty && localHasData) {
        // Migration : push local → cloud. L'état React reste tel quel.
        pushProfileToSupabase(user.id);
      } else if (data) {
        // Hydrate state depuis cloud
        setUserProfile(prev => ({
          ...prev,
          name:         data.name ?? prev.name,
          profession:   data.profession ?? prev.profession,
          archetype:    data.archetype ?? prev.archetype,
          plan:         data.plan ?? prev.plan,
          weightStart:  data.weight_start ?? prev.weightStart,
          weightTarget: data.weight_target ?? prev.weightTarget,
          financeGoal:  data.finance_goal ?? prev.financeGoal,
          email:        user.email || prev.email,
        }));
        if (data.modules)           setModules(prev => ({ ...prev, ...data.modules }));
        if (data.advanced_features) setAdvancedFeatures(prev => ({ ...prev, ...data.advanced_features }));
        if (data.card_order && Array.isArray(data.card_order) && data.card_order.length > 0) {
          setCardOrder(initCardOrder(data.card_order, DEFAULT_CARD_ORDER));
        }
        if (data.card_colors) setCardColors(prev => ({ ...prev, ...data.card_colors }));
        if (data.card_glows)  setCardGlows(prev  => ({ ...prev, ...data.card_glows }));
        if (data.theme)       setTheme(data.theme);
        if (Array.isArray(data.notifs_read))      setNotifsRead(data.notifs_read);
        if (Array.isArray(data.notifs_dismissed)) setNotifsDismissed(data.notifs_dismissed);
        if (Array.isArray(data.skills_badges))    setSkillsBadges(data.skills_badges);
        if (Array.isArray(data.knowledge_badges)) setKnowledgeBadges(data.knowledge_badges);
        if (data.finance_budget_limit != null)    setFinanceBudgetLimit(data.finance_budget_limit);
        if (data.finance_cat_budgets && typeof data.finance_cat_budgets === 'object') setFinanceCatBudgets(data.finance_cat_budgets);
        if (typeof data.finance_ca_mensuel === 'string') setFinanceCaMensuel(data.finance_ca_mensuel);
        if (data.finance_targets && typeof data.finance_targets === 'object') setFinanceTargets(data.finance_targets);
      }
      setCloudHydrated(true);
    })();

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // PUSH helper — upsert la row user_profiles pour l'user courant.
  const pushProfileToSupabase = async (userId) => {
    if (!isSupabaseConfigured || !userId) return;
    const payload = {
      user_id:           userId,
      name:              userProfile.name,
      profession:        userProfile.profession,
      archetype:         userProfile.archetype,
      plan:              userProfile.plan,
      weight_start:      userProfile.weightStart,
      weight_target:     userProfile.weightTarget,
      finance_goal:      userProfile.financeGoal,
      modules,
      advanced_features: advancedFeatures,
      card_order:        cardOrder,
      card_colors:       cardColors,
      card_glows:        cardGlows,
      theme,
      notifs_read:       notifsRead,
      notifs_dismissed:  notifsDismissed,
      skills_badges:        skillsBadges,
      knowledge_badges:     knowledgeBadges,
      finance_budget_limit: financeBudgetLimit,
      finance_cat_budgets:  financeCatBudgets,
      finance_ca_mensuel:   financeCaMensuel || '',
      finance_targets:      financeTargets,
    };
    const { error } = await supabase
      .from('user_profiles')
      .upsert(payload, { onConflict: 'user_id' });
    if (error) console.warn('[supabase] push user_profiles failed:', error);
  };

  // PUSH debouncé : à chaque changement de state pertinent, on planifie un
  // push 400 ms plus tard. Coalesce des mutations rapprochées (ex. drag & drop).
  useEffect(() => {
    if (!cloudHydrated || !user?.id) return;
    if (pushTimeoutRef.current) clearTimeout(pushTimeoutRef.current);
    pushTimeoutRef.current = setTimeout(() => {
      pushProfileToSupabase(user.id);
    }, 400);
    return () => { if (pushTimeoutRef.current) clearTimeout(pushTimeoutRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userProfile, modules, advancedFeatures, cardOrder, cardColors, cardGlows, theme, notifsRead, notifsDismissed, skillsBadges, knowledgeBadges, financeBudgetLimit, financeCatBudgets, financeCaMensuel, financeTargets, cloudHydrated, user?.id]);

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

  // Palette de couleur globale — applique `data-theme` sur <html> pour que
  // toutes les classes `*-purple-*` picked up la palette via CSS vars.
  useEffect(() => {
    try {
      window.localStorage.setItem(COLOR_PALETTE_KEY, colorPalette);
      window.document.documentElement.dataset.theme = colorPalette;
    } catch (e) {}
  }, [colorPalette]);

  // Persistance des overrides per-module
  useEffect(() => {
    try {
      window.localStorage.setItem(MODULE_PALETTES_KEY, JSON.stringify(modulePalettes));
    } catch (e) {}
  }, [modulePalettes]);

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
      advancedFeatures, setAdvancedFeatures, applyArchetype,
      cardOrder, setCardOrder,
      cardColors, setCardColors,
      cardGlows, setCardGlows,
      theme, setTheme,
      colorPalette, setColorPalette,
      modulePalettes, setModulePalettes,

      // State du Header (notifs lues / dismissées), sync Supabase
      notifsRead, setNotifsRead,
      notifsDismissed, setNotifsDismissed,

      // Badges Skills débloqués, sync Supabase (dans user_profiles)
      skillsBadges, setSkillsBadges,

      // Badges Knowledge débloqués, même pattern
      knowledgeBadges, setKnowledgeBadges,

      // Singletons Finance (stockés dans user_profiles)
      financeBudgetLimit, setFinanceBudgetLimit,
      financeCatBudgets, setFinanceCatBudgets,
      financeCaMensuel,  setFinanceCaMensuel,
      financeTargets,    setFinanceTargets,

      // Auth exposé pour que les pages puissent déclencher logout / voir l'user
      authUser: user,
      cloudHydrated,

      // EXPORT DES NOTIFICATIONS :
      notification, setNotification, showNotification
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => useContext(AppContext);