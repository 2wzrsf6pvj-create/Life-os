import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, LogIn, ArrowRight, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { isSupabaseConfigured } from '../lib/supabase';

/**
 * Page Auth — magic link only.
 *
 * Flow :
 *   1. User saisit email → click "Recevoir le lien"
 *   2. supabase.auth.signInWithOtp() envoie un email Supabase
 *   3. User clique le lien → revient sur window.location.origin avec ?access_token
 *   4. detectSessionInUrl (dans supabase.js) parse le token → session établie
 *   5. onAuthStateChange dans useAuth déclenche setSession(session)
 *   6. Ce composant voit `user` et redirige vers /dashboard
 */
const Auth = () => {
  const navigate = useNavigate();
  const { user, loading, signInWithMagicLink } = useAuth();

  const [email, setEmail]   = useState('');
  const [status, setStatus] = useState('idle'); // idle | sending | sent | error
  const [error, setError]   = useState(null);

  // Si l'user est déjà connecté, on redirige direct
  useEffect(() => {
    if (!loading && user) navigate('/dashboard', { replace: true });
  }, [user, loading, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;

    setStatus('sending');
    setError(null);

    const { error } = await signInWithMagicLink(email.trim());

    if (error) {
      setStatus('error');
      setError(error.message);
    } else {
      setStatus('sent');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <Loader2 size={24} className="animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4 transition-colors">
      <div className="w-full max-w-md">
        <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-slate-200 dark:border-slate-800 p-8 transition-colors">

          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-900/40 mb-4">
              <LogIn size={22} className="text-indigo-600 dark:text-indigo-400" />
            </div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white mb-1">Connexion</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Reçois un lien magique par email pour te connecter
            </p>
          </div>

          {/* Config manquante */}
          {!isSupabaseConfigured && (
            <div className="mb-6 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50">
              <p className="text-xs font-bold text-amber-700 dark:text-amber-400 flex items-center gap-2">
                <AlertCircle size={14} /> Backend non configuré
              </p>
              <p className="text-[11px] text-amber-600 dark:text-amber-400/80 mt-1">
                Variables <code>VITE_SUPABASE_URL</code> et <code>VITE_SUPABASE_ANON_KEY</code> manquantes dans <code>.env.local</code>.
              </p>
            </div>
          )}

          {/* État : email envoyé */}
          {status === 'sent' ? (
            <div className="text-center py-4">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-900/30 mb-4">
                <CheckCircle2 size={28} className="text-emerald-600 dark:text-emerald-400" />
              </div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Lien envoyé !</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                Ouvre ta boîte mail <span className="font-bold text-slate-700 dark:text-slate-200">{email}</span> et clique sur le lien pour te connecter.
              </p>
              <button
                type="button"
                onClick={() => { setStatus('idle'); setEmail(''); }}
                className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Utiliser un autre email
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wide">
                  Email
                </label>
                <div className="relative">
                  <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                  <input
                    autoFocus
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="toi@exemple.com"
                    disabled={status === 'sending' || !isSupabaseConfigured}
                    className="w-full pl-9 pr-3 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-slate-800 dark:text-slate-100 outline-none focus:bg-white dark:focus:bg-slate-900 focus:border-indigo-400 dark:focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 dark:focus:ring-indigo-900/30 transition-all placeholder:text-slate-400 disabled:opacity-50"
                  />
                </div>
              </div>

              {status === 'error' && error && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50">
                  <p className="text-xs font-bold text-red-600 dark:text-red-400 flex items-center gap-2">
                    <AlertCircle size={13} /> {error}
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={!email.trim() || status === 'sending' || !isSupabaseConfigured}
                className="w-full flex items-center justify-center gap-2 px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
              >
                {status === 'sending'
                  ? <><Loader2 size={16} className="animate-spin" /> Envoi en cours…</>
                  : <>Recevoir le lien <ArrowRight size={16} /></>}
              </button>
            </form>
          )}

          <p className="text-[11px] text-center text-slate-400 dark:text-slate-500 mt-6">
            Pas de mot de passe. Un lien te connecte automatiquement.
          </p>
        </div>

        <div className="text-center mt-4">
          <Link to="/" className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors">
            ← Retour à l'accueil
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Auth;
