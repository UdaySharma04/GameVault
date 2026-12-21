'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { createSupabaseBrowserClient, isBrowserSupabaseConfigured } from '@/lib/db/supabase-browser';
import type { UserProfile } from '@/lib/types';

type ToastKind = 'success' | 'error' | 'info';
interface ToastMessage {
  id: string;
  kind: ToastKind;
  message: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  authMode: 'local' | 'supabase';
  loading: boolean;
  authModalOpen: boolean;
  openAuthModal: (defaultTab?: 'login' | 'register') => void;
  closeAuthModal: () => void;
  authModalTab: 'login' | 'register';
  setAuthModalTab: (tab: 'login' | 'register') => void;
  refreshUser: () => Promise<void>;
  setUser: (user: UserProfile | null) => void;
  logout: () => Promise<void>;
}

interface ToastContextValue {
  toast: (message: string, kind?: ToastKind) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const ToastContext = createContext<ToastContextValue | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AppProviders');
  return ctx;
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside AppProviders');
  return ctx;
}

export function AppProviders({
  children,
  initialUser,
  initialMode,
}: {
  children: ReactNode;
  initialUser: UserProfile | null;
  initialMode: 'local' | 'supabase';
}) {
  const [user, setUser] = useState<UserProfile | null>(initialUser);
  const [authMode, setAuthMode] = useState<'local' | 'supabase'>(initialMode);
  const [loading, setLoading] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register'>('login');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toast = useCallback((message: string, kind: ToastKind = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, kind, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const refreshUser = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
        if (data.mode) setAuthMode(data.mode);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    if (isBrowserSupabaseConfigured()) {
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
    }
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    toast('Signed out of GameVault.', 'info');
  }, [toast]);

  // Keep client auth state synchronized with Supabase Auth session changes
  useEffect(() => {
    if (!isBrowserSupabaseConfigured()) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        refreshUser();
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
      }
    });
    return () => {
      subscription.unsubscribe();
    };
  }, [refreshUser]);

  const openAuthModal = useCallback((defaultTab: 'login' | 'register' = 'login') => {
    setAuthModalTab(defaultTab);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => setAuthModalOpen(false), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && authModalOpen) closeAuthModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [authModalOpen, closeAuthModal]);

  return (
    <MotionConfig reducedMotion="user">
      <ToastContext.Provider value={{ toast }}>
        <AuthContext.Provider
          value={{
            user,
            authMode,
            loading,
            authModalOpen,
            openAuthModal,
            closeAuthModal,
            authModalTab,
            setAuthModalTab,
            refreshUser,
            setUser,
            logout,
          }}
        >
          {children}
          {/* Global Animated Toast Stack */}
          <div
            aria-live="polite"
            className="pointer-events-none fixed right-5 bottom-5 z-[100] flex flex-col gap-2.5 sm:right-6 sm:bottom-6"
          >
            <AnimatePresence initial={false}>
              {toasts.map((t) => (
                <motion.div
                  key={t.id}
                  initial={{ opacity: 0, y: 18, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 32, scale: 0.96 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="glass-panel pointer-events-auto flex max-w-sm items-center gap-3 rounded-xl px-4 py-3 text-sm text-[#F2F3F5] shadow-2xl shadow-black/60"
                >
                  {t.kind === 'success' && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#6AB08A]" />
                  )}
                  {t.kind === 'error' && (
                    <AlertCircle className="h-4 w-4 shrink-0 text-[#C96A6A]" />
                  )}
                  {t.kind === 'info' && <Info className="h-4 w-4 shrink-0 text-[#D4A853]" />}
                  <span className="leading-snug">{t.message}</span>
                  <button
                    type="button"
                    onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                    className="ml-auto text-[#6C7280] transition-colors hover:text-[#F2F3F5]"
                    aria-label="Dismiss notification"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </AuthContext.Provider>
      </ToastContext.Provider>
    </MotionConfig>
  );
}
