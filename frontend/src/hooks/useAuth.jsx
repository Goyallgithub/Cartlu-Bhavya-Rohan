import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getSupabase, isSupabaseEnabled } from '../lib/supabase';
import { api, setAuthToken, getAuthToken } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { user: profile } = await api.getMe();
      setUser(profile);
    } catch {
      setAuthToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const loginWithOtp = async (phone, otp) => {
    const result = await api.verifyOtp(phone, otp);
    if (result.session?.access_token) {
      setAuthToken(result.session.access_token);
      setSession(result.session);
      if (isSupabaseEnabled) {
        const supabase = await getSupabase();
        await supabase.auth.setSession({
          access_token: result.session.access_token,
          refresh_token: result.session.refresh_token,
        });
      }
    }
    if (result.user) {
      setUser(result.user);
    }
    return result;
  };

  const completeProfile = async (data) => {
    const { user: profile } = await api.completeProfile(data);
    setUser(profile);
    return profile;
  };

  const logout = async () => {
    setAuthToken(null);
    setUser(null);
    setSession(null);
    if (isSupabaseEnabled) {
      const supabase = await getSupabase();
      await supabase.auth.signOut();
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, loginWithOtp, completeProfile, logout, refreshProfile: loadProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
