import React from 'react';
import { Link } from 'react-router-dom';
import {
  User, Layout, CreditCard, Plug, ArrowLeft, Shield, AlertCircle,
  Smartphone, Palette, Check, Sun, Moon, LogOut, Monitor, Download, Trash2, ExternalLink, BellRing, X,
} from 'lucide-react';

import ProfileTab from '../components/settings/ProfileTab';
import WorkspaceTab from '../components/settings/WorkspaceTab';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { useSettings } from '../hooks/useSettings';
import { COLOR_PALETTES, CUSTOMIZABLE_MODULES } from '../lib/colorPalettes';

const PRO_PLAN = 'pro';

const THEME_COLORS = [
  { id: 'white', bg: 'bg-white', border: 'border-slate-200' },
  { id: 'slate', bg: 'bg-slate-50', border: 'border-slate-300' },
  { id: 'blue', bg: 'bg-blue-50', border: 'border-blue-200' },
  { id: 'emerald', bg: 'bg-emerald-50', border: 'border-emerald-200' },
  { id: 'indigo', bg: 'bg-indigo-50', border: 'border-indigo-200' },
  { id: 'amber', bg: 'bg-amber-50', border: 'border-amber-200' },
  { id: 'rose', bg: 'bg-rose-50', border: 'border-rose-200' }
];

const GLOW_OPTIONS = [
  { id: 'none', class: 'hover:shadow-slate-300/50 hover:border-slate-300', bg: 'bg-slate-300' },
  { id: 'blue', class: 'hover:shadow-blue-400/40 hover:border-blue-300/60', bg: 'bg-blue-400' },
  { id: 'emerald', class: 'hover:shadow-emerald-400/40 hover:border-emerald-300/60', bg: 'bg-emerald-400' },
  { id: 'indigo', class: 'hover:shadow-indigo-400/40 hover:border-indigo-300/60', bg: 'bg-indigo-400' },
  { id: 'amber', class: 'hover:shadow-amber-400/40 hover:border-amber-300/60', bg: 'bg-amber-400' },
  { id: 'rose', class: 'hover:shadow-rose-400/40 hover:border-rose-300/60', bg: 'bg-rose-400' },
];

const CARD_LABELS = {
  health: 'Santé & Physique',
  career: 'Carrière & Business',
  finance: 'Finances & Trésorerie',
  logistics: 'Logistique & Admin',
  network: 'Réseau & Social',
  mental: 'Mental & Esprit'
};


