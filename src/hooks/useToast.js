import { useState, useCallback } from 'react';

/**
 * Hook toast partagé — version originale conservée intacte.
 * Retourne { toasts, addToast, removeToast }
 *
 * addToast(message, type?, duration?)
 *   type : 'success' | 'delete' | 'warning' | 'info' | 'calendar'
 */
const useToast = () => {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'success', duration = 3000) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), duration);
    return id;
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return { toasts, addToast, removeToast };
};

export default useToast;

// ─────────────────────────────────────────────────────────────────────────────
// Singleton — permet d'appeler toast.success() depuis n'importe quel fichier
// sans prop drilling ni contexte.
//
// Branchement dans Finance.jsx (une seule fois) :
//   const { addToast } = useToast();
//   useEffect(() => { registerToast(addToast); }, [addToast]);
//
// Appel depuis n'importe quel composant enfant :
//   import { toast } from '../hooks/useToast';
//   toast.success('Actif ajouté');
// ─────────────────────────────────────────────────────────────────────────────

let _addToast = null;

/** Branche le singleton sur l'instance du hook — à appeler une fois dans Finance.jsx */
export const registerToast = (fn) => { _addToast = fn; };

/** Objet toast appelable partout sans hook */
export const toast = {
  success: (msg, duration) => _addToast?.(msg, 'success', duration),
  error:   (msg, duration) => _addToast?.(msg, 'delete',  duration),
  info:    (msg, duration) => _addToast?.(msg, 'info',    duration),
  warning: (msg, duration) => _addToast?.(msg, 'warning', duration),
};