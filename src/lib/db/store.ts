import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createSupabaseAdminClient, isSupabaseAdminConfigured } from '@/lib/db/supabase';
import type {
  CollectionEntry,
  LibraryEntry,
  LibraryStatus,
  RatingEntry,
  ReviewEntry,
  ReviewReport,
  SyncJobRecord,
  TrendingSnapshot,
  UserProfile,
  VerdictEntry,
} from '@/lib/types';
import { slugify } from '@/lib/utils';

interface StoredUser extends UserProfile {
  email: string;
  passwordHash: string;
}

interface SessionRecord {
  token: string;
  userId: string;
  expiresAt: string;
}

export interface LocalStoreData {
  users: StoredUser[];
  sessions: SessionRecord[];
  library: LibraryEntry[];
  ratings: RatingEntry[];
  verdicts?: VerdictEntry[];
  reviews: ReviewEntry[];
  reviewLikes: Array<{ userId: string; reviewId: string }>;
  reviewReports: ReviewReport[];
  collections: CollectionEntry[];
  collectionLikes: Array<{ userId: string; collectionId: string }>;
  trendingSnapshots: TrendingSnapshot[];
  syncJobs: SyncJobRecord[];
  gameViews: Record<string, number>;
  featuredOverrides: Record<string, boolean>;
}

export type StorageBackend = 'supabase' | 'local-disk' | 'memory';

const SUPABASE_STATE_KEY = 'gamevault_store_v1';
const DATA_DIR = path.resolve(
  /*turbopackIgnore: true*/ process.cwd(),
  process.env.GAMEVAULT_DATA_DIR || process.env.LUDEX_DATA_DIR || '.gamevault-data'
);
const STORE_PATH = path.join(DATA_DIR, 'store.json');

export const SESSION_COOKIE_NAME = 'gamevault_session';

const globalForStore = globalThis as typeof globalThis & {
  __gamevaultSeedUsers?: StoredUser[];
  __gamevaultMemoryStore?: LocalStoreData;
  __gamevaultMemoryModeForced?: boolean;
  __gamevaultSupabaseWarned?: boolean;
  __gamevaultSupabaseCache?: { expires: number; data: LocalStoreData };
};

const SUPABASE_CACHE_TTL_MS = 5000;

function isReadOnlyEnvironment(): boolean {
  return Boolean(
    globalForStore.__gamevaultMemoryModeForced ||
      process.env.VERCEL ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.NETLIFY ||
      process.env.CF_PAGES ||
      process.env.READ_ONLY_FS === '1' ||
      process.env.NODE_ENV === 'production'
  );
}

