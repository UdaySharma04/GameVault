'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, Save, KeyRound, Trash2, ShieldAlert, Lock, Globe } from 'lucide-react';
import { useAuth, useToast } from '@/components/providers';
import { createSupabaseBrowserClient, isBrowserSupabaseConfigured } from '@/lib/db/supabase-browser';

export function SettingsClient() {
  const router = useRouter();
  const { user, setUser, logout, authMode } = useAuth();
  const { toast } = useToast();

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [favoriteGenre, setFavoriteGenre] = useState(user?.favoriteGenre || '');
  const [visibility, setVisibility] = useState<'public' | 'private'>(
    user?.profileVisibility || 'public'
  );
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState('');
  const [deleting, setDeleting] = useState(false);

  if (!user) {
    return (
      <div className="mx-auto flex min-h-[75vh] max-w-lg flex-col items-center justify-center px-4 pt-24 text-center">
        <h1 className="font-display text-2xl font-semibold text-[#F2F3F5]">
          Sign in to manage account settings
        </h1>
        <Link
          href="/login?next=/settings"
          className="mt-5 rounded-xl bg-[#D4A853] px-6 py-2.5 text-sm font-semibold text-[#090A0C]"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch('/api/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName,
          username,
          bio,
          avatarUrl: avatarUrl.trim() || null,
          favoriteGenre: favoriteGenre.trim() || null,
          profileVisibility: visibility,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Could not update profile.', 'error');
        return;
      }
      setUser(data.user);
      toast('Profile updated.', 'success');
      router.refresh();
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast('New password must be at least 6 characters.', 'error');
      return;
    }
    setSavingPass(true);
    try {
      if (isBrowserSupabaseConfigured()) {
        const supabase = createSupabaseBrowserClient()!;
        const { error: err } = await supabase.auth.updateUser({ password: newPassword });
        if (err) {
          toast(err.message, 'error');
          return;
        }
        setCurrentPassword('');
        setNewPassword('');
        toast('Password updated successfully.', 'success');
        return;
      }

      const res = await fetch('/api/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'change_password',
          currentPassword,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Could not change password.', 'error');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      toast('Password updated successfully.', 'success');
    } finally {
      setSavingPass(false);
    }
  };

  const deleteAccount = async () => {
    if (confirmDelete !== user.username) {
      toast(`Type "${user.username}" to confirm deletion.`, 'error');
      return;
    }
    setDeleting(true);
    try {
      const res = await fetch('/api/account', { method: 'DELETE' });
      if (res.ok) {
        await logout();
        router.push('/');
        router.refresh();
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 pt-28 pb-16 sm:px-6">
      <div className="border-b border-white/8 pb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#D4A853]">
          Account
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#F5F6F8] sm:text-4xl">
          Account Settings
        </h1>
        <p className="mt-1 text-sm text-[#A1A7B3]">
          Manage your GameVault identity, privacy preferences, and security.
        </p>
      </div>

      {/* Profile Form */}
      <form onSubmit={saveProfile} className="surface-card space-y-5 rounded-2xl p-6">
        <h2 className="font-display text-lg font-semibold text-[#F2F3F5]">Profile Information</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-xs text-[#A1A7B3]">Display Name</span>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F2F3F5] focus:border-[#D4A853] focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs text-[#A1A7B3]">Username</span>
            <input
              type="text"
              required
              minLength={3}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F2F3F5] focus:border-[#D4A853] focus:outline-none"
            />
          </label>
        </div>

        <label className="block">
          <span className="mb-1.5 block text-xs text-[#A1A7B3]">Avatar Image URL (optional)</span>
          <input
            type="url"
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
            placeholder="https://..."
            className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F2F3F5] focus:border-[#D4A853] focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs text-[#A1A7B3]">Favorite Genre</span>
          <input
            type="text"
            value={favoriteGenre}
            onChange={(e) => setFavoriteGenre(e.target.value)}
            placeholder="e.g. RPG, Action, Horror"
            className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F2F3F5] focus:border-[#D4A853] focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs text-[#A1A7B3]">Bio</span>
          <textarea
            rows={3}
            maxLength={400}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell other players what worlds you love..."
            className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F2F3F5] focus:border-[#D4A853] focus:outline-none"
          />
        </label>

        <div>
          <span className="mb-2 block text-xs text-[#A1A7B3]">Profile Visibility</span>
          <div className="grid grid-cols-2 gap-3">
            {([
              { id: 'public', label: 'Public Profile', icon: Globe, desc: 'Visible to everyone' },
              { id: 'private', label: 'Private Profile', icon: Lock, desc: 'Only you can view' },
            ] as const).map((opt) => {
              const Icon = opt.icon;
              const active = visibility === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setVisibility(opt.id)}
                  className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                    active
                      ? 'border-[#D4A853] bg-[#D4A853]/12 text-[#F2F3F5]'
                      : 'border-white/10 bg-[#090A0C] text-[#9CA3AF]'
                  }`}
                >
                  <Icon className="h-4 w-4 text-[#D4A853]" />
                  <div>
                    <p className="text-xs font-semibold">{opt.label}</p>
                    <p className="text-[11px] text-[#7E8594]">{opt.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={savingProfile}
          className="inline-flex items-center gap-2 rounded-xl bg-[#D4A853] px-5 py-2.5 text-sm font-semibold text-[#090A0C] hover:bg-[#E2BA6A] disabled:opacity-60"
        >
          {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Profile
        </button>
      </form>

      {/* Password Form */}
      <form onSubmit={changePassword} className="surface-card space-y-4 rounded-2xl p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-[#F2F3F5]">
          <KeyRound className="h-4 w-4 text-[#D4A853]" />
          Change Password
        </h2>
        <div className={`grid grid-cols-1 gap-4 ${authMode === 'local' ? 'sm:grid-cols-2' : ''}`}>
          {authMode === 'local' && (
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F2F3F5] focus:border-[#D4A853] focus:outline-none"
            />
          )}
          <input
            type="password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (min 6 chars)"
            className="w-full rounded-xl border border-white/10 bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F2F3F5] focus:border-[#D4A853] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={savingPass}
          className="rounded-xl border border-white/15 bg-white/[0.05] px-5 py-2.5 text-xs font-semibold text-[#F2F3F5] hover:border-[#D4A853]/50"
        >
          {savingPass ? 'Updating...' : 'Update Password'}
        </button>
      </form>

      {/* Danger Zone */}
      <div className="rounded-2xl border border-[#C96A6A]/35 bg-[#C96A6A]/[0.06] p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-[#F2A6A6]">
          <ShieldAlert className="h-4 w-4" />
          Danger Zone
        </h2>
        <p className="mt-1 text-xs text-[#C8A4A4]">
          Deleting your account permanently removes your library, ratings, reviews, and collections. Type <strong>{user.username}</strong> below to confirm.
        </p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={confirmDelete}
            onChange={(e) => setConfirmDelete(e.target.value)}
            placeholder={user.username}
            className="flex-1 rounded-xl border border-[#C96A6A]/35 bg-[#090A0C] px-3.5 py-2 text-sm text-[#F2F3F5] focus:outline-none"
          />
          <button
            type="button"
            disabled={deleting}
            onClick={deleteAccount}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C96A6A] px-5 py-2 text-xs font-semibold text-[#090A0C] hover:bg-[#D97C7C] disabled:opacity-60"
          >
            <Trash2 className="h-4 w-4" />
            Delete Account
          </button>
        </div>
      </div>
    </div>
  );
}
