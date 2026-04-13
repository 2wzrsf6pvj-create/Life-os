import React, { useState } from 'react';
import { Layout, AlertCircle, Settings, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppContext } from '../../context/AppContext';

const MODULE_CONFIG = {
  health:    { name: 'Santé & Physique',        hint: 'Corps, sport, sommeil, énergie.',          blocks: [] },
  career:    { name: 'Carrière & Opérationnel', hint: 'Projets, objectifs, performance.',          blocks: [] },
  finance:   { name: 'Finances & Trésorerie',   hint: 'Budget, investissements, dépenses.',        blocks: [] },
  logistics: {
    name: 'Logistique Quotidienne',
    hint: 'Tâches, courses, repas et souhaits.',
    blocks: [
      { id: 'tasks',   label: 'Tâches',            desc: 'Urgences, maintenance et démarches admin', icon: '✅' },
      { id: 'courses', label: 'Courses & Menu',     desc: 'Liste de courses et menu de la semaine',   icon: '🛒' },
      { id: 'wish',    label: 'Liste de souhaits',  desc: 'Achats planifiés et priorités',            icon: '🎁' },
    ],
  },
  network:   { name: 'Réseau & Contacts',       hint: 'Relations, suivi, opportunités.',           blocks: [] },
  mental: {
    name: 'Mental & Discipline',
    hint: 'Apprentissage, journal, focus, croyances.',
    blocks: [
      { id: 'weekly',  label: 'Semaine en cours', desc: 'Objectifs hebdo et statistiques', icon: '📊' },
      { id: 'inbox',   label: 'Boîte à Pensées',  desc: 'Brain dump et clôture de journée', icon: '🧠' },
      { id: 'lab',     label: 'Reprogrammation',  desc: 'Croyance limitante en cours',      icon: '🔬' },
      { id: 'journal', label: 'Dernière entrée',  desc: 'Aperçu de la dernière note',       icon: '📓' },
      { id: 'timer',   label: 'Pomodoro',         desc: 'Timer focus étendu',               icon: '⏱️' },
    ],
  },
};

const LOGISTICS_BLOCKS = MODULE_CONFIG.logistics.blocks;

const LOAD_LOGISTICS_VISIBLE = () => {
  try {
    const saved = localStorage.getItem('dashboard_logistics_visible');
    if (saved) {
      const parsed = JSON.parse(saved);
      const missing = LOGISTICS_BLOCKS.filter(b => !(b.id in parsed));
      if (missing.length > 0)
        return { ...parsed, ...Object.fromEntries(missing.map(b => [b.id, true])) };
      return parsed;
    }
  } catch {}
  return Object.fromEntries(LOGISTICS_BLOCKS.map(b => [b.id, true]));
};

const LOAD_DASHBOARD_VISIBLE = () => {
  try {
    const saved = localStorage.getItem('dashboard_visible');
    if (saved) {
      const parsed = JSON.parse(saved);
      const allBlocks = MODULE_CONFIG.mental.blocks;
      const missing = allBlocks.filter(b => !(b.id in parsed));
      if (missing.length > 0)
        return { ...parsed, ...Object.fromEntries(missing.map(b => [b.id, true])) };
      return parsed;
    }
  } catch {}
  return Object.fromEntries(MODULE_CONFIG.mental.blocks.map(b => [b.id, true]));
};

// ── Toggle switch ─────────────────────────────────────────────────────────────
const Toggle = ({ isActive, onToggle, label }) => (
  <button
    type="button"
    onClick={e => { e.stopPropagation(); onToggle(); }}
    aria-label={label}
    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-300 focus:outline-none shrink-0 ${
      isActive ? 'bg-emerald-500 shadow-inner' : 'bg-slate-200 dark:bg-slate-700'
    }`}
  >
    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform duration-300 ${
      isActive ? 'translate-x-6' : 'translate-x-1'
    }`} />
  </button>
);

