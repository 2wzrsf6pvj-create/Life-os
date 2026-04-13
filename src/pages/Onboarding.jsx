import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowLeft, CheckCircle2, Sparkles, Briefcase, Target, Home, Activity, Zap } from 'lucide-react';
import { Logo } from '../components/Logo';
import { useAppContext } from '../context/AppContext';

// IMPORT DES DONNÉES DEPUIS LE DOSSIER CONFIG
import { professions, goals, logisticsOptions, sports, organizationOptions } from '../config/onboardingData';

const Onboarding = () => {
  const navigate = useNavigate();
  const { setUserProfile } = useAppContext();

  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    profession: '',
    primaryGoal: '',
    logistics: '',
    sportType: '',
    organization: ''
  });

  const handleNext = () => {
    if (step < 6) setStep(step + 1);
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleFinish = () => {
    setUserProfile(prev => ({
      ...prev,
      profession: formData.profession,
      primaryGoal: formData.primaryGoal,
      logistics: formData.logistics,
      sportType: formData.sportType,
      organization: formData.organization
    }));
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col relative selection:bg-indigo-100" translate="no">
      <div className="fixed inset-0 z-0 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)', backgroundSize: '24px 24px', opacity: 0.5 }}></div>
      <div className="fixed top-0 left-0 right-0 h-screen bg-gradient-to-b from-white via-white/80 to-[#F8FAFC] pointer-events-none z-0"></div>

      <header className="relative z-10 w-full max-w-4xl mx-auto px-6 py-8 flex items-center justify-between">
        <Logo className="text-slate-900" />
        <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map(num => (
              <div key={num} className={`h-1.5 sm:h-2 w-6 sm:w-8 rounded-full transition-colors ${step >= num ? 'bg-indigo-500' : 'bg-slate-200'}`}></div>
            ))}
        </div>
      </header>

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center p-6 pb-24">
        <div className="w-full max-w-2xl">
          
          {/* ÉTAPE 1 : PROFESSION */}
          {step === 1 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="text-center mb-10">
                <h1 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight mb-4">Quel est votre modèle d'affaires ?</h1>
                <p className="text-slate-500">Nous adapterons le module Carrière à la structure de votre activité.</p>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                {professions.map((prof) => {
                  const Icon = prof.icon;
                  const isSelected = formData.profession === prof.id;
                  return (
                    <button key={prof.id} onClick={() => setFormData({...formData, profession: prof.id})} className={`p-6 rounded-2xl border text-left transition-all ${isSelected ? 'bg-indigo-50 border-indigo-500 shadow-md ring-2 ring-indigo-200' : 'bg-white border-slate-200 hover:border-indigo-300 hover:shadow-sm'}`}>
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${isSelected ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-600'}`}>
                        <Icon size={20} />
                      </div>
                      <h3 className="font-bold text-slate-900 mb-1">{prof.title}</h3>
                      <p className="text-xs text-slate-500 leading-relaxed">{prof.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ÉTAPE 2 : OBJECTIF GLOBAL */}
          {step === 2 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="text-center mb-10">
                <h1 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight mb-4">Votre priorité absolue ?</h1>
                <p className="text-slate-500">Choisissez l'objectif qui vous pousse à utiliser Structura aujourd'hui.</p>
              </div>
              <div className="flex flex-col gap-4">
                {goals.map((goal) => {
                  const Icon = goal.icon;
                  const isSelected = formData.primaryGoal === goal.id;
                  return (
                    <button key={goal.id} onClick={() => setFormData({...formData, primaryGoal: goal.id})} className={`p-6 rounded-2xl border text-left transition-all flex items-center gap-6 ${isSelected ? 'bg-indigo-50 border-indigo-500 shadow-md ring-2 ring-indigo-200' : 'bg-white border-slate-200 hover:border-indigo-300 hover:shadow-sm'}`}>
                      <div className={`w-12 h-12 shrink-0 rounded-xl flex items-center justify-center ${isSelected ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-600'}`}>
                        <Icon size={24} />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 mb-1">{goal.title}</h3>
                        <p className="text-sm text-slate-500">{goal.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ÉTAPE 3 : LOGISTIQUE QUOTIDIENNE */}
          {step === 3 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="text-center mb-10">
                <h1 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight mb-4">Votre structure quotidienne ?</h1>
                <p className="text-slate-500">Pour adapter le module Logistique à vos contraintes personnelles.</p>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                {logisticsOptions.map((log) => {
                  const Icon = log.icon;
                  const isSelected = formData.logistics === log.id;
                  return (
                    <button key={log.id} onClick={() => setFormData({...formData, logistics: log.id})} className={`p-6 rounded-2xl border text-left transition-all ${isSelected ? 'bg-indigo-50 border-indigo-500 shadow-md ring-2 ring-indigo-200' : 'bg-white border-slate-200 hover:border-indigo-300 hover:shadow-sm'}`}>
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${isSelected ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-600'}`}>
                        <Icon size={20} />
                      </div>
                      <h3 className="font-bold text-slate-900 mb-1">{log.title}</h3>
                      <p className="text-xs text-slate-500 leading-relaxed">{log.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ÉTAPE 4 : SPORT PRATIQUÉ */}
          {step === 4 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="text-center mb-10">
                <h1 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight mb-4">Quelle est votre activité physique ?</h1>
                <p className="text-slate-500">Pour pré-configurer votre agenda et vos étiquettes d'entraînement.</p>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                {sports.map((sport) => {
                  const Icon = sport.icon;
                  const isSelected = formData.sportType === sport.id;
                  return (
                    <button key={sport.id} onClick={() => setFormData({...formData, sportType: sport.id})} className={`p-6 rounded-2xl border text-left transition-all ${isSelected ? 'bg-indigo-50 border-indigo-500 shadow-md ring-2 ring-indigo-200' : 'bg-white border-slate-200 hover:border-indigo-300 hover:shadow-sm'}`}>
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${isSelected ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-600'}`}>
                        <Icon size={20} />
                      </div>
                      <h3 className="font-bold text-slate-900 mb-1">{sport.title}</h3>
                      <p className="text-xs text-slate-500 leading-relaxed">{sport.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ÉTAPE 5 : ORGANISATION & MENTAL */}
          {step === 5 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="text-center mb-10">
                <h1 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight mb-4">Votre style d'organisation ?</h1>
                <p className="text-slate-500">Pour configurer votre tableau de bord Mental & Discipline.</p>
              </div>
              <div className="flex flex-col gap-4">
                {organizationOptions.map((org) => {
                  const Icon = org.icon;
                  const isSelected = formData.organization === org.id;
                  return (
                    <button key={org.id} onClick={() => setFormData({...formData, organization: org.id})} className={`p-6 rounded-2xl border text-left transition-all flex items-center gap-6 ${isSelected ? 'bg-indigo-50 border-indigo-500 shadow-md ring-2 ring-indigo-200' : 'bg-white border-slate-200 hover:border-indigo-300 hover:shadow-sm'}`}>
                      <div className={`w-12 h-12 shrink-0 rounded-xl flex items-center justify-center ${isSelected ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-600'}`}>
                        <Icon size={24} />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 mb-1">{org.title}</h3>
                        <p className="text-sm text-slate-500">{org.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ÉTAPE 6 : CONFIRMATION */}
          {step === 6 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 text-center py-12">
              <div className="w-20 h-20 bg-emerald-100 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner">
                <CheckCircle2 size={40} />
              </div>
              <h1 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight mb-4">Votre OS est prêt.</h1>
              <p className="text-slate-500 mb-10 max-w-md mx-auto">
                Vos modules ont été configurés. Il est temps de structurer votre vie et de libérer votre esprit.
              </p>
              
              <div className="p-6 bg-white border border-slate-200 rounded-2xl mb-10 inline-block text-left shadow-sm min-w-[320px]">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 border-b border-slate-100 pb-2">Récapitulatif de votre système</p>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-sm font-medium text-slate-700">
                      <div className="w-6 flex justify-center"><Briefcase size={16} className="text-indigo-500" /></div>
                      {professions.find(p => p.id === formData.profession)?.title || 'Standard'}
                  </div>
                  <div className="flex items-center gap-3 text-sm font-medium text-slate-700">
                      <div className="w-6 flex justify-center"><Target size={16} className="text-indigo-500" /></div>
                      {goals.find(g => g.id === formData.primaryGoal)?.title || 'Général'}
                  </div>
                  <div className="flex items-center gap-3 text-sm font-medium text-slate-700">
                      <div className="w-6 flex justify-center"><Home size={16} className="text-indigo-500" /></div>
                      {logisticsOptions.find(l => l.id === formData.logistics)?.title || 'Non défini'}
                  </div>
                  <div className="flex items-center gap-3 text-sm font-medium text-slate-700">
                      <div className="w-6 flex justify-center"><Activity size={16} className="text-indigo-500" /></div>
                      {sports.find(s => s.id === formData.sportType)?.title || 'Non défini'}
                  </div>
                  <div className="flex items-center gap-3 text-sm font-medium text-slate-700">
                      <div className="w-6 flex justify-center"><Zap size={16} className="text-indigo-500" /></div>
                      {organizationOptions.find(o => o.id === formData.organization)?.title || 'Non défini'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* NAVIGATION DU TUNNEL */}
          <div className="flex items-center justify-between mt-12 pt-6 border-t border-slate-200/60">
            <button 
              onClick={handleBack}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold transition-all ${step === 1 ? 'opacity-0 pointer-events-none' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'}`}
            >
              <ArrowLeft size={16} /> Retour
            </button>

            {step < 6 ? (
              <button 
                onClick={handleNext}
                disabled={
                  (step === 1 && !formData.profession) || 
                  (step === 2 && !formData.primaryGoal) || 
                  (step === 3 && !formData.logistics) || 
                  (step === 4 && !formData.sportType) || 
                  (step === 5 && !formData.organization)
                }
                className="flex items-center gap-2 px-8 py-3 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Continuer <ArrowRight size={16} />
              </button>
            ) : (
              <button 
                onClick={handleFinish}
                className="flex items-center gap-2 px-8 py-3 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition-all shadow-md hover:shadow-lg hover:-translate-y-0.5"
              >
                <Sparkles size={16} /> Lancer mon espace
              </button>
            )}
          </div>

        </div>
      </main>
    </div>
  );
};

export default Onboarding;