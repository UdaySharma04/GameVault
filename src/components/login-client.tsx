'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import { AuthShell } from '@/components/auth-shell';
import { useAuth, useToast } from '@/components/providers';
import { createSupabaseBrowserClient, isBrowserSupabaseConfigured } from '@/lib/db/supabase-browser';

export function LoginClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get('next');
  const next = rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/';
  const callbackError = searchParams.get('error');

  const { setUser, refreshUser, authMode } = useAuth();
  const { toast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(
    callbackError
      ? callbackError === 'auth_callback_failed'
        ? 'Authentication callback failed. Please try again.'
        : callbackError
      : null
  );
  const [submitting, setSubmitting] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);

  const supabaseReady = isBrowserSupabaseConfigured();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (supabaseReady) {
        const supabase = createSupabaseBrowserClient()!;
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) {
          setError(authError.message);
          return;
        }
        await refreshUser();
        toast('Welcome back to GameVault.', 'success');
        router.push(next);
        router.refresh();
        return;
      }

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, rememberMe }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid email or password.');
        return;
      }
      setUser(data.user);
      toast(`Welcome back, ${data.user.displayName}.`, 'success');
      router.push(next);
      router.refresh();
    } catch {
      setError('Unable to sign in right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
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
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    if (oauthErr) {
      setError(oauthErr.message);
      toast(oauthErr.message, 'error');
      setOauthLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Sign In"
      title="Welcome back"
      subtitle="Access your GameVault library, ratings, reviews, and curated collections."
    >
      <button
        type="button"
        onClick={handleGoogleLogin}
        disabled={oauthLoading}
        className="mb-5 flex w-full items-center justify-center gap-2.5 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-[#F2F3F5] transition-colors hover:border-white/25 hover:bg-white/[0.08] disabled:opacity-60"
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

      <div className="mb-5 flex items-center gap-3 text-[11px] uppercase tracking-widest text-[#6C7280]">
        <span className="h-px flex-1 bg-white/8" />
        or with email
        <span className="h-px flex-1 bg-white/8" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#A1A7B3]">Email address</label>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F2F3F5] placeholder:text-[#4F5563] focus:border-[#D4A853] focus:outline-none"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-medium text-[#A1A7B3]">Password</label>
            <Link href="/forgot-password" className="text-xs text-[#D4A853] hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              type={showPass ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 pr-10 text-sm text-[#F2F3F5] placeholder:text-[#4F5563] focus:border-[#D4A853] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              aria-label={showPass ? 'Hide password' : 'Show password'}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-[#6C7280] hover:text-[#F2F3F5]"
            >
              {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#9CA3AF]">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="accent-[#D4A853]"
          />
          Keep me signed in on this device
        </label>

        {error && (
          <div className="rounded-xl border border-[#C96A6A]/35 bg-[#C96A6A]/10 px-3.5 py-2.5 text-xs text-[#F2A6A6]">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D4A853] px-4 py-2.5 text-sm font-semibold text-[#090A0C] transition-colors hover:bg-[#E2BA6A] disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Sign In
        </button>
      </form>

      <p className="mt-5 text-center text-xs text-[#9CA3AF]">
        New to GameVault?{' '}
        <Link href="/signup" className="font-medium text-[#D4A853] hover:underline">
          Create an account
        </Link>
      </p>

      <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-white/6 bg-[#090A0C]/80 px-3.5 py-2.5 text-[11px] leading-relaxed text-[#8C93A1]">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4A853]" />
        <span>
          {authMode === 'supabase'
            ? 'Secured by Supabase Auth & PostgreSQL Row Level Security.'
            : 'Local Dev Mode active. Demo admin: elena@gamevault.local / gamevault-demo-1'}
        </span>
      </div>
    </AuthShell>
  );
}