// ── Modale blocs ──────────────────────────────────────────────────────────────
const BlocksModal = ({ module, cfg, dashboardVisible, onToggleBlock, onClose }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200"
    onClick={e => { if (e.target === e.currentTarget) onClose(); }}
  >
    <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-md border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-200 overflow-hidden">

      {/* Header */}
      <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 dark:border-slate-800">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-0.5">Blocs visibles</p>
          <h3 className="text-lg font-black text-slate-900 dark:text-white">{cfg.name}</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
        >
          <X size={18} strokeWidth={2.5} />
        </button>
      </div>

      {/* Blocs */}
      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {cfg.blocks.map(block => {
          const isVisible = dashboardVisible[block.id] !== false;
          return (
            <div key={block.id}
              className="flex items-center gap-4 px-6 py-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
              <span className="text-2xl leading-none shrink-0">{block.icon}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{block.label}</p>
                <p className="text-xs text-slate-400 dark:text-slate-500 font-medium">{block.desc}</p>
              </div>
              <Toggle
                isActive={isVisible}
                onToggle={() => onToggleBlock(block.id)}
                label={`${isVisible ? 'Masquer' : 'Afficher'} ${block.label}`}
              />
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex items-start gap-2">
        <AlertCircle size={13} className="text-amber-500 dark:text-amber-400 shrink-0 mt-0.5" />
        <p className="text-[11px] text-amber-600/80 dark:text-amber-500/70 font-medium leading-relaxed">
          La position des blocs se gère par glisser-déposer directement sur le dashboard.
        </p>
      </div>

    </div>
  </div>
);

// ── Composant principal ───────────────────────────────────────────────────────
const WorkspaceTab = () => {
  const { modules, setModules } = useAppContext();
  const [dashboardVisible,   setDashboardVisible]   = useState(LOAD_DASHBOARD_VISIBLE);
  const [logisticsVisible,  setLogisticsVisible]  = useState(LOAD_LOGISTICS_VISIBLE);
  const [openModal, setOpenModal] = useState(null); // id du module dont la modale est ouverte

  const handleModuleToggle = (id) => {
    setModules(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleBlockToggle = (moduleId, id) => {
    if (moduleId === 'mental') {
      setDashboardVisible(prev => {
        const next = { ...prev, [id]: prev[id] === false };
        localStorage.setItem('dashboard_visible', JSON.stringify(next));
        return next;
      });
    } else if (moduleId === 'logistics') {
      setLogisticsVisible(prev => {
        const next = { ...prev, [id]: prev[id] === false };
        localStorage.setItem('dashboard_logistics_visible', JSON.stringify(next));
        return next;
      });
    }
  };

  const modKeys = Object.keys(modules || {});

  if (modKeys.length === 0) {
    return (
      <div className="animate-in fade-in duration-300">
        <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-2">Espace de travail</h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">Activez les modules selon vos besoins.</p>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-12 flex flex-col items-center justify-center text-center gap-3">
          <Layout size={32} className="text-slate-300 dark:text-slate-600" />
          <p className="font-bold text-slate-500 dark:text-slate-400 text-sm">Aucun module disponible.</p>
          <Link to="/pricing" className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline">Passer en Pro →</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-in fade-in duration-300">
      <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-2 transition-colors">Modules de l'OS</h2>
      <p className="text-slate-500 dark:text-slate-400 text-sm mb-6 transition-colors">
        Activez les piliers selon vos besoins. La roue ⚙️ permet de configurer les blocs d'un module.
      </p>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm divide-y divide-slate-100 dark:divide-slate-800/60 transition-colors">
        {modKeys.map(id => {
          const cfg       = MODULE_CONFIG[id] ?? { name: id, hint: '', blocks: [] };
          const isActive  = !!modules[id];
          const hasBlocks = cfg.blocks.length > 0;

          return (
            <div key={id} className="flex items-center gap-4 px-6 py-5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors duration-200">
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-slate-900 dark:text-slate-200 transition-colors">{cfg.name}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 transition-colors">{cfg.hint}</p>
              </div>

              {/* Roue config — visible seulement si module actif ET a des blocs */}
              {hasBlocks && isActive && (
                <button
                  type="button"
                  onClick={() => setOpenModal(id)}
                  title={`Configurer les blocs ${cfg.name}`}
                  className="p-2 text-slate-300 dark:text-slate-600 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-xl transition-all cursor-pointer animate-in fade-in duration-200"
                >
                  <Settings size={16} strokeWidth={2} />
                </button>
              )}

              <Toggle
                isActive={isActive}
                onToggle={() => handleModuleToggle(id)}
                label={`${isActive ? 'Désactiver' : 'Activer'} ${cfg.name}`}
              />
            </div>
          );
        })}
      </div>

      {/* Modale blocs */}
      {openModal && MODULE_CONFIG[openModal]?.blocks.length > 0 && (
        <BlocksModal
          module={openModal}
          cfg={MODULE_CONFIG[openModal]}
          dashboardVisible={openModal === 'logistics' ? logisticsVisible : dashboardVisible}
          onToggleBlock={(id) => handleBlockToggle(openModal, id)}
          onClose={() => setOpenModal(null)}
        />
      )}
    </div>
  );
};

export default WorkspaceTab;