const Settings = () => {
  const {
    activeTab, handleTabChange,
    voteNotion, setVoteNotion,
    voteHealth, setVoteHealth,
    userProfile, cardColors, cardGlows, theme, colorPalette, modulePalettes,
    handleColorChange, handleGlowChange, handleThemeChange, handleColorPaletteChange, handleModulePaletteChange,
    handleLogout, handleExportData, handleDeleteAccount,
    confirmModal, closeConfirmModal,
  } = useSettings();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-sans flex flex-col md:flex-row transition-colors duration-150 animate-in fade-in slide-in-from-bottom-2 duration-300" translate="no">
      
      <aside className="w-full md:w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex-shrink-0 md:min-h-screen flex flex-col transition-colors duration-150 relative">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <Link to="/dashboard" className="w-8 h-8 flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors shadow-sm">
            <ArrowLeft size={16} strokeWidth={2.5} />
          </Link>
          <span className="font-black text-slate-900 dark:text-white tracking-tight text-lg transition-colors">Paramètres</span>
        </div>

        <nav className="p-4 flex flex-row md:flex-col gap-2 overflow-x-auto no-scrollbar flex-1 items-center md:items-stretch">
          {[
            { id: 'profile',     icon: <User size={18} />,             label: 'Profil' },
            { id: 'workspace',   icon: <Layout size={18} />,            label: 'Modules' },
            { id: 'appearance',  icon: <Palette size={18} />,           label: 'Thème' },
            { id: 'billing',     icon: <CreditCard size={18} />,        label: 'Abonnement' },
            { id: 'integrations',icon: <Plug size={18} />,              label: 'Intégrations' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all whitespace-nowrap ${
                activeTab === tab.id 
                  ? 'bg-indigo-50 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 shadow-sm' 
                  : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-300'
              }`}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
          
          <div className="md:hidden w-px h-8 bg-slate-200 dark:bg-slate-700 mx-2 shrink-0 transition-colors" />
          <button 
            onClick={handleLogout} 
            className="flex items-center gap-2 px-4 py-3 md:mt-auto rounded-xl text-sm font-bold text-rose-500 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors shrink-0 md:w-full"
          >
            <LogOut size={18} /> <span className="md:inline">Se déconnecter</span>
          </button>
        </nav>
      </aside>

      <main className="flex-1 p-6 md:p-12 overflow-y-auto">
        <div className="max-w-3xl mx-auto animate-in fade-in duration-300">
          
          {/* ─── PROFIL ─────────────────────────────────────────────── */}
          {activeTab === 'profile' && (
            <>
              <ProfileTab />
              <div className="mt-12 pt-8 border-t border-slate-200 dark:border-slate-800 transition-colors">
                <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2 transition-colors">Sécurité et Données</h3>
                <p className="text-slate-500 dark:text-slate-400 font-medium text-sm mb-6 transition-colors">Gérez vos données locales. Vos informations restent sur cet appareil.</p>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm transition-colors duration-150">
                    <h4 className="font-bold text-slate-800 dark:text-slate-200 mb-1 transition-colors">Sauvegarde locale</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 h-8 transition-colors">Téléchargez une copie JSON de l'intégralité de votre espace.</p>
                    <button onClick={handleExportData} className="w-full flex items-center justify-center gap-2 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-sm rounded-xl transition-colors">
                      <Download size={16} /> Exporter mes données
                    </button>
                  </div>
                  <div className="p-5 bg-rose-50 dark:bg-rose-900/10 border border-rose-200 dark:border-rose-900/30 rounded-2xl shadow-sm transition-colors duration-150">
                    <h4 className="font-bold text-rose-800 dark:text-rose-400 mb-1 transition-colors">Zone de Danger</h4>
                    <p className="text-xs text-rose-600/80 dark:text-rose-400/80 mb-4 h-8 transition-colors">Supprime définitivement tout votre historique et vos paramètres.</p>
                    <button onClick={handleDeleteAccount} className="w-full flex items-center justify-center gap-2 py-2.5 bg-rose-500 hover:bg-rose-600 dark:bg-rose-600 dark:hover:bg-rose-700 text-white font-bold text-sm rounded-xl transition-colors shadow-sm">
                      <Trash2 size={16} /> Effacer mon OS
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ─── WORKSPACE ──────────────────────────────────────────── */}
          {activeTab === 'workspace' && <WorkspaceTab />}

          {/* ─── APPARENCE ──────────────────────────────────────────── */}
          {activeTab === 'appearance' && (
            <div>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-2 transition-colors">Thème & Design</h2>
              <p className="text-slate-500 dark:text-slate-400 font-medium text-sm mb-8 transition-colors">Personnalisez l'environnement visuel de votre OS.</p>

              {/* ═══ SECTION 1 — IDENTITÉ VISUELLE ═══════════════════════ */}
              <div className="sticky top-0 z-20 -mx-6 md:-mx-12 px-6 md:px-12 py-3 bg-slate-50/80 dark:bg-slate-950/80 backdrop-blur-md border-b border-slate-200/60 dark:border-slate-800/60 mb-6">
                <div className="flex items-center gap-2">
                  <Palette size={14} className="text-slate-400 dark:text-slate-500" />
                  <h3 className="font-black text-sm uppercase tracking-widest text-slate-700 dark:text-slate-300">Identité visuelle</h3>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-5 md:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm mb-10 transition-colors duration-150">
                {/* Header : Aperçu vivant + Light/Dark toggle */}
                <div className="flex flex-col lg:flex-row lg:items-center gap-4 mb-6 pb-6 border-b border-slate-100 dark:border-slate-800">
                  {/* Live preview (hérite du data-theme global appliqué sur <html>) */}
                  <div className="flex-1 flex items-center gap-3 flex-wrap min-w-0">
                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 shrink-0">Aperçu</span>
                    <button type="button" className="bg-purple-600 hover:bg-purple-700 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors shadow-sm cursor-default" tabIndex={-1}>
                      Action primaire
                    </button>
                    <span className="text-[10px] font-black uppercase tracking-widest text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/30 border border-purple-200 dark:border-purple-800/50 px-2 py-1 rounded-md">
                      Badge actif
                    </span>
                    <div className="hidden sm:flex items-center gap-2 w-32 shrink-0">
                      <div className="h-1.5 flex-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-purple-400 to-purple-600 rounded-full" style={{ width: '62%' }} />
                      </div>
                      <span className="text-[9px] font-black text-purple-600 dark:text-purple-400">62%</span>
                    </div>
                  </div>

                  {/* Light/Dark toggle aligné à droite */}
                  <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700/50 shrink-0">
                    {[['system', Monitor, 'Système'], ['light', Sun, 'Clair'], ['dark', Moon, 'Sombre']].map(([val, Icon, label]) => (
                      <button key={val} onClick={() => handleThemeChange(val)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${theme === val || (!theme && val === 'system') ? 'bg-white dark:bg-slate-700 text-purple-600 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}>
                        <Icon size={13} /> <span className="hidden sm:inline">{label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Palette globale — cards gradient-full */}
                <div>
                  <div className="flex items-baseline justify-between mb-3">
                    <h4 className="font-black text-slate-900 dark:text-white text-sm">Palette signature</h4>
                    <p className="text-[10px] font-medium text-slate-400 dark:text-slate-500 hidden sm:block">Hover = voir le nom · clic = appliquer</p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                    {COLOR_PALETTES.map(palette => {
                      const isActive = colorPalette === palette.id;
                      return (
                        <button key={palette.id} type="button"
                          data-theme={palette.id}
                          onClick={() => handleColorPaletteChange(palette.id)}
                          title={palette.label + ' — ' + palette.description}
                          className={`group relative aspect-[16/9] rounded-2xl overflow-hidden transition-all cursor-pointer ${
                            isActive
                              ? 'ring-2 ring-offset-2 dark:ring-offset-slate-900 scale-[1.02] shadow-lg'
                              : 'hover:scale-[1.02] hover:shadow-md ring-1 ring-black/5 dark:ring-white/5'
                          }`}
                          style={isActive ? { '--tw-ring-color': palette.preview } : undefined}>
                          {/* Gradient plein 300 → 500 → 700 via CSS vars */}
                          <div className="absolute inset-0"
                            style={{ background: 'linear-gradient(135deg, var(--brand-400), var(--brand-600) 60%, var(--brand-800))' }} />
                          {/* Overlay subtil au hover pour lisibilité */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
                          {/* Label + checkmark */}
                          <div className="absolute inset-x-0 bottom-0 p-3 flex items-end justify-between">
                            <span className="text-sm font-black text-white drop-shadow-sm">{palette.label}</span>
                            {isActive && (
                              <span className="inline-flex items-center justify-center w-5 h-5 bg-white/95 rounded-full shadow-md">
                                <Check size={11} strokeWidth={3.5} style={{ color: palette.preview }} />
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* ═══ SECTION 2 — COULEUR PAR MODULE ══════════════════════ */}
              <div className="sticky top-0 z-20 -mx-6 md:-mx-12 px-6 md:px-12 py-3 bg-slate-50/80 dark:bg-slate-950/80 backdrop-blur-md border-b border-slate-200/60 dark:border-slate-800/60 mb-6">
                <div className="flex items-center gap-2">
                  <Layout size={14} className="text-slate-400 dark:text-slate-500" />
                  <h3 className="font-black text-sm uppercase tracking-widest text-slate-700 dark:text-slate-300">Couleur par module</h3>
                  <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 hidden sm:inline">· Override la palette globale pour un module</span>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm mb-10 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden transition-colors duration-150">
                {CUSTOMIZABLE_MODULES.map(mod => {
                  const override = modulePalettes[mod.id] ?? null;
                  return (
                    <div key={mod.id} className="flex items-center gap-4 px-5 py-4 hover:bg-slate-50/40 dark:hover:bg-slate-800/20 transition-colors">
                      {/* Left : emoji + label */}
                      <div className="flex items-center gap-2 min-w-0 w-32 shrink-0">
                        <span className="text-lg shrink-0">{mod.emoji}</span>
                        <span className="font-black text-sm text-slate-800 dark:text-slate-200 truncate">{mod.label}</span>
                      </div>

                      {/* Right : 7 pastilles circulaires */}
                      <div className="flex items-center gap-1.5 flex-1 flex-wrap">
                        {/* Auto pastille — pattern diagonal */}
                        <button type="button"
                          onClick={() => handleModulePaletteChange(mod.id, null)}
                          title="Auto — suit la palette globale"
                          className={`relative w-7 h-7 rounded-full transition-all cursor-pointer shrink-0 ${
                            override == null
                              ? 'ring-2 ring-slate-900 dark:ring-white ring-offset-2 dark:ring-offset-slate-900 scale-110'
                              : 'hover:scale-110 opacity-60 hover:opacity-100'
                          }`}
                          style={{
                            background: 'repeating-linear-gradient(45deg, rgb(148 163 184), rgb(148 163 184) 2px, rgb(226 232 240) 2px, rgb(226 232 240) 4px)',
                          }}>
                          {override == null && (
                            <span className="absolute inset-0 flex items-center justify-center text-[8px] font-black text-white drop-shadow">A</span>
                          )}
                        </button>

                        {/* Palette pastilles */}
                        {COLOR_PALETTES.map(palette => {
                          const isActive = override === palette.id;
                          return (
                            <button key={palette.id} type="button"
                              onClick={() => handleModulePaletteChange(mod.id, palette.id)}
                              title={palette.label}
                              className={`relative w-7 h-7 rounded-full transition-all cursor-pointer shrink-0 ring-1 ring-black/10 dark:ring-white/10 ${
                                isActive
                                  ? 'ring-2 ring-offset-2 dark:ring-offset-slate-900 scale-110 shadow-md'
                                  : 'hover:scale-110 opacity-70 hover:opacity-100'
                              }`}
                              style={{
                                backgroundColor: palette.preview,
                                ...(isActive ? { '--tw-ring-color': palette.preview } : {}),
                              }}>
                              {isActive && (
                                <Check size={11} strokeWidth={3.5} className="absolute inset-0 m-auto text-white drop-shadow" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {/* Badge droit : Auto (Global) OU Reset */}
                      <div className="shrink-0">
                        {override == null ? (
                          <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">
                            Auto
                          </span>
                        ) : (
                          <button type="button"
                            onClick={() => handleModulePaletteChange(mod.id, null)}
                            title="Réinitialiser"
                            className="p-1.5 text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg transition-colors cursor-pointer">
                            <X size={13} strokeWidth={2.5} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* ═══ SECTION 3 — PERSONNALISATION DASHBOARD ══════════════ */}
              <div className="sticky top-0 z-20 -mx-6 md:-mx-12 px-6 md:px-12 py-3 bg-slate-50/80 dark:bg-slate-950/80 backdrop-blur-md border-b border-slate-200/60 dark:border-slate-800/60 mb-6">
                <div className="flex items-center gap-2">
                  <Smartphone size={14} className="text-slate-400 dark:text-slate-500" />
                  <h3 className="font-black text-sm uppercase tracking-widest text-slate-700 dark:text-slate-300">Personnalisation du Dashboard</h3>
                  <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 hidden sm:inline">· Fond & halo des cartes du dashboard</span>
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {Object.keys(CARD_LABELS).map((cardId) => {
                  const currentColor = cardColors[cardId] || 'bg-white';
                  const currentGlow  = cardGlows[cardId]  || GLOW_OPTIONS[0].class;
                  return (
                    <div key={cardId} className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex items-center justify-between gap-4 transition-colors duration-150">
                      <div className="flex-1">
                        <h3 className="font-black text-slate-800 dark:text-slate-200 text-sm mb-4 transition-colors">{CARD_LABELS[cardId]}</h3>
                        <div className="mb-3 flex items-center gap-2">
                          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-10 shrink-0 transition-colors">Fond</span>
                          <div className="flex flex-wrap gap-1.5">
                            {THEME_COLORS.map(t => (
                              <button key={`bg-${t.id}`} onClick={() => handleColorChange(cardId, t.bg)}
                                className={`w-6 h-6 rounded-full border flex items-center justify-center transition-all ${t.bg} ${t.border} ${currentColor === t.bg ? 'ring-2 ring-purple-500 ring-offset-1 dark:ring-offset-slate-900 scale-110' : 'hover:scale-110 opacity-70'} ${t.id === 'white' && 'dark:bg-slate-800 dark:border-slate-700'}`}>
                                {currentColor === t.bg && <Check size={10} strokeWidth={4} className={t.id === 'white' ? 'text-slate-400' : 'text-slate-700'} />}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-10 shrink-0 transition-colors">Halo</span>
                          <div className="flex flex-wrap gap-1.5">
                            {GLOW_OPTIONS.map(glow => (
                              <button key={`glow-${glow.id}`} onClick={() => handleGlowChange(cardId, glow.class)}
                                className={`w-5 h-5 rounded-md transition-all shadow-sm border border-black/5 dark:border-white/5 ${glow.bg} ${currentGlow === glow.class ? 'ring-2 ring-slate-800 dark:ring-white ring-offset-1 dark:ring-offset-slate-900 scale-110 opacity-100' : 'hover:scale-110 opacity-50'}`} />
                            ))}
                          </div>
                        </div>
                      </div>
                      <div className="shrink-0 flex flex-col items-center justify-center pl-4 border-l border-slate-100 dark:border-slate-800 transition-colors">
                        <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 transition-colors">Aperçu</span>
                        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-500 cursor-default ${currentColor} ${currentGlow} ${currentColor === 'bg-white' ? 'border border-slate-200 shadow-sm dark:bg-slate-800 dark:border-slate-700' : 'border border-transparent'}`}>
                          <Layout size={20} className={currentColor === 'bg-white' ? 'text-slate-300 dark:text-slate-500' : 'text-slate-600 dark:text-slate-400'} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ─── ABONNEMENT ─────────────────────────────────────────── */}
          {activeTab === 'billing' && (
            <div>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-6 transition-colors">Votre Abonnement</h2>
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 md:p-8 mb-6 relative overflow-hidden transition-colors duration-150">
                <div className="absolute top-0 right-0 w-32 h-32 bg-slate-50 dark:bg-slate-800/50 rounded-bl-full -z-10 transition-colors duration-150" />
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-md text-[10px] font-black uppercase tracking-widest mb-3 border border-slate-200 dark:border-slate-700 transition-colors">
                      Plan Actuel
                    </div>
                    <h3 className="text-3xl font-black text-slate-900 dark:text-white mb-2 transition-colors">
                      {userProfile?.plan === PRO_PLAN ? 'Pro' : 'Fondation'}
                      <span className="text-lg text-slate-400 dark:text-slate-500 font-medium transition-colors">
                        {userProfile?.plan === PRO_PLAN ? ' / 14,90€' : ' / Gratuit'}
                      </span>
                    </h3>
                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400 max-w-sm transition-colors">
                      {userProfile?.plan === PRO_PLAN
                        ? 'Tous les modules sont débloqués. Vous exploitez 100% de la matrice.'
                        : 'Accès limité à la sphère personnelle. Les modules Business sont verrouillés.'}
                    </p>
                  </div>
                  <div className="flex shrink-0">
                    {userProfile?.plan === PRO_PLAN ? (
                      <a href="https://billing.stripe.com/p/login/test_123" target="_blank" rel="noreferrer"
                        className="px-6 py-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-all border border-slate-200 dark:border-slate-700 text-center flex items-center justify-center gap-2">
                        <ExternalLink size={16} /> Gérer mon abonnement
                      </a>
                    ) : (
                      <Link to="/pricing"
                        className="px-6 py-3 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition-all shadow-md text-center flex items-center justify-center gap-2">
                        <Shield size={16} /> Passer en Pro
                      </Link>
                    )}
                  </div>
                </div>
              </div>
              {userProfile?.plan !== PRO_PLAN && (
                <div className="bg-amber-50 dark:bg-amber-900/10 rounded-2xl border border-amber-200 dark:border-amber-900/30 p-6 flex items-start gap-4 transition-colors duration-150">
                  <AlertCircle className="text-amber-600 dark:text-amber-500 shrink-0 mt-0.5" size={20} />
                  <div>
                    <h4 className="font-bold text-amber-900 dark:text-amber-500 text-sm mb-1 transition-colors">Mettez à niveau pour débloquer la Trésorerie</h4>
                    <p className="text-xs font-medium text-amber-700/80 dark:text-amber-500/80 leading-relaxed transition-colors">Le module Finance, le CRM Carrière et la gestion d'Investissements nécessitent le plan Pro.</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ─── INTÉGRATIONS ───────────────────────────────────────── */}
          {activeTab === 'integrations' && (
            <div>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-2 transition-colors">Intégrations</h2>
              <p className="text-slate-500 dark:text-slate-400 font-medium text-sm mb-6 transition-colors">Connectez vos outils existants pour alimenter votre OS automatiquement.</p>
              <div className="grid gap-4">
                {[
                  { key: 'health', vote: voteHealth, setVote: setVoteHealth, icon: <Smartphone size={24} className="text-slate-400 dark:text-slate-500" />, title: 'Apple Health / Google Fit', desc: 'Synchronisez vos pas et votre sommeil avec le module Santé.' },
                  { key: 'notion', vote: voteNotion, setVote: setVoteNotion, icon: <span className="font-black text-slate-400 dark:text-slate-500 text-xl">N</span>, title: 'Notion / Anytype', desc: "Importez vos bases de données dans l'Atelier." },
                ].map(item => (
                  <div key={item.key} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors duration-150">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-slate-50 dark:bg-slate-800 rounded-xl flex items-center justify-center border border-slate-100 dark:border-slate-700 transition-colors">
                        {item.icon}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-slate-900 dark:text-white transition-colors">{item.title}</h3>
                          <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md border bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/50">
                            Planifié
                          </span>
                        </div>
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 transition-colors">{item.desc}</p>
                      </div>
                    </div>
                    <button onClick={() => item.setVote(true)} disabled={item.vote}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${item.vote ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>
                      {item.vote ? <><Check size={14} /> Demande enregistrée</> : <><BellRing size={14} /> M'avertir de la sortie</>}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </main>

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={closeConfirmModal}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmLabel={confirmModal.confirmLabel}
        danger={confirmModal.danger}
      />
    </div>
  );
};

export default Settings;