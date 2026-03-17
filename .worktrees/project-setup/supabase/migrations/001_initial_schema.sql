-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ─── ENUMS ───────────────────────────────────────────────────────────────────

create type user_role     as enum ('admin', 'operator', 'supervisor');
create type post_status   as enum ('idea', 'draft', 'approved', 'published');
create type sync_source   as enum ('dashboard', 'google');
create type idea_origin   as enum ('team', 'ai_assisted', 'ai_generated');
create type idea_status   as enum ('idea', 'in_development', 'ready');

-- ─── USERS ────────────────────────────────────────────────────────────────────
-- Mirrors Supabase Auth users; populated via trigger on auth.users

create table public.users (
  id         uuid primary key references auth.users(id) on delete cascade,
  name       text not null,
  email      text not null unique,
  role       user_role not null default 'operator',
  whatsapp   text
);

alter table public.users enable row level security;

-- Users can read their own row; admins can read all
create policy "users: self read" on public.users
  for select using (auth.uid() = id);

create policy "users: admin read all" on public.users
  for select using (
    exists (select 1 from public.users u where u.id = auth.uid() and u.role = 'admin')
  );

create policy "users: admin write" on public.users
  for all using (
    exists (select 1 from public.users u where u.id = auth.uid() and u.role = 'admin')
  );

-- Auto-create user row when someone signs up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.users (id, name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', new.email),
    new.email
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ─── POSTS ────────────────────────────────────────────────────────────────────

create table public.posts (
  id               uuid primary key default gen_random_uuid(),
  title            text not null,
  platforms        text[] not null default '{}',
  status           post_status not null default 'idea',
  scheduled_at     timestamptz,
  google_event_id  text,
  sync_source      sync_source not null default 'dashboard',
  created_by       uuid not null references public.users(id),
  assigned_to      uuid references public.users(id),
  creative_url     text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

alter table public.posts enable row level security;

-- Operators and admins can do everything; supervisors read-only
create policy "posts: operator/admin full access" on public.posts
  for all using (
    exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role in ('admin', 'operator')
    )
  );

create policy "posts: supervisor read" on public.posts
  for select using (
    exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role = 'supervisor'
    )
  );

-- updated_at trigger
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger posts_updated_at
  before update on public.posts
  for each row execute procedure public.set_updated_at();

-- ─── IDEAS ────────────────────────────────────────────────────────────────────

create table public.ideas (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  description  text,
  origin       idea_origin not null default 'team',
  status       idea_status not null default 'idea',
  references   jsonb default '[]',
  created_by   uuid not null references public.users(id),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

alter table public.ideas enable row level security;

create policy "ideas: operator/admin full access" on public.ideas
  for all using (
    exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role in ('admin', 'operator')
    )
  );

create policy "ideas: supervisor read" on public.ideas
  for select using (
    exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role = 'supervisor'
    )
  );

create trigger ideas_updated_at
  before update on public.ideas
  for each row execute procedure public.set_updated_at();

-- ─── IDEA COMMENTS ────────────────────────────────────────────────────────────

create table public.idea_comments (
  id         uuid primary key default gen_random_uuid(),
  idea_id    uuid not null references public.ideas(id) on delete cascade,
  user_id    uuid not null references public.users(id),
  content    text not null,
  created_at timestamptz not null default now()
);

alter table public.idea_comments enable row level security;

-- All roles can read comments; supervisors can only add (no delete/update)
create policy "idea_comments: all read" on public.idea_comments
  for select using (auth.uid() is not null);

create policy "idea_comments: all insert" on public.idea_comments
  for insert with check (auth.uid() = user_id);

create policy "idea_comments: operator/admin delete" on public.idea_comments
  for delete using (
    exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role in ('admin', 'operator')
    )
  );

-- ─── META CAMPAIGN SNAPSHOTS ──────────────────────────────────────────────────

create table public.meta_campaign_snapshots (
  id              uuid primary key default gen_random_uuid(),
  campaign_id     text not null,
  campaign_name   text not null,
  date            date not null,
  spend           numeric(12,2) not null default 0,
  reach           integer not null default 0,
  impressions     integer not null default 0,
  clicks          integer not null default 0,
  conversions     integer not null default 0,
  cpm             numeric(12,4) not null default 0,
  cpc             numeric(12,4) not null default 0,
  fetched_at      timestamptz not null default now(),
  constraint meta_campaign_snapshots_campaign_date_unique unique (campaign_id, date)
);

alter table public.meta_campaign_snapshots enable row level security;

-- All authenticated users can read metrics
create policy "meta_snapshots: authenticated read" on public.meta_campaign_snapshots
  for select using (auth.uid() is not null);

-- Only service role (n8n) can insert/update — no RLS policy needed for insert
-- since we'll use service role key in n8n

-- ─── AUDIT LOG ────────────────────────────────────────────────────────────────

create table public.audit_log (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.users(id),
  action       text not null,
  entity_type  text not null,
  entity_id    uuid not null,
  created_at   timestamptz not null default now()
);

alter table public.audit_log enable row level security;

create policy "audit_log: admin read" on public.audit_log
  for select using (
    exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role = 'admin'
    )
  );

create policy "audit_log: authenticated insert" on public.audit_log
  for insert with check (auth.uid() = user_id);
