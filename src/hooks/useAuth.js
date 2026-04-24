import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

/**
 * useAuth — état de session Supabase, réactif.
 *
 * Retourne :
 *   - session  : objet session (null si non authentifié)
 *   - user     : raccourci vers session.user (null si non auth)
 *   - loading  : true pendant le premier check au mount
 *   - signOut  : async, déconnecte (purge localStorage auth)
 *   - signInWithMagicLink(email) : envoie un lien magique, résout { error? }
 *
 * Le hook s'abonne à `onAuthStateChange` pour recevoir :
 *   - INITIAL_SESSION au mount (avec la session persistée si elle existe)
 *   - SIGNED_IN quand le magic link redirige
 *   - SIGNED_OUT quand l'user se déconnecte
 *   - TOKEN_REFRESHED quand le JWT est renouvelé silencieusement
 */
export const useAuth = () => {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    // 1er check : la session peut déjà être restaurée depuis localStorage
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setLoading(false);
    });

    // Abonnement aux changements de session (signin, signout, refresh, etc.)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        if (!mounted) return;
        setSession(newSession);
        setLoading(false);
      }
    );

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  const signInWithMagicLink = async (email) => {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        // On redirige explicitement vers /auth pour que la page d'auth capte
        // la session (detectSessionInUrl parse le hash) PUIS redirige vers
        // /dashboard via son useEffect. Redirect vers la racine laisserait
        // l'user sur la Landing sans feedback.
        emailRedirectTo: `${window.location.origin}/auth`,
      },
    });
    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return {
    session,
    user: session?.user ?? null,
    loading,
    signInWithMagicLink,
    signOut,
  };
};
