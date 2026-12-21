-- GameVault Migration 003: Persistent Serverless State Table
-- Backs server-side state, analytics, trending snapshots, and sync history in
-- Supabase PostgreSQL so Vercel deployments never write to /var/task.
-- Strictly locked down via RLS: accessible only by the server-side service role.

create table if not exists app_state (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table app_state enable row level security;

-- No public anon/authenticated policies are granted on app_state.
-- Only the server-side SUPABASE_SERVICE_ROLE_KEY client may read or write this table.
