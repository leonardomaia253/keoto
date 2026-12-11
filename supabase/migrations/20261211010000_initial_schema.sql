create extension if not exists pgcrypto with schema extensions;

create table public.youtube_channels (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  channel_id text not null,
  channel_name text not null default 'Canal sem nome',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (user_id, channel_id)
);

create table public.source_videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  youtube_video_id text not null,
  title text not null default 'Vídeo sem título',
  video_url text not null,
  channel_id text,
  status text not null default 'new' check (status in ('new','processed','failed','ignored')),
  transcript jsonb,
  viral_insights jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, youtube_video_id),
  unique (user_id, id),
  foreign key (user_id, channel_id) references public.youtube_channels(user_id, channel_id) on delete set null (channel_id)
);

create table public.clips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  source_video_id uuid,
  youtube_video_id text,
  title text,
  video_path text,
  storage_path text,
  status text not null default 'pending',
  metadata jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, id),
  foreign key (user_id, source_video_id) references public.source_videos(user_id, id) on delete cascade
);

create table public.target_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  platform text not null check (platform in ('youtube_shorts','youtube','instagram','tiktok','kwai')),
  account_name text not null,
  credentials jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (user_id, id)
);

create table public.post_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  clip_id uuid,
  target_account_id uuid,
  platform_post_id text,
  status text not null default 'posted',
  posted_at timestamptz not null default now(),
  foreign key (user_id, clip_id) references public.clips(user_id, id) on delete cascade,
  foreign key (user_id, target_account_id) references public.target_accounts(user_id, id) on delete set null (target_account_id)
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  level text not null,
  module text not null,
  message text not null,
  details jsonb,
  created_at timestamptz not null default now()
);

create index source_videos_user_created_idx on public.source_videos(user_id, created_at desc);
create index clips_user_created_idx on public.clips(user_id, created_at desc);
create index target_accounts_user_idx on public.target_accounts(user_id);

alter table public.youtube_channels enable row level security;
alter table public.source_videos enable row level security;
alter table public.clips enable row level security;
alter table public.target_accounts enable row level security;
alter table public.post_history enable row level security;
alter table public.audit_logs enable row level security;

create policy "Users manage their youtube_channels" on public.youtube_channels
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users manage their source_videos" on public.source_videos
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users manage their clips" on public.clips
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users manage their target_accounts" on public.target_accounts
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users manage their post_history" on public.post_history
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users read their audit_logs" on public.audit_logs
  for select to authenticated using (user_id = (select auth.uid()));
