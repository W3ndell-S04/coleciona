import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { User } from '../types';
import { isSupabaseConfigured, saveProfileToSupabase, supabase } from '../lib/supabase';
import { clearCountersStorage } from '../utils/codeGenerator';

export interface SignupResult {
  needsEmailConfirmation: boolean;
  message?: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isDemo: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, name?: string, username?: string) => Promise<SignupResult>;
  loginAsDemo: () => Promise<void>;
  updateProfile: (data: { name?: string; username?: string; avatar_url?: string }) => Promise<void>;
  logout: () => Promise<void>;
}

const LEGACY_KEYS = [
  'coleciona_auth_user_v1',
  'coleciona_items_v1',
  'coleciona_wishlist_v1',
  'coleciona_categories_v1',
  'coleciona_category_counters_v1',
];

export function clearUserScopedStorage(userId?: string): void {
  try {
    LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
    if (userId) {
      localStorage.removeItem(`coleciona_items_${userId}_v2`);
      localStorage.removeItem(`coleciona_wishlist_${userId}_v2`);
      localStorage.removeItem(`coleciona_categories_${userId}_v2`);
    }
    clearCountersStorage(userId);
  } catch {
    // ignore storage errors
  }

  if (typeof navigator !== 'undefined' && navigator.serviceWorker?.controller) {
    navigator.serviceWorker.controller.postMessage({ type: 'CLEAR_CACHE' });
  }
}

const DEMO_USER: User = {
  id: 'demo_visitor',
  email: 'visitante@coleciona.demo',
  name: 'Visitante (Modo Demo)',
  username: 'visitante_demo',
  avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&q=80',
  created_at: new Date().toISOString(),
  is_demo: true,
  role: 'demo',
};

