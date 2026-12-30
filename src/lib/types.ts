export type ReleaseStatus = 'released' | 'upcoming' | 'early_access' | 'announced' | 'cancelled';
export type RelationshipType =
  | 'sequel'
  | 'prequel'
  | 'expansion'
  | 'dlc'
  | 'remake'
  | 'remaster'
  | 'original'
  | 'spin_off'
  | 'spiritual_successor'
  | 'bundle';
export type LibraryStatus =
  | 'want_to_play'
  | 'currently_playing'
  | 'completed'
  | 'on_hold'
  | 'dropped';
export type GamePerspective =
  | 'first_person'
  | 'third_person'
  | 'isometric'
  | 'side_scrolling'
  | 'top_down'
  | 'vr'
  | 'mixed';

export interface GameArtwork {
  cover: string;
  hero: string;
  header: string;
  logo: string | null;
  hasPortraitCover: boolean;
}

export interface GameScreenshot {
  url: string;
  thumbnailUrl: string;
  sortOrder: number;
}

export interface GameVideo {
  title: string;
  thumbnailUrl: string | null;
  videoUrl: string | null;
  hlsUrl: string | null;
  sortOrder: number;
}

export interface PurchaseLink {
  storeName: string;
  url: string;
  priceDisplay: string | null;
}

export interface GameRelationship {
  targetSlug: string;
  targetTitle: string;
  targetCover: string;
  targetYear: number | null;
  relationship: RelationshipType;
}

export interface NormalizedGame {
  id: string;
  slug: string;
  title: string;
  alternativeTitles: string[];
  shortDescription: string;
  description: string;
  releaseDate: string | null;
  releaseYear: number | null;
  releaseDateDisplay: string;
  releaseStatus: ReleaseStatus;
  developers: string[];
  publishers: string[];
  genres: string[];
  themes: string[];
  platforms: string[];
  gameModes: string[];
  isMultiplayer: boolean;
  perspective: GamePerspective;
  ageRating: string | null;
  ageRatingDescription: string | null;
  officialWebsite: string | null;
  steamAppId: number | null;
  rawgId: number | null;
  criticScore: number | null;
  criticSource: string | null;
  criticUrl: string | null;
  communityRating: number; // 0..5
  communityRatingCount: number;
  popularityScore: number;
  recommendations: number;
  estimatedHoursMain: number | null;
  estimatedHoursCompletionist: number | null;
  franchiseSlug: string | null;
  franchiseName: string | null;
  isFeatured: boolean;
  isTrending: boolean;
  artwork: GameArtwork;
  screenshots: GameScreenshot[];
  videos: GameVideo[];
  purchaseLinks: PurchaseLink[];
  relationships: GameRelationship[];
  dataSource: 'steam' | 'rawg' | 'steamgriddb' | 'merged';
  lastSyncedAt: string;
}

export interface Franchise {
  slug: string;
  name: string;
  description: string;
  foundedYear: number | null;
  heroImageUrl: string;
  coverImageUrl: string;
  gameCount: number;
  games: NormalizedGame[];
}

export interface TaxonomyItem {
  slug: string;
  name: string;
  description: string;
  count: number;
  coverImageUrl: string;
  heroImageUrl: string;
  accentColor?: string;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string;
  favoriteGenre: string | null;
  isCritic: boolean;
  role: 'user' | 'admin';
  profileVisibility: 'public' | 'private';
  joinedAt: string;
  email?: string;
  termsAcceptedAt?: string | null;
}

