-- GameVault: Community Game Verdict Meter votes
-- One active verdict per authenticated user per game.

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

-- Force PostgREST to reload its schema cache immediately
notify pgrst, 'reload schema';
