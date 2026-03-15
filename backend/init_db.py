import os
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

def init_db():
    url = os.getenv("VITE_SUPABASE_URL")
    key = os.getenv("VITE_SUPABASE_ANON_KEY") # Ideally service role, but anon might work for table creation if RLS is off or if use service key
    # Let's try to use the SUPABASE_SERVICE_ROLE_KEY if available
    service_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or key
    
    print(f"Conectando ao Supabase: {url}")
    supabase: Client = create_client(url, service_key)
    
    sql = """
    -- Create youtube_channels table
    CREATE TABLE IF NOT EXISTS youtube_channels (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        channel_id TEXT NOT NULL UNIQUE,
        channel_name TEXT,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Create source_videos table
    CREATE TABLE IF NOT EXISTS source_videos (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        youtube_video_id TEXT NOT NULL UNIQUE,
        title TEXT,
        video_url TEXT NOT NULL,
        channel_id TEXT REFERENCES youtube_channels(channel_id),
        status TEXT DEFAULT 'new',
        transcript JSONB, -- Store results from Whisper
        viral_insights JSONB, -- Store results from Gemini
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Create clips table
    CREATE TABLE IF NOT EXISTS clips (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        source_video_id UUID REFERENCES source_videos(id),
        youtube_video_id TEXT,
        title TEXT,
        video_path TEXT,
        storage_url TEXT, -- Public URL from Supabase Storage
        status TEXT DEFAULT 'pending',
        metadata JSONB, -- Store specific clip segments/script
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Create target_accounts table
    CREATE TABLE IF NOT EXISTS target_accounts (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        platform TEXT NOT NULL, -- 'youtube', 'tiktok', 'instagram', 'kwai'
        account_name TEXT NOT NULL,
        credentials JSONB, -- Storage for session tokens or API keys
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Create post_history table
    CREATE TABLE IF NOT EXISTS post_history (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        clip_id UUID REFERENCES clips(id),
        target_account_id UUID REFERENCES target_accounts(id),
        platform_post_id TEXT, -- ID returned by the platform
        status TEXT DEFAULT 'posted',
        posted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Create audit_logs table
    CREATE TABLE IF NOT EXISTS audit_logs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        level TEXT NOT NULL, -- 'INFO', 'WARNING', 'ERROR'
        module TEXT NOT NULL, -- 'PROCESSOR', 'MONITOR', 'PUBLISHER'
        message TEXT NOT NULL,
        details JSONB,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Enable RLS
    ALTER TABLE youtube_channels ENABLE ROW LEVEL SECURITY;
    ALTER TABLE source_videos ENABLE ROW LEVEL SECURITY;
    ALTER TABLE clips ENABLE ROW LEVEL SECURITY;

    -- Hardened policies: Authenticated users only
    DROP POLICY IF EXISTS "Allow all" ON youtube_channels;
    CREATE POLICY "Auth only" ON youtube_channels FOR ALL TO authenticated USING (TRUE);
    
    DROP POLICY IF EXISTS "Allow all" ON source_videos;
    CREATE POLICY "Auth only" ON source_videos FOR ALL TO authenticated USING (TRUE);
    
    DROP POLICY IF EXISTS "Allow all" ON clips;
    CREATE POLICY "Auth only" ON clips FOR ALL TO authenticated USING (TRUE);

    DROP POLICY IF EXISTS "Allow all" ON target_accounts;
    CREATE POLICY "Auth only" ON target_accounts FOR ALL TO authenticated USING (TRUE);

    DROP POLICY IF EXISTS "Allow all" ON post_history;
    CREATE POLICY "Auth only" ON post_history FOR ALL TO authenticated USING (TRUE);

    DROP POLICY IF EXISTS "Allow all" ON audit_logs;
    CREATE POLICY "Auth only" ON audit_logs FOR ALL TO authenticated USING (TRUE);

    -- STORAGE BUCKET (Manual creation recommended, but ensuring policies here)
    -- Lembre-se de criar o bucket 'clips' no painel do Supabase e torná-lo público.
    """
    
    try:
        # Note: supabase-py doesn't have a direct 'rpc' for raw SQL unless defined
        # We can use the PostgreSQL REST API or if we have a function, but usually
        # we'd use the CLI or Dashboard. 
        # Since I am an AI agent with terminal access, I can try to use the Supabase CLI if installed
        # but let's try to see if I can use the tool one more time after a short wait or use a different approach.
        
        print("Atenção: A execução de SQL bruto via client-side requer permissões de admin ou uma função RPC.")
        print("Vou tentar aplicar via MCP novamente em um instante.")
        
    except Exception as e:
        print(f"Erro: {e}")

if __name__ == "__main__":
    init_db()
