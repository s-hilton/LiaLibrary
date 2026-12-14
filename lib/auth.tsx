import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';

import { openedFromResetLink, supabase } from './supabase';

type AuthState = {
  session: Session | null;
  isLoading: boolean;
  /** Signed in by a password-reset link, and yet to choose a new password. */
  recovering: boolean;
  /** The new password is saved (or the reader chose not to change it). */
  finishRecovery: () => void;
};

const AuthContext = createContext<AuthState>({ session: null, isLoading: true, recovering: false, finishRecovery: () => {} });

export function AuthProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState({ session: null as Session | null, isLoading: true });
  const [recovering, setRecovering] = useState(openedFromResetLink);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setState({ session: data.session, isLoading: false }));
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      setState({ session, isLoading: false });
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
      if (event === 'SIGNED_OUT') setRecovering(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return <AuthContext.Provider value={{ ...state, recovering, finishRecovery: () => setRecovering(false) }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
