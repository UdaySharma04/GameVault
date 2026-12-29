import type { GameVideo } from '@/lib/types';

export type ResolvedVideoSource =
  | {
      kind: 'youtube';
      url: string;
      embedUrl: string;
      videoId: string;
    }
  | {
      kind: 'hls';
      url: string;
    }
  | {
      kind: 'direct';
      url: string;
    };

function parseSafeHttpUrl(raw?: string | null): URL | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function extractYouTubeId(raw?: string | null): string | null {
  const parsed = parseSafeHttpUrl(raw);
  if (!parsed) return null;

  const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();

  if (host === 'youtu.be') {
    const id = parsed.pathname.split('/').filter(Boolean)[0];
    return id && /^[A-Za-z0-9_-]{6,15}$/.test(id) ? id : null;
  }

  if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    if (parsed.pathname === '/watch') {
      const id = parsed.searchParams.get('v');
      return id && /^[A-Za-z0-9_-]{6,15}$/.test(id) ? id : null;
    }
    const match = parsed.pathname.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{6,15})/);
    if (match?.[1]) return match[1];
  }

  return null;
}

/**
 * Resolves a GameVideo entry into a validated, playable source.
 * Returns null if the video has no valid playable URL.
 */
export function resolveVideoSource(video: GameVideo | null | undefined): ResolvedVideoSource | null {
  if (!video) return null;

  // 1. YouTube URL (in either videoUrl or hlsUrl)
  const ytId = extractYouTubeId(video.videoUrl) || extractYouTubeId(video.hlsUrl);
  if (ytId) {
    return {
      kind: 'youtube',
      url: `https://www.youtube.com/watch?v=${ytId}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`,
      videoId: ytId,
    };
  }

  // 2. Direct MP4/WebM/OGG URL (when present and not an m3u8 manifest)
  const directUrl = parseSafeHttpUrl(video.videoUrl);
  if (directUrl) {
    const isHlsPath = /\.m3u8(\?|$)/i.test(directUrl.pathname + directUrl.search);
    if (isHlsPath) {
      return {
        kind: 'hls',
        url: directUrl.toString(),
      };
    }
    return {
      kind: 'direct',
      url: directUrl.toString(),
    };
  }

  // 3. Adaptive HLS (.m3u8) stream — standard format from Steam Store API
  const hlsUrl = parseSafeHttpUrl(video.hlsUrl);
  if (hlsUrl && /\.m3u8(\?|$)/i.test(hlsUrl.pathname + hlsUrl.search)) {
    return {
      kind: 'hls',
      url: hlsUrl.toString(),
    };
  }

  return null;
}

export function formatVideoTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}
