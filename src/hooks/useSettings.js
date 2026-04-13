import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';

const ALL_BLOCK_IDS = ['weekly', 'inbox', 'lab', 'journal', 'timer'];

const LOAD_DASHBOARD_VISIBLE = () => {
  try {
    const saved = localStorage.getItem('dashboard_visible');
    if (saved) {
      const parsed = JSON.parse(saved);
      const missing = ALL_BLOCK_IDS.filter(id => !(id in parsed));
      if (missing.length > 0) {
        return { ...parsed, ...Object.fromEntries(missing.map(id => [id, true])) };
      }
      return parsed;
    }
  } catch {}
  return Object.fromEntries(ALL_BLOCK_IDS.map(id => [id, true]));
};

export const useSettings = () => {
  const navigate = useNavigate();
  
  const [activeTab, setActiveTab] = useState('profile');
  const [voteNotion, setVoteNotion] = useState(false);
  const [voteHealth, setVoteHealth] = useState(false);

  // Visibilité des blocs du dashboard Mental
  const [dashboardVisible, setDashboardVisible] = useState(LOAD_DASHBOARD_VISIBLE);

  const { 
    userProfile = {}, 
    cardColors = {}, setCardColors, 
    cardGlows = {}, setCardGlows,
    theme, setTheme,
    logout 
  } = useAppContext();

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

  const handleDashboardVisibleChange = (id, value) => {
    setDashboardVisible(prev => {
      const next = { ...prev, [id]: value };
      localStorage.setItem('dashboard_visible', JSON.stringify(next));
      return next;
    });
  };

  const handleLogout = () => {
    if (window.confirm('Êtes-vous sûr de vouloir vous déconnecter ?')) {
      if (logout) logout();
      navigate('/');
    }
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
    if (window.confirm('⚠️ ACTION IRRÉVERSIBLE. Toutes vos données locales seront supprimées. Continuer ?')) {
      localStorage.clear();
      window.location.href = '/';
    }
  };

  return {
    activeTab, handleTabChange,
    voteNotion, setVoteNotion,
    voteHealth, setVoteHealth,
    userProfile, cardColors, cardGlows, theme,
    handleColorChange, handleGlowChange, handleThemeChange,
    dashboardVisible, handleDashboardVisibleChange,
    handleLogout, handleExportData, handleDeleteAccount,
  };
};