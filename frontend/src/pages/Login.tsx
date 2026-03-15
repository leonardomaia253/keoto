import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Shield, Mail, Lock, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) setError(error.message);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#070709] flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Decorative Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-red-600/10 blur-[120px] rounded-full animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-red-600/10 blur-[120px] rounded-full animate-pulse delay-700" />
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md glass p-10 border-white/5 relative z-10"
      >
        <div className="text-center mb-10">
          <div className="inline-flex p-4 rounded-2xl bg-red-600/10 border border-red-500/20 mb-6">
            <Shield className="text-red-500" size={40} />
          </div>
          <h1 className="text-3xl font-black tracking-tighter text-white mb-2">ACESSO RESTRITO</h1>
          <p className="text-slate-400 font-medium tracking-wide text-xs uppercase">Terminal de Comando YouTube Automator</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-4">
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-500" size={18} />
              <input 
                type="email" 
                placeholder="E-mail Corporativo"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white/5 border border-white/5 px-12 py-4 rounded-xl outline-none focus:border-red-500/50 transition-all font-light text-white"
                required
              />
            </div>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-500" size={18} />
              <input 
                type="password" 
                placeholder="Senha de Acesso"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/5 border border-white/5 px-12 py-4 rounded-xl outline-none focus:border-red-500/50 transition-all font-light text-white"
                required
              />
            </div>
          </div>

          {error && (
            <motion.p 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-red-500 text-xs font-bold text-center uppercase tracking-widest"
            >
              Erro: {error}
            </motion.p>
          )}

          <button 
            type="submit"
            disabled={loading}
            className="w-full bg-red-600 py-4 rounded-xl font-black text-white hover:bg-red-700 transition-all shadow-[0_0_30px_rgba(255,0,0,0.2)] flex items-center justify-center gap-3 group uppercase tracking-[0.2em]"
          >
            {loading ? 'AUTENTICANDO...' : (
              <>
                INICIAR SESSÃO <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </button>
        </form>

        <div className="mt-8 pt-8 border-t border-white/5 text-center">
          <p className="text-slate-500 text-[10px] uppercase font-bold tracking-[0.3em]">
            © 2026 KEOTO AUTOMATION SYSTEMS
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
