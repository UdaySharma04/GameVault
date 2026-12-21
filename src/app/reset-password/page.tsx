'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { AuthShell } from '@/components/auth-shell';
import { useToast } from '@/components/providers';
import { createSupabaseBrowserClient, isBrowserSupabaseConfigured } from '@/lib/db/supabase-browser';

export default function ResetPasswordPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (!isBrowserSupabaseConfigured()) {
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
      toast('Password updated successfully.', 'success');
      router.push('/login');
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
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="New password"
          className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F2F3F5] focus:border-[#D4A853] focus:outline-none"
        />
        <input
          type="password"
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
