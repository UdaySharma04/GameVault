'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Loader2, Check, X, ShieldCheck } from 'lucide-react';
import { AuthShell } from '@/components/auth-shell';
import { useAuth, useToast } from '@/components/providers';
import { createSupabaseBrowserClient, isBrowserSupabaseConfigured } from '@/lib/db/supabase-browser';

function getPasswordStrength(pw: string): { label: string; score: number; color: string } {
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/[0-9]/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { label: 'Weak', score, color: '#C96A6A' };
  if (score === 2) return { label: 'Fair', score, color: '#D4A853' };
  if (score === 3) return { label: 'Strong', score, color: '#5BA4CF' };
  return { label: 'Excellent', score, color: '#6AB08A' };
}

export function SignupClient() {
  const router = useRouter();
  const { setUser, refreshUser, authMode } = useAuth();
  const { toast } = useToast();

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'ok' | 'taken'>('idle');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);

  const supabaseReady = isBrowserSupabaseConfigured();
  const strength = getPasswordStrength(password);

  useEffect(() => {
    if (username.trim().length < 3) {
      setUsernameStatus('idle');
      return;
    }
    setUsernameStatus('checking');
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/auth/check-username?username=${encodeURIComponent(username)}`);
        const data = await res.json();
        setUsernameStatus(data.available ? 'ok' : 'taken');
      } catch {
        setUsernameStatus('idle');
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [username]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!termsAccepted) {
      setError('Please accept the Terms of Service and Privacy Policy.');
      return;
    }
    if (usernameStatus === 'taken') {
      setError('That username is already taken.');
      return;
    }

    setSubmitting(true);
    try {
      if (supabaseReady) {
        const supabase = createSupabaseBrowserClient()!;
        const { data: signUpData, error: authError } = await supabase.auth.signUp({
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
        if (authError) {
          setError(authError.message);
          return;
        }
        // Supabase returns an empty identities array when email is already registered
        if (signUpData.user && signUpData.user.identities && signUpData.user.identities.length === 0) {
          setError('An account with that email already exists. Try signing in instead.');
          return;
        }
        if (signUpData.session) {
          await refreshUser();
          toast(`Welcome to GameVault, ${displayName.trim()}!`, 'success');
          router.push('/');
          router.refresh();
          return;
        }
        setSuccessMsg(
          'Account created! Please check your email inbox to verify your address before signing in.'
        );
        return;
      }

      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName,
          username,
          email,
          password,
          termsAccepted,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not create account.');
        return;
      }
      setUser(data.user);
      toast(`Welcome to GameVault, ${data.user.displayName}!`, 'success');
      router.push('/');
      router.refresh();
    } catch {
      setError('Unable to create account right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignup = async () => {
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
      options: { redirectTo: `${window.location.origin}/auth/callback?next=/` },
    });
    if (oauthErr) {
      setError(oauthErr.message);
      toast(oauthErr.message, 'error');
      setOauthLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!supabaseReady || !email) return;
    setResending(true);
    try {
      const supabase = createSupabaseBrowserClient()!;
      const { error: resendErr } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/` },
      });
      if (resendErr) {
        toast(resendErr.message, 'error');
      } else {
        toast('Verification email resent. Check your inbox.', 'success');
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Join GameVault"
      title="Create your account"
      subtitle="Build your personal library, rate games, and curate public collections."
    >
      <button
        type="button"
        onClick={handleGoogleSignup}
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
        Sign up with Google
      </button>

      {successMsg ? (
        <div className="space-y-3 rounded-xl border border-[#6AB08A]/40 bg-[#6AB08A]/10 p-4 text-sm text-[#B7E4C7]">
          <p>{successMsg}</p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={resending}
              className="rounded-lg border border-[#6AB08A]/40 px-3 py-1.5 text-xs font-medium text-[#B7E4C7] hover:bg-[#6AB08A]/15 disabled:opacity-60"
            >
              {resending ? 'Resending...' : 'Resend verification email'}
            </button>
            <Link href="/login" className="text-xs font-medium text-[#D4A853] hover:underline">
              Go to Sign In →
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#A1A7B3]">Full name</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Jordan Ellis"
                className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F2F3F5] placeholder:text-[#4F5563] focus:border-[#D4A853] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 flex items-center justify-between text-xs font-medium text-[#A1A7B3]">
                <span>Username</span>
                {usernameStatus === 'ok' && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] text-[#6AB08A]">
                    <Check className="h-3 w-3" /> Available
                  </span>
                )}
                {usernameStatus === 'taken' && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] text-[#C96A6A]">
                    <X className="h-3 w-3" /> Taken
                  </span>
                )}
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="jordan_e"
                className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F2F3F5] placeholder:text-[#4F5563] focus:border-[#D4A853] focus:outline-none"
              />
            </div>
          </div>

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
            <label className="mb-1.5 block text-xs font-medium text-[#A1A7B3]">Password</label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 pr-10 text-sm text-[#F2F3F5] placeholder:text-[#4F5563] focus:border-[#D4A853] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label="Toggle password visibility"
                className="absolute top-1/2 right-3 -translate-y-1/2 text-[#6C7280] hover:text-[#F2F3F5]"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {password && (
              <div className="mt-2">
                <div className="flex gap-1">
                  {[1, 2, 3, 4].map((n) => (
                    <span
                      key={n}
                      className="h-1 flex-1 rounded-full transition-colors"
                      style={{
                        backgroundColor: n <= strength.score ? strength.color : 'rgba(255,255,255,0.08)',
                      }}
                    />
                  ))}
                </div>
                <p className="mt-1 font-mono text-[10px]" style={{ color: strength.color }}>
                  Strength: {strength.label}
                </p>
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#A1A7B3]">
              Confirm password
            </label>
            <input
              type={showPass ? 'text' : 'password'}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F2F3F5] placeholder:text-[#4F5563] focus:border-[#D4A853] focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-snug text-[#9CA3AF]">
            <input
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              className="mt-0.5 accent-[#D4A853]"
            />
            <span>
              I agree to GameVault&apos;s Terms of Service and Privacy Policy.
            </span>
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
            Create Account
          </button>
        </form>
      )}

      <p className="mt-5 text-center text-xs text-[#9CA3AF]">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-[#D4A853] hover:underline">
          Sign in
        </Link>
      </p>

      <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-white/6 bg-[#090A0C]/80 px-3.5 py-2.5 text-[11px] leading-relaxed text-[#8C93A1]">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4A853]" />
        <span>
          {authMode === 'supabase'
            ? 'Email verification & OAuth are powered by Supabase Auth.'
            : 'Local Dev Mode active. Connect Supabase credentials in .env.local for live email verification & Google OAuth.'}
        </span>
      </div>
    </AuthShell>
  );
}
