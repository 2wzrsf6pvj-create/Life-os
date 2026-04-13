import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ICONS } from '../../../utils/icons';
import Card from '../../ui/Card';

const { Brain, Timer, Zap, Target, PenTool, BookOpen } = ICONS;

export const MentalCard = ({ data = {} }) => {
  const navigate = useNavigate();

  const handleDeepLink = (e, tabId) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(`/mental?tab=${tabId}`);
  };

  return (
    <Card title="Mental OS" icon={<Brain />} color="purple" to="/mental">
      <div className="flex flex-col h-full mt-2 gap-3">
        
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-slate-900 dark:bg-slate-700 text-white rounded-md transition-colors duration-300">
              <Timer size={14} />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-800 dark:text-slate-100 transition-colors duration-300">{data?.deepWorkTime || '0h00'}</div>
              <div className="text-[9px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider transition-colors duration-300">Deep Work</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-right">
              <div className="text-sm font-bold text-slate-800 dark:text-slate-100 transition-colors duration-300">{data?.mood || '😁'}</div>
              <div className="text-[9px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider transition-colors duration-300">Humeur</div>
            </div>
            <div className="p-1.5 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400 rounded-md transition-colors duration-300">
              <Zap size={14} />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 flex-1 justify-end relative z-20">
          {[
            { id: 'dojo',    icon: Target,   color: 'text-purple-500 dark:text-purple-400', label: 'Dojo',          count: data?.flashcardsDue || 0, unit: 'à réviser', urgent: (data?.flashcardsDue || 0) > 0, hover: 'hover:border-purple-200 dark:hover:border-purple-700/50' },
            { id: 'journal', icon: PenTool,  color: 'text-blue-500 dark:text-blue-400',     label: 'Journal Intime', count: data?.journalCount   || 0, unit: 'entrées',   urgent: false,                          hover: 'hover:border-blue-200 dark:hover:border-blue-700/50'   },
            { id: 'library', icon: BookOpen, color: 'text-emerald-500 dark:text-emerald-400', label: 'La Matrice',  count: data?.libraryCount   || 0, unit: 'livres',    urgent: false,                          hover: 'hover:border-emerald-200 dark:hover:border-emerald-700/50' },
          ].map(({ id, icon: Icon, color, label, count, unit, urgent, hover }) => (
            <button
              key={label}
              type="button"
              onClick={(e) => handleDeepLink(e, id)}
              className={`flex items-center justify-between p-2 rounded-xl border border-slate-100 dark:border-slate-700/50 bg-slate-50 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-700/60 ${hover} transition-all duration-300 group cursor-pointer shadow-sm hover:shadow-md dark:shadow-none text-left w-full`}
            >
              <div className="flex items-center gap-2">
                <Icon size={14} className={`${color} transition-colors duration-300`} />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors duration-300">{label}</span>
              </div>
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded transition-colors duration-300 ${urgent ? 'bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-400 animate-pulse' : 'bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 group-hover:bg-purple-200 dark:group-hover:bg-purple-800/60'}`}>
                {count} {unit}
              </span>
            </button>
          ))}
        </div>
        
      </div>
    </Card>
  );
};