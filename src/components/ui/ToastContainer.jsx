import React from 'react';
import { CheckCircle, XCircle, Info, AlertTriangle, X } from 'lucide-react';

const CONFIG = {
  success: { icon: CheckCircle, bg: 'bg-emerald-500',  border: 'border-emerald-400', text: 'Succès'     },
  error:   { icon: XCircle,     bg: 'bg-rose-500',     border: 'border-rose-400',    text: 'Erreur'     },
  info:    { icon: Info,        bg: 'bg-blue-500',     border: 'border-blue-400',    text: 'Info'       },
  warning: { icon: AlertTriangle,bg:'bg-amber-500',    border: 'border-amber-400',   text: 'Attention'  },
};

const ToastItem = ({ toast, onDismiss }) => {
  const cfg  = CONFIG[toast.type] ?? CONFIG.info;
  const Icon = cfg.icon;

  return (
    <div
      role="alert"
      aria-live="polite"
      className={`flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border ${cfg.border}/30 bg-slate-900 text-white text-sm font-medium min-w-[260px] max-w-[360px] animate-in slide-in-from-bottom-4 fade-in duration-300`}
    >
      <div className={`p-1.5 rounded-lg ${cfg.bg} shrink-0`}>
        <Icon size={14} strokeWidth={2.5} />
      </div>
      <span className="flex-1 leading-snug">{toast.message}</span>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Fermer"
        className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
      >
        <X size={14} />
      </button>
    </div>
  );
};

/** Conteneur global — à placer une fois dans Finance.jsx */
const ToastContainer = ({ toasts, onDismiss }) => {
  if (!toasts.length) return null;
  return (
    <div
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] flex flex-col gap-2 items-center pointer-events-none"
      aria-label="Notifications"
    >
      {toasts.map(t => (
        <div key={t.id} className="pointer-events-auto">
          <ToastItem toast={t} onDismiss={onDismiss} />
        </div>
      ))}
    </div>
  );
};

export default ToastContainer;