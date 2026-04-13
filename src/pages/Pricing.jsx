import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  CheckCircle2, ArrowRight, Sparkles, 
  Zap, Shield, Infinity, Lock, TrendingUp,
  Headphones
} from 'lucide-react';
import { Logo } from '../components/Logo';

const Pricing = () => {
  const [isAnnual, setIsAnnual] = useState(true);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans relative selection:bg-indigo-100 overflow-x-hidden" translate="no">
      
      {/* FOND DISCRET */}
      <div className="fixed inset-0 z-0 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)', backgroundSize: '24px 24px', opacity: 0.5 }}></div>
      <div className="fixed top-0 left-0 right-0 h-screen bg-gradient-to-b from-white via-white/80 to-[#F8FAFC] pointer-events-none z-0"></div>

      <div className="relative z-10">
        
        {/* --- NAVIGATION --- */}
        <nav className="max-w-7xl mx-auto px-6 py-6 flex justify-between items-center">
            <Link to="/" className="flex items-center hover:opacity-80 transition-opacity">
                <Logo className="text-slate-900" />
            </Link>
            <div className="flex items-center gap-4">
                <Link to="/login" className="text-sm font-bold text-slate-500 hover:text-slate-900 transition-colors hidden sm:block">
                    Connexion
                </Link>
                <Link to="/signup" className="px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all shadow-md hover:shadow-lg flex items-center gap-2">
                    Créer mon espace <ArrowRight size={16} />
                </Link>
            </div>
        </nav>

        {/* --- HEADER PRICING --- */}
        <header className="max-w-3xl mx-auto px-6 pt-20 pb-12 text-center">
            <h1 className="text-4xl md:text-6xl font-black text-slate-900 tracking-tight leading-[1.1] mb-6">
                Investissez dans votre <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 to-purple-600">
                    tranquillité d'esprit.
                </span>
            </h1>
            <p className="text-lg text-slate-500 mb-10 max-w-xl mx-auto leading-relaxed">
                Le seul système dont vous avez besoin pour structurer votre vie et faire décoller votre activité.
            </p>

            {/* TOGGLE MENSUEL / ANNUEL */}
            <div className="flex items-center justify-center gap-4">
                <span className={`text-sm font-bold transition-colors ${!isAnnual ? 'text-slate-900' : 'text-slate-400'}`}>Mensuel</span>
                <button 
                    onClick={() => setIsAnnual(!isAnnual)}
                    className="relative w-16 h-8 bg-slate-900 rounded-full p-1 cursor-pointer transition-colors focus:outline-none focus:ring-4 focus:ring-indigo-100"
                >
                    <div className={`w-6 h-6 bg-white rounded-full shadow-md transform transition-transform duration-300 ${isAnnual ? 'translate-x-8' : 'translate-x-0'}`}></div>
                </button>
                <div className="flex items-center gap-2">
                    <span className={`text-sm font-bold transition-colors ${isAnnual ? 'text-slate-900' : 'text-slate-400'}`}>Annuel</span>
                    <span className="px-2 py-0.5 bg-green-100 text-green-700 text-[10px] font-black uppercase tracking-widest rounded-full">2 mois offerts</span>
                </div>
            </div>
        </header>

        {/* --- GRILLE DES PRIX (2 CARTES) --- */}
        <section className="max-w-5xl mx-auto px-6 pb-24 grid md:grid-cols-2 gap-8 items-start">
            
            {/* 1. PLAN ESSENTIEL (Gratuit) */}
            <div className="bg-white/80 backdrop-blur-xl p-8 md:p-10 rounded-[2rem] border border-slate-200 shadow-xl mt-4">
                <div className="flex items-center gap-2 mb-4">
                    <Shield className="text-slate-400" size={24} />
                    <h2 className="text-2xl font-black text-slate-900">Fondation</h2>
                </div>
                <p className="text-slate-500 text-sm mb-6 h-10">L'essentiel pour structurer votre quotidien personnel sans friction.</p>
                <div className="mb-8">
                    <span className="text-5xl font-black text-slate-900">0 €</span>
                    <span className="text-slate-500 font-medium"> / pour toujours</span>
                </div>
                
                <Link to="/signup" className="w-full block text-center px-6 py-4 bg-slate-50 text-slate-700 border border-slate-200 hover:border-slate-300 rounded-xl text-sm font-bold hover:bg-slate-100 transition-all mb-8">
                    Commencer gratuitement
                </Link>

                <div className="space-y-4">
                    <p className="text-xs font-bold text-slate-900 uppercase tracking-widest mb-4">La sphère personnelle :</p>
                    <div className="flex items-start gap-3">
                        <CheckCircle2 size={18} className="text-slate-300 shrink-0 mt-0.5" />
                        <span className="text-sm font-medium text-slate-600">Santé, Logistique et module Mental de base</span>
                    </div>
                    <div className="flex items-start gap-3">
                        <CheckCircle2 size={18} className="text-slate-300 shrink-0 mt-0.5" />
                        <span className="text-sm font-medium text-slate-600">Jusqu'à 3 objectifs et 3 affaires en cours</span>
                    </div>
                    <div className="flex items-start gap-3">
                        <CheckCircle2 size={18} className="text-slate-300 shrink-0 mt-0.5" />
                        <span className="text-sm font-medium text-slate-600">Historique des données sur 30 jours</span>
                    </div>
                    <div className="flex items-start gap-3 opacity-50">
                        <Lock size={18} className="text-slate-300 shrink-0 mt-0.5" />
                        <span className="text-sm font-medium text-slate-500 line-through">Module Trésorerie & Finances</span>
                    </div>
                    <div className="flex items-start gap-3 opacity-50">
                        <Lock size={18} className="text-slate-300 shrink-0 mt-0.5" />
                        <span className="text-sm font-medium text-slate-500 line-through">CRM Réseau professionnel</span>
                    </div>
                </div>
            </div>

            {/* 2. PLAN PRO (Payant) - Mis en avant */}
            <div className="bg-slate-900 text-white p-8 md:p-10 rounded-[2rem] border border-slate-800 shadow-2xl relative overflow-hidden transform md:-translate-y-2">
                <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
                    <Zap size={150} />
                </div>
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-purple-500/10 pointer-events-none"></div>
                
                <div className="absolute top-0 left-1/2 -translate-x-1/2 bg-indigo-500 text-white px-4 py-1 rounded-b-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 shadow-md">
                    <Sparkles size={12} /> Le choix des pros
                </div>

                <div className="flex items-center gap-2 mb-4 mt-4 relative z-10">
                    <Infinity className="text-indigo-400" size={24} />
                    <h2 className="text-2xl font-black">Pro</h2>
                </div>
                <p className="text-slate-300 text-sm mb-6 h-10 relative z-10">L'écosystème illimité pour piloter votre activité et sécuriser votre croissance.</p>
                <div className="mb-8 relative z-10">
                    <span className="text-5xl font-black">{isAnnual ? '149 €' : '14,90 €'}</span>
                    <span className="text-slate-400 font-medium">{isAnnual ? ' / an' : ' / mois'}</span>
                    {isAnnual && <div className="text-sm text-indigo-300 mt-1 font-medium">Soit 12,41 € par mois</div>}
                </div>
                
                <Link to="/signup" className="w-full block text-center px-6 py-4 bg-white text-slate-900 rounded-xl text-sm font-bold hover:bg-indigo-50 transition-all shadow-lg mb-8 relative z-10 hover:-translate-y-0.5">
                    Démarrer l'essai gratuit de 14 jours
                </Link>

                <div className="space-y-4 relative z-10">
                    <p className="text-xs font-bold text-indigo-300 uppercase tracking-widest mb-4">La sphère business débloquée :</p>
                    <div className="flex items-start gap-3">
                        <TrendingUp size={18} className="text-indigo-400 shrink-0 mt-0.5" />
                        <span className="text-sm font-medium text-slate-200">Accès total au module Trésorerie & Finances</span>
                    </div>
                    <div className="flex items-start gap-3">
                        <CheckCircle2 size={18} className="text-indigo-400 shrink-0 mt-0.5" />
                        <span className="text-sm font-medium text-slate-200">CRM complet pour votre Réseau & Contacts</span>
                    </div>
                    <div className="flex items-start gap-3">
                        <Infinity size={18} className="text-indigo-400 shrink-0 mt-0.5" />
                        <span className="text-sm font-medium text-slate-200">Affaires, objectifs et projets illimités</span>
                    </div>
                    <div className="flex items-start gap-3">
                        <CheckCircle2 size={18} className="text-indigo-400 shrink-0 mt-0.5" />
                        <span className="text-sm font-medium text-slate-200">Historique des données à vie</span>
                    </div>
                    <div className="flex items-start gap-3">
                        <Headphones size={18} className="text-indigo-400 shrink-0 mt-0.5" />
                        <span className="text-sm font-medium text-slate-200">Soundboard Deep Work (Audios HD)</span>
                    </div>
                </div>
            </div>

        </section>

        {/* --- FOOTER SIMPLIFIÉ --- */}
        <footer className="border-t border-slate-200/60 bg-white">
            <div className="max-w-7xl mx-auto px-6 py-12 flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-2 opacity-75 hover:opacity-100 transition-opacity">
                    <Logo className="text-slate-500" />
                </div>
                <div className="text-slate-400 text-sm">
                    © {new Date().getFullYear()} Structura OS.
                </div>
            </div>
        </footer>

      </div>
    </div>
  );
};

export default Pricing;