import type { NormalizedGame } from '@/lib/types';

export interface VibeSlice {
  label: string;
  kind: 'genre' | 'theme';
  percentage: number;
  color: string;
}

const VIBE_PALETTE = [
  '#D4A853', // GameVault gold
  '#5BA4CF', // Steel cerulean
  '#6AB08A', // Muted emerald
  '#9D86C9', // Soft amethyst
  '#E07A5F', // Warm terracotta
];

const GENRE_COLORS: Record<string, string> = {
  action: '#D4A853',
  adventure: '#5BA4CF',
  rpg: '#9D86C9',
  shooter: '#E07A5F',
  strategy: '#7C8CE0',
  simulation: '#6AA89F',
  racing: '#E08F4F',
  sports: '#6AB08A',
  indie: '#84B88F',
  casual: '#B0A484',
};

const THEME_COLORS: Record<string, string> = {
  horror: '#C96A6A',
  'survival horror': '#C96A6A',
  'psychological horror': '#B86A8C',
  stealth: '#7C8CE0',
  'open world': '#6AB08A',
  samurai: '#E07A5F',
  superhero: '#5BA4CF',
  'sci-fi': '#4EB8C9',
  cyberpunk: '#D86FA6',
  'dark fantasy': '#9D86C9',
  mythology: '#D4A853',
  'post-apocalyptic': '#B88B58',
  survival: '#6AB08A',
  tactical: '#7C8CE0',
  competitive: '#E07A5F',
  mystery: '#9D86C9',
  historical: '#C29D6B',
  roguelike: '#D4A853',
};

/**
 * Largest-remainder rounding guarantees integer percentages sum strictly to 100.
 */
function normalizePercentages(weights: number[]): number[] {
  const sum = weights.reduce((acc, w) => acc + w, 0);
  if (sum <= 0 || weights.length === 0) return [];

  const exact = weights.map((w) => (w / sum) * 100);
  const floored = exact.map((v) => Math.floor(v));
  let remainder = 100 - floored.reduce((acc, v) => acc + v, 0);

  const order = exact
    .map((v, idx) => ({ idx, frac: v - floored[idx] }))
    .sort((a, b) => b.frac - a.frac);

  for (let i = 0; i < order.length && remainder > 0; i++) {
    floored[order[i].idx] += 1;
    remainder -= 1;
  }

  return floored;
}

/**
 * Deterministically derives a game's genre & theme Vibe Chart composition
 * from its actual catalog metadata. No random values are ever generated.
 */
export function computeGameVibes(game: NormalizedGame, maxSlices = 5): VibeSlice[] {
  const candidates: Array<{ label: string; kind: 'genre' | 'theme'; weight: number }> = [];
  const seen = new Set<string>();

  const genreWeights = [3.2, 2.2, 1.45, 1.1];
  game.genres.forEach((raw, idx) => {
    const label = raw.trim();
    const key = label.toLowerCase();
    if (!label || seen.has(key)) return;
    seen.add(key);
    candidates.push({
      label,
      kind: 'genre',
      weight: genreWeights[idx] ?? 1.0,
    });
  });

  const themeWeights = [1.85, 1.35, 1.05, 0.85];
  game.themes.forEach((raw, idx) => {
    const label = raw.trim();
    const key = label.toLowerCase();
    if (!label || seen.has(key)) return;
    seen.add(key);
    candidates.push({
      label,
      kind: 'theme',
      weight: themeWeights[idx] ?? 0.75,
    });
  });

  if (candidates.length === 0) {
    return [{ label: 'Unclassified', kind: 'genre', percentage: 100, color: '#D4A853' }];
  }

  // Sort by weight descending and take the top slices
  const top = candidates
    .sort((a, b) => b.weight - a.weight)
    .slice(0, maxSlices);

  const percentages = normalizePercentages(top.map((t) => t.weight));
  const usedColors = new Set<string>();

  return top.map((item, idx) => {
    const key = item.label.toLowerCase();
    const preferred =
      item.kind === 'genre' ? GENRE_COLORS[key] : THEME_COLORS[key];

    let color = preferred && !usedColors.has(preferred) ? preferred : '';
    if (!color) {
      color =
        VIBE_PALETTE.find((c) => !usedColors.has(c)) ||
        VIBE_PALETTE[idx % VIBE_PALETTE.length];
    }
    usedColors.add(color);

    return {
      label: item.label,
      kind: item.kind,
      percentage: percentages[idx],
      color,
    };
  });
}

export function getSharedVibeTags(
  source: NormalizedGame,
  candidate: NormalizedGame
): string[] {
  const sourceTags = new Set(
    [...source.genres, ...source.themes].map((t) => t.toLowerCase())
  );
  const shared: string[] = [];
  const seen = new Set<string>();
  for (const tag of [...candidate.genres, ...candidate.themes]) {
    const key = tag.toLowerCase();
    if (sourceTags.has(key) && !seen.has(key)) {
      seen.add(key);
      shared.push(tag);
    }
  }
  return shared.slice(0, 3);
}
