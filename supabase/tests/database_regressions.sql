create extension if not exists pgtap with schema extensions;

begin;
select plan(33);

select has_table('public', 'youtube_channels', 'youtube_channels migration exists');
select has_table('public', 'source_videos', 'source_videos migration exists');
select has_table('public', 'clips', 'clips migration exists');
select has_table('public', 'target_accounts', 'target_accounts migration exists');
select has_table('public', 'post_history', 'post_history migration exists');
select has_table('public', 'audit_logs', 'audit_logs migration exists');

select has_column('public', 'youtube_channels', 'user_id', 'channel rows have an owner');
select has_column('public', 'source_videos', 'user_id', 'video rows have an owner');
select has_column('public', 'clips', 'user_id', 'clip rows have an owner');
select has_column('public', 'clips', 'storage_path', 'clips store private object paths');
select has_column('public', 'target_accounts', 'user_id', 'destinations have an owner');

select ok((select relrowsecurity from pg_class where oid = 'public.youtube_channels'::regclass), 'RLS enabled for channels');
select ok((select relrowsecurity from pg_class where oid = 'public.source_videos'::regclass), 'RLS enabled for videos');
select ok((select relrowsecurity from pg_class where oid = 'public.clips'::regclass), 'RLS enabled for clips');
select ok((select relrowsecurity from pg_class where oid = 'public.target_accounts'::regclass), 'RLS enabled for destinations');
select ok((select relrowsecurity from pg_class where oid = 'public.post_history'::regclass), 'RLS enabled for post history');
select ok((select relrowsecurity from pg_class where oid = 'public.audit_logs'::regclass), 'RLS enabled for audit logs');

select ok(exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'youtube_channels' and policyname = 'Users manage their youtube_channels' and qual like '%auth.uid%'), 'channel policy scopes rows to the current user');
select ok(exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'source_videos' and policyname = 'Users manage their source_videos' and qual like '%auth.uid%'), 'video policy scopes rows to the current user');
select ok(exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'clips' and policyname = 'Users manage their clips' and qual like '%auth.uid%'), 'clip policy scopes rows to the current user');
select ok(exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'target_accounts' and policyname = 'Users manage their target_accounts' and qual like '%auth.uid%'), 'destination policy scopes rows to the current user');
select ok(exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'post_history' and policyname = 'Users manage their post_history' and qual like '%auth.uid%'), 'post history policy scopes rows to the current user');
select ok(exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'audit_logs' and policyname = 'Users read their audit_logs' and qual like '%auth.uid%'), 'audit log read policy scopes rows to the current user');
select ok(exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'youtube_channels' and policyname = 'Users manage their youtube_channels' and with_check like '%auth.uid%'), 'channel writes require current-user ownership');
select ok(exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'source_videos' and policyname = 'Users manage their source_videos' and with_check like '%auth.uid%'), 'video writes require current-user ownership');
select ok(exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'clips' and policyname = 'Users manage their clips' and with_check like '%auth.uid%'), 'clip writes require current-user ownership');
select ok(exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'target_accounts' and policyname = 'Users manage their target_accounts' and with_check like '%auth.uid%'), 'destination writes require current-user ownership');
select ok(exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'post_history' and policyname = 'Users manage their post_history' and with_check like '%auth.uid%'), 'post history writes require current-user ownership');

select ok(exists (select 1 from storage.buckets where id = 'clips' and public = false), 'clip bucket is private');
select ok(exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'Users read their clip objects'), 'private clip read policy exists');
select ok(exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'Users upload their clip objects' and with_check like '%auth.uid%'), 'clip uploads are restricted to the current user folder');
select ok((select count(*) = 3 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename in ('source_videos', 'youtube_channels', 'target_accounts')), 'Realtime publishes the three dashboard tables');
select ok((select count(*) >= 4 from pg_constraint where contype = 'f' and conrelid in ('public.source_videos'::regclass, 'public.clips'::regclass, 'public.post_history'::regclass) and pg_get_constraintdef(oid) like '%(user_id,%'), 'foreign keys include tenant ownership');

select * from finish();
rollback;


