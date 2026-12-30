-- =============================================================================
-- GameVault Consolidated Supabase PostgreSQL Schema
-- Target: Fresh, empty Supabase project (idempotent & safe to re-run)
-- Preserves 001_initial_schema, 002_gamevault_full_schema, and 003_serverless_state
-- with hardened RLS, privilege-escalation protection, and concurrency-safe signup.
-- =============================================================================

create extension if not exists "pgcrypto";

-- =============================================================================
-- 1. ENUM TYPES
-- =============================================================================
do $$ begin
  create type release_status as enum ('released', 'upcoming', 'early_access', 'announced', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type relationship_type as enum ('sequel', 'prequel', 'expansion', 'dlc', 'remake', 'remaster', 'spin_off', 'bundle');
exception when duplicate_object then null; end $$;

do $$ begin
  create type artwork_kind as enum ('cover', 'hero', 'banner', 'logo', 'icon', 'key_art');
exception when duplicate_object then null; end $$;

do $$ begin
  create type library_status as enum ('want_to_play', 'currently_playing', 'completed', 'on_hold', 'dropped');
exception when duplicate_object then null; end $$;

do $$ begin
  create type game_perspective as enum ('first_person', 'third_person', 'isometric', 'side_scrolling', 'top_down', 'vr', 'mixed');
exception when duplicate_object then null; end $$;

-- =============================================================================
-- 2. PROFILES (linked to Supabase auth.users)
-- =============================================================================
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text not null,
  avatar_url text,
  bio text default '',
  favorite_genre text,
  is_critic boolean not null default false,
  role text not null default 'user' check (role in ('user', 'admin')),
  profile_visibility text not null default 'public' check (profile_visibility in ('public', 'private')),
  terms_accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =============================================================================
-- 3. CORE TAXONOMIES
-- =============================================================================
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

-- =============================================================================
-- 4. GAMES & RELATIONSHIPS
-- =============================================================================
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
create index if not exists idx_games_title_fts on games using gin (to_tsvector('english', title || ' ' || short_description));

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

-- =============================================================================
-- 5. MEDIA (ARTWORK, SCREENSHOTS, VIDEOS, PURCHASE LINKS)
-- =============================================================================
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

-- =============================================================================
-- 6. USER LIBRARY, RATINGS, REVIEWS, REPORTS & COLLECTIONS
-- =============================================================================
create table if not exists user_library (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  game_id uuid not null references games(id) on delete cascade,
  status library_status not null,
  personal_notes text default '',
  hours_played numeric(6,1) default 0 check (hours_played >= 0),
  started_at date,
  completed_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, game_id)
);
create index if not exists idx_library_user_status on user_library(user_id, status);

create table if not exists ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  game_id uuid references games(id) on delete cascade,
  game_slug text not null,
  score numeric(2,1) not null check (score >= 0.5 and score <= 5.0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, game_slug)
);
create index if not exists idx_ratings_game on ratings(game_id);
create index if not exists idx_ratings_game_slug on ratings(game_slug);

