import React, { useState, useEffect } from 'react';
import { Trophy, Brain, CheckCircle2, Sparkles } from 'lucide-react';

const DailyReview = ({ handleArchiveDay }) => {
  // Sauvegarde temporaire pour ne pas perdre tes notes si tu changes d'onglet
  const [wins, setWins] = useState(() => JSON.parse(localStorage.getItem('life_os_daily_wins')) || ["", "", ""]);
  const [brainDump, setBrainDump] = useState(() => localStorage.getItem('life_os_brain_dump') || "");

  useEffect(() => {
    localStorage.setItem('life_os_daily_wins', JSON.stringify(wins));
    localStorage.setItem('life_os_brain_dump', brainDump);
  }, [wins, brainDump]);

  const updateWin = (index, value) => {
    const newWins = [...wins];
    newWins[index] = value;
    setWins(newWins);
  };

  const onArchive = () => {
    handleArchiveDay();
    setWins(["", "", ""]);
    setBrainDump("");
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* HEADER AVEC EFFET AU SURVOL */}
      <div className="group bg-slate-900 dark:bg-slate-950 text-white p-8 rounded-[2rem] border border-slate-800 dark:border-slate-800/50 shadow-xl dark:shadow-black/40 relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-slate-900/20 dark:hover:shadow-black/60 cursor-default">
        <Sparkles className="absolute top-4 right-4 text-amber-400 opacity-20 transition-all duration-700 group-hover:scale-125 group-hover:rotate-12 group-hover:opacity-40" size={120} />
        <h2 className="text-3xl font-black mb-2 relative z-10">Bilan Quotidien</h2>
        <p className="text-slate-400 font-bold relative z-10">Videz votre esprit, célébrez vos victoires, et clôturez la journée.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* --- MES 3 VICTOIRES --- */}
        <div className="bg-white dark:bg-slate-900/80 p-6 md:p-8 rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg dark:hover:shadow-black/30 hover:border-slate-300 dark:hover:border-slate-700 group/card">
          <h3 className="text-xl font-black text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-6 transition-colors">
            <Trophy size={20} className="text-amber-500 transition-transform duration-300 group-hover/card:scale-110 group-hover/card:rotate-12"/> 
            Mes 3 Victoires du jour
          </h3>
          <p className="text-xs font-bold text-slate-400 dark:text-slate-500 mb-4 transition-colors">Même les petites avancées comptent.</p>
          
          <div className="space-y-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-3 group/input">
                
                {/* Pastille Numéro */}
                <div className="w-8 h-8 rounded-full bg-amber-50 dark:bg-amber-900/20 text-amber-500 dark:text-amber-400 border border-amber-100 dark:border-amber-900/50 flex items-center justify-center font-black text-sm shrink-0 transition-all duration-300 group-focus-within/input:bg-amber-400 dark:group-focus-within/input:bg-amber-500 group-focus-within/input:text-white group-focus-within/input:shadow-md dark:group-focus-within/input:border-transparent">
                  {i + 1}
                </div>
                
                {/* Champ de texte */}
                <input 
                  type="text" 
                  value={wins[i]}
                  onChange={(e) => updateWin(i, e.target.value)}
                  placeholder={`Victoire n°${i + 1}...`}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 dark:text-slate-200 transition-all focus:outline-none focus:ring-2 focus:ring-amber-400 dark:focus:ring-amber-500/50 focus:bg-white dark:focus:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800/80 focus:hover:bg-white dark:focus:hover:bg-slate-900 placeholder:text-slate-400 dark:placeholder:text-slate-600 shadow-sm"
                />
              </div>
            ))}
          </div>
        </div>

        {/* --- LE VIDE-TÊTE --- */}
        <div className="bg-white dark:bg-slate-900/80 p-6 md:p-8 rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg dark:hover:shadow-black/30 hover:border-slate-300 dark:hover:border-slate-700 flex flex-col group/card">
          <h3 className="text-xl font-black text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-6 transition-colors">
            <Brain size={20} className="text-indigo-500 dark:text-indigo-400 transition-transform duration-300 group-hover/card:scale-110"/> 
            Le Vide-Tête
          </h3>
          <p className="text-xs font-bold text-slate-400 dark:text-slate-500 mb-4 transition-colors">Des pensées qui tournent en boucle ? Notez tout ici.</p>
          
          <textarea 
            value={brainDump}
            onChange={(e) => setBrainDump(e.target.value)}
            placeholder="Je dois penser à rappeler le courtier pour l'affaire de République..."
            className="w-full flex-1 min-h-[150px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 text-sm font-bold text-slate-700 dark:text-slate-200 transition-all focus:outline-none focus:ring-2 focus:ring-indigo-400 dark:focus:ring-indigo-500/50 focus:bg-white dark:focus:bg-slate-900 resize-none hover:bg-slate-100 dark:hover:bg-slate-800/80 focus:hover:bg-white dark:focus:hover:bg-slate-900 shadow-inner focus:shadow-md placeholder:text-slate-400 dark:placeholder:text-slate-600"
          ></textarea>
        </div>

      </div>

      {/* --- LE BOUTON DE CLÔTURE DÉFINITIF --- */}
      <div className="pt-4 pb-12 flex justify-center">
        <button 
          onClick={onArchive}
          className="flex items-center gap-3 px-8 py-5 bg-slate-900 dark:bg-indigo-600 text-white font-black rounded-2xl shadow-xl shadow-slate-900/20 dark:shadow-indigo-900/20 hover:bg-slate-800 dark:hover:bg-indigo-500 hover:scale-105 active:scale-95 transition-all group"
        >
          <CheckCircle2 size={24} className="text-emerald-400 dark:text-white transition-transform group-hover:scale-125" />
          Clôturer et archiver ma journée
        </button>
      </div>
      
    </div>
  );
};

export default DailyReview;