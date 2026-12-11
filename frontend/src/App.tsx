import { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import type { Session } from '@supabase/supabase-js';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    void supabase.auth.getSession().then(({ data }) => { if (active) { setSession(data.session); setLoading(false); } });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => { active = false; subscription.unsubscribe(); };
  }, []);
  if (!isSupabaseConfigured) return <Dashboard />;
  if (loading) return <div className="flex min-h-screen items-center justify-center bg-[#f8f7f2]"><div className="h-8 w-8 animate-spin rounded-full border-2 border-[#e4e5db] border-t-[#616b51]" /></div>;
  return session ? <Dashboard /> : <Login />;
}
