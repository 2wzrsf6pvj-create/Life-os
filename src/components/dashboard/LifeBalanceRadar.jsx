import React from 'react';
import { 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer 
} from 'recharts';

// Le composant reçoit désormais "data" en paramètre depuis ton Dashboard
const LifeBalanceRadar = ({ data }) => {
  return (
    <div className="bg-[#0A192F] rounded-3xl p-6 shadow-xl border border-slate-800/50 w-full h-[350px] flex flex-col relative overflow-hidden">
      
      {/* Effet de lueur (Glow) subtil en arrière-plan (bleu Structura) */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-32 bg-[#3a84df] opacity-10 blur-3xl pointer-events-none"></div>

      <div className="flex justify-between items-center mb-2 z-10">
        <h3 className="text-[#e2e8f0] font-bold text-lg tracking-wide">Équilibre Global</h3>
        <span className="text-[#ec4899] text-xs font-black uppercase tracking-widest bg-[#ec4899]/10 px-3 py-1 rounded-full">
          Live
        </span>
      </div>
      
      <p className="text-[#e2e8f0]/80 text-xs mb-4 z-10">Répartition de l'énergie sur tes 6 piliers</p>

      {/* Le conteneur du graphique qui s'adapte à la taille */}
      <div className="flex-1 w-full h-full z-10">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
            
            {/* La grille en toile d'araignée */}
            <PolarGrid stroke="#334155" /> 
            
            {/* Les labels (Santé, Finance...) */}
            <PolarAngleAxis 
              dataKey="subject" 
              tick={{ fill: '#cbd5e1', fontSize: 11, fontWeight: 600 }} 
            />
            
            {/* L'échelle invisible de 0 à 100 */}
            <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
            
            {/* La forme de tes résultats */}
            <Radar
              name="Mon Score"
              dataKey="score"
              stroke="#3a84df"
              strokeWidth={2}
              fill="#3a84df"
              fillOpacity={0.25}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default LifeBalanceRadar;