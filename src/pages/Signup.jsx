import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, ArrowRight, Sparkles } from 'lucide-react';
import { Logo } from '../components/Logo';

const Signup = () => {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSignup = (e) => {
    e.preventDefault();
    // Simulation d'inscription validée -> direction le tunnel de configuration
    navigate('/onboarding');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center relative selection:bg-indigo-100 p-4" translate="no">
      <div className="absolute inset-0 z-0 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)', backgroundSize: '24px 24px', opacity: 0.5 }}></div>
      <div className="absolute top-0 left-0 right-0 h-screen bg-gradient-to-b from-white/50 to-[#F8FAFC] pointer-events-none z-0"></div>

      <div className="relative z-10 w-full max-w-md mx-auto">
        <div className="flex justify-center mb-8 hover:opacity-80 transition-opacity">
            <Link to="/">
                <Logo className="text-slate-900" />
            </Link>
        </div>

        <div className="bg-white/80 backdrop-blur-xl p-8 rounded-[2rem] shadow-xl border border-white">
            <div className="flex justify-center mb-4">
                <div className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-[10px] font-black tracking-widest uppercase flex items-center gap-1.5 border border-indigo-100">
                    <Sparkles size={12} /> Accès Gratuit
                </div>
            </div>
            <h2 className="text-2xl font-black text-slate-900 mb-2 text-center tracking-tight">Reprenez le contrôle.</h2>
            <p className="text-slate-500 text-sm text-center mb-8">Créez votre écosystème en moins de 2 minutes.</p>

            <form onSubmit={handleSignup} className="space-y-4">
                <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 ml-1">Prénom / Nom</label>
                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                            <User size={18} />
                        </div>
                        <input type="text" required placeholder="Jean Dupont" className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-sm font-medium text-slate-800 focus:outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 transition-all shadow-sm" value={name} onChange={(e) => setName(e.target.value)} />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 ml-1">Adresse Email</label>
                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                            <Mail size={18} />
                        </div>
                        <input type="email" required placeholder="vous@exemple.com" className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-sm font-medium text-slate-800 focus:outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 transition-all shadow-sm" value={email} onChange={(e) => setEmail(e.target.value)} />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 ml-1">Mot de passe</label>
                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                            <Lock size={18} />
                        </div>
                        <input type="password" required placeholder="••••••••" className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-sm font-medium text-slate-800 focus:outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 transition-all shadow-sm" value={password} onChange={(e) => setPassword(e.target.value)} />
                    </div>
                </div>

                <button type="submit" className="w-full mt-6 bg-slate-900 text-white rounded-xl py-3.5 text-sm font-bold hover:bg-slate-800 transition-all shadow-md flex items-center justify-center gap-2 group active:scale-[0.98]">
                    Créer mon espace <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                </button>
            </form>
        </div>

        <p className="text-center mt-8 text-sm font-medium text-slate-500">
            Déjà membre ? <Link to="/login" className="text-slate-900 font-bold hover:underline decoration-slate-300 underline-offset-4">Se connecter</Link>
        </p>
      </div>
    </div>
  );
};

export default Signup;