create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  game_id uuid references games(id) on delete cascade,
  game_slug text not null,
  game_title text,
  game_cover text,
  title text,
  body text not null,
  rating numeric(2,1) check (rating >= 0.5 and rating <= 5.0),
  contains_spoilers boolean not null default false,
  platform_played text,
  likes_count int not null default 0,
  moderation_status text not null default 'published' check (moderation_status in ('published', 'hidden', 'removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, game_slug)
);
create index if not exists idx_reviews_game on reviews(game_id, created_at desc);
create index if not exists idx_reviews_game_slug_pub on reviews(game_slug, created_at desc) where moderation_status = 'published';

create table if not exists review_likes (
  user_id uuid not null references profiles(id) on delete cascade,
  review_id uuid not null references reviews(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, review_id)
);

create table if not exists review_reports (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references reviews(id) on delete cascade,
  reporter_user_id uuid not null references profiles(id) on delete cascade,
  reason text not null check (length(trim(reason)) >= 4),
  status text not null default 'open' check (status in ('open', 'reviewed', 'dismissed')),
  created_at timestamptz not null default now(),
  unique (review_id, reporter_user_id)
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

-- =============================================================================
-- 7. NOTIFICATIONS, FOLLOWS, TRENDING, ANALYTICS & SYNC JOBS
-- =============================================================================
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  link text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_notifications_user_unread on notifications(user_id, is_read, created_at desc);

create table if not exists follows (
  follower_id uuid not null references profiles(id) on delete cascade,
  following_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create table if not exists popularity_snapshots (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references games(id) on delete cascade,
  snapshot_date date not null default current_date,
  steam_player_count int,
  recommendations int default 0,
  library_additions int default 0,
  review_count int default 0,
  detail_views int default 0,
  community_rating numeric(3,2),
  unique (game_id, snapshot_date)
);
create index if not exists idx_pop_snapshots_date on popularity_snapshots(snapshot_date desc);

create table if not exists trending_rankings (
  id uuid primary key default gen_random_uuid(),
  period_label text not null,
  game_id uuid not null references games(id) on delete cascade,
  rank int not null,
  previous_rank int,
  rank_delta int,
  status text not null default 'steady' check (status in ('new', 'rising', 'falling', 'steady')),
  trend_score numeric(10,3) not null,
  signals jsonb not null default '{}'::jsonb,
  generated_at timestamptz not null default now(),
  unique (period_label, game_id)
);
create index if not exists idx_trending_period_rank on trending_rankings(period_label, rank asc);

create table if not exists sync_jobs (
  id uuid primary key default gen_random_uuid(),
  job_type text not null,
  status text not null default 'running' check (status in ('running', 'completed', 'failed')),
  items_processed int not null default 0,
  items_added int not null default 0,
  items_updated int not null default 0,
  error_message text,
  triggered_by text not null default 'cron',
  started_at timestamptz not null default now(),
  finished_at timestamptz
);
create index if not exists idx_sync_jobs_started on sync_jobs(started_at desc);

create table if not exists game_analytics (
  game_id uuid primary key references games(id) on delete cascade,
  view_count int not null default 0,
  search_count int not null default 0,
  updated_at timestamptz not null default now()
);

-- =============================================================================
-- 8. SERVERLESS PERSISTENT STATE (Service-Role Only)
-- =============================================================================
create table if not exists app_state (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- =============================================================================
-- 9. FUNCTIONS & TRIGGERS
-- =============================================================================
create or replace function handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Prevents authenticated users from promoting themselves to admin or critic
create or replace function guard_profile_privileged_columns()
returns trigger as $$
declare
  claims_raw text := nullif(current_setting('request.jwt.claims', true), '');
  jwt_role text := coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    case when claims_raw is not null then claims_raw::jsonb ->> 'role' else null end,
    ''
  );
begin
  -- Allow Supabase SQL Editor / superuser maintenance and server-side service_role
  if current_user in ('postgres', 'supabase_admin') or jwt_role = 'service_role' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.role <> 'user' or new.is_critic <> false then
      raise exception 'Forbidden: cannot set privileged profile columns';
    end if;
  elsif tg_op = 'UPDATE' then
    if new.role is distinct from old.role or new.is_critic is distinct from old.is_critic then
      raise exception 'Forbidden: cannot modify privileged profile columns';
    end if;
  end if;

  return new;
end;
$$ language plpgsql set search_path = public;

-- Concurrency-safe automatic profile creation for email and Google OAuth signups
create or replace function handle_new_user()
returns trigger as $$
declare
  raw_username text;
  base_username text;
  candidate_username text;
  raw_display text;
  attempt int := 0;
begin
  if exists (select 1 from public.profiles where id = new.id) then
    return new;
  end if;

  raw_username := coalesce(
    nullif(trim(new.raw_user_meta_data->>'username'), ''),
    split_part(coalesce(new.email, ''), '@', 1),
    'player'
  );
  base_username := regexp_replace(lower(raw_username), '[^a-z0-9_]+', '_', 'g');
  base_username := trim(both '_' from base_username);
  base_username := left(base_username, 20);

  if length(base_username) < 3 then
    base_username := 'player_' || substr(replace(new.id::text, '-', ''), 1, 8);
  end if;

  raw_display := coalesce(
    nullif(trim(new.raw_user_meta_data->>'display_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'name'), ''),
    base_username
  );

  loop
    attempt := attempt + 1;
    if attempt = 1 then
      candidate_username := base_username;
    else
      candidate_username := left(base_username, 17) || '_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);
    end if;

    insert into public.profiles (id, username, display_name, avatar_url, terms_accepted_at)
    values (
      new.id,
      candidate_username,
      raw_display,
      new.raw_user_meta_data->>'avatar_url',
      now()
    )
    on conflict (username) do nothing;

    if found then
      return new;
    end if;

    if exists (select 1 from public.profiles where id = new.id) then
      return new;
    end if;

    if attempt >= 10 then
      raise exception 'Unable to allocate unique username for user %', new.id;
    end if;
  end loop;
end;
$$ language plpgsql security definer set search_path = public;

-- Recalculates community rating on games safely even with RLS enabled on games
create or replace function refresh_game_community_rating()
returns trigger as $$
declare
  target_id uuid;
begin
  target_id := coalesce(new.game_id, old.game_id);
  update public.games
  set
    community_rating = coalesce((select round(avg(score)::numeric, 2) from public.ratings where game_id = target_id), 0),
    community_rating_count = (select count(*) from public.ratings where game_id = target_id)
  where id = target_id;
  return coalesce(new, old);
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists trg_games_updated_at on games;
create trigger trg_games_updated_at before update on games for each row execute function handle_updated_at();

drop trigger if exists trg_profiles_updated_at on profiles;
create trigger trg_profiles_updated_at before update on profiles for each row execute function handle_updated_at();

drop trigger if exists trg_profiles_guard_privileged on profiles;
create trigger trg_profiles_guard_privileged before insert or update on profiles for each row execute function guard_profile_privileged_columns();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

drop trigger if exists trg_library_updated_at on user_library;
create trigger trg_library_updated_at before update on user_library for each row execute function handle_updated_at();

drop trigger if exists trg_ratings_updated_at on ratings;
create trigger trg_ratings_updated_at before update on ratings for each row execute function handle_updated_at();

drop trigger if exists trg_ratings_refresh on ratings;
create trigger trg_ratings_refresh after insert or update or delete on ratings for each row execute function refresh_game_community_rating();

create or replace function refresh_review_likes_count()
returns trigger as $$
declare
  target_review_id uuid;
begin
  target_review_id := coalesce(new.review_id, old.review_id);
  update public.reviews
  set likes_count = (
    select count(*) from public.review_likes where review_id = target_review_id
  )
  where id = target_review_id;
  return coalesce(new, old);
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists trg_review_likes_refresh on review_likes;
create trigger trg_review_likes_refresh after insert or delete on review_likes for each row execute function refresh_review_likes_count();

drop trigger if exists trg_reviews_updated_at on reviews;
create trigger trg_reviews_updated_at before update on reviews for each row execute function handle_updated_at();

drop trigger if exists trg_collections_updated_at on collections;
create trigger trg_collections_updated_at before update on collections for each row execute function handle_updated_at();

drop trigger if exists trg_game_analytics_updated_at on game_analytics;
create trigger trg_game_analytics_updated_at before update on game_analytics for each row execute function handle_updated_at();

drop trigger if exists trg_app_state_updated_at on app_state;
create trigger trg_app_state_updated_at before update on app_state for each row execute function handle_updated_at();

-- =============================================================================
-- 10. ROW LEVEL SECURITY (ALL PUBLIC TABLES)
-- =============================================================================
alter table profiles enable row level security;
alter table developers enable row level security;
alter table publishers enable row level security;
alter table genres enable row level security;
alter table themes enable row level security;
alter table platforms enable row level security;
alter table franchises enable row level security;
alter table games enable row level security;
alter table game_developers enable row level security;
alter table game_publishers enable row level security;
alter table game_genres enable row level security;
alter table game_themes enable row level security;
alter table game_platforms enable row level security;
alter table game_franchises enable row level security;
alter table game_relationships enable row level security;
alter table artwork enable row level security;
alter table screenshots enable row level security;
alter table game_videos enable row level security;
alter table purchase_links enable row level security;
alter table user_library enable row level security;
alter table ratings enable row level security;
alter table reviews enable row level security;
alter table review_likes enable row level security;
alter table review_reports enable row level security;
alter table collections enable row level security;
alter table collection_items enable row level security;
alter table notifications enable row level security;
alter table follows enable row level security;
alter table popularity_snapshots enable row level security;
alter table trending_rankings enable row level security;
alter table sync_jobs enable row level security;
alter table game_analytics enable row level security;
alter table app_state enable row level security;

-- Catalog & Media: public read-only (writes restricted to service_role)
drop policy if exists "Developers publicly readable" on developers;
create policy "Developers publicly readable" on developers for select using (true);

drop policy if exists "Publishers publicly readable" on publishers;
create policy "Publishers publicly readable" on publishers for select using (true);

drop policy if exists "Genres publicly readable" on genres;
create policy "Genres publicly readable" on genres for select using (true);

drop policy if exists "Themes publicly readable" on themes;
create policy "Themes publicly readable" on themes for select using (true);

drop policy if exists "Platforms publicly readable" on platforms;
create policy "Platforms publicly readable" on platforms for select using (true);

drop policy if exists "Franchises publicly readable" on franchises;
create policy "Franchises publicly readable" on franchises for select using (true);

drop policy if exists "Games publicly readable" on games;
create policy "Games publicly readable" on games for select using (true);

drop policy if exists "Game developers publicly readable" on game_developers;
create policy "Game developers publicly readable" on game_developers for select using (true);

drop policy if exists "Game publishers publicly readable" on game_publishers;
create policy "Game publishers publicly readable" on game_publishers for select using (true);

drop policy if exists "Game genres publicly readable" on game_genres;
create policy "Game genres publicly readable" on game_genres for select using (true);

drop policy if exists "Game themes publicly readable" on game_themes;
create policy "Game themes publicly readable" on game_themes for select using (true);

drop policy if exists "Game platforms publicly readable" on game_platforms;
create policy "Game platforms publicly readable" on game_platforms for select using (true);

drop policy if exists "Game franchises publicly readable" on game_franchises;
create policy "Game franchises publicly readable" on game_franchises for select using (true);

drop policy if exists "Game relationships publicly readable" on game_relationships;
create policy "Game relationships publicly readable" on game_relationships for select using (true);

drop policy if exists "Artwork publicly readable" on artwork;
create policy "Artwork publicly readable" on artwork for select using (true);

drop policy if exists "Screenshots publicly readable" on screenshots;
create policy "Screenshots publicly readable" on screenshots for select using (true);

drop policy if exists "Game videos publicly readable" on game_videos;
create policy "Game videos publicly readable" on game_videos for select using (true);

drop policy if exists "Purchase links publicly readable" on purchase_links;
create policy "Purchase links publicly readable" on purchase_links for select using (true);

-- Profiles (respect visibility + prevent self-promotion)
drop policy if exists "Public or own profile readable" on profiles;
create policy "Public or own profile readable" on profiles for select using (
  profile_visibility = 'public' or auth.uid() = id
);

drop policy if exists "Users insert own profile" on profiles;
create policy "Users insert own profile" on profiles for insert with check (
  auth.uid() = id and role = 'user' and is_critic = false
);

drop policy if exists "Users update own profile" on profiles;
create policy "Users update own profile" on profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Users delete own profile" on profiles;
create policy "Users delete own profile" on profiles for delete using (auth.uid() = id);

-- User Library
drop policy if exists "Users manage own library" on user_library;
create policy "Users manage own library" on user_library for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Ratings & Reviews
drop policy if exists "Ratings publicly readable" on ratings;
create policy "Ratings publicly readable" on ratings for select using (true);

drop policy if exists "Users manage own ratings" on ratings;
create policy "Users manage own ratings" on ratings for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Reviews publicly readable" on reviews;
drop policy if exists "Published reviews publicly readable" on reviews;
create policy "Published reviews publicly readable" on reviews for select using (
  moderation_status = 'published'
  or auth.uid() = user_id
  or exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
);

drop policy if exists "Users manage own reviews" on reviews;
drop policy if exists "Users insert own reviews" on reviews;
create policy "Users insert own reviews" on reviews for insert with check (
  auth.uid() = user_id and moderation_status = 'published'
);

drop policy if exists "Users update own reviews" on reviews;
create policy "Users update own reviews" on reviews for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own reviews" on reviews;
create policy "Users delete own reviews" on reviews for delete using (
  auth.uid() = user_id
  or exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
);

drop policy if exists "Review likes publicly readable" on review_likes;
create policy "Review likes publicly readable" on review_likes for select using (true);

drop policy if exists "Users manage own review likes" on review_likes;
create policy "Users manage own review likes" on review_likes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Review Reports
drop policy if exists "Users view own reports" on review_reports;
create policy "Users view own reports" on review_reports for select using (auth.uid() = reporter_user_id);

drop policy if exists "Users create own reports" on review_reports;
create policy "Users create own reports" on review_reports for insert with check (
  auth.uid() = reporter_user_id
  and status = 'open'
  and not exists (select 1 from reviews r where r.id = review_id and r.user_id = auth.uid())
);

drop policy if exists "Admins manage reports" on review_reports;
create policy "Admins manage reports" on review_reports for all
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'))
  with check (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'));

-- Collections & Collection Items
drop policy if exists "Public collections readable" on collections;
create policy "Public collections readable" on collections for select using (
  is_public = true or auth.uid() = user_id
);

drop policy if exists "Users manage own collections" on collections;
create policy "Users manage own collections" on collections for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Collection items follow collection visibility" on collection_items;
create policy "Collection items follow collection visibility" on collection_items for select using (
  exists (select 1 from collections c where c.id = collection_id and (c.is_public = true or c.user_id = auth.uid()))
);

drop policy if exists "Users manage own collection items" on collection_items;
create policy "Users manage own collection items" on collection_items for all
  using (exists (select 1 from collections c where c.id = collection_id and c.user_id = auth.uid()))
  with check (exists (select 1 from collections c where c.id = collection_id and c.user_id = auth.uid()));

-- Notifications (Users can read, mark read, or delete; inserts come from service_role only)
drop policy if exists "Users view own notifications" on notifications;
create policy "Users view own notifications" on notifications for select using (auth.uid() = user_id);

drop policy if exists "Users update own notifications" on notifications;
create policy "Users update own notifications" on notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own notifications" on notifications;
create policy "Users delete own notifications" on notifications for delete using (auth.uid() = user_id);

-- Follows
drop policy if exists "Follows readable for public profiles" on follows;
create policy "Follows readable for public profiles" on follows for select using (
  auth.uid() = follower_id
  or auth.uid() = following_id
  or exists (select 1 from profiles p where p.id = following_id and p.profile_visibility = 'public')
);

drop policy if exists "Users create own follows" on follows;
create policy "Users create own follows" on follows for insert with check (auth.uid() = follower_id);

drop policy if exists "Users delete own follows" on follows;
create policy "Users delete own follows" on follows for delete using (auth.uid() = follower_id);

-- Trending, Snapshots, Analytics & Sync Jobs (writes restricted to service_role)
drop policy if exists "Trending rankings publicly readable" on trending_rankings;
create policy "Trending rankings publicly readable" on trending_rankings for select using (true);

drop policy if exists "Snapshots publicly readable" on popularity_snapshots;
create policy "Snapshots publicly readable" on popularity_snapshots for select using (true);

drop policy if exists "Game analytics publicly readable" on game_analytics;
create policy "Game analytics publicly readable" on game_analytics for select using (true);

drop policy if exists "Admins view sync jobs" on sync_jobs;
create policy "Admins view sync jobs" on sync_jobs for select using (
  exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
);

-- app_state: Zero anon/authenticated policies -> strictly accessible via service_role only.

-- =============================================================================
-- 12. STORAGE: AVATARS BUCKET & USER-SCOPED RLS POLICIES
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Avatar images are publicly readable" on storage.objects;
create policy "Avatar images are publicly readable"
  on storage.objects for select
  using (bucket_id = 'avatars');

drop policy if exists "Users can upload their own avatars" on storage.objects;
create policy "Users can upload their own avatars"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update their own avatars" on storage.objects;
create policy "Users can update their own avatars"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete their own avatars" on storage.objects;
create policy "Users can delete their own avatars"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- =============================================================================
-- 13. GAME VERDICT METER (COMMUNITY VOTES)
-- =============================================================================
create table if not exists game_verdicts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  game_id uuid not null references games(id) on delete cascade,
  verdict text not null check (verdict in ('skip', 'timepass', 'go_for_it', 'masterpiece')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, game_id)
);

create index if not exists idx_game_verdicts_game_id on game_verdicts (game_id);
create index if not exists idx_game_verdicts_user_id on game_verdicts (user_id);

drop trigger if exists trg_game_verdicts_updated_at on game_verdicts;
create trigger trg_game_verdicts_updated_at
  before update on game_verdicts
  for each row execute function handle_updated_at();

alter table game_verdicts enable row level security;

drop policy if exists "Verdicts are publicly readable" on game_verdicts;
create policy "Verdicts are publicly readable"
  on game_verdicts for select
  using (true);

drop policy if exists "Users can insert their own verdict" on game_verdicts;
create policy "Users can insert their own verdict"
  on game_verdicts for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own verdict" on game_verdicts;
create policy "Users can update their own verdict"
  on game_verdicts for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own verdict" on game_verdicts;
create policy "Users can delete their own verdict"
  on game_verdicts for delete
  to authenticated
  using (auth.uid() = user_id);

-- Force PostgREST to reload its schema cache after migration
notify pgrst, 'reload schema';