export function getStorageBackend(): StorageBackend {
  if (isSupabaseAdminConfigured()) return 'supabase';
  if (isReadOnlyEnvironment()) return 'memory';
  return 'local-disk';
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(key, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function getSeedUsers(): StoredUser[] {
  if (globalForStore.__gamevaultSeedUsers) {
    return globalForStore.__gamevaultSeedUsers.map((u) => ({ ...u }));
  }
  const now = Date.now();
  const h = (hrs: number) => new Date(now - hrs * 3600_000).toISOString();
  const users: StoredUser[] = [
    {
      id: 'user-elena',
      username: 'elena_v',
      displayName: 'Elena Vance',
      email: 'elena@gamevault.local',
      passwordHash: hashPassword('gamevault-demo-1'),
      avatarUrl: null,
      bio: 'Long-form RPG obsessive, soulsborne cartographer, and sound-design nerd.',
      favoriteGenre: 'RPG',
      isCritic: true,
      role: 'admin',
      profileVisibility: 'public',
      joinedAt: h(2400),
      termsAcceptedAt: h(2400),
    },
    {
      id: 'user-marcus',
      username: 'marcus_k',
      displayName: 'Marcus Kim',
      email: 'marcus@gamevault.local',
      passwordHash: hashPassword('gamevault-demo-2'),
      avatarUrl: null,
      bio: 'Indie connoisseur tracking every handcrafted roguelike and metroidvania.',
      favoriteGenre: 'Indie',
      isCritic: false,
      role: 'user',
      profileVisibility: 'public',
      joinedAt: h(1800),
      termsAcceptedAt: h(1800),
    },
    {
      id: 'user-soren',
      username: 'soren_h',
      displayName: 'Soren Halvorsen',
      email: 'soren@gamevault.local',
      passwordHash: hashPassword('gamevault-demo-3'),
      avatarUrl: null,
      bio: 'Interactive cinema enthusiast & survival horror apologist.',
      favoriteGenre: 'Action',
      isCritic: true,
      role: 'user',
      profileVisibility: 'public',
      joinedAt: h(1400),
      termsAcceptedAt: h(1400),
    },
  ];
  globalForStore.__gamevaultSeedUsers = users;
  return users.map((u) => ({ ...u }));
}

function buildSeedStore(): LocalStoreData {
  const now = Date.now();
  const h = (hrs: number) => new Date(now - hrs * 3600_000).toISOString();

  const users = getSeedUsers();

  const reviews: ReviewEntry[] = [
    {
      id: 'rev-1',
      userId: 'user-elena',
      username: 'elena_v',
      displayName: 'Elena Vance',
      isCritic: true,
      gameSlug: 'elden-ring',
      gameTitle: 'ELDEN RING',
      gameCover:
        'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/library_600x900_2x.jpg',
      title: 'A generational monument to player curiosity',
      body: 'Every horizon in the Lands Between dares you to abandon the main path. Two hundred hours later I am still stumbling across sunken cathedrals that could have been the centerpiece of an entire separate game. Its refusal to over-explain turns discovery into something genuinely personal.',
      rating: 5,
      containsSpoilers: false,
      platformPlayed: 'PC',
      likesCount: 42,
      createdAt: h(6),
      updatedAt: h(6),
    },
    {
      id: 'rev-2',
      userId: 'user-marcus',
      username: 'marcus_k',
      displayName: 'Marcus Kim',
      isCritic: false,
      gameSlug: 'hades-ii',
      gameTitle: 'Hades II',
      gameCover:
        'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1145350/library_600x900_2x.jpg',
      title: 'Sharper, darker, and absurdly generous',
      body: 'Melinoë feels utterly distinct from Zagreus — deliberate spacing, hex timing, and twin routes that make every run feel like a fresh theatrical act. Supergiant somehow topped one of the tightest action loops ever shipped.',
      rating: 4.5,
      containsSpoilers: false,
      platformPlayed: 'PC',
      likesCount: 29,
      createdAt: h(14),
      updatedAt: h(14),
    },
    {
      id: 'rev-3',
      userId: 'user-soren',
      username: 'soren_h',
      displayName: 'Soren Halvorsen',
      isCritic: true,
      gameSlug: 'baldurs-gate-3',
      gameTitle: "Baldur's Gate 3",
      gameCover:
        'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1086940/library_600x900_2x.jpg',
      title: 'The impossible standard for reactive storytelling',
      body: 'What sets Baldur’s Gate 3 apart is not merely its cinematic polish — it is how respectfully it answers wild player improvisation. Almost every ridiculous hypothesis I tested triggered bespoke dialogue, physics, or unexpected tragedy.',
      rating: 5,
      containsSpoilers: false,
      platformPlayed: 'PC',
      likesCount: 57,
      createdAt: h(28),
      updatedAt: h(28),
    },
    {
      id: 'rev-4',
      userId: 'user-elena',
      username: 'elena_v',
      displayName: 'Elena Vance',
      isCritic: true,
      gameSlug: 'clair-obscur-expedition-33',
      gameTitle: 'Clair Obscur: Expedition 33',
      gameCover:
        'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1903340/library_600x900_2x.jpg',
      title: 'Belle Époque tragedy meets electric turn-based timing',
      body: 'Rarely does a debut studio announce itself with this much artistic conviction. Every parry rings like a bell, the art direction refuses generic realism, and the orchestral score carries real ache from the opening frame.',
      rating: 5,
      containsSpoilers: false,
      platformPlayed: 'PC',
      likesCount: 38,
      createdAt: h(41),
      updatedAt: h(41),
    },
    {
      id: 'rev-5',
      userId: 'user-marcus',
      username: 'marcus_k',
      displayName: 'Marcus Kim',
      isCritic: false,
      gameSlug: 'outer-wilds',
      gameTitle: 'Outer Wilds',
      gameCover:
        'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/753640/library_600x900_2x.jpg',
      title: 'The one game I truly wish I could forget',
      body: 'Progression here lives strictly inside your own mind. Every clue slots into a delicate cosmic clockwork, culminating in a finale that feels quietly profound. Do not look up a single hint.',
      rating: 5,
      containsSpoilers: false,
      platformPlayed: 'PC',
      likesCount: 64,
      createdAt: h(72),
      updatedAt: h(72),
    },
    {
      id: 'rev-6',
      userId: 'user-soren',
      username: 'soren_h',
      displayName: 'Soren Halvorsen',
      isCritic: true,
      gameSlug: 'cyberpunk-2077',
      gameTitle: 'Cyberpunk 2077',
      gameCover:
        'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1091500/library_600x900_2x.jpg',
      title: 'Night City finally shines as it was always meant to',
      body: 'In its modern form paired with Phantom Liberty, Cyberpunk 2077 is one of the most atmospheric urban sci-fi worlds ever built — a rainy, melancholic noir thriller disguised as a blockbuster RPG.',
      rating: 4.5,
      containsSpoilers: false,
      platformPlayed: 'PC',
      likesCount: 31,
      createdAt: h(96),
      updatedAt: h(96),
    },
  ];

  const collections: CollectionEntry[] = [
    {
      id: 'col-1',
      userId: 'user-elena',
      username: 'elena_v',
      displayName: 'Elena Vance',
      slug: 'modern-masterpieces',
      title: 'Essential Modern Masterpieces',
      description:
        'Games that permanently shifted how I think about interactive storytelling, level craft, and player agency.',
      isPublic: true,
      likesCount: 84,
      items: [
        { gameSlug: 'elden-ring', note: 'Peak environmental world-building.', sortOrder: 0 },
        { gameSlug: 'baldurs-gate-3', note: 'Unmatched narrative reactivity.', sortOrder: 1 },
        { gameSlug: 'disco-elysium-the-final-cut', note: 'Literary brilliance in RPG form.', sortOrder: 2 },
        { gameSlug: 'outer-wilds', note: 'Pure curiosity crystallized.', sortOrder: 3 },
        { gameSlug: 'red-dead-redemption-2', note: 'Cinema-grade character tragedy.', sortOrder: 4 },
      ],
      createdAt: h(160),
      updatedAt: h(12),
    },
    {
      id: 'col-2',
      userId: 'user-marcus',
      username: 'marcus_k',
      displayName: 'Marcus Kim',
      slug: 'midnight-atmospherics',
      title: 'Headphones On, Lights Off',
      description: 'Drenched in dread, melancholy, or neon rain — best experienced uninterrupted after midnight.',
      isPublic: true,
      likesCount: 49,
      items: [
        { gameSlug: 'hollow-knight', note: 'Hallownest breathes.', sortOrder: 0 },
        { gameSlug: 'cyberpunk-2077', note: 'Rain over Japantown.', sortOrder: 1 },
        { gameSlug: 'resident-evil-4', note: 'Relentless pacing perfection.', sortOrder: 2 },
        { gameSlug: 'control-ultimate-edition', note: 'Brutalist paranatural mystery.', sortOrder: 3 },
        { gameSlug: 'dead-space', note: 'Impeccable spatial audio terror.', sortOrder: 4 },
      ],
      createdAt: h(220),
      updatedAt: h(30),
    },
    {
      id: 'col-3',
      userId: 'user-soren',
      username: 'soren_h',
      displayName: 'Soren Halvorsen',
      slug: 'endless-replayability',
      title: 'Just One More Run',
      description: 'Masterclasses in systemic depth where every fresh session writes its own story.',
      isPublic: true,
      likesCount: 61,
      items: [
        { gameSlug: 'hades-ii', note: 'Tightest combat rhythm alive.', sortOrder: 0 },
        { gameSlug: 'balatro', note: 'Pure dopamine architecture.', sortOrder: 1 },
        { gameSlug: 'slay-the-spire', note: 'Timeless deckbuilding clarity.', sortOrder: 2 },
        { gameSlug: 'hades', note: 'Where the obsession began.', sortOrder: 3 },
      ],
      createdAt: h(310),
      updatedAt: h(45),
    },
  ];

  return {
    users,
    sessions: [],
    library: [
      {
        id: 'lib-demo-1',
        userId: 'user-elena',
        gameSlug: 'elden-ring',
        status: 'completed',
        personalNotes: 'Platinum run completed. DLC next.',
        hoursPlayed: 142,
        startedAt: '2025-02-10',
        completedAt: '2025-04-02',
        createdAt: h(400),
        updatedAt: h(100),
      },
      {
        id: 'lib-demo-2',
        userId: 'user-elena',
        gameSlug: 'hades-ii',
        status: 'currently_playing',
        personalNotes: 'Chasing 32 Fear on surface route.',
        hoursPlayed: 38,
        startedAt: '2026-11-15',
        completedAt: null,
        createdAt: h(120),
        updatedAt: h(8),
      },
    ],
    ratings: [
      { id: 'rat-1', userId: 'user-elena', gameSlug: 'elden-ring', score: 5, createdAt: h(6), updatedAt: h(6) },
      { id: 'rat-2', userId: 'user-marcus', gameSlug: 'hades-ii', score: 4.5, createdAt: h(14), updatedAt: h(14) },
      { id: 'rat-3', userId: 'user-soren', gameSlug: 'baldurs-gate-3', score: 5, createdAt: h(28), updatedAt: h(28) },
      { id: 'rat-4', userId: 'user-elena', gameSlug: 'clair-obscur-expedition-33', score: 5, createdAt: h(41), updatedAt: h(41) },
      { id: 'rat-5', userId: 'user-marcus', gameSlug: 'outer-wilds', score: 5, createdAt: h(72), updatedAt: h(72) },
      { id: 'rat-6', userId: 'user-soren', gameSlug: 'cyberpunk-2077', score: 4.5, createdAt: h(96), updatedAt: h(96) },
    ],
    reviews,
    reviewLikes: [],
    reviewReports: [],
    collections,
    collectionLikes: [],
    trendingSnapshots: [],
    syncJobs: [],
    gameViews: {
      'elden-ring': 1240,
      'hades-ii': 980,
      'baldurs-gate-3': 890,
      'cyberpunk-2077': 760,
      'clair-obscur-expedition-33': 640,
      'hollow-knight-silksong': 590,
      'resident-evil-requiem': 540,
      'subnautica-2': 470,
    },
    featuredOverrides: {},
  };
}

let writeQueue = Promise.resolve();

function getDefaultMemoryStore(): LocalStoreData {
  if (!globalForStore.__gamevaultMemoryStore) {
    globalForStore.__gamevaultMemoryStore = buildSeedStore();
  }
  return globalForStore.__gamevaultMemoryStore;
}

function normalizeStore(raw: Partial<LocalStoreData>): LocalStoreData {
  const defaultUsers = raw.users ? null : getSeedUsers();
  return {
    users: (raw.users || defaultUsers || []).map((u) => ({
      ...u,
      role: u.role || (u.username === 'elena_v' ? 'admin' : 'user'),
      profileVisibility: u.profileVisibility || 'public',
    })),
    sessions: raw.sessions || [],
    library: raw.library || [],
    ratings: raw.ratings || [],
    reviews: raw.reviews || [],
    verdicts: raw.verdicts || [],
    reviewLikes: raw.reviewLikes || [],
    reviewReports: raw.reviewReports || [],
    collections: raw.collections || [],
    collectionLikes: raw.collectionLikes || [],
    trendingSnapshots: raw.trendingSnapshots || [],
    syncJobs: raw.syncJobs || [],
    gameViews: raw.gameViews || {},
    featuredOverrides: raw.featuredOverrides || {},
  };
}

function isReadOnlyFsError(err: unknown): boolean {
  const code = (err as { code?: string } | null)?.code;
  return code === 'EROFS' || code === 'EACCES' || code === 'EPERM';
}

function warnSupabaseFallback(err: unknown) {
  if (globalForStore.__gamevaultSupabaseWarned) return;
  globalForStore.__gamevaultSupabaseWarned = true;
  console.warn(
    '[GameVault store] Supabase app_state unavailable; falling back to in-memory seed store. Run supabase/migrations/003_serverless_state.sql to enable persistent cloud state.',
    err instanceof Error ? err.message : err
  );
}

export async function readStore(): Promise<LocalStoreData> {
  const backend = getStorageBackend();

  // 1. Persistent cloud storage via Supabase PostgreSQL (app_state)
  if (backend === 'supabase') {
    const cached = globalForStore.__gamevaultSupabaseCache;
    if (cached && cached.expires > Date.now()) {
      return cached.data;
    }
    const client = createSupabaseAdminClient();
    if (client) {
      try {
        const { data, error } = await client
          .from('app_state')
          .select('value')
          .eq('key', SUPABASE_STATE_KEY)
          .maybeSingle();

        if (error) {
          warnSupabaseFallback(error);
          return getDefaultMemoryStore();
        }
        if (data?.value) {
          const normalized = normalizeStore(data.value as Partial<LocalStoreData>);
          globalForStore.__gamevaultSupabaseCache = {
            expires: Date.now() + SUPABASE_CACHE_TTL_MS,
            data: normalized,
          };
          return normalized;
        }
        // First-time bootstrap in Supabase
        const seed = buildSeedStore();
        const { error: upsertErr } = await client
          .from('app_state')
          .upsert(
            { key: SUPABASE_STATE_KEY, value: seed, updated_at: new Date().toISOString() },
            { onConflict: 'key' }
          );
        if (upsertErr) {
          warnSupabaseFallback(upsertErr);
          return getDefaultMemoryStore();
        }
        globalForStore.__gamevaultSupabaseCache = {
          expires: Date.now() + SUPABASE_CACHE_TTL_MS,
          data: seed,
        };
        return seed;
      } catch (err) {
        warnSupabaseFallback(err);
        return getDefaultMemoryStore();
      }
    }
  }

  // 2. Read-only / serverless environments (Vercel, Lambda, production without Supabase)
  //    Never call fs.mkdir / fs.writeFile on /var/task!
  if (backend === 'memory') {
    return getDefaultMemoryStore();
  }

  // 3. Writable local development disk mode
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf8');
    return normalizeStore(JSON.parse(raw) as Partial<LocalStoreData>);
  } catch (err) {
    const code = (err as { code?: string } | null)?.code;
    if (code === 'ENOENT') {
      const seed = getDefaultMemoryStore();
      await writeStore(seed);
      return seed;
    }
    if (isReadOnlyFsError(err)) {
      globalForStore.__gamevaultMemoryModeForced = true;
    }
    return getDefaultMemoryStore();
  }
}

export async function writeStore(data: LocalStoreData): Promise<void> {
  const backend = getStorageBackend();

  if (backend === 'supabase') {
    const client = createSupabaseAdminClient();
    if (client) {
      try {
        const { error } = await client
          .from('app_state')
          .upsert(
            { key: SUPABASE_STATE_KEY, value: data, updated_at: new Date().toISOString() },
            { onConflict: 'key' }
          );
        if (error) {
          warnSupabaseFallback(error);
          globalForStore.__gamevaultMemoryStore = data;
          return;
        }
        globalForStore.__gamevaultSupabaseCache = {
          expires: Date.now() + SUPABASE_CACHE_TTL_MS,
          data,
        };
        return;
      } catch (err) {
        warnSupabaseFallback(err);
        globalForStore.__gamevaultMemoryStore = data;
        return;
      }
    }
  }

  if (backend === 'memory') {
    globalForStore.__gamevaultMemoryStore = data;
    return;
  }

  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmpPath = `${STORE_PATH}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    await fs.rename(tmpPath, STORE_PATH);
    globalForStore.__gamevaultMemoryStore = data;
  } catch (err) {
    if (isReadOnlyFsError(err)) {
      globalForStore.__gamevaultMemoryModeForced = true;
      globalForStore.__gamevaultMemoryStore = data;
      return;
    }
    throw err;
  }
}

export async function mutateStore<T>(fn: (store: LocalStoreData) => T | Promise<T>): Promise<T> {
  let result!: T;
  const run = async () => {
    const store = await readStore();
    result = await fn(store);
    await writeStore(store);
  };
  writeQueue = writeQueue.then(run, run);
  await writeQueue;
  return result;
}

export function sanitizeUser(user: StoredUser): UserProfile {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    favoriteGenre: user.favoriteGenre,
    isCritic: user.isCritic,
    role: user.role || 'user',
    profileVisibility: user.profileVisibility || 'public',
    joinedAt: user.joinedAt,
    email: user.email,
    termsAcceptedAt: user.termsAcceptedAt || null,
  };
}

export function normalizeUsername(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export async function isUsernameAvailable(username: string, excludeUserId?: string): Promise<boolean> {
  const norm = normalizeUsername(username);
  if (norm.length < 3) return false;
  const store = await readStore();
  return !store.users.some(
    (u) => u.username.toLowerCase() === norm && u.id !== excludeUserId
  );
}

export async function createLocalUser(input: {
  email: string;
  password: string;
  username: string;
  displayName: string;
  termsAccepted?: boolean;
}): Promise<{ user: UserProfile; token: string } | { error: string }> {
  return mutateStore((store) => {
    const emailNorm = input.email.trim().toLowerCase();
    const userNorm = normalizeUsername(input.username);
    if (!userNorm || userNorm.length < 3) return { error: 'Username must be at least 3 characters.' };
    if (store.users.some((u) => u.email.toLowerCase() === emailNorm)) {
      return { error: 'An account with that email already exists.' };
    }
    if (store.users.some((u) => u.username.toLowerCase() === userNorm)) {
      return { error: 'That username is already taken.' };
    }

    const now = new Date().toISOString();
    const user: StoredUser = {
      id: `user-${crypto.randomUUID()}`,
      username: userNorm,
      displayName: input.displayName.trim() || userNorm,
      email: emailNorm,
      passwordHash: hashPassword(input.password),
      avatarUrl: null,
      bio: '',
      favoriteGenre: null,
      isCritic: false,
      role: 'user',
      profileVisibility: 'public',
      joinedAt: now,
      termsAcceptedAt: input.termsAccepted ? now : null,
    };
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 30 * 24 * 3600_000).toISOString();
    store.users.push(user);
    store.sessions.push({ token, userId: user.id, expiresAt });
    return { user: sanitizeUser(user), token };
  });
}

export async function loginLocalUser(
  email: string,
  password: string
): Promise<{ user: UserProfile; token: string } | { error: string }> {
  return mutateStore((store) => {
    const emailNorm = email.trim().toLowerCase();
    const user = store.users.find((u) => u.email.toLowerCase() === emailNorm);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return { error: 'Invalid email or password.' };
    }
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 30 * 24 * 3600_000).toISOString();
    store.sessions = store.sessions.filter((s) => new Date(s.expiresAt).getTime() > Date.now());
    store.sessions.push({ token, userId: user.id, expiresAt });
    return { user: sanitizeUser(user), token };
  });
}

export async function getLocalUserByToken(token: string | undefined): Promise<UserProfile | null> {
  if (!token) return null;
  const store = await readStore();
  const sess = store.sessions.find(
    (s) => s.token === token && new Date(s.expiresAt).getTime() > Date.now()
  );
  if (!sess) return null;
  const user = store.users.find((u) => u.id === sess.userId);
  return user ? sanitizeUser(user) : null;
}

export async function getLocalUserByUsername(username: string): Promise<UserProfile | null> {
  const norm = username.trim().toLowerCase();
  const store = await readStore();
  const user = store.users.find((u) => u.username.toLowerCase() === norm);
  return user ? sanitizeUser(user) : null;
}

export async function updateLocalProfile(
  userId: string,
  patch: {
    displayName?: string;
    username?: string;
    bio?: string;
    avatarUrl?: string | null;
    favoriteGenre?: string | null;
    profileVisibility?: 'public' | 'private';
  }
): Promise<{ user: UserProfile } | { error: string }> {
  return mutateStore((store) => {
    const user = store.users.find((u) => u.id === userId);
    if (!user) return { error: 'User not found.' };
    if (patch.username !== undefined) {
      const norm = normalizeUsername(patch.username);
      if (norm.length < 3) return { error: 'Username must be at least 3 characters.' };
      if (store.users.some((u) => u.username.toLowerCase() === norm && u.id !== userId)) {
        return { error: 'That username is already taken.' };
      }
      user.username = norm;
      for (const r of store.reviews) {
        if (r.userId === userId) r.username = norm;
      }
      for (const c of store.collections) {
        if (c.userId === userId) c.username = norm;
      }
    }
    if (patch.displayName !== undefined) {
      const name = patch.displayName.trim();
      if (name.length >= 2) {
        user.displayName = name;
        for (const r of store.reviews) {
          if (r.userId === userId) r.displayName = name;
        }
        for (const c of store.collections) {
          if (c.userId === userId) c.displayName = name;
        }
      }
    }
    if (patch.bio !== undefined) user.bio = patch.bio.slice(0, 400);
    if (patch.avatarUrl !== undefined) user.avatarUrl = patch.avatarUrl || null;
    if (patch.favoriteGenre !== undefined) user.favoriteGenre = patch.favoriteGenre || null;
    if (patch.profileVisibility !== undefined) user.profileVisibility = patch.profileVisibility;
    return { user: sanitizeUser(user) };
  });
}

export async function changeLocalPassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: true } | { error: string }> {
  return mutateStore((store) => {
    const user = store.users.find((u) => u.id === userId);
    if (!user) return { error: 'Account not found.' };
    if (!verifyPassword(currentPassword, user.passwordHash)) {
      return { error: 'Current password is incorrect.' };
    }
    user.passwordHash = hashPassword(newPassword);
    return { ok: true };
  });
}

export async function deleteLocalUser(userId: string): Promise<void> {
  await mutateStore((store) => {
    store.users = store.users.filter((u) => u.id !== userId);
    store.sessions = store.sessions.filter((s) => s.userId !== userId);
    store.library = store.library.filter((l) => l.userId !== userId);
    store.ratings = store.ratings.filter((r) => r.userId !== userId);
    store.reviews = store.reviews.filter((r) => r.userId !== userId);
    store.reviewLikes = store.reviewLikes.filter((l) => l.userId !== userId);
    store.reviewReports = store.reviewReports.filter((r) => r.reporterUserId !== userId);
    store.collections = store.collections.filter((c) => c.userId !== userId);
    store.collectionLikes = store.collectionLikes.filter((l) => l.userId !== userId);
  });
}

export async function logoutLocalToken(token: string | undefined): Promise<void> {
  if (!token) return;
  await mutateStore((store) => {
    store.sessions = store.sessions.filter((s) => s.token !== token);
  });
}

export async function upsertLibraryItem(input: {
  userId: string;
  gameSlug: string;
  status: LibraryStatus;
  personalNotes?: string;
  hoursPlayed?: number;
  completedAt?: string | null;
}): Promise<LibraryEntry> {
  return mutateStore((store) => {
    const now = new Date().toISOString();
    const existing = store.library.find(
      (item) => item.userId === input.userId && item.gameSlug === input.gameSlug
    );
    if (existing) {
      existing.status = input.status;
      if (input.personalNotes !== undefined) existing.personalNotes = input.personalNotes;
      if (input.hoursPlayed !== undefined) existing.hoursPlayed = Math.max(0, input.hoursPlayed);
      if (input.completedAt !== undefined) existing.completedAt = input.completedAt;
      if (input.status === 'currently_playing' && !existing.startedAt) {
        existing.startedAt = now.slice(0, 10);
      }
      if (input.status === 'completed' && !existing.completedAt) {
        existing.completedAt = now.slice(0, 10);
      }
      existing.updatedAt = now;
      return existing;
    }
    const created: LibraryEntry = {
      id: `lib-${crypto.randomUUID()}`,
      userId: input.userId,
      gameSlug: input.gameSlug,
      status: input.status,
      personalNotes: input.personalNotes || '',
      hoursPlayed: Math.max(0, input.hoursPlayed || 0),
      startedAt: input.status === 'currently_playing' ? now.slice(0, 10) : null,
      completedAt:
        input.completedAt !== undefined
          ? input.completedAt
          : input.status === 'completed'
            ? now.slice(0, 10)
            : null,
      createdAt: now,
      updatedAt: now,
    };
    store.library.push(created);
    return created;
  });
}

export async function incrementGameView(gameSlug: string): Promise<void> {
  try {
    await mutateStore((store) => {
      store.gameViews[gameSlug] = (store.gameViews[gameSlug] || 0) + 1;
    });
  } catch {
    // Non-fatal analytics write
  }
}
