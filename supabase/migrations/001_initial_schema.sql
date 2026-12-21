-- Ludex PostgreSQL / Supabase Schema
-- Normalized relational architecture for games, media, taxonomies, relationships, auth profiles, libraries, reviews & collections.

create extension if not exists "pgcrypto";

-- ============================================================
-- ENUM TYPES
-- ============================================================
create type release_status as enum ('released', 'upcoming', 'early_access', 'announced', 'cancelled');
create type relationship_type as enum ('sequel', 'prequel', 'expansion', 'dlc', 'remake', 'remaster', 'spin_off', 'bundle');
create type artwork_kind as enum ('cover', 'hero', 'banner', 'logo', 'icon', 'key_art');
create type library_status as enum ('want_to_play', 'currently_playing', 'completed', 'on_hold', 'dropped');
create type game_perspective as enum ('first_person', 'third_person', 'isometric', 'side_scrolling', 'top_down', 'vr', 'mixed');

-- ============================================================
-- PROFILES (linked to Supabase auth.users)
-- ============================================================
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text not null,
  avatar_url text,
  bio text default '',
  favorite_genre text,
  is_critic boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- CORE TAXONOMIES
-- ============================================================
create table if not exists developers (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  country text,
  founded_year int,
  website_url text,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists publishers (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  country text,
  website_url text,
  created_at timestamptz not null default now()
);

create table if not exists genres (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text,
  accent_color text,
  created_at timestamptz not null default now()
);

create table if not exists themes (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null
);

create table if not exists platforms (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  short_name text not null,
  manufacturer text,
  category text not null default 'console'
);

create table if not exists franchises (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text,
  hero_image_url text,
  logo_url text,
  founded_year int,
  created_at timestamptz not null default now()
);

-- ============================================================
-- GAMES
-- ============================================================
create table if not exists games (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  alternative_titles text[] not null default '{}',
  short_description text not null default '',
  description text not null default '',
  release_date date,
  release_year int,
  release_date_display text,
  release_status release_status not null default 'released',
  perspective game_perspective not null default 'third_person',
  game_modes text[] not null default '{}',
  is_multiplayer boolean not null default false,
  age_rating text,
  age_rating_description text,
  official_website text,
  steam_app_id int unique,
  rawg_id int unique,
  steamgriddb_id int unique,
  critic_score numeric(4,1) check (critic_score >= 0 and critic_score <= 100),
  critic_source text default 'Metacritic',
  community_rating numeric(3,2) not null default 0 check (community_rating >= 0 and community_rating <= 5),
  community_rating_count int not null default 0,
  popularity_score int not null default 0,
  estimated_hours_main numeric(5,1),
  estimated_hours_completionist numeric(5,1),
  is_featured boolean not null default false,
  is_trending boolean not null default false,
  data_source text not null default 'steam',
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_games_slug on games(slug);
create index if not exists idx_games_release_date on games(release_date desc nulls last);
create index if not exists idx_games_release_status on games(release_status);
create index if not exists idx_games_popularity on games(popularity_score desc);
create index if not exists idx_games_critic_score on games(critic_score desc nulls last);
create index if not exists idx_games_community_rating on games(community_rating desc);
create index if not exists idx_games_title_trgm on games using gin (to_tsvector('english', title || ' ' || short_description));

-- ============================================================
-- JOIN TABLES
-- ============================================================
create table if not exists game_developers (
  game_id uuid not null references games(id) on delete cascade,
  developer_id uuid not null references developers(id) on delete cascade,
  role text default 'lead',
  primary key (game_id, developer_id)
);

create table if not exists game_publishers (
  game_id uuid not null references games(id) on delete cascade,
  publisher_id uuid not null references publishers(id) on delete cascade,
  primary key (game_id, publisher_id)
);

create table if not exists game_genres (
  game_id uuid not null references games(id) on delete cascade,
  genre_id uuid not null references genres(id) on delete cascade,
  primary key (game_id, genre_id)
);

create table if not exists game_themes (
  game_id uuid not null references games(id) on delete cascade,
  theme_id uuid not null references themes(id) on delete cascade,
  primary key (game_id, theme_id)
);

create table if not exists game_platforms (
  game_id uuid not null references games(id) on delete cascade,
  platform_id uuid not null references platforms(id) on delete cascade,
  primary key (game_id, platform_id)
);

create table if not exists game_franchises (
  game_id uuid not null references games(id) on delete cascade,
  franchise_id uuid not null references franchises(id) on delete cascade,
  position_order int default 0,
  primary key (game_id, franchise_id)
);

create table if not exists game_relationships (
  id uuid primary key default gen_random_uuid(),
  source_game_id uuid not null references games(id) on delete cascade,
  target_game_id uuid not null references games(id) on delete cascade,
  relationship relationship_type not null,
  unique (source_game_id, target_game_id, relationship),
  check (source_game_id <> target_game_id)
);

-- ============================================================
-- MEDIA (ARTWORK, SCREENSHOTS, VIDEOS, PURCHASE LINKS)
-- ============================================================
create table if not exists artwork (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references games(id) on delete cascade,
  kind artwork_kind not null,
  url text not null,
  width int,
  height int,
  source text not null,
  is_primary boolean not null default false,
  unique (game_id, url)
);
create index if not exists idx_artwork_game_kind on artwork(game_id, kind);

create table if not exists screenshots (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references games(id) on delete cascade,
  url text not null,
  thumbnail_url text not null,
  caption text,
  sort_order int not null default 0,
  source text not null default 'steam',
  unique (game_id, url)
);
create index if not exists idx_screenshots_game on screenshots(game_id, sort_order);

create table if not exists game_videos (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references games(id) on delete cascade,
  title text not null,
  thumbnail_url text,
  video_url text,
  hls_url text,
  source text not null default 'steam',
  sort_order int not null default 0
);

create table if not exists purchase_links (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references games(id) on delete cascade,
  store_name text not null,
  url text not null,
  price_display text,
  unique (game_id, store_name)
);

-- ============================================================
-- USER LIBRARY, RATINGS, REVIEWS & COLLECTIONS
-- ============================================================
create table if not exists user_library (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  game_id uuid not null references games(id) on delete cascade,
  status library_status not null,
  personal_notes text default '',
  hours_played numeric(6,1) default 0,
  started_at date,
  completed_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, game_id) -- Prevents duplicate library entries
);
create index if not exists idx_library_user_status on user_library(user_id, status);

create table if not exists ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  game_id uuid not null references games(id) on delete cascade,
  score numeric(2,1) not null check (score >= 0.5 and score <= 5.0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, game_id)
);
create index if not exists idx_ratings_game on ratings(game_id);