function mapSupabaseSessionToUser(session: Session): User {
  const supUser = session.user;
  const email = supUser.email || 'usuario@coleciona.app';
  const fallbackName = email.split('@')[0] || 'Colecionador';

  return {
    id: supUser.id,
    email,
    name: (supUser.user_metadata?.name as string) || fallbackName,
    username: (supUser.user_metadata?.username as string) || fallbackName,
    avatar_url:
      (supUser.user_metadata?.avatar_url as string) ||
      `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(email)}`,
    created_at: supUser.created_at,
    is_demo: false,
    role: 'authenticated',
  };
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isDemo, setIsDemo] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const isDemoRef = useRef(isDemo);
  const activeUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    isDemoRef.current = isDemo;
  }, [isDemo]);

  useEffect(() => {
    activeUserIdRef.current = user && !user.is_demo ? user.id : null;
  }, [user]);

  // Remove legacy plaintext auth session key on startup
  useEffect(() => {
    try {
      localStorage.removeItem('coleciona_auth_user_v1');
    } catch {
      // ignore
    }
  }, []);

  // Derive active authenticated session strictly from Supabase getSession & onAuthStateChange
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;

    supabase.auth
      .getSession()
      .then(({ data: { session }, error }) => {
        if (!isMounted) return;
        if (error) {
          console.warn('Erro ao verificar sessão Supabase:', error.message);
          if (!isDemoRef.current) {
            setUser(null);
            setIsDemo(false);
          }
          setIsLoading(false);
          return;
        }

        if (session?.user) {
          const mapped = mapSupabaseSessionToUser(session);
          setIsDemo(false);
          setUser(mapped);
        } else if (!isDemoRef.current) {
          setUser(null);
          setIsDemo(false);
        }
        setIsLoading(false);
      })
      .catch(() => {
        if (!isMounted) return;
        if (!isDemoRef.current) {
          setUser(null);
          setIsDemo(false);
        }
        setIsLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isMounted) return;

      if (event === 'SIGNED_OUT' || !session?.user) {
        if (event === 'SIGNED_OUT' || !isDemoRef.current) {
          const prevId = activeUserIdRef.current;
          if (prevId) {
            clearUserScopedStorage(prevId);
          }
          setIsDemo(false);
          setUser(null);
        }
        return;
      }

      const previousId = activeUserIdRef.current;
      if (previousId && previousId !== session.user.id) {
        clearUserScopedStorage(previousId);
      }

      const mapped = mapSupabaseSessionToUser(session);
      setIsDemo(false);
      setUser(mapped);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      throw new Error('Informe seu e-mail e senha para acessar.');
    }

    if (!isSupabaseConfigured || !supabase) {
      throw new Error(
        'Autenticação em nuvem indisponível no momento. Utilize o Modo Demo ou tente novamente mais tarde.'
      );
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error) {
      throw new Error(error.message || 'E-mail ou senha inválidos.');
    }

    if (!data?.user || !data?.session) {
      throw new Error('Sessão não iniciada. Verifique se seu e-mail já foi confirmado.');
    }

    const supUser = mapSupabaseSessionToUser(data.session);
    setIsDemo(false);
    setUser(supUser);
    await saveProfileToSupabase(supUser);
  }, []);

  const signup = useCallback(
    async (email: string, password: string, name?: string, username?: string): Promise<SignupResult> => {
      const cleanEmail = email.trim();
      if (!cleanEmail || !password) {
        throw new Error('Informe um e-mail e uma senha válida.');
      }
      if (password.length < 6) {
        throw new Error('A senha deve ter pelo menos 6 caracteres.');
      }

      if (!isSupabaseConfigured || !supabase) {
        throw new Error(
          'Cadastro indisponível no momento. Acesse pelo Modo Demo ou tente novamente mais tarde.'
        );
      }

      const cleanUsername = username ? username.replace(/^@/, '').trim() : cleanEmail.split('@')[0];
      const cleanName = name?.trim() || cleanEmail.split('@')[0];

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            name: cleanName,
            username: cleanUsername,
          },
        },
      });

      if (error) {
        throw new Error(error.message || 'Não foi possível concluir o cadastro.');
      }

      if (!data?.user) {
        throw new Error('Falha inesperada ao criar a conta.');
      }

      // If email confirmation is required by Supabase, session will be null
      if (!data.session) {
        return {
          needsEmailConfirmation: true,
          message: 'Conta criada! Verifique seu e-mail para confirmar o cadastro antes de entrar.',
        };
      }

      const supUser = mapSupabaseSessionToUser(data.session);
      setIsDemo(false);
      setUser(supUser);
      await saveProfileToSupabase(supUser);

      return { needsEmailConfirmation: false };
    },
    []
  );

  const loginAsDemo = useCallback(async () => {
    const prevId = activeUserIdRef.current;
    if (prevId) {
      clearUserScopedStorage(prevId);
    }
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    setIsDemo(true);
    setUser({ ...DEMO_USER, created_at: new Date().toISOString() });
  }, []);

  const updateProfile = useCallback(
    async (data: { name?: string; username?: string; avatar_url?: string }) => {
      if (!user) return;
      if (isDemo || user.is_demo) {
        throw new Error('Edição permanente de perfil está disponível apenas para contas autenticadas.');
      }

      const cleanUsername =
        data.username !== undefined ? data.username.replace(/^@/, '').trim() : user.username;
      const updatedUser: User = {
        ...user,
        name: data.name !== undefined ? data.name : user.name,
        username: cleanUsername,
        avatar_url: data.avatar_url !== undefined ? data.avatar_url : user.avatar_url,
      };

      const saved = await saveProfileToSupabase(updatedUser);
      if (!saved) {
        throw new Error('Não foi possível salvar o perfil no servidor. Verifique sua sessão.');
      }
      setUser(updatedUser);
    },
    [user, isDemo]
  );

  const logout = useCallback(async () => {
    const userIdToClear = activeUserIdRef.current || undefined;
    clearUserScopedStorage(userIdToClear);
    setIsDemo(false);
    setUser(null);

    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user && !isDemo,
        isDemo,
        isLoading,
        login,
        signup,
        loginAsDemo,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
