-- GameVault Migration 002: Profiles privacy/roles, Reports, Notifications, Follows,
-- Weekly Trending Rankings, Popularity Snapshots, Analytics & Automated Sync Job History.

-- 1. Extend profiles with role, visibility & terms acceptance
alter table if exists profiles
  add column if not exists role text not null default 'user' check (role in ('user', 'admin')),
  add column if not exists profile_visibility text not null default 'public' check (profile_visibility in ('public', 'private')),
  add column if not exists terms_accepted_at timestamptz;

-- 2. Review Reports (content moderation)
create table if not exists review_reports (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references reviews(id) on delete cascade,
  reporter_user_id uuid not null references profiles(id) on delete cascade,
  reason text not null check (length(trim(reason)) >= 4),
  status text not null default 'open' check (status in ('open', 'reviewed', 'dismissed')),
  created_at timestamptz not null default now(),
  unique (review_id, reporter_user_id)
);

-- 3. Notifications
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

-- 4. Social Follows
create table if not exists follows (
  follower_id uuid not null references profiles(id) on delete cascade,
  following_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

-- 5. Historical Popularity Snapshots & Weekly Trending Rankings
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

-- 6. Automated Sync Job History & Locking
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

-- 7. Game Detail View Analytics
create table if not exists game_analytics (
  game_id uuid primary key references games(id) on delete cascade,
  view_count int not null default 0,
  search_count int not null default 0,
  updated_at timestamptz not null default now()
);

-- ============================================================
-- ROW LEVEL SECURITY FOR NEW TABLES
-- ============================================================
alter table review_reports enable row level security;
alter table notifications enable row level security;
alter table follows enable row level security;
alter table popularity_snapshots enable row level security;
alter table trending_rankings enable row level security;
alter table sync_jobs enable row level security;
alter table game_analytics enable row level security;

-- Update profile read policy to respect profile_visibility
drop policy if exists "Public profiles readable" on profiles;
create policy "Public or own profile readable" on profiles for select using (
  profile_visibility = 'public' or auth.uid() = id
);

create policy "Users create own reports" on review_reports for insert with check (auth.uid() = reporter_user_id);
create policy "Admins manage reports" on review_reports for all using (
  exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
);

create policy "Users manage own notifications" on notifications for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Follows publicly readable" on follows for select using (true);
create policy "Users manage own follows" on follows for all using (auth.uid() = follower_id) with check (auth.uid() = follower_id);

create policy "Trending rankings publicly readable" on trending_rankings for select using (true);
create policy "Snapshots publicly readable" on popularity_snapshots for select using (true);
create policy "Game analytics publicly readable" on game_analytics for select using (true);

create policy "Admins view sync jobs" on sync_jobs for select using (
  exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
);
