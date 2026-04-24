import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowLeft, CheckCircle2, Sparkles, User, Compass, LayoutGrid, Briefcase } from 'lucide-react';
import { Logo } from '../components/Logo';
import { useAppContext } from '../context/AppContext';

// IMPORT DES DONNÉES
import { professions } from '../data/onboardingData';
import { ARCHETYPES, getArchetype } from '../data/archetypes';

// Descripteurs des 6 modules pour l'étape Sélection
// Texte volontairement concret ("ce que tu y feras") pour éviter le jargon marketing.
const MODULE_OPTIONS = [
  { id: 'mental',    emoji: '🧠', label: 'Mental',      desc: 'Flashcards Dojo, Jardin de notes, Journal, Laboratoire cognitif.' },
  { id: 'health',    emoji: '💪', label: 'Santé',       desc: 'Poids, sport, sommeil, énergie.' },
  { id: 'finance',   emoji: '💰', label: 'Finance',     desc: 'Trésorerie, budget, patrimoine, score santé financière.' },
  { id: 'career',    emoji: '💼', label: 'Carrière',    desc: 'Projets, objectifs pro, CRM, opérationnel.' },
  { id: 'network',   emoji: '🤝', label: 'Réseau',      desc: 'Contacts, relations, opportunités.' },
  { id: 'logistics', emoji: '📋', label: 'Logistique',  desc: 'Tâches, courses, maintenance, administratif.' },
];

// Steps :
// 1 = Nom · 2 = Archétype · 3 = Modules · 4 = Profession (si career) · dernier = Récap
// TOTAL_STEPS dépend dynamiquement de l'activation du module Carrière.
const Onboarding = () => {
  const navigate = useNavigate();
  const { setUserProfile, applyArchetype, modules, setModules } = useAppContext();

  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    archetype: '',
    profession: '',
  });

  // Profession n'a de sens que si Career est activé → step 4 skippé sinon
  const skipProfession = !modules?.career;
  const TOTAL_STEPS    = skipProfession ? 3 : 4;
  const RECAP_STEP     = 5;
  const PROFESSION_STEP = 4;

  const handleNext = () => {
    if (step === 3 && skipProfession) { setStep(RECAP_STEP); return; }
    if (step < RECAP_STEP) setStep(step + 1);
  };

  const handleBack = () => {
    if (step === RECAP_STEP && skipProfession) { setStep(3); return; }
    if (step > 1) setStep(step - 1);
  };

  const handleFinish = () => {
    setUserProfile(prev => ({
      ...prev,
      name:       formData.name.trim(),
      archetype:  formData.archetype || prev.archetype,
      profession: formData.profession || prev.profession,
    }));
    navigate('/dashboard');
  };

  // Applique immédiatement l'archétype (modules + advancedFeatures) dès la sélection :
  // l'utilisateur peut ensuite ajuster modules à l'étape 3, et change de profil sans réinitialiser
  // son travail précédent puisqu'il est déjà persisté à chaque toggle.
  const selectArchetype = (archetypeId) => {
    const arch = getArchetype(archetypeId);
    if (!arch) return;
    applyArchetype(archetypeId);
    setFormData(prev => ({
      ...prev,
      archetype: archetypeId,
      profession: prev.profession || arch.suggestedProfession || '',
    }));
  };

  const toggleModule = (moduleId) => {
    setModules(prev => ({ ...prev, [moduleId]: !prev[moduleId] }));
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col relative selection:bg-indigo-100" translate="no">
      <div className="fixed inset-0 z-0 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)', backgroundSize: '24px 24px', opacity: 0.5 }}></div>
      <div className="fixed top-0 left-0 right-0 h-screen bg-gradient-to-b from-white via-white/80 to-[#F8FAFC] pointer-events-none z-0"></div>

      <header className="relative z-10 w-full max-w-4xl mx-auto px-6 py-8 flex items-center justify-between">
        <Logo className="text-slate-900" />
        <div className="flex items-center gap-2">
            {Array.from({ length: TOTAL_STEPS }, (_, i) => i + 1).map(num => (
              <div key={num} className={`h-1.5 sm:h-2 w-5 sm:w-7 rounded-full transition-colors ${step >= num ? 'bg-indigo-500' : 'bg-slate-200'}`}></div>
            ))}
        </div>
      </header>

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center p-6 pb-24">
        <div className="w-full max-w-2xl">
          
          {/* ÉTAPE 1 : NOM */}
          {step === 1 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="text-center mb-10">
                <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-indigo-50 flex items-center justify-center">
                  <User size={28} className="text-indigo-500" />
                </div>
                <h1 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight mb-4">Comment dois-je vous appeler ?</h1>
                <p className="text-slate-500">Ce nom sera affiché dans votre tableau de bord et les salutations.</p>
              </div>
              <div className="max-w-md mx-auto">
                <input
                  type="text"
                  autoFocus
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && formData.name.trim()) handleNext();
                  }}
                  placeholder="Votre prénom (ou nom complet)"
                  className="w-full px-5 py-4 text-lg bg-white border border-slate-200 rounded-2xl outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 text-slate-900 placeholder:text-slate-400 shadow-sm transition-all"
                />
                <p className="text-xs text-slate-400 mt-3 text-center">
                  Modifiable plus tard depuis <strong>Paramètres → Profil</strong>.
                </p>
              </div>
            </div>
          )}

          {/* ÉTAPE 2 : ARCHÉTYPE — pré-configure modules + features avancées */}
          {step === 2 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="text-center mb-10">
                <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-indigo-50 flex items-center justify-center">
                  <Compass size={28} className="text-indigo-500" />
                </div>
                <h1 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight mb-4">Quel est votre profil ?</h1>
                <p className="text-slate-500">Structura s'adapte à votre situation. Vous pourrez tout ajuster plus tard.</p>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                {ARCHETYPES.map((arch) => {
                  const isSelected = formData.archetype === arch.id;
                  return (
                    <button key={arch.id} onClick={() => selectArchetype(arch.id)}
                      className={`p-6 rounded-2xl border text-left transition-all ${isSelected ? 'bg-indigo-50 border-indigo-500 shadow-md ring-2 ring-indigo-200' : 'bg-white border-slate-200 hover:border-indigo-300 hover:shadow-sm'}`}>
                      <div className="text-3xl mb-3">{arch.emoji}</div>
                      <h3 className="font-bold text-slate-900 mb-1">{arch.label}</h3>
                      <p className="text-xs text-slate-500 leading-relaxed">{arch.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ÉTAPE 3 : MODULES — sélection directe des piliers actifs */}
          {step === 3 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="text-center mb-10">
                <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-indigo-50 flex items-center justify-center">
                  <LayoutGrid size={28} className="text-indigo-500" />
                </div>
                <h1 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight mb-4">Tes modules</h1>
                <p className="text-slate-500 max-w-lg mx-auto">
                  Voilà les 6 piliers de Structura. Garde ceux qui résonnent avec toi. Modifiables à tout moment dans <strong>Paramètres → Modules</strong>.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {MODULE_OPTIONS.map((mod) => {
                  const isActive = !!modules?.[mod.id];
                  return (
                    <button key={mod.id} onClick={() => toggleModule(mod.id)}
                      className={`relative p-5 rounded-2xl border text-left transition-all ${
                        isActive
                          ? 'bg-indigo-50 border-indigo-500 shadow-md ring-2 ring-indigo-200'
                          : 'bg-white border-slate-200 hover:border-indigo-300 hover:shadow-sm opacity-70'
                      }`}>
                      <div className="flex items-start gap-3">
                        <div className="text-3xl shrink-0">{mod.emoji}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <h3 className="font-bold text-slate-900">{mod.label}</h3>
                            {/* Pastille état */}
                            <div className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors shrink-0 ${
                              isActive ? 'bg-indigo-500' : 'bg-slate-200'
                            }`}>
                              <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform ${
                                isActive ? 'translate-x-5' : 'translate-x-0.5'
                              }`} />
                            </div>
                          </div>
                          <p className="text-xs text-slate-500 leading-relaxed">{mod.desc}</p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-slate-400 mt-6 text-center">
                Au moins un module doit être activé.
              </p>
            </div>
          )}

          {/* ÉTAPE 4 : PROFESSION — affichée uniquement si Carrière actif */}
          {step === PROFESSION_STEP && !skipProfession && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="text-center mb-10">
                <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-indigo-50 flex items-center justify-center">
                  <Briefcase size={28} className="text-indigo-500" />
                </div>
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

          {/* ÉTAPE 5 : CONFIRMATION */}
          {step === RECAP_STEP && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 text-center py-12">
              <div className="w-20 h-20 bg-emerald-100 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner">
                <CheckCircle2 size={40} />
              </div>
              <h1 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight mb-4">
                Votre OS est prêt{formData.name.trim() ? `, ${formData.name.trim().split(' ')[0]}` : ''}.
              </h1>
              <p className="text-slate-500 mb-10 max-w-md mx-auto">
                Modifiable à tout moment depuis les Paramètres.
              </p>

              <div className="p-6 bg-white border border-slate-200 rounded-2xl mb-10 inline-block text-left shadow-sm min-w-[320px]">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 border-b border-slate-100 pb-2">Récapitulatif</p>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-sm font-medium text-slate-700">
                    <div className="w-6 flex justify-center"><User size={16} className="text-indigo-500" /></div>
                    {formData.name.trim() || 'Anonyme'}
                  </div>
                  {formData.archetype && (() => {
                    const arch = getArchetype(formData.archetype);
                    return arch ? (
                      <div className="flex items-center gap-3 text-sm font-medium text-slate-700">
                        <div className="w-6 flex justify-center text-lg">{arch.emoji}</div>
                        {arch.label}
                      </div>
                    ) : null;
                  })()}
                  <div className="flex items-start gap-3 text-sm font-medium text-slate-700">
                    <div className="w-6 flex justify-center pt-0.5"><LayoutGrid size={16} className="text-indigo-500" /></div>
                    <div className="flex-1">
                      {MODULE_OPTIONS.filter(m => modules?.[m.id]).map(m => m.emoji + ' ' + m.label).join(' · ') || 'Aucun module'}
                    </div>
                  </div>
                  {!skipProfession && formData.profession && (
                    <div className="flex items-center gap-3 text-sm font-medium text-slate-700">
                      <div className="w-6 flex justify-center"><Briefcase size={16} className="text-indigo-500" /></div>
                      {professions.find(p => p.id === formData.profession)?.title || 'Standard'}
                    </div>
                  )}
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

            {step < RECAP_STEP ? (
              <button
                onClick={handleNext}
                disabled={
                  (step === 1 && !formData.name.trim()) ||
                  (step === 2 && !formData.archetype) ||
                  (step === 3 && Object.values(modules || {}).every(v => !v)) ||
                  (step === PROFESSION_STEP && !skipProfession && !formData.profession)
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