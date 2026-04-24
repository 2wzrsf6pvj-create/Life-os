import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { isSupabaseConfigured } from '../../lib/supabase';

/**
 * AuthGate — wrapper de routes protégées.
 *
 * Règles :
 *   - loading → spinner centré (évite le flash "non authentifié" au premier paint)
 *   - pas d'user + Supabase configuré → redirect /auth avec state.from pour revenir après
 *   - pas d'user + Supabase PAS configuré → on laisse passer (mode dev local sans backend)
 *     Garde la possibilité de développer sans obliger à setup Supabase.
 *   - user authentifié → rend les enfants
 */
const AuthGate = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <Loader2 size={24} className="animate-spin text-slate-400" />
      </div>
    );
  }

  // Mode dev sans backend : on n'exige pas d'auth
  if (!isSupabaseConfigured) return children;

  if (!user) {
    return <Navigate to="/auth" replace state={{ from: location.pathname }} />;
  }

  return children;
};

export default AuthGate;
