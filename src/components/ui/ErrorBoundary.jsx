import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleHome = () => {
    window.location.href = '/dashboard';
  };

  render() {
    if (!this.state.error) return this.props.children;

    const message = this.state.error?.message || 'Erreur inconnue';

    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6 transition-colors">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-8">
          <div className="w-12 h-12 bg-red-50 dark:bg-red-900/20 rounded-xl flex items-center justify-center mb-5">
            <AlertTriangle size={22} className="text-red-500 dark:text-red-400" />
          </div>

          <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-2">
            Quelque chose s'est cassé
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
            Tes données locales sont intactes. Recharge la page pour continuer.
          </p>

          <pre className="text-xs bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 rounded-lg p-3 mb-6 overflow-auto max-h-32 font-mono">
            {message}
          </pre>

          <div className="flex gap-3">
            <button
              onClick={this.handleReload}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white transition-colors"
            >
              <RefreshCw size={14} />
              Recharger
            </button>
            <button
              onClick={this.handleHome}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Home size={14} />
              Accueil
            </button>
          </div>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
