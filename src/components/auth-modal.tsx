'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Loader2, ShieldCheck } from 'lucide-react';
import { useAuth, useToast } from '@/components/providers';
import { EDITORIAL_EASE } from '@/components/motion-primitives';
import { createSupabaseBrowserClient, isBrowserSupabaseConfigured } from '@/lib/db/supabase-browser';

export function AuthModal() {
  const router = useRouter();
  const {
    authModalOpen,
    closeAuthModal,
    authModalTab,
    setAuthModalTab,
    setUser,
    refreshUser,
    authMode,
  } = useAuth();
  const { toast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [verificationMsg, setVerificationMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);

  const supabaseReady = isBrowserSupabaseConfigured();

  const handleGoogleOAuth = async () => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      const msg =
        'Supabase client is not configured in this environment. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.';
      setError(msg);
      toast(msg, 'error');
      return;
    }
    setError(null);
    setOauthLoading(true);
    const currentPath =
      typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/';
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(currentPath)}`,
      },
    });
    if (oauthErr) {
      setError(oauthErr.message);
      toast(oauthErr.message, 'error');
      setOauthLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setVerificationMsg(null);
    setSubmitting(true);
    try {
      if (supabaseReady) {
        const supabase = createSupabaseBrowserClient()!;
        if (authModalTab === 'login') {
          const { error: authErr } = await supabase.auth.signInWithPassword({ email, password });
          if (authErr) {
            setError(authErr.message);
            return;
          }
          await refreshUser();
          toast('Welcome back to GameVault.', 'success');
          closeAuthModal();
          router.refresh();
          return;
        } else {
          const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
            email,
            password,
            options: {
              emailRedirectTo: `${window.location.origin}/auth/callback?next=/`,
              data: {
                display_name: displayName.trim(),
                username: username.trim().toLowerCase(),
              },
            },
          });
          if (signUpErr) {
            setError(signUpErr.message);
            return;
          }
          if (signUpData.user?.identities?.length === 0) {
            setError('An account with that email already exists.');
            return;
          }
          if (signUpData.session) {
            await refreshUser();
            toast(`Welcome to GameVault, ${displayName.trim()}!`, 'success');
            closeAuthModal();
            router.refresh();
            return;
          }
          setVerificationMsg(
            'Account created! Check your email inbox to verify your address before signing in.'
          );
          return;
        }
      }

      const endpoint = authModalTab === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        authModalTab === 'login'
          ? { email, password }
          : { email, password, username, displayName };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Authentication failed.');
        return;
      }
      setUser(data.user);
      toast(
        authModalTab === 'login'
          ? `Welcome back, ${data.user.displayName}.`
          : `Account created — welcome to GameVault, ${data.user.displayName}.`,
        'success'
      );
      closeAuthModal();
      setEmail('');
      setPassword('');
      setUsername('');
      setDisplayName('');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {authModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={closeAuthModal}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-[#111317] p-6 shadow-2xl shadow-black/80 sm:p-8"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
          >
            <button
              type="button"
              onClick={closeAuthModal}
              className="absolute top-4 right-4 rounded-lg p-1.5 text-[#6C7280] transition-colors hover:bg-white/5 hover:text-[#F2F3F5]"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#D4A853]">
                GameVault Account
              </p>
              <h2
                id="auth-modal-title"
                className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[#F2F3F5]"
              >
                {authModalTab === 'login' ? 'Welcome back' : 'Create your archive'}
              </h2>
              <p className="mt-1 text-sm text-[#A1A7B3]">
                Track your library, publish reviews, and curate custom collections.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGoogleOAuth}
              disabled={oauthLoading}
              className="mb-4 flex w-full items-center justify-center gap-2.5 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-[#F2F3F5] transition-colors hover:border-white/25 hover:bg-white/[0.08] disabled:opacity-60"
            >
              {oauthLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.9 3.4 14.7 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z" />
                </svg>
              )}
              Continue with Google
            </button>

            <div className="mb-4 grid grid-cols-2 rounded-xl bg-[#090A0C] p-1">
              {(['login', 'register'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setAuthModalTab(tab);
                    setError(null);
                    setVerificationMsg(null);
                  }}
                  className={`relative rounded-lg py-2 text-sm font-medium transition-colors ${
                    authModalTab === tab ? 'text-[#F2F3F5]' : 'text-[#6C7280] hover:text-[#A1A7B3]'
                  }`}
                >
                  {authModalTab === tab && (
                    <motion.span
                      layoutId="auth-tab-pill"
                      className="absolute inset-0 rounded-lg bg-[#1D2129]"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10">
                    {tab === 'login' ? 'Sign In' : 'Create Account'}
                  </span>
                </button>
              ))}
            </div>

            {verificationMsg ? (
              <div className="rounded-xl border border-[#6AB08A]/40 bg-[#6AB08A]/10 p-4 text-xs leading-relaxed text-[#B7E4C7]">
                {verificationMsg}
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {authModalTab === 'register' && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#A1A7B3]">
                        Display Name
                      </label>
                      <input
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="Alex Mercer"
                        className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F2F3F5] placeholder:text-[#4F5563] focus:border-[#D4A853] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#A1A7B3]">
                        Username
                      </label>
                      <input
                        type="text"
                        required
                        minLength={3}
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="alex_m"
                        className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F2F3F5] placeholder:text-[#4F5563] focus:border-[#D4A853] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#A1A7B3]">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F2F3F5] placeholder:text-[#4F5563] focus:border-[#D4A853] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-xs font-medium text-[#A1A7B3]">Password</label>
                    {authModalTab === 'login' && (
                      <Link
                        href="/forgot-password"
                        onClick={closeAuthModal}
                        className="text-xs text-[#D4A853] hover:underline"
                      >
                        Forgot password?
                      </Link>
                    )}
                  </div>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F2F3F5] placeholder:text-[#4F5563] focus:border-[#D4A853] focus:outline-none"
                  />
                </div>

                {error && (
                  <div className="rounded-xl border border-[#C96A6A]/35 bg-[#C96A6A]/10 px-3.5 py-2.5 text-xs text-[#F2A6A6]">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D4A853] px-4 py-2.5 text-sm font-semibold text-[#090A0C] transition-colors hover:bg-[#E0B96A] disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {authModalTab === 'login' ? 'Sign In' : 'Create Account'}
                </button>
              </form>
            )}

            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-white/5 bg-[#090A0C]/80 px-3.5 py-2.5 text-[11px] leading-relaxed text-[#8C93A1]">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4A853]" />
              <span>
                {authMode === 'supabase'
                  ? 'Secured by Supabase PostgreSQL & Auth.'
                  : 'Local Dev Mode — demo admin: elena@gamevault.local / gamevault-demo-1'}
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
