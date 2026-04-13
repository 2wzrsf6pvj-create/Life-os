import React, { useEffect } from 'react';
import { ArrowLeft, Target } from 'lucide-react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import StrategicGoalForm from '../components/discipline/StrategicGoalForm';
import { useLocalStorage } from '../hooks/useDisciplineEngine';
import { STORAGE_KEYS }   from '../constants/storageKeys';
import { migrateGoal, formDataToGoal, goalToFormData } from '../components/discipline/GoalsCard';

/**
 * GoalFormPage — page dédiée à la création / édition d'un objectif stratégique.
 *
 * Routes :
 *   /discipline/objectifs/nouveau          → création
 *   /discipline/objectifs/:id/modifier     → édition
 */
const GoalFormPage = () => {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { id }    = useParams();
  const isEdit    = !!id;

  const [goals, setGoals] = useLocalStorage(STORAGE_KEYS.GOALS, []);

  // En mode édition, retrouver l'objectif correspondant
  const rawGoal    = isEdit ? goals.find(g => String(g.id) === String(id)) : null;
  const editingGoal = rawGoal ? migrateGoal(rawGoal) : null;

  // Si l'id est invalide, renvoyer vers la liste
  useEffect(() => {
    if (isEdit && !editingGoal) navigate('/discipline/objectifs', { replace: true });
  }, [isEdit, editingGoal, navigate]);

  const handleSubmit = (data) => {
    if (!isEdit) {
      setGoals(prev => [...prev, formDataToGoal(data)]);
    } else {
      setGoals(prev => prev.map(g =>
        String(g.id) === String(id) ? formDataToGoal(data, editingGoal) : g
      ));
    }
    // Retour vers la vue objectifs avec onglet actif
    navigate('/discipline', { state: { tab: 'objectifs' } });
  };

  const handleCancel = () => {
    // Retour vers la page précédente, ou objectifs par défaut
    if (location.key !== 'default') navigate(-1);
    else navigate('/discipline', { state: { tab: 'objectifs' } });
  };

  return (
    <div
      className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-sans p-4 md:p-8 relative selection:bg-indigo-100 dark:selection:bg-indigo-900/50 transition-colors duration-500"
      translate="no"
    >
      {/* Fond grille */}
      <div className="fixed inset-0 z-0 pointer-events-none opacity-40 dark:hidden bg-[radial-gradient(#CBD5E1_1px,transparent_1px)] bg-[size:24px_24px]" />
      <div className="fixed inset-0 z-0 pointer-events-none hidden dark:block opacity-40 bg-[radial-gradient(#1E293B_1px,transparent_1px)] bg-[size:24px_24px]" />

      <div className="relative z-10 max-w-xl mx-auto">

        {/* ── En-tête ── */}
        <div className="flex items-center gap-4 mb-8 animate-in fade-in slide-in-from-top-4 duration-500">
          <button
            type="button"
            onClick={handleCancel}
            aria-label="Retour aux objectifs"
            className="cursor-pointer shrink-0 flex items-center justify-center p-2.5 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200/60 dark:border-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800 hover:-translate-x-1 transition-all text-slate-500 dark:text-slate-400"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight transition-colors">
              {isEdit ? "Modifier l'objectif" : 'Nouvel objectif stratégique'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest mt-1">
              {isEdit ? 'QG de Performance — Édition' : 'QG de Performance — La Cible'}
            </p>
          </div>
        </div>

        {/* ── Formulaire centré, non flottant ── */}
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          {(!isEdit || editingGoal) && (
            <StrategicGoalForm
              mode={isEdit ? 'edit' : 'create'}
              initialData={editingGoal ? goalToFormData(editingGoal) : undefined}
              onSubmit={handleSubmit}
              onCancel={handleCancel}
              embedded   // prop indiquant qu'on est en page, pas en modale
            />
          )}
        </div>

      </div>
    </div>
  );
};

export default GoalFormPage;