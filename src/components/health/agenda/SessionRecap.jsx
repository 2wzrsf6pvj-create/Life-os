import React from 'react';
import { Trophy } from 'lucide-react';

// Fix #1 : Formate une date en-CA (YYYY-MM-DD) en affichage français lisible
const formatDateFR = (isoDate) => {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });
};

const SessionRecap = ({ historyForDate }) => {
  // Fix #2 : Garde contre un appel sans données
  if (!historyForDate) return null;

  return (
    <div className="bg-white border border-slate-200/60 p-6 md:p-8 rounded-[2.5rem] shadow-sm">
      <div className="flex items-center gap-4 mb-8 pb-6 border-b border-slate-100">
        <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center shadow-inner shrink-0">
          <Trophy size={32} strokeWidth={2.5} />
        </div>
        <div>
          <h3 className="text-2xl font-black text-slate-900">Mission Accomplie</h3>
          {/* Fix #1 : Date reformatée en français — "lundi 24 janvier 2026" */}
          <p className="text-sm font-medium text-slate-500 mt-1">
            Séance validée le {formatDateFR(historyForDate.date)}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">Performances enregistrées</h4>
        {(historyForDate.exercises || []).map((exo, i) => (
          <div key={i} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="font-bold text-slate-800 mb-2 sm:mb-0">{exo.name}</div>
            <div className="font-mono text-xs font-bold text-slate-600 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-sm text-center">
              {exo.perf}
            </div>
          </div>
        ))}
      </div>

      {historyForDate.note && (
        <div className="mt-6 p-4 bg-amber-50 text-amber-800 rounded-2xl border border-amber-100 text-sm font-medium italic">
          "{historyForDate.note}"
        </div>
      )}
    </div>
  );
};

export default SessionRecap;