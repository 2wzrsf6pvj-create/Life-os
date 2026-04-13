import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import { Logo } from '../components/Logo';

const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Fix #1 : État d'erreur pour feedback utilisateur
  const [error, setError] = useState('');

  // Fix #3 : État de chargement pour le bouton submit
  const [isLoading, setIsLoading] = useState(false);

  // Fix #4 : Afficher / masquer le mot de passe
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      // Plus tard, on connectera ça à une vraie base de données
      // Simulation d'un délai réseau
      await new Promise(res => setTimeout(res, 500));
      navigate('/dashboard');
    } catch (err) {
      // Fix #1 : Affiche l'erreur si la connexion échoue
      setError('Email ou mot de passe incorrect. Veuillez réessayer.');
    } finally {
      setIsLoading(false);
    }
  };

  const inputClass = "w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-sm font-medium text-slate-800 focus:outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 transition-all shadow-sm";

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center relative selection:bg-indigo-100 p-4" translate="no">
      {/* FOND DISCRET */}
      <div className="absolute inset-0 z-0 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)', backgroundSize: '24px 24px', opacity: 0.5 }}></div>
      <div className="absolute top-0 left-0 right-0 h-screen bg-gradient-to-b from-white/50 to-[#F8FAFC] pointer-events-none z-0"></div>

      <div className="relative z-10 w-full max-w-md mx-auto">
        {/* Logo cliquable pour retour accueil */}
        <div className="flex justify-center mb-8 hover:opacity-80 transition-opacity">
          <Link to="/">
            <Logo className="text-slate-900" />
          </Link>
        </div>

        {/* Carte de connexion */}
        <div className="bg-white/80 backdrop-blur-xl p-8 rounded-[2rem] shadow-xl border border-white">
          <h2 className="text-2xl font-black text-slate-900 mb-2 text-center tracking-tight">Bon retour.</h2>
          <p className="text-slate-500 text-sm text-center mb-8">Connectez-vous pour accéder à votre système.</p>

          {/* Fix #1 : Message d'erreur visible */}
          {error && (
            <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-xs font-bold text-red-600">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 ml-1">Adresse Email</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Mail size={18} />
                </div>
                <input
                  type="email"
                  required
                  placeholder="vous@exemple.com"
                  className={inputClass}
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(''); }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5 ml-1 mr-1">
                <label className="block text-xs font-bold text-slate-700">Mot de passe</label>
                {/* Fix #2 : Lien mot de passe oublié via React Router */}
                <Link to="/forgot-password" className="text-[10px] font-bold text-indigo-500 hover:text-indigo-600 transition-colors">
                  Oublié ?
                </Link>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lock size={18} />
                </div>
                {/* Fix #4 : Type dynamique selon showPassword */}
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  className={`${inputClass} pr-10`}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(''); }}
                />
                {/* Fix #4 : Bouton œil pour afficher/masquer */}
                <button
                  type="button"
                  onClick={() => setShowPassword(prev => !prev)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Fix #3 : Bouton avec état de chargement */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-6 bg-slate-900 text-white rounded-xl py-3.5 text-sm font-bold hover:bg-slate-800 transition-all shadow-md flex items-center justify-center gap-2 group active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <><Loader2 size={16} className="animate-spin" /> Connexion en cours...</>
              ) : (
                <>Accéder à l'OS <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" /></>
              )}
            </button>
          </form>
        </div>

        <p className="text-center mt-8 text-sm font-medium text-slate-500">
          Pas encore de compte ?{' '}
          <Link to="/signup" className="text-slate-900 font-bold hover:underline decoration-slate-300 underline-offset-4">
            Créer un espace
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;