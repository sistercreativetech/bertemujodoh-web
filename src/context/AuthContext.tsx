import React, { createContext, useContext, useEffect, useState, useTransition } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { translateAuthError } from '@/lib/authErrors';
import type { Profile, Membership, Gender } from '@/types/database';

interface SignUpData {
  email: string;
  password: string;
  fullName: string;
  gender: Gender;
  birthYear: number;
  city: string;
  province: string;
  occupation?: string;
}

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  membership: Membership | null;
  loading: boolean;
  isConfigured: boolean;
  signUp: (data: SignUpData) => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [membership, setMembership] = useState<Membership | null>(null);
  const [loading, setLoading] = useState(true);
  const [, startTransition] = useTransition();
  const isConfigured = isSupabaseConfigured();

  // Load User Profile & Membership from Supabase
  const fetchUserData = async (userId: string) => {
    try {
      // 1. Fetch Profile
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (!profileError && profileData) {
        setProfile(profileData as Profile);
      }

      // 2. Fetch Active Membership
      const { data: memData, error: memError } = await supabase
        .from('memberships')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!memError && memData) {
        setMembership(memData as Membership);
      }
    } catch (err) {
      console.error('Error fetching profile/membership:', err);
    }
  };

  useEffect(() => {
    // If Supabase credentials are configured, listen to real Auth state
    if (isConfigured) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user) {
          setUser(session.user);
          fetchUserData(session.user.id).finally(() => setLoading(false));
        } else {
          setLoading(false);
        }
      });

      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          setUser(session.user);
          fetchUserData(session.user.id);
        } else {
          setUser(null);
          setProfile(null);
          setMembership(null);
        }
      });

      return () => {
        subscription.unsubscribe();
      };
    }
    setLoading(false);
  }, [isConfigured]);

  const signUp = async (
    data: SignUpData
  ): Promise<{ error: string | null }> => {
    if (!isConfigured) return { error: 'Layanan akun belum dikonfigurasi. Hubungi admin.' };

    try {
      const { data: authData, error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          emailRedirectTo: `${window.location.origin}/dashboard`,
          data: {
            full_name: data.fullName,
            gender: data.gender,
            birth_year: data.birthYear,
            city: data.city,
            province: data.province,
            occupation: data.occupation || '',
          },
        },
      });

      if (error) return { error: translateAuthError(error) };

      // Email yang sudah terdaftar dikembalikan sebagai user tanpa identities.
      if (authData.user && authData.user.identities?.length === 0) {
        return { error: translateAuthError({ message: 'User already registered', code: 'user_already_exists' }) };
      }

      // Tanpa verifikasi email: akun langsung aktif (trigger auto_confirm_email di database).
      // Jika Supabase belum memberi sesi, langsung masuk dengan kata sandi yang sama.
      let session = authData.session;
      if (!session) {
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
          email: data.email,
          password: data.password,
        });
        if (signInError) return { error: translateAuthError(signInError) };
        session = signInData.session;
      }
      if (!session) return { error: 'Akun dibuat, tetapi gagal masuk otomatis. Silakan masuk manual.' };

      setUser(session.user);
      await fetchUserData(session.user.id);
      return { error: null };
    } catch (err: unknown) {
      return { error: err instanceof Error ? translateAuthError(err) : 'Gagal mendaftar akun' };
    }
  };

  const signIn = async (email: string, password: string): Promise<{ error: string | null }> => {
    if (!isConfigured) return { error: 'Layanan akun belum dikonfigurasi. Hubungi admin.' };

    try {
      const { data: authData, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) return { error: translateAuthError(error) };
      if (authData.user) {
        setUser(authData.user);
        await fetchUserData(authData.user.id);
      }
      return { error: null };
    } catch (err: unknown) {
      return { error: err instanceof Error ? translateAuthError(err) : 'Gagal masuk akun' };
    }
  };

  const signOut = async () => {
    if (isConfigured) {
      await supabase.auth.signOut();
    }
    startTransition(() => {
      setUser(null);
      setProfile(null);
      setMembership(null);
    });
  };

  const refreshProfile = async () => {
    if (user && isConfigured) {
      await fetchUserData(user.id);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        membership,
        loading,
        isConfigured,
        signUp,
        signIn,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
