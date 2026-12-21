-- GameVault Migration 004: Slug-indexed Reviews & Ratings, Moderation Status,
-- and RLS-safe Review Likes Aggregation.

-- 1. Support slug-based games in reviews & ratings (nullable game_id for catalog JSON / live Steam lookups)
alter table if exists public.reviews
  alter column game_id drop not null,
  add column if not exists game_slug text,
  add column if not exists game_title text,
  add column if not exists game_cover text,
  add column if not exists moderation_status text not null default 'published'
    check (moderation_status in ('published', 'hidden', 'removed'));

alter table if exists public.ratings
  alter column game_id drop not null,
  add column if not exists game_slug text;

-- Backfill game_slug from games if any rows exist with game_id
update public.reviews r
set game_slug = g.slug
from public.games g
where r.game_id = g.id and r.game_slug is null;

update public.ratings rt
set game_slug = g.slug
from public.games g
where rt.game_id = g.id and rt.game_slug is null;

-- Unique constraints & indexes for fast cross-user lookups by game_slug
create unique index if not exists idx_reviews_user_game_slug
  on public.reviews (user_id, game_slug)
  where game_slug is not null;

create index if not exists idx_reviews_game_slug_pub
  on public.reviews (game_slug, created_at desc)
  where moderation_status = 'published';

create unique index if not exists idx_ratings_user_game_slug
  on public.ratings (user_id, game_slug)
  where game_slug is not null;

create index if not exists idx_ratings_game_slug
  on public.ratings (game_slug);

-- 2. Trigger to keep reviews.likes_count accurate when any user likes/unlikes
create or replace function public.refresh_review_likes_count()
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

drop trigger if exists trg_review_likes_refresh on public.review_likes;
create trigger trg_review_likes_refresh
  after insert or delete on public.review_likes
  for each row execute function public.refresh_review_likes_count();

-- 3. Update Reviews RLS to respect moderation_status while preserving public visibility & ownership
drop policy if exists "Reviews publicly readable" on public.reviews;
create policy "Published reviews publicly readable" on public.reviews
  for select using (
    moderation_status = 'published'
    or auth.uid() = user_id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

drop policy if exists "Users manage own reviews" on public.reviews;
create policy "Users insert own reviews" on public.reviews
  for insert with check (auth.uid() = user_id and moderation_status = 'published');

create policy "Users update own reviews" on public.reviews
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users delete own reviews" on public.reviews
  for delete using (
    auth.uid() = user_id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );
