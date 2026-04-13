import React from 'react';
import { Shield, Crosshair, Zap, Plus, Trash2 } from 'lucide-react';
import { getRuleColor } from './protocolUtils';

const StrategyPanel = ({ strategy, isEditing, updateObjective, updateRule, addRule, deleteRule }) => {
  return (
    <div className="flex flex-col gap-6">
      <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 ml-2 flex items-center gap-2">
        <Shield size={16} className="text-red-700" /> Directives Biomécaniques
      </h3>

      <div className="bg-slate-900 text-white rounded-[2rem] p-8 shadow-xl border border-slate-800 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-red-900/30 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />

        <div className="relative z-10 space-y-6">
          <div>
            <div className="flex items-center gap-2 text-red-500 mb-2">
              <Crosshair size={16} />
              <span className="text-[10px] font-bold uppercase tracking-widest">Objectif Principal</span>
            </div>
            {isEditing ? (
              <textarea
                value={strategy.objective}
                onChange={(e) => updateObjective(e.target.value)}
                className="w-full bg-slate-800/50 border border-slate-700 rounded-xl p-3 text-sm font-medium text-slate-200 outline-none focus:border-red-500 resize-none h-24"
              />
            ) : (
              <p className="text-sm font-medium text-slate-300 leading-relaxed">{strategy.objective}</p>
            )}
          </div>

          <div className="w-full h-px bg-white/10" />

          <div className="space-y-4">
            {(strategy.rules || []).map((rule) => (
              <div key={rule.id} className="flex gap-3 relative">
                <div className={`mt-0.5 shrink-0 ${getRuleColor(rule.id)}`}>
                  <Zap size={16} />
                </div>
                <div className="flex-1">
                  {isEditing ? (
                    <div className="space-y-2 mb-4">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={rule.title}
                          onChange={(e) => updateRule(rule.id, 'title', e.target.value)}
                          className="w-full bg-slate-800/50 border border-slate-700 rounded-lg p-2 text-sm font-bold text-white outline-none focus:border-red-500"
                        />
                        <button onClick={() => deleteRule(rule.id)} className="p-2 text-slate-500 hover:text-red-400 bg-slate-800/50 rounded-lg shrink-0 cursor-pointer">
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <textarea
                        value={rule.desc}
                        onChange={(e) => updateRule(rule.id, 'desc', e.target.value)}
                        className="w-full bg-slate-800/50 border border-slate-700 rounded-lg p-2 text-xs text-slate-300 outline-none focus:border-red-500 resize-none h-16"
                      />
                    </div>
                  ) : (
                    <>
                      <h4 className="text-sm font-bold">{rule.title}</h4>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">{rule.desc}</p>
                    </>
                  )}
                </div>
              </div>
            ))}

            {isEditing && (
              <button onClick={addRule} className="w-full py-3 mt-2 bg-slate-800 border border-slate-700 border-dashed rounded-xl text-xs font-bold text-slate-400 hover:text-white hover:border-slate-500 transition-colors flex items-center justify-center gap-2 cursor-pointer">
                <Plus size={14} /> Ajouter une Règle
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StrategyPanel;