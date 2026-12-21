'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Loader2, MailCheck } from 'lucide-react';
import { AuthShell } from '@/components/auth-shell';
import { createSupabaseBrowserClient, isBrowserSupabaseConfigured } from '@/lib/db/supabase-browser';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isBrowserSupabaseConfigured()) {
      setError(
        'Password reset emails require Supabase Auth credentials configured in .env.local.'
      );
      return;
    }
    setSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient()!;
      const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });
      if (err) {
        setError(err.message);
        return;
      }
      setSent(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Account Recovery"
      title="Forgot password"
      subtitle="Enter the email associated with your GameVault account to receive a secure reset link."
    >
      {sent ? (
        <div className="space-y-4 rounded-xl border border-[#6AB08A]/35 bg-[#6AB08A]/10 p-5 text-sm text-[#B7E4C7]">
          <MailCheck className="h-6 w-6 text-[#6AB08A]" />
          <p>Check your inbox at <strong>{email}</strong> for a secure password reset link.</p>
          <Link href="/login" className="inline-block text-xs font-medium text-[#D4A853] hover:underline">
            Return to Sign In →
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#A1A7B3]">Email address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F2F3F5] focus:border-[#D4A853] focus:outline-none"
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
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D4A853] py-2.5 text-sm font-semibold text-[#090A0C] hover:bg-[#E2BA6A] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Send Reset Link
          </button>
          <p className="text-center text-xs text-[#9CA3AF]">
            <Link href="/login" className="text-[#D4A853] hover:underline">
              Back to Sign In
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
