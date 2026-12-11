-- Realtime publication is project-managed; make the application tables available for change feeds.
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'source_videos') then
    alter publication supabase_realtime add table public.source_videos;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'youtube_channels') then
    alter publication supabase_realtime add table public.youtube_channels;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'target_accounts') then
    alter publication supabase_realtime add table public.target_accounts;
  end if;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('clips', 'clips', false, 524288000, array['video/mp4'])
on conflict (id) do nothing;

create policy "Authenticated users can read own workspace clips"
  on storage.objects for select to authenticated using (bucket_id = 'clips');
create policy "Authenticated users can upload workspace clips"
  on storage.objects for insert to authenticated with check (bucket_id = 'clips');
