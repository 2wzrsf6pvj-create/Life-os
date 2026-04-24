import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { useAuth } from './useAuth';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

export const useSettings = () => {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('profile');
  const [voteNotion, setVoteNotion] = useState(false);
  const [voteHealth, setVoteHealth] = useState(false);

  // État du modal de confirmation (remplace window.confirm() pour les actions
  // destructives). Contient toute la configuration nécessaire au rendu.
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmLabel: 'Confirmer',
    danger: false,
    onConfirm: () => {},
  });

  const closeConfirmModal = () => setConfirmModal(prev => ({ ...prev, isOpen: false }));

  const {
    userProfile = {},
    cardColors = {}, setCardColors,
    cardGlows = {}, setCardGlows,
    theme, setTheme,
    colorPalette, setColorPalette,
    modulePalettes = {}, setModulePalettes,
  } = useAppContext();

  // Auth vient directement de useAuth (AppContext n'expose pas de `logout`).
  // Avant ce fix : `logout` était destructuré depuis AppContext → undefined →
  // handleLogout ne faisait rien (juste un navigate).
  const { signOut } = useAuth();

  const handleTabChange = (tabId) => setActiveTab(tabId);

  const handleColorChange = (cardId, colorBg) => {
    if (setCardColors) {
      setCardColors(prev => {
        const next = { ...prev, [cardId]: colorBg };
        localStorage.setItem('life_os_card_colors', JSON.stringify(next));
        return next;
      });
    }
  };

  const handleGlowChange = (cardId, glowClass) => {
    if (setCardGlows) {
      setCardGlows(prev => {
        const next = { ...prev, [cardId]: glowClass };
        localStorage.setItem('life_os_card_glows', JSON.stringify(next));
        return next;
      });
    }
  };

  const handleThemeChange = (newTheme) => {
    if (setTheme) {
      setTheme(newTheme);
      localStorage.setItem('life_os_theme', newTheme);
    }
  };

  const handleColorPaletteChange = (paletteId) => {
    if (setColorPalette) {
      setColorPalette(paletteId);
      // La persistance + l'application data-theme sont gérées par l'effet dans AppContext
    }
  };

  // paletteId = null → le module suit la palette globale
  const handleModulePaletteChange = (moduleId, paletteId) => {
    if (!setModulePalettes) return;
    setModulePalettes(prev => {
      const next = { ...prev };
      if (paletteId == null) delete next[moduleId];
      else next[moduleId] = paletteId;
      return next;
    });
  };

  const handleLogout = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Se déconnecter',
      message: 'Êtes-vous sûr de vouloir vous déconnecter ?',
      confirmLabel: 'Se déconnecter',
      danger: false,
      onConfirm: async () => {
        await signOut();
        navigate('/auth', { replace: true });
      },
    });
  };

  const handleExportData = () => {
    const dataStr = JSON.stringify(
      Object.entries(localStorage).reduce((acc, [k, v]) => ({ ...acc, [k]: v }), {})
    );
    const a = Object.assign(document.createElement('a'), {
      href: 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr),
      download: `life_os_backup_${new Date().toISOString().split('T')[0]}.json`,
    });
    a.click();
  };

  const handleDeleteAccount = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Supprimer le compte',
      message: 'Action irréversible. Votre compte ET toutes vos données seront supprimés définitivement (cloud + local). Vous serez déconnecté.',
      confirmLabel: 'Tout supprimer',
      danger: true,
      onConfirm: async () => {
        try {
          if (isSupabaseConfigured) {
            // 1. Edge Function delete-user-account — supprime auth.users via
            //    service_role côté serveur. Les FK cascade purgent toutes les
            //    data tables automatiquement.
            //    Fallback : si l'Edge Function n'est pas déployée, on tente la
            //    RPC delete_user_data (purge data sans toucher auth.users).
            const { error: fnError } = await supabase.functions.invoke('delete-user-account');
            if (fnError) {
              console.warn('[delete-user-account] Edge Function failed, falling back to RPC:', fnError);
              const { error: rpcError } = await supabase.rpc('delete_user_data');
              if (rpcError) {
                console.error('[delete_user_data] RPC fallback failed:', rpcError);
                alert(`Erreur serveur : ${rpcError.message}\nLocalStorage sera quand même purgé.`);
              } else {
                alert('Données cloud purgées, mais le compte auth n\'a pas été supprimé (Edge Function non déployée).');
              }
            }
            // 2. Déconnecte la session (purge le JWT)
            await supabase.auth.signOut();
          }

          // 3. Purge localStorage
          localStorage.clear();

          // 4. Force un reload complet pour reset tout state React en mémoire
          window.location.href = '/';
        } catch (e) {
          console.error('handleDeleteAccount error:', e);
          alert(`Erreur : ${e.message || 'inconnue'}`);
        }
      },
    });
  };

  return {
    activeTab, handleTabChange,
    voteNotion, setVoteNotion,
    voteHealth, setVoteHealth,
    userProfile, cardColors, cardGlows, theme, colorPalette, modulePalettes,
    handleColorChange, handleGlowChange, handleThemeChange, handleColorPaletteChange, handleModulePaletteChange,
    handleLogout, handleExportData, handleDeleteAccount,
    confirmModal, closeConfirmModal,
  };
};
