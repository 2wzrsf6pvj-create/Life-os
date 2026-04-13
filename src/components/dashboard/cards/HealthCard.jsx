import React from 'react';
import { Activity } from 'lucide-react';
import Card from '../../ui/Card';
import KpiRing from '../../ui/KpiRing';

export const HealthCard = ({ data = {}, weightStart = 85, weightTarget = 75 }) => {
  const weightCurrent = data?.weight || weightStart;

  const hasTarget = weightTarget > 0 && weightTarget !== weightStart;
  const weightProgress = !hasTarget
    ? 0
    : weightStart === weightTarget
      ? 100
      : Math.min(100, Math.max(0, Math.round(((weightStart - weightCurrent) / (weightStart - weightTarget)) * 100)));

  const targetWorkouts = data?.targetWorkouts || 4;
  const workoutsDone = data?.workoutsDone || 0;
  const workoutProgress = targetWorkouts > 0 ? Math.min(100, (workoutsDone / targetWorkouts) * 100) : 0;

  const protein = data?.protein || 0;
  const targetProtein = data?.targetProtein || 180;
  const water = data?.water || 0;
  const targetWater = data?.targetWater || 3;
  const calories = data?.calories || 0;
  const targetCalories = data?.targetCalories || 2500;
  const caloriesProgress = targetCalories > 0 ? Math.min(100, (calories / targetCalories) * 100) : 0;

  return (
    // DARK MODE : Icône adaptée
    <Card title="Physique & Nutrition" icon={<Activity className="text-red-700 dark:text-red-400 transition-colors duration-300" />} color="red" to="/health">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-4">
          {/* DARK MODE : On passe la couleur dark au composant Ring */}
          <KpiRing value={weightProgress} color="text-red-700 dark:text-red-400" />
          <div>
            {/* DARK MODE : Texte principal éclairci */}
            <div className="text-2xl font-bold text-slate-800 dark:text-slate-100 transition-colors duration-300">{weightCurrent}kg</div>
            <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5 transition-colors duration-300">
              {hasTarget ? `Objectif : ${weightTarget}kg` : 'Poids Actuel'}
            </div>
          </div>
        </div>
      </div>
      
      <div className="space-y-3 mb-4">
        {/* DARK MODE : Fond rouge pâle qui devient rouge profond semi-transparent */}
        <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-2.5 border border-red-100/50 dark:border-red-800/30 hover:bg-red-100/50 dark:hover:bg-red-900/40 transition-colors duration-300">
          <div className="flex justify-between text-[10px] font-bold text-red-900 dark:text-red-300 mb-1 transition-colors duration-300">
            <span>Séances Semaine</span>
            <span>{workoutsDone} / {targetWorkouts}</span>
          </div>
          {/* DARK MODE : Les jauges de progression s'adaptent */}
          <div className="h-1.5 w-full bg-white dark:bg-slate-800/50 rounded-full overflow-hidden transition-colors duration-300">
            <div className="h-full bg-red-700 dark:bg-red-500 rounded-full transition-all duration-1000" style={{ width: `${workoutProgress}%` }} />
          </div>
        </div>
      </div>
      
      {/* DARK MODE : Bordure séparatrice subtile */}
      <div className="mt-auto pt-4 border-t border-slate-50 dark:border-slate-800/50 transition-colors duration-300">
        <div className="flex justify-between items-center mb-2">
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 transition-colors duration-300">Nutrition (Kcal)</span>
          <span className="text-xs font-bold text-red-700 dark:text-red-400 transition-colors duration-300">{calories} / {targetCalories}</span>
        </div>
        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800/50 rounded-full overflow-hidden mb-2 transition-colors duration-300">
          <div className="h-full bg-red-600 dark:bg-red-500 rounded-full transition-all duration-1000" style={{ width: `${caloriesProgress}%` }} />
        </div>
        <div className="flex justify-between text-[10px] font-medium text-slate-500 dark:text-slate-400 transition-colors duration-300">
          <span className="flex items-center gap-1">🥩 Prot: <strong className="text-slate-700 dark:text-slate-200 transition-colors duration-300">{protein} / {targetProtein}g</strong></span>
          <span className="flex items-center gap-1">💧 Eau: <strong className="text-slate-700 dark:text-slate-200 transition-colors duration-300">{water} / {targetWater}L</strong></span>
        </div>
      </div>
    </Card>
  );
};