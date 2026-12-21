import { cookies } from 'next/headers';
import { getLocalUserByToken, getLocalUserByUsername, SESSION_COOKIE_NAME } from '@/lib/db/store';
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
  isSupabaseConfigured,
} from '@/lib/db/supabase';
import type { UserProfile } from '@/lib/types';

export function getAuthMode(): 'supabase' | 'local' {
  return isSupabaseConfigured() ? 'supabase' : 'local';
}

function mapSupabaseProfile(
  profile: Record<string, unknown>,
  email?: string,
  fallbackJoinedAt?: string
): UserProfile {
  return {
    id: String(profile.id),
    username: String(profile.username || email?.split('@')[0] || 'player'),
    displayName: String(profile.display_name || email?.split('@')[0] || 'Player'),
    avatarUrl: (profile.avatar_url as string | null) || null,
    bio: String(profile.bio || ''),
    favoriteGenre: (profile.favorite_genre as string | null) || null,
    isCritic: Boolean(profile.is_critic),
    role: profile.role === 'admin' ? 'admin' : 'user',
    profileVisibility: profile.profile_visibility === 'private' ? 'private' : 'public',
    joinedAt: String(profile.created_at || fallbackJoinedAt || new Date().toISOString()),
    email,
    termsAcceptedAt: (profile.terms_accepted_at as string | null) || null,
  };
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
      .maybeSingle();

    if (profile) {
      return mapSupabaseProfile(profile, user.email, user.created_at);
    }

    const fallbackUsername =
      (user.user_metadata?.username as string | undefined) ||
      user.email?.split('@')[0] ||
      `player_${user.id.slice(0, 8)}`;

    return {
      id: user.id,
      username: fallbackUsername,
      displayName:
        (user.user_metadata?.display_name as string | undefined) ||
        (user.user_metadata?.full_name as string | undefined) ||
        fallbackUsername,
      avatarUrl: (user.user_metadata?.avatar_url as string | null) || null,
      bio: '',
      favoriteGenre: null,
      isCritic: false,
      role: 'user',
      profileVisibility: 'public',
      joinedAt: user.created_at,
      email: user.email,
      termsAcceptedAt: null,
    };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return getLocalUserByToken(token);
}

export async function getUserByUsername(username: string): Promise<UserProfile | null> {
  const norm = username.trim().toLowerCase();
  if (isSupabaseConfigured()) {
    const admin = createSupabaseAdminClient();
    const client = admin || (await createSupabaseServerClient());
    if (!client) return null;
    const { data: profile } = await client
      .from('profiles')
      .select('*')
      .eq('username', norm)
      .maybeSingle();
    if (profile) {
      return mapSupabaseProfile(profile);
    }
  }
  return getLocalUserByUsername(norm);
}
