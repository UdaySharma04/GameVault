import { cookies } from 'next/headers';
import { getLocalUserByToken, SESSION_COOKIE_NAME } from '@/lib/db/store';
import { createSupabaseServerClient, isSupabaseConfigured } from '@/lib/db/supabase';
import type { UserProfile } from '@/lib/types';

export function getAuthMode(): 'supabase' | 'local' {
  return isSupabaseConfigured() ? 'supabase' : 'local';
}

export async function getCurrentUser(): Promise<UserProfile | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return null;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();
    return {
      id: user.id,
      username: profile?.username || user.email?.split('@')[0] || 'player',
      displayName: profile?.display_name || user.email?.split('@')[0] || 'Player',
      avatarUrl: profile?.avatar_url || null,
      bio: profile?.bio || '',
      favoriteGenre: profile?.favorite_genre || null,
      isCritic: Boolean(profile?.is_critic),
      role: profile?.role === 'admin' ? 'admin' : 'user',
      profileVisibility: profile?.profile_visibility === 'private' ? 'private' : 'public',
      joinedAt: user.created_at,
      email: user.email,
      termsAcceptedAt: profile?.terms_accepted_at || null,
    };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return getLocalUserByToken(token);
}
