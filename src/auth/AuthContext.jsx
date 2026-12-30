import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  // Fetch the is_admin flag from the profiles table.
  // This is always read from the DB вЂ” the client cannot spoof it.
  const fetchAdminStatus = async (userId) => {
    if (!isSupabaseConfigured || !userId) return false;
    try {
      const { data } = await supabase
        .from('profiles')
        .select('is_admin')
        .eq('id', userId)
        .single();
      return data?.is_admin === true;
    } catch {
      return false;
    }
  };

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    let active = true;
    let authRevision = 0;
    const applySession = (newSession) => {
      const revision = ++authRevision;
      const s = newSession ?? null;
      setSession(s);
      setUser(s?.user ?? null);
      setIsAdmin(false);
      setLoading(false);
      fetchAdminStatus(s?.user?.id ?? null).then((admin) => {
        if (active && revision === authRevision) setIsAdmin(admin);
      });
    };

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) throw error;
      if (active && authRevision === 0) applySession(data.session);
    }).catch((error) => {
      console.error('Could not restore the Supabase session.', error);
      if (active && authRevision === 0) setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      applySession(newSession);
    });

    return () => { active = false; subscription.unsubscribe(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const signUp = async (email, password, displayName) => {
    if (!isSupabaseConfigured) throw new Error('Auth is not configured.');
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName || 'Learner' } },
    });
    if (error) throw error;
    return data;
  };

  const signIn = async (email, password) => {
    if (!isSupabaseConfigured) throw new Error('Auth is not configured.');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  };

  const resetPassword = async (email) => {
    if (!isSupabaseConfigured) throw new Error('Auth is not configured.');
    const redirectTo = `${window.location.origin}${window.location.pathname}#/auth/reset`;
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw error;
  };

  const updatePassword = async (password) => {
    if (!isSupabaseConfigured) throw new Error('Auth is not configured.');
    const { data, error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    return data;
  };

  const signInWithProvider = async (provider) => {
    if (!isSupabaseConfigured) throw new Error('Auth is not configured.');
    if (!['google', 'github'].includes(provider)) throw new Error('Unsupported sign-in provider.');
    const redirectTo = `${window.location.origin}${window.location.pathname}#/home`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo },
    });
    if (error) throw error;
  };

  const signOut = async () => {
    if (!isSupabaseConfigured) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setIsAdmin(false);
  };

  const value = useMemo(() => ({
    configured: isSupabaseConfigured,
    loading,
    user,
    session,
    isAdmin,
    signUp,
    signIn,
    resetPassword,
    updatePassword,
    signInWithProvider,
    signOut,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [loading, user, session, isAdmin]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used within AuthProvider');
  return value;
}

