import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { LayoutDashboard, Video, AlertCircle, CheckCircle2, Clock, LogOut, Settings, Users, Palette, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

interface VideoSource {
  id: string;
  title: string;
  video_url: string;
  status: 'new' | 'processed' | 'failed' | 'ignored';
  created_at: string;
}

interface Channel {
  id: string;
  channel_id: string;
  channel_name: string;
  is_active: boolean;
}

interface TargetAccount {
  id: string;
  platform: 'tiktok' | 'youtube_shorts';
  account_handle: string;
  is_active: boolean;
}

const Dashboard = () => {
  const [videos, setVideos] = useState<VideoSource[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [targetAccounts, setTargetAccounts] = useState<TargetAccount[]>([]);
  const [newChannelId, setNewChannelId] = useState('');
  const [newTargetHandle, setNewTargetHandle] = useState('');
  const [newPlatform, setNewPlatform] = useState<'tiktok' | 'youtube_shorts'>('tiktok');
  const [activeTab, setActiveTab] = useState<'videos' | 'sources' | 'targets' | 'branding'>('videos');
  const [niche, setNiche] = useState('');
  const [brandResult, setBrandResult] = useState<any>(null);
  const [isBranding, setIsBranding] = useState(false);
  const [loading, setLoading] = useState(true);

  const handleGenerateBrand = async () => {
    if (!niche) return;
    setIsBranding(true);
    try {
      // @ts-ignore
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
      const response = await fetch(`${apiUrl}/generate-brand`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ niche }),
      });
      
      if (!response.ok) throw new Error('Falha na geração');
      
      const data = await response.json();
      setBrandResult(data);
    } catch (error) {
      console.error("Error generating brand:", error);
      // Fallback for demo if API fails
      setBrandResult({
        channel_name: `${niche} Pro`,
        bio: `Explorando o mundo de ${niche} 🚀 | Dicas diárias!`,
        about_section: `Bem-vindo ao canal definitivo sobre ${niche}...`,
        logo_url: "https://via.placeholder.com/150",
        banner_url: "https://via.placeholder.com/800x200"
      });
    } finally {
      setIsBranding(false);
    }
  };

  useEffect(() => {
    fetchVideos();
    fetchChannels();
    fetchTargets();
    
    const channelSub = supabase.channel('source_videos_changes').on('postgres_changes', { event: '*', schema: 'public', table: 'source_videos' }, fetchVideos).subscribe();
    const channelMonitorSub = supabase.channel('youtube_channels_changes').on('postgres_changes', { event: '*', schema: 'public', table: 'youtube_channels' }, fetchChannels).subscribe();
    const targetsSub = supabase.channel('target_accounts_changes').on('postgres_changes', { event: '*', schema: 'public', table: 'target_accounts' }, fetchTargets).subscribe();

    return () => {
      supabase.removeChannel(channelSub);
      supabase.removeChannel(channelMonitorSub);
      supabase.removeChannel(targetsSub);
    };
  }, []);

  const fetchVideos = async () => {
    const { data } = await supabase.from('source_videos').select('*').order('created_at', { ascending: false });
    setVideos(data || []);
    setLoading(false);
  };

  const fetchChannels = async () => {
    const { data } = await supabase.from('youtube_channels').select('*');
    setChannels(data || []);
  };

  const fetchTargets = async () => {
    const { data } = await supabase.from('target_accounts').select('*');
    setTargetAccounts(data || []);
  };

  const addChannel = async () => {
    if (!newChannelId) return;
    await supabase.from('youtube_channels').insert([{ channel_id: newChannelId, channel_name: 'Novo Canal' }]);
    setNewChannelId('');
    fetchChannels();
  };

  const addTargetAccount = async () => {
    if (!newTargetHandle) return;
    await supabase.from('target_accounts').insert([{ platform: newPlatform, account_handle: newTargetHandle }]);
    setNewTargetHandle('');
    fetchTargets();
  };

  const handleLogout = () => supabase.auth.signOut();

  return (
    <div className="min-h-screen flex bg-[#070709] text-white font-sans selection:bg-red-500/30">
      {/* Premium Vertical Sidebar */}
      <aside className="w-20 lg:w-64 border-r border-white/5 flex flex-col items-center lg:items-stretch p-6 space-y-8 bg-[#0a0a0c]/80 backdrop-blur-xl sticky top-0 h-screen">
        <div className="flex items-center gap-3 px-2">
          <div className="w-10 h-10 bg-red-600 rounded-xl flex items-center justify-center shadow-lg shadow-red-600/20">
            <Video size={24} className="text-white" />
          </div>
          <span className="hidden lg:block font-black tracking-tighter text-xl">YTAUTO</span>
        </div>

        <nav className="flex-1 space-y-2">
          <SidebarLink icon={<LayoutDashboard size={20} />} label="Overview" active={activeTab === 'videos'} onClick={() => setActiveTab('videos')} />
          <SidebarLink icon={<Settings size={20} />} label="Fontes" active={activeTab === 'sources'} onClick={() => setActiveTab('sources')} />
          <SidebarLink icon={<Users size={20} />} label="Contas" active={activeTab === 'targets'} onClick={() => setActiveTab('targets')} />
          <SidebarLink icon={<Palette size={20} />} label="Branding" active={activeTab === 'branding'} onClick={() => setActiveTab('branding')} />
        </nav>

        <button 
          onClick={handleLogout}
          className="w-full p-4 rounded-xl glass border-white/5 flex items-center gap-3 hover:bg-red-500/10 hover:border-red-500/20 transition-all group"
        >
          <LogOut size={20} className="text-slate-500 group-hover:text-red-500" />
          <span className="hidden lg:block text-xs font-bold uppercase tracking-widest text-slate-500 group-hover:text-red-500">Sair</span>
        </button>
      </aside>

      <main className="flex-1 p-8 lg:p-12 overflow-y-auto">
        <header className="mb-12">
          <h2 className="text-sm font-bold text-red-500 uppercase tracking-[0.4em] mb-4">Administração do Sistema</h2>
          <h1 className="text-5xl font-black tracking-tighter">
            {activeTab === 'videos' ? 'Dashboard de Fluxo' : activeTab === 'sources' ? 'Monitoramento' : activeTab === 'branding' ? 'Brand Factory' : 'Postagem Automática'}
          </h1>
        </header>

        {activeTab === 'videos' && (
          <div className="space-y-12">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <StatCard title="Vídeos Coletados" value={videos.length} color="text-red-500" />
              <StatCard title="Clips Prontos" value={videos.filter(v => v.status === 'processed').length} color="text-green-400" />
              <StatCard title="Taxa Viral" value="84%" color="text-yellow-400" />
            </div>

            <section>
              <div className="flex justify-between items-end mb-8">
                <h3 className="text-2xl font-bold tracking-tight">Recentes</h3>
                <span className="text-xs text-slate-500 font-bold uppercase tracking-widest">Atualizado agora</span>
              </div>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                {(videos as any[]).map((video, idx) => (
                  <ClipCard key={video.id} video={video} index={idx} />
                ))}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'sources' && (
          <div className="space-y-12 animate-fade-in">
            <div className="glass p-8 border-white/5 space-y-6">
              <h3 className="text-xl font-bold italic tracking-tight">Mapear Novo Canal</h3>
              <div className="flex gap-4">
                <input 
                  type="text" 
                  placeholder="ID do Canal (ex: UC...)" 
                  value={newChannelId}
                  onChange={(e) => setNewChannelId(e.target.value)}
                  className="flex-1 bg-white/5 border border-white/5 px-6 py-4 rounded-xl outline-none focus:border-red-500 font-light"
                />
                <button onClick={addChannel} className="bg-red-600 px-10 py-4 rounded-xl font-black uppercase tracking-widest hover:bg-red-700 transition-all">Mapear</button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {channels.map(channel => (
                <div key={channel.id} className="glass p-6 flex justify-between items-center group hover:border-red-500/30 transition-all">
                  <div>
                    <p className="font-bold text-lg">{channel.channel_name}</p>
                    <p className="text-xs text-slate-500 font-mono">{channel.channel_id}</p>
                  </div>
                  <div className={`px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter ${channel.is_active ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                    {channel.is_active ? 'Online' : 'Offline'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'targets' && (
          <div className="space-y-12 animate-fade-in">
            <div className="glass p-8 border-white/5 space-y-6">
              <h3 className="text-xl font-bold italic tracking-tight">Configurar Conta de Destino</h3>
              <div className="flex gap-4">
                <select value={newPlatform} onChange={(e) => setNewPlatform(e.target.value as any)} className="bg-white/5 border border-white/5 px-4 py-4 rounded-xl outline-none">
                  <option value="tiktok">TikTok</option>
                  <option value="youtube_shorts">Shorts</option>
                </select>
                <input 
                  type="text" 
                  placeholder="@handle" 
                  value={newTargetHandle}
                  onChange={(e) => setNewTargetHandle(e.target.value)}
                  className="flex-1 bg-white/5 border border-white/5 px-6 py-4 rounded-xl outline-none focus:border-red-500 font-light"
                />
                <button onClick={addTargetAccount} className="bg-red-600 px-10 py-4 rounded-xl font-black uppercase tracking-widest">Vincular</button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {targetAccounts.map(account => (
                <div key={account.id} className="glass p-8 text-center space-y-4 hover:scale-[1.02] transition-transform">
                  <div className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center ${account.platform === 'tiktok' ? 'bg-white/10' : 'bg-red-600/10'}`}>
                    <Video className={account.platform === 'tiktok' ? 'text-white' : 'text-red-500'} />
                  </div>
                  <h4 className="font-black tracking-tight text-xl">{account.account_handle}</h4>
                  <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500">{account.platform}</p>
                </div>
              ))}
            </div>
          </div>
        )}
        {activeTab === 'branding' && (
          <div className="space-y-12 animate-fade-in">
            <div className="glass p-8 border-white/5 space-y-6">
              <h3 className="text-xl font-bold italic tracking-tight">Iniciar Nova Marca</h3>
              <div className="flex gap-4">
                <input 
                  type="text" 
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  placeholder="Ex: Curiosidades Bíblicas, Motivação Financeira..." 
                  className="flex-1 bg-white/5 border border-white/5 px-6 py-4 rounded-xl outline-none focus:border-red-500 font-light"
                />
                <button 
                  onClick={handleGenerateBrand}
                  disabled={isBranding}
                  className="bg-red-600 px-10 py-4 rounded-xl font-black uppercase tracking-widest hover:bg-red-700 transition-all disabled:opacity-50"
                >
                  {isBranding ? 'Gerando...' : 'Gerar Pack'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="glass p-8 border-white/5 space-y-4">
                <h4 className="font-bold text-slate-500 uppercase tracking-widest text-xs">Identidade Textual</h4>
                <div className="space-y-4">
                  <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                    <p className="text-xs text-slate-500 font-bold mb-1">Sugestão de Nome</p>
                    <p className="text-lg font-bold">{brandResult?.channel_name || '---'}</p>
                  </div>
                  <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                    <p className="text-xs text-slate-500 font-bold mb-1">Bio Magnética</p>
                    <p className="text-sm text-slate-300">{brandResult?.bio || '---'}</p>
                  </div>
                </div>
              </div>
              <div className="glass p-8 border-white/5 space-y-4 flex flex-col items-center justify-center min-h-[300px]">
                {brandResult?.logo_url ? (
                  <div className="space-y-6 w-full flex flex-col items-center">
                    <img src={brandResult.logo_url} alt="Logo Preview" className="w-32 h-32 rounded-full border-4 border-red-500/20" />
                    <img src={brandResult.banner_url} alt="Banner Preview" className="w-full h-24 object-cover rounded-xl border border-white/10" />
                  </div>
                ) : (
                  <>
                    <Palette size={48} className="text-slate-700 mb-4" />
                    <p className="text-slate-500 italic text-sm text-center">Os assets visuais aparecerão aqui após a geração.</p>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

const SidebarLink = ({ icon, label, active, onClick }: any) => (
  <button 
    onClick={onClick}
    className={`w-full p-4 rounded-xl flex items-center justify-center lg:justify-start gap-4 transition-all ${active ? 'bg-red-600 text-white shadow-lg shadow-red-600/20' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
  >
    {icon}
    <span className={`hidden lg:block font-bold tracking-tight ${active ? 'opacity-100' : 'opacity-60'}`}>{label}</span>
  </button>
);

const StatCard = ({ title, value, color }: any) => (
  <div className="glass p-8 border-white/5 relative overflow-hidden group">
    <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 blur-3xl group-hover:bg-red-500/10 transition-all" />
    <p className="text-xs font-black text-slate-500 uppercase tracking-[0.3em] mb-4">{title}</p>
    <p className={`text-5xl font-black tracking-tighter ${color}`}>{value}</p>
  </div>
);

const ClipCard = ({ video, index }: { video: VideoSource, index: number }) => (
  <motion.div 
    initial={{ opacity: 0, x: -20 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ delay: index * 0.1 }}
    className="glass p-6 border-white/5 flex gap-6 hover:bg-white/5 transition-all group"
  >
    <div className="w-40 aspect-[9/16] bg-white/5 rounded-xl overflow-hidden relative border border-white/10 shrink-0">
      <div className="absolute inset-0 bg-gradient-to-t from-[#070709] to-transparent opacity-60" />
      <div className="absolute bottom-4 left-4">
        <div className={`w-2 h-2 rounded-full ${video.status === 'processed' ? 'bg-green-500' : 'bg-blue-500'} animate-pulse`} />
      </div>
    </div>
    <div className="flex-1 flex flex-col justify-between py-2">
      <div>
        <h4 className="text-xl font-bold tracking-tight line-clamp-2 mb-2 group-hover:text-red-500 transition-colors uppercase">{video.title}</h4>
        <p className="text-[10px] font-black text-slate-500 tracking-widest uppercase mb-4">{new Date(video.created_at).toLocaleDateString()}</p>
      </div>
      <div className="flex gap-3">
        <a href={video.video_url} target="_blank" className="text-[10px] font-black uppercase tracking-widest bg-white/5 px-4 py-3 rounded-lg hover:bg-white/10 transition-all">YouTube</a>
        <button className="flex-1 text-[10px] font-black uppercase tracking-widest bg-red-600 px-4 py-3 rounded-lg hover:bg-red-700 transition-all shadow-lg shadow-red-600/10">Ver Clips</button>
      </div>
    </div>
  </motion.div>
);

export default Dashboard;
