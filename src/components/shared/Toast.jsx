import React, { useState, useEffect } from 'react';

const STYLES = {
  success : { bg: 'bg-slate-900 dark:bg-white',  text: 'text-white dark:text-slate-900', bar: 'bg-emerald-400',  icon: '✓'  },
  delete  : { bg: 'bg-rose-600',                 text: 'text-white',                     bar: 'bg-rose-300',     icon: '🗑'  },
  warning : { bg: 'bg-amber-500',                text: 'text-white',                     bar: 'bg-amber-200',    icon: '⚠️' },
  info    : { bg: 'bg-indigo-600',               text: 'text-white',                     bar: 'bg-indigo-300',   icon: 'ℹ️' },
  calendar: { bg: 'bg-indigo-600',               text: 'text-white',                     bar: 'bg-indigo-300',   icon: '📅' },
};

const DURATION_MS = 3000;

// Barre de progression animée CSS-only
const ProgressBar = ({ color, duration }) => (
  <div className="absolute bottom-0 left-0 right-0 h-0.5 overflow-hidden rounded-b-2xl">
    <div
      className={`h-full ${color} origin-left`}
      style={{
        animation: `shrink ${duration}ms linear forwards`,
      }}
    />
    <style>{`@keyframes shrink { from { transform: scaleX(1); } to { transform: scaleX(0); } }`}</style>
  </div>
);

// Wrapper avec animation d'entrée/sortie
const ToastItem = ({ toast, onRemove }) => {
  const [visible, setVisible] = useState(false);
  const style = STYLES[toast.type] ?? STYLES.success;

  useEffect(() => {
    // Entrée — petit délai pour déclencher l'animation
    const t = setTimeout(() => setVisible(true), 10);
    return () => clearTimeout(t);
  }, []);

  const handleRemove = () => {
    setVisible(false);
    setTimeout(() => onRemove(toast.id), 300);
  };

  return (
    <div
      onClick={handleRemove}
      className={`
        relative flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl
        text-sm font-bold cursor-pointer select-none overflow-hidden
        transition-all duration-300 ease-out
        hover:scale-[1.02] active:scale-[0.98]
        ${style.bg} ${style.text}
        ${visible
          ? 'opacity-100 translate-x-0 scale-100'
          : 'opacity-0 translate-x-8 scale-95'
        }
      `}
      role="alert"
      aria-live="assertive"
    >
      <span className="text-base leading-none shrink-0">{style.icon}</span>
      <span className="leading-tight">{toast.message}</span>
      <ProgressBar color={style.bar} duration={DURATION_MS} />
    </div>
  );
};

/**
 * Composant Toast — à placer une seule fois dans le layout.
 * Props : toasts (array), onRemove (fn)
 */
const Toast = ({ toasts, onRemove }) => {
  if (!toasts.length) return null;

  return (
    <div
      className="fixed bottom-6 right-6 z-[300] flex flex-col gap-2 pointer-events-none"
      aria-label="Notifications"
    >
      {toasts.map(toast => (
        <div key={toast.id} className="pointer-events-auto">
          <ToastItem toast={toast} onRemove={onRemove} />
        </div>
      ))}
    </div>
  );
};

export default Toast;