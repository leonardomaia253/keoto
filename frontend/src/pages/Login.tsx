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
    <div className="min-h-screen bg-[#f8f7f2] flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Decorative Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#dfe4d4] blur-[120px] rounded-full" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#e9ded0] blur-[120px] rounded-full" />
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md rounded-[18px] bg-[#fffefa] p-10 border border-[#e9e8df] relative z-10"
      >
        <div className="text-center mb-10">
          <div className="inline-flex p-4 rounded-2xl bg-[#e9ebdf] border border-[#dce0d1] mb-6">
            <Shield className="text-[#59654c]" size={40} />
          </div>
          <h1 className="text-3xl font-semibold tracking-tighter text-[#34382f] mb-2">Bem-vindo ao Clipa</h1>
          <p className="text-[#85877e] font-medium tracking-wide text-xs">Entre no seu estúdio de conteúdo.</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-4">
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-[#999b91]" size={18} />
              <input 
                type="email" 
                placeholder="E-mail Corporativo"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white border border-[#e9e8df] px-12 py-4 rounded-xl outline-none focus:border-[#aeb69f] transition-all font-light text-[#34382f]"
                required
              />
            </div>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-[#999b91]" size={18} />
              <input 
                type="password" 
                placeholder="Senha de Acesso"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white border border-[#e9e8df] px-12 py-4 rounded-xl outline-none focus:border-[#aeb69f] transition-all font-light text-[#34382f]"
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
            className="w-full bg-[#394131] py-4 rounded-xl font-semibold text-white hover:bg-[#293123] transition-all flex items-center justify-center gap-3 group"
          >
            {loading ? 'AUTENTICANDO...' : (
              <>
                INICIAR SESSÃO <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </button>
        </form>

        <div className="mt-8 pt-8 border-t border-white/5 text-center">
          <p className="text-[#92948a] text-[10px] uppercase font-bold tracking-[0.2em]">
            © 2026 CLIPA STUDIO
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
