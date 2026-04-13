import React from 'react';

// FIX : valeur par défaut ajoutée — history={} évite un crash si la prop est undefined
const Heatmap = ({ history = {} }) => {
  const WEEKS = 26;
  const days  = [];
  const now   = new Date();
  now.setHours(0, 0, 0, 0);

  for (let i = WEEKS * 7 - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    days.push({ key, count: history[key] || 0, month: d.getMonth() });
  }

  const max = Math.max(1, ...days.map(d => d.count));

  const getColor = (count) => {
    if (!count) return 'bg-slate-100 dark:bg-slate-800';
    const r = count / max;
    if (r < 0.25) return 'bg-purple-200 dark:bg-purple-900/60';
    if (r < 0.5)  return 'bg-purple-400 dark:bg-purple-700';
    if (r < 0.75) return 'bg-purple-600 dark:bg-purple-500';
    return 'bg-purple-800 dark:bg-purple-400';
  };

  const MONTHS = ['Jan','Fev','Mar','Avr','Mai','Jun','Jul','Aou','Sep','Oct','Nov','Dec'];
  const WDAYS  = ['L','','M','','V','','D'];

  return (
    <div className="overflow-x-auto pb-2">
      <div className="flex gap-1 mb-1 pl-5">
        {Array.from({ length: WEEKS }).map((_, wi) => {
          const d    = days[wi * 7];
          const prev = days[(wi - 1) * 7];
          const show = wi === 0 || (prev && prev.month !== d.month);
          return (
            <div key={wi} className="w-3 text-[8px] text-slate-400 dark:text-slate-500 font-bold transition-colors">
              {show ? MONTHS[d.month] : ''}
            </div>
          );
        })}
      </div>

      <div className="flex gap-1">
        <div className="flex flex-col gap-1 mr-1">
          {WDAYS.map((d, i) => (
            <div key={i} className="w-3 h-3 text-[8px] text-slate-400 dark:text-slate-500 font-bold flex items-center justify-end transition-colors">
              {d}
            </div>
          ))}
        </div>

        {Array.from({ length: WEEKS }).map((_, wi) => (
          <div key={wi} className="flex flex-col gap-1">
            {Array.from({ length: 7 }).map((_, di) => {
              const day = days[wi * 7 + di];
              if (!day) return <div key={di} className="w-3 h-3" />;
              return (
                <div
                  key={di}
                  title={`${day.key}: ${day.count} rev.`}
                  className={`w-3 h-3 rounded-sm ${getColor(day.count)} hover:ring-1 hover:ring-purple-400 cursor-default transition-colors`}
                />
              );
            })}
          </div>
        ))}
      </div>

      <div className="flex items-center gap-1.5 mt-3 justify-end">
        <span className="text-[9px] text-slate-400 dark:text-slate-500 font-bold transition-colors">Moins</span>
        {['bg-slate-100 dark:bg-slate-800','bg-purple-200 dark:bg-purple-900/60','bg-purple-400 dark:bg-purple-700','bg-purple-600 dark:bg-purple-500','bg-purple-800 dark:bg-purple-400'].map((c, i) => (
          <div key={i} className={`w-3 h-3 rounded-sm ${c} transition-colors`} />
        ))}
        <span className="text-[9px] text-slate-400 dark:text-slate-500 font-bold transition-colors">Plus</span>
      </div>
    </div>
  );
};

export default Heatmap;