create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  game_id uuid not null references games(id) on delete cascade,
  title text,
  body text not null,
  rating numeric(2,1) check (rating >= 0.5 and rating <= 5.0),
  contains_spoilers boolean not null default false,
  platform_played text,
  likes_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, game_id)
);
create index if not exists idx_reviews_game on reviews(game_id, created_at desc);

create table if not exists review_likes (
  user_id uuid not null references profiles(id) on delete cascade,
  review_id uuid not null references reviews(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, review_id)
);

create table if not exists collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  slug text not null,
  title text not null,
  description text default '',
  is_public boolean not null default true,
  likes_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, slug)
);

create table if not exists collection_items (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references collections(id) on delete cascade,
  game_id uuid not null references games(id) on delete cascade,
  note text default '',
  sort_order int not null default 0,
  added_at timestamptz not null default now(),
  unique (collection_id, game_id)
);

-- ============================================================
-- TRIGGERS: UPDATED_AT & COMMUNITY RATING AGGREGATION
-- ============================================================
create or replace function handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_games_updated_at before update on games for each row execute function handle_updated_at();
create trigger trg_profiles_updated_at before update on profiles for each row execute function handle_updated_at();
create trigger trg_library_updated_at before update on user_library for each row execute function handle_updated_at();
create trigger trg_ratings_updated_at before update on ratings for each row execute function handle_updated_at();
create trigger trg_reviews_updated_at before update on reviews for each row execute function handle_updated_at();
create trigger trg_collections_updated_at before update on collections for each row execute function handle_updated_at();

create or replace function refresh_game_community_rating()
returns trigger as $$
declare
  target_id uuid;
begin
  target_id := coalesce(new.game_id, old.game_id);
  update games
  set
    community_rating = coalesce((select round(avg(score)::numeric, 2) from ratings where game_id = target_id), 0),
    community_rating_count = (select count(*) from ratings where game_id = target_id)
  where id = target_id;
  return coalesce(new, old);
end;
$$ language plpgsql;

create trigger trg_ratings_refresh after insert or update or delete on ratings
for each row execute function refresh_game_community_rating();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table profiles enable row level security;
alter table user_library enable row level security;
alter table ratings enable row level security;
alter table reviews enable row level security;
alter table review_likes enable row level security;
alter table collections enable row level security;
alter table collection_items enable row level security;

create policy "Public profiles readable" on profiles for select using (true);
create policy "Users update own profile" on profiles for update using (auth.uid() = id);
create policy "Users manage own library" on user_library for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Ratings publicly readable" on ratings for select using (true);
create policy "Users manage own ratings" on ratings for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Reviews publicly readable" on reviews for select using (true);
create policy "Users manage own reviews" on reviews for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Review likes publicly readable" on review_likes for select using (true);
create policy "Users manage own review likes" on review_likes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Public collections readable" on collections for select using (is_public = true or auth.uid() = user_id);
create policy "Users manage own collections" on collections for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Collection items follow collection visibility" on collection_items for select using (
  exists (select 1 from collections c where c.id = collection_id and (c.is_public = true or c.user_id = auth.uid()))
);
create policy "Users manage own collection items" on collection_items for all using (
  exists (select 1 from collections c where c.id = collection_id and c.user_id = auth.uid())
);
