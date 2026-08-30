import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { invokeEdgeFunction } from '../lib/edgeFunctions';
import { appUrl } from '../lib/domains';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  checkAdminStatus: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  const checkAdminStatus = async () => {
    if (!user) {
      setIsAdmin(false);
      setIsSuperAdmin(false);
      return;
    }

    try {
      const { data: adminCheck } = await supabase.rpc('is_admin', { check_user_id: user.id });
      const { data: superAdminCheck } = await supabase.rpc('is_super_admin', { check_user_id: user.id });

      setIsAdmin(adminCheck || false);
      setIsSuperAdmin(superAdminCheck || false);
    } catch (error) {
      console.error('[AUTH] Error checking admin status:', error);
      setIsAdmin(false);
      setIsSuperAdmin(false);
    }
  };

  useEffect(() => {
    console.log('[AUTH] Initializing auth state...');

    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error) {
        console.error('[AUTH] Session restore error:', error);
      }

      console.log('[AUTH] Session restored:', session ? `Yes (User: ${session.user.id})` : 'No');
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);

      if (session?.user) {
        logUserSessionForAudit(session.user.id, 'session_restored');
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('[AUTH] Event:', event, 'User:', session?.user?.id || 'none', 'Session:', !!session);

      setSession(session);
      setUser(session?.user ?? null);

      if (event === 'SIGNED_IN' && session?.user) {
        console.log('[AUTH] User signed in successfully');
        logUserSessionForAudit(session.user.id, 'signed_in');
      } else if (event === 'SIGNED_OUT') {
        console.log('[AUTH] User signed out');
      } else if (event === 'TOKEN_REFRESHED') {
        console.log('[AUTH] Token refreshed successfully');
      } else if (event === 'USER_UPDATED') {
        console.log('[AUTH] User updated');
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const logUserSessionForAudit = async (userId: string, eventType: string) => {
    try {
      const token = Math.random().toString(36).substring(2) + Date.now().toString(36);

      await supabase.from('user_sessions').insert({
        user_id: userId,
        session_token: token,
        ip_address: 'client',
        user_agent: navigator.userAgent,
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      });

      console.log('[AUTH] Session logged for audit:', eventType);
    } catch (error) {
      console.error('[AUTH] Failed to log session (non-critical):', error);
    }
  };

  useEffect(() => {
    if (user) {
      checkAdminStatus();
    } else {
      setIsAdmin(false);
      setIsSuperAdmin(false);
    }
  }, [user]);

  const signIn = async (email: string, password: string) => {
    console.log('[AUTH] Attempting sign in...');

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.error('[AUTH] Sign in error:', error.message);
      throw error;
    }

    if (!data.session) {
      console.error('[AUTH] Sign in succeeded but no session returned');
      throw new Error('Authentication failed - no session created');
    }

    console.log('[AUTH] Sign in successful, session created');

    if (data.user) {
      try {
        await invokeEdgeFunction('send-signin-notification', {
          body: {
            userId: data.user.id,
            email: data.user.email,
            ipAddress: 'client',
            userAgent: navigator.userAgent
          },
        });
      } catch (emailError) {
        console.error('[AUTH] Failed to send signin notification:', emailError);
      }
    }
  };

  const signUp = async (email: string, password: string) => {
    console.log('[AUTH] Attempting sign up...');

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      console.error('[AUTH] Sign up error:', error.message);
      throw error;
    }

    console.log('[AUTH] Sign up successful');

    if (data.user) {
      let publicUser: { id: string } | null = null;
      let lastProfileError: Error | null = null;

      if (data.session) {
        for (let attempt = 0; attempt < 5 && !publicUser; attempt += 1) {
          const { data: profile, error: profileError } = await supabase
            .from('users')
            .select('id')
            .eq('id', data.user.id)
            .maybeSingle();

          publicUser = profile;
          lastProfileError = profileError;

          if (!publicUser && !profileError && attempt < 4) {
            await new Promise(resolve => window.setTimeout(resolve, 150 * 2 ** attempt));
          }
        }
      }

      if (lastProfileError) {
        console.error('Error checking user creation:', lastProfileError);
      }

      if (data.session && !publicUser) {
        console.log('User not found in public.users, attempting manual sync');
        try {
          const { data: syncResult, error: syncError } = await supabase.rpc('ensure_current_user_profile');

          if (syncError) {
            console.error('Manual sync error:', syncError);
            throw new Error('Failed to initialize user profile. Please try again or contact support.');
          }

          if (!syncResult?.success) {
            console.error('Manual sync failed:', syncResult);
            throw new Error('Failed to create user profile. Please contact support.');
          }

          console.log('Manual user sync successful:', syncResult);
        } catch (syncErr) {
          console.error('Exception during manual sync:', syncErr);
          throw new Error('Database error creating new user. Please try again or contact support.');
        }
      }

      if (data.session) {
        try {
          await invokeEdgeFunction('send-signup-notification', {
            body: {
              userId: data.user.id,
              email: data.user.email
            },
          });
        } catch (emailError) {
          console.error('Failed to send signup notification:', emailError);
        }
      }
    }
  };

  const signInWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: appUrl('/auth/callback'),
      },
    });
    if (error) throw error;
  };

  const signOut = async () => {
    console.log('[AUTH] Signing out...');

    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error('[AUTH] Sign out error:', error);
      throw error;
    }

    console.log('[AUTH] Sign out successful');
  };

  const value = {
    user,
    session,
    loading,
    isAdmin,
    isSuperAdmin,
    signIn,
    signUp,
    signInWithGoogle,
    signOut,
    checkAdminStatus,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
