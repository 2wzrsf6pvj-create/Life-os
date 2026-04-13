import React, { useRef } from 'react';
import { ICONS } from '../../utils/icons';
import { Link } from 'react-router-dom';
import { THEMES } from '../../utils/networkUtils';

const { Users, ArrowLeft, DownloadCloud, UploadCloud } = ICONS;

const NetworkHeader = ({ activeTab, setActiveTab, onExport, onImport }) => {
  const fileInputRef = useRef(null);

  return (
    <div className="pt-8 md:pt-10 mb-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">

        <div className="flex items-center gap-4">
          <Link to="/dashboard" title="Retour au Tableau de Bord" aria-label="Retour au tableau de bord"
            className="shrink-0 flex items-center justify-center p-2.5 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-slate-500 dark:text-slate-400">
            <ArrowLeft size={20} />
          </Link>

          <div>
            <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
              <div className="bg-indigo-50 dark:bg-indigo-900/20 p-2 rounded-xl text-indigo-600 dark:text-indigo-400 shadow-sm">
                <Users size={28} strokeWidth={2.5} />
              </div>
              Réseau
            </h2>
            <div className="flex items-center gap-3 mt-2">
              <p className="text-slate-500 dark:text-slate-400 font-medium">Gérez votre entourage.</p>
              <div className="flex items-center gap-1 border-l border-slate-200 dark:border-slate-700 pl-3">
                <button type="button" onClick={onExport}
                  title="Exporter la sauvegarde JSON" aria-label="Exporter la sauvegarde JSON"
                  className="p-1.5 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-lg transition-colors cursor-pointer">
                  <DownloadCloud size={16} />
                </button>
                <button type="button" onClick={() => fileInputRef.current?.click()}
                  title="Importer une sauvegarde" aria-label="Importer une sauvegarde JSON"
                  className="p-1.5 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-lg transition-colors cursor-pointer">
                  <UploadCloud size={16} />
                </button>
                <input type="file" ref={fileInputRef} onChange={onImport} accept=".json" className="hidden" />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-slate-100/80 dark:bg-slate-800/80 p-1.5 rounded-2xl flex w-full md:w-auto border border-slate-200/50 dark:border-slate-700/50">
          {Object.keys(THEMES).map(key => (
            <button key={key} type="button" onClick={() => setActiveTab(key)}
              className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 ${
                activeTab === key
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm ring-1 ring-black/5 dark:ring-white/10'
                  : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
              }`}>
              <div className={`w-2 h-2 rounded-full ${activeTab === key ? THEMES[key].dot : 'bg-slate-300 dark:bg-slate-600'}`} />
              {THEMES[key].label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default NetworkHeader;