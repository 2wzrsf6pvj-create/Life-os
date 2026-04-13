import React, { useState, useEffect } from 'react';
import {
  Wallet, Building2, ScrollText, CheckCircle2, ChevronRight,
  X, Sparkles, PartyPopper, TrendingUp,
} from 'lucide-react';
import { STORAGE_KEYS } from '../../constants/storageKeys';

// ── Définition des 4 étapes ────────────────────────────────────────────────
const STEPS = [
  {
    id:    'accounts',
    icon:  Wallet,
    color: { pill: 'bg-blue-500/20 text-blue-400', ring: 'ring-blue-500/30', check: 'text-blue-400' },
    title: 'Comptes bancaires',
    desc:  'Renseignez le solde actuel de vos comptes courants, livrets et épargne.',
    cta:   'Modifier les soldes',
    target:'cash',
    check: ({ accounts }) => accounts?.some(a => parseFloat(a.balance) > 0),
  },
  {
    id:    'assets',
    icon:  Building2,
    color: { pill: 'bg-emerald-500/20 text-emerald-400', ring: 'ring-emerald-500/30', check: 'text-emerald-400' },
    title: 'Portefeuille',
    desc:  'Ajoutez vos actifs — crypto, actions, immobilier — pour calculer votre patrimoine net.',
    cta:   'Ajouter un actif',
    target:'assets',
    check: ({ assets }) => assets?.length > 0,
  },
  {
    id:    'revenus',
    icon:  TrendingUp,
    color: { pill: 'bg-teal-500/20 text-teal-400', ring: 'ring-teal-500/30', check: 'text-teal-400' },
    title: 'Revenus',
    desc:  'Déclarez vos revenus mensuels pour activer le budget automatique dans Liquidités.',
    cta:   'Saisir mes revenus',
    target:'revenus',
    check: ({ revenus }) => revenus?.length > 0 && revenus.some(r => parseFloat(r.amount) > 0),
  },
  {
    id:    'charges',
    icon:  ScrollText,
    color: { pill: 'bg-rose-500/20 text-rose-400', ring: 'ring-rose-500/30', check: 'text-rose-400' },
    title: 'Charges récurrentes',
    desc:  "Configurez vos abonnements et activez l'import automatique mensuel.",
    cta:   'Configurer',
    target:'charges',
    check: ({ subs }) => subs?.length > 0,
  },
];

// ─────────────────────────────────────────────────────────────────────────────

/**
 * OnboardingWizard
 *
 * BUG CORRIGÉ 1 : clé localStorage hardcodée → STORAGE_KEYS.ONBOARDING
 * BUG CORRIGÉ 2 : dismiss posait le flag immédiatement → désormais le flag
 *   n'est posé que quand allDone. Un simple "ignorer" masque juste la session.
 * AJOUT : étape Revenus (débloque budget AUTO dans Liquidités)
 * AJOUT : bouton "Afficher le guide" dans le dashboard si incomplet et masqué
 */
const OnboardingWizard = ({ accounts, assets, subs, revenus, setActiveView }) => {
  const [visible,   setVisible]   = useState(false);
  const [mounted,   setMounted]   = useState(false);
  // dismissed = masqué pour cette session (pas définitivement)
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const completed_permanently = localStorage.getItem(STORAGE_KEYS.ONBOARDING);
    if (!completed_permanently) {
      const data = { accounts, assets, subs, revenus };
      const completedCount = STEPS.filter(s => s.check(data)).length;
      // Si déjà tout complété (utilisateur existant), fermer définitivement
      if (completedCount === STEPS.length) {
        localStorage.setItem(STORAGE_KEYS.ONBOARDING, '1');
        return;
      }
      setVisible(true);
      setTimeout(() => setMounted(true), 30);
    }
  }, []);

  // BUG CORRIGÉ 2 : dismiss ne pose plus le flag localStorage
  // → l'utilisateur peut retrouver le guide en cliquant "Afficher le guide"
  const dismiss = (permanent = false) => {
    setMounted(false);
    setTimeout(() => {
      setVisible(false);
      setDismissed(true);
    }, 300);
    if (permanent) {
      localStorage.setItem(STORAGE_KEYS.ONBOARDING, '1');
    }
  };

  const reopen = () => {
    setDismissed(false);
    setVisible(true);
    setTimeout(() => setMounted(true), 30);
  };

  const data = { accounts, assets, subs, revenus };
  const completed  = STEPS.filter(s => s.check(data)).length;
  const progressPct = Math.round((completed / STEPS.length) * 100);
  const allDone    = completed === STEPS.length;

  // Auto-dismiss définitif quand tout est complété
  useEffect(() => {
    if (allDone && visible) {
      const t = setTimeout(() => dismiss(true), 1800);
      return () => clearTimeout(t);
    }
  }, [allDone, visible]);

  // ── Bouton "Afficher le guide" quand masqué mais incomplet ──────────────
  if (!visible) {
    const permanentlyDone = !!localStorage.getItem(STORAGE_KEYS.ONBOARDING);
    if (dismissed && !permanentlyDone) {
      return (
        <button
          type="button"
          onClick={reopen}
          className="w-full flex items-center justify-center gap-2 py-2.5 border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl text-[10px] font-bold text-slate-400 dark:text-slate-500 hover:text-emerald-500 dark:hover:text-emerald-400 hover:border-emerald-300 dark:hover:border-emerald-800/50 transition-all cursor-pointer"
        >
          <Sparkles size={11} />
          Afficher le guide de configuration ({completed}/{STEPS.length} étapes)
        </button>
      );
    }
    return null;
  }

  return (
    <div className={`transition-all duration-300 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}>
      <div className="bg-slate-900 dark:bg-slate-950/80 rounded-3xl p-6 border border-slate-800/60 shadow-xl relative overflow-hidden">

        {/* Glow décoratif */}
        <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/10 rounded-full blur-[60px] -mr-16 -mt-16 pointer-events-none" />

        {/* Header */}
        <div className="relative z-10 flex items-start justify-between mb-5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles size={14} className="text-emerald-400" />
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest">Mise en route</span>
            </div>
            <h3 className="text-base font-black text-white flex items-center gap-2">
              {allDone && <PartyPopper size={16} className="text-emerald-400" />}
              {allDone ? 'Module configuré !' : 'Configurez votre espace Finance'}
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {allDone
                ? 'Toutes les étapes sont complètes, le dashboard se met à jour…'
                : `${completed} sur ${STEPS.length} étapes complétées`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => dismiss(false)}
            aria-label="Masquer le guide"
            className="p-1.5 text-slate-500 hover:text-slate-300 hover:bg-white/10 rounded-lg transition-colors cursor-pointer shrink-0"
          >
            <X size={15} />
          </button>
        </div>

        {/* Barre de progression */}
        <div className="relative z-10 h-1.5 w-full bg-white/10 rounded-full overflow-hidden mb-6">
          <div
            className="h-full bg-emerald-400 rounded-full transition-all duration-700"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Étapes */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {STEPS.map((step, idx) => {
            const done = step.check(data);
            const Icon = step.icon;
            const cl   = step.color;

            return (
              <button
                key={step.id}
                type="button"
                onClick={() => !done && setActiveView(step.target)}
                disabled={done}
                className={`text-left p-4 rounded-2xl border transition-all duration-200 cursor-pointer
                  ${done
                    ? 'bg-white/5 border-white/10 opacity-70'
                    : `bg-white/5 border-white/10 hover:bg-white/10 hover:ring-1 ${cl.ring} active:scale-[0.98]`
                  }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className={`p-1.5 rounded-lg ${cl.pill}`}>
                    <Icon size={14} />
                  </div>
                  {done
                    ? <CheckCircle2 size={16} className={cl.check} />
                    : <span className="text-[10px] font-black text-slate-500">{idx + 1}/{STEPS.length}</span>}
                </div>
                <p className="text-xs font-black text-white mb-1">{step.title}</p>
                <p className="text-[10px] text-slate-400 leading-relaxed mb-3">{step.desc}</p>
                {!done && (
                  <span className="flex items-center gap-1 text-[10px] font-bold text-slate-300">
                    {step.cta} <ChevronRight size={11} />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Lien ignorer définitivement */}
        <div className="relative z-10 flex justify-center mt-4">
          <button
            type="button"
            onClick={() => dismiss(true)}
            className="text-[10px] text-slate-600 hover:text-slate-400 transition-colors cursor-pointer underline underline-offset-2"
          >
            Je connais déjà, ne plus afficher
          </button>
        </div>
      </div>
    </div>
  );
};

export default OnboardingWizard;