import React from 'react';
import { useAppContext } from '../../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, ChevronRight, X } from 'lucide-react';

const NotificationToast = () => {
  const { notification, setNotification } = useAppContext();
  const navigate = useNavigate();

  // Si aucune notification n'est active, on ne rend rien
  if (!notification) return null;

  return (
    <div className="fixed bottom-6 right-6 z-[100] animate-in slide-in-from-right-8 fade-in duration-300">
      <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl shadow-2xl p-4 flex items-center gap-4 min-w-[320px] max-w-md">
        
        {/* Icône de succès */}
        <div className="bg-emerald-500/20 p-2 rounded-xl text-emerald-400 shrink-0">
          <CheckCircle2 size={20} strokeWidth={2.5} />
        </div>
        
        {/* Message */}
        <div className="flex-1">
          <p className="text-xs font-bold leading-tight">{notification.message}</p>
        </div>

        {/* Bouton d'action (optionnel) */}
        {notification.actionLabel && (
          <button
            onClick={() => {
              navigate(notification.actionPath);
              setNotification(null); // On ferme le toast après le clic
            }}
            className="flex items-center gap-1 px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white text-[10px] font-black uppercase tracking-widest rounded-lg transition-colors shrink-0"
          >
            {notification.actionLabel}
            <ChevronRight size={12} strokeWidth={3} />
          </button>
        )}

        {/* Bouton pour fermer manuellement */}
        <button 
          onClick={() => setNotification(null)}
          className="p-1 text-slate-500 hover:text-white transition-colors shrink-0"
        >
          <X size={16} />
        </button>

      </div>
    </div>
  );
};

export default NotificationToast;