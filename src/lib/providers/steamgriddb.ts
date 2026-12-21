/**
 * SteamGridDB API server-side adapter for high-resolution vertical grids (600x900),
 * hero banners (1920x620 / 3840x1240), transparent logos, and icons.
 * Activated automatically when STEAMGRIDDB_API_KEY is configured.
 */

export interface SteamGridArtwork {
  gridUrl: string | null;
  heroUrl: string | null;
  logoUrl: string | null;
}

export function isSteamGridConfigured(): boolean {
  return Boolean(process.env.STEAMGRIDDB_API_KEY && process.env.STEAMGRIDDB_API_KEY.trim().length > 0);
}

export async function fetchSteamGridArtworkBySteamId(steamAppId: number): Promise<SteamGridArtwork | null> {
  if (!isSteamGridConfigured()) return null;
  const key = process.env.STEAMGRIDDB_API_KEY!.trim();
  const headers = { Authorization: `Bearer ${key}` };

  try {
    const [gridsRes, heroesRes, logosRes] = await Promise.all([
      fetch(`https://www.steamgriddb.com/api/v2/grids/steam/${steamAppId}?dimensions=600x900&styles=alternate,no_logo,white_logo`, {
        headers,
        signal: AbortSignal.timeout(4500),
      }),
      fetch(`https://www.steamgriddb.com/api/v2/heroes/steam/${steamAppId}`, {
        headers,
        signal: AbortSignal.timeout(4500),
      }),
      fetch(`https://www.steamgriddb.com/api/v2/logos/steam/${steamAppId}`, {
        headers,
        signal: AbortSignal.timeout(4500),
      }),
    ]);

    const grids = gridsRes.ok ? await gridsRes.json() : null;
    const heroes = heroesRes.ok ? await heroesRes.json() : null;
    const logos = logosRes.ok ? await logosRes.json() : null;

    return {
      gridUrl: grids?.data?.[0]?.url || null,
      heroUrl: heroes?.data?.[0]?.url || null,
      logoUrl: logos?.data?.[0]?.url || null,
    };
  } catch {
    return null;
  }
}
