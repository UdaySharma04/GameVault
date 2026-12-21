import { NextResponse } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createSupabaseServerClient, isSupabaseConfigured } from '@/lib/db/supabase';

function sanitizeRedirectPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith('/') || rawNext.startsWith('//')) {
    return '/';
  }
  return rawNext;
}

function getSafeOrigin(request: Request): string {
  const { origin } = new URL(request.url);
  const forwardedHost = request.headers.get('x-forwarded-host');
  if (!forwardedHost) return origin;
  const isLocalHost =
    forwardedHost.startsWith('localhost') || forwardedHost.startsWith('127.0.0.1');
  if (isLocalHost) {
    return `http://${forwardedHost}`;
  }
  const forwardedProto = request.headers.get('x-forwarded-proto') || 'https';
  return `${forwardedProto}://${forwardedHost}`;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  const oauthError = searchParams.get('error_description') || searchParams.get('error');
  const next = sanitizeRedirectPath(searchParams.get('next'));
  const redirectOrigin = getSafeOrigin(request);

  if (oauthError) {
    return NextResponse.redirect(
      `${redirectOrigin}/login?error=${encodeURIComponent(oauthError)}`
    );
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) {
          return NextResponse.redirect(`${redirectOrigin}${next}`);
        }
        return NextResponse.redirect(
          `${redirectOrigin}/login?error=${encodeURIComponent(error.message)}`
        );
      }

      if (tokenHash && type) {
        const { error } = await supabase.auth.verifyOtp({
          type,
          token_hash: tokenHash,
        });
        if (!error) {
          const dest = type === 'recovery' ? '/reset-password' : next;
          return NextResponse.redirect(`${redirectOrigin}${dest}`);
        }
        return NextResponse.redirect(
          `${redirectOrigin}/login?error=${encodeURIComponent(error.message)}`
        );
      }
    }
  }

  return NextResponse.redirect(`${redirectOrigin}/login?error=auth_callback_failed`);
}