export interface LibraryEntry {
  id: string;
  userId: string;
  gameSlug: string;
  status: LibraryStatus;
  personalNotes: string;
  hoursPlayed: number;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RatingEntry {
  id: string;
  userId: string;
  gameSlug: string;
  score: number; // 0.5..5.0
  createdAt: string;
  updatedAt: string;
}

export type GameVerdict = 'skip' | 'timepass' | 'go_for_it' | 'masterpiece';

export interface VerdictEntry {
  id: string;
  userId: string;
  gameSlug: string;
  verdict: GameVerdict;
  createdAt: string;
  updatedAt: string;
}

export interface VerdictSummary {
  totalVotes: number;
  counts: Record<GameVerdict, number>;
  percentages: Record<GameVerdict, number>;
  dominantVerdict: GameVerdict | null;
  dominantPercentage: number;
  userVerdict: GameVerdict | null;
}

export const GAME_VERDICT_META: Record<
  GameVerdict,
  { label: string; description: string; color: string; bg: string; order: number }
> = {
  skip: {
    label: 'Skip',
    description: 'Not worth playing',
    color: '#D46A6A',
    bg: 'rgba(212, 106, 106, 0.14)',
    order: 0,
  },
  timepass: {
    label: 'Timepass',
    description: 'Decent, nothing special',
    color: '#9CA3AF',
    bg: 'rgba(156, 163, 175, 0.14)',
    order: 1,
  },
  go_for_it: {
    label: 'Go For It',
    description: 'Definitely worth trying',
    color: '#5BA4CF',
    bg: 'rgba(91, 164, 207, 0.14)',
    order: 2,
  },
  masterpiece: {
    label: 'Masterpiece',
    description: 'Exceptional game',
    color: '#D4A853',
    bg: 'rgba(212, 168, 83, 0.16)',
    order: 3,
  },
};

export interface ReviewEntry {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
  isCritic: boolean;
  gameSlug: string;
  gameTitle: string;
  gameCover: string;
  title: string;
  body: string;
  rating: number | null;
  containsSpoilers: boolean;
  platformPlayed: string | null;
  likesCount: number;
  likedByMe?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewReport {
  id: string;
  reviewId: string;
  reporterUserId: string;
  reason: string;
  status: 'open' | 'reviewed' | 'dismissed';
  createdAt: string;
}

export interface CollectionEntry {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  slug: string;
  title: string;
  description: string;
  isPublic: boolean;
  likesCount: number;
  likedByMe?: boolean;
  items: { gameSlug: string; note: string; sortOrder: number; gameTitle?: string; gameCover?: string; gameYear?: number | null }[];
  createdAt: string;
  updatedAt: string;
}

export interface TrendingEntry {
  gameSlug: string;
  rank: number;
  previousRank: number | null;
  rankDelta: number | null; // positive = rising
  status: 'new' | 'rising' | 'falling' | 'steady';
  trendScore: number;
  signals: {
    recencyMomentum: number;
    recommendationsScore: number;
    criticScore: number;
    communityScore: number;
    libraryAdditions: number;
    reviewActivity: number;
    detailViews: number;
  };
}

export interface TrendingSnapshot {
  id: string;
  periodLabel: string;
  generatedAt: string;
  entries: TrendingEntry[];
}

export interface SyncJobRecord {
  id: string;
  jobType: 'daily_catalog_sync' | 'weekly_trending' | 'data_quality_check' | 'manual_sync';
  status: 'running' | 'completed' | 'failed';
  itemsProcessed: number;
  itemsAdded: number;
  itemsUpdated: number;
  errorMessage: string | null;
  startedAt: string;
  finishedAt: string | null;
  triggeredBy: string;
}

export interface DiscoverQuery {
  q?: string;
  genre?: string;
  platform?: string;
  franchise?: string;
  developer?: string;
  publisher?: string;
  year?: string;
  status?: ReleaseStatus | 'all';
  mode?: string;
  perspective?: GamePerspective | 'all';
  multiplayer?: 'all' | 'yes' | 'no';
  minRating?: number;
  sort?: 'popularity' | 'release_desc' | 'release_asc' | 'rating' | 'critic' | 'title_asc';
  page?: number;
  limit?: number;
}

export const LIBRARY_STATUS_META: Record<
  LibraryStatus,
  { label: string; shortLabel: string; color: string; bg: string }
> = {
  want_to_play: {
    label: 'Want to Play',
    shortLabel: 'Backlog',
    color: '#A3A8B5',
    bg: 'rgba(163, 168, 181, 0.14)',
  },
  currently_playing: {
    label: 'Currently Playing',
    shortLabel: 'Playing',
    color: '#5BA4CF',
    bg: 'rgba(91, 164, 207, 0.14)',
  },
  completed: {
    label: 'Completed',
    shortLabel: 'Completed',
    color: '#6AB08A',
    bg: 'rgba(106, 176, 138, 0.14)',
  },
  on_hold: {
    label: 'On Hold',
    shortLabel: 'On Hold',
    color: '#D4A853',
    bg: 'rgba(212, 168, 83, 0.14)',
  },
  dropped: {
    label: 'Dropped',
    shortLabel: 'Dropped',
    color: '#C96A6A',
    bg: 'rgba(201, 106, 106, 0.14)',
  },
};

export const PERSPECTIVE_LABELS: Record<GamePerspective, string> = {
  first_person: 'First-Person',
  third_person: 'Third-Person',
  isometric: 'Isometric',
  side_scrolling: 'Side-Scrolling',
  top_down: 'Top-Down',
  vr: 'VR',
  mixed: 'Mixed / Tactical',
};

export const RELATIONSHIP_LABELS: Record<RelationshipType, string> = {
  sequel: 'Sequel',
  prequel: 'Prequel',
  expansion: 'Expansion',
  dlc: 'DLC',
  remake: 'Remake',
  remaster: 'Remaster',
  original: 'Original',
  spin_off: 'Spin-off',
  spiritual_successor: 'Spiritual Successor',
  bundle: 'Collection',
};
