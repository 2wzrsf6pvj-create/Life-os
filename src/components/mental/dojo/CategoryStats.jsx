import React from 'react';

// AMÉLIORATION 1 : Valeur par défaut pour éviter le crash (flashcards = [])
const CategoryStats = ({ flashcards = [] }) => {
  const catMap = {};
  
  flashcards.forEach(c => {
    const tags = c.tags || [c.category || 'General'];
    tags.forEach(tag => {
      if (!catMap[tag]) catMap[tag] = { total: 0, levelSum: 0, due: 0 };
      catMap[tag].total++;
      catMap[tag].levelSum += (c.level || 1);
      if (c.nextReview <= Date.now() && !c.suspended) catMap[tag].due++;
    });
  });

  const cats = Object.entries(catMap).sort((a, b) => b[1].total - a[1].total);
  
  if (!cats.length) return <p className="text-slate-400 dark:text-slate-500 text-sm text-center py-8 transition-colors">Aucune carte.</p>;
  
  return (
    <div className="space-y-3">
      {/* AMÉLIORATION 2 : Récupération de l'index pour animer en cascade */}
      {cats.map(([tag, data], index) => {
        const avg = data.levelSum / data.total;
        const pct = ((avg - 1) / 6) * 100;
        
        // Plafonnement de l'animation pour les performances (max 1 seconde)
        const delay = Math.min(index * 100, 1000);

        return (
          <div 
            key={tag} 
            style={{ animationDelay: `${delay}ms` }}
            className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 hover:border-purple-100 dark:hover:border-purple-800/50 transition-all shadow-sm animate-in fade-in slide-in-from-bottom-2 [animation-fill-mode:both]"
          >
            <div className="flex justify-between items-center mb-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-slate-700 dark:text-slate-200 uppercase tracking-wide transition-colors">{tag}</span>
                <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded-full font-bold transition-colors">{data.total}</span>
              </div>
              <div className="flex items-center gap-2">
                {data.due > 0 && (
                  <span className="text-[10px] bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-800/50 px-2 py-0.5 rounded-full font-bold animate-pulse transition-colors">
                    {data.due} dues
                  </span>
                )}
                <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 transition-colors">Niv. {avg.toFixed(1)}/7</span>
              </div>
            </div>
            
            <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden transition-colors">
              {/* Animation fluide au remplissage de la barre */}
              <div 
                className="h-full bg-gradient-to-r from-purple-400 to-purple-700 dark:from-purple-500 dark:to-purple-800 rounded-full transition-all duration-1000 ease-out" 
                style={{ width: `${pct}%` }} 
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default CategoryStats;