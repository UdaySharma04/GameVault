'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { AuthShell } from '@/components/auth-shell';
import { useAuth, useToast } from '@/components/providers';
import { createSupabaseBrowserClient, isBrowserSupabaseConfigured } from '@/lib/db/supabase-browser';

export default function ResetPasswordPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const { toast } = useToast();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [hasSession, setHasSession] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const supabaseReady = isBrowserSupabaseConfigured();

  useEffect(() => {
    if (!supabaseReady) {
      setHasSession(false);
      return;
    }
    const supabase = createSupabaseBrowserClient()!;
    supabase.auth.getSession().then(({ data }) => {
      setHasSession(Boolean(data.session));
    });
  }, [supabaseReady]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (!supabaseReady) {
      setError('Supabase Auth must be configured to finalize password resets.');
      return;
    }
    setSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient()!;
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) {
        setError(err.message);
        return;
      }
      await refreshUser();
      toast('Password updated successfully.', 'success');
      router.push('/');
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Security"
      title="Set a new password"
      subtitle="Choose a strong password for your GameVault account."
    >
      {hasSession === false && (
        <div className="mb-4 rounded-xl border border-[#D4A853]/35 bg-[#D4A853]/10 p-3.5 text-xs text-[#E8C988]">
          Your recovery session is missing or expired.{' '}
          <Link href="/forgot-password" className="font-semibold underline">
            Request a new reset link
          </Link>
          .
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="relative">
          <input
            type={showPass ? 'text' : 'password'}
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="New password (min 6 chars)"
            className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 pr-10 text-sm text-[#F2F3F5] focus:border-[#D4A853] focus:outline-none"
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
        <input
          type={showPass ? 'text' : 'password'}
          required
          minLength={6}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Confirm new password"
          className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F2F3F5] focus:border-[#D4A853] focus:outline-none"
        />
        {error && (
          <div className="rounded-xl border border-[#C96A6A]/35 bg-[#C96A6A]/10 px-3.5 py-2.5 text-xs text-[#F2A6A6]">
            {error}
          </div>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D4A853] py-2.5 text-sm font-semibold text-[#090A0C] hover:bg-[#E2BA6A] disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Update Password
        </button>
      </form>
    </AuthShell>
  );
}
