import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail, Lock, User, Github, Chrome, ArrowRight, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const AuthModal = ({ isOpen, onClose }: AuthModalProps) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onClose();
    navigate('/dashboard');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="p-6 pb-0 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-brand-navy rounded-lg flex items-center justify-center text-white font-black font-display">G</div>
                <span className="font-display font-black text-app-dark tracking-tight">GALAN AUTH</span>
              </div>
              <button
                onClick={onClose}
                className="p-2 bg-slate-50 text-slate-400 hover:text-app-dark rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 md:p-8">
              <div className="text-center mb-6">
                <h2 className="text-2xl font-display font-black text-app-dark mb-1 tracking-tight">
                  {mode === 'login' ? 'Welcome Back' : 'Create Account'}
                </h2>
                <p className="text-slate-500 text-xs">
                  {mode === 'login' ? 'Access your citizen dashboard and services.' : 'Join 50k+ citizens using Galan Smart Services.'}
                </p>
              </div>

              {/* Form */}
              <form className="space-y-3" onSubmit={handleSubmit}>
                {mode === 'register' && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-2">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                      <input type="text" className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-brand-navy/10 transition-all text-sm" placeholder="Abebe Bikila" />
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-2">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input type="email" className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-brand-navy/10 transition-all text-sm" placeholder="name@email.com" />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-2">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input type="password" className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-brand-navy/10 transition-all text-sm" placeholder="••••••••" />
                  </div>
                </div>

                {mode === 'login' && (
                  <div className="flex justify-end">
                    <button className="text-xs font-bold text-brand-navy hover:underline">Forgot password?</button>
                  </div>
                )}

                <button className="w-full py-3 mt-2 bg-brand-navy hover:bg-brand-navy-dark text-white font-display font-black rounded-xl shadow-xl shadow-brand-navy/20 transition-all flex items-center justify-center gap-2 group">
                  {mode === 'login' ? 'Sign In' : 'Sign Up'}
                  <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                </button>
              </form>

              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-100"></div>
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-white px-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Or continue with</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button type="button" className="flex items-center justify-center gap-2 p-2.5 bg-slate-50 border border-slate-100 rounded-xl hover:bg-slate-100 transition-all font-bold text-xs text-slate-700">
                  <Chrome size={14} /> Google
                </button>
                <button type="button" className="flex items-center justify-center gap-2 p-2.5 bg-slate-50 border border-slate-100 rounded-xl hover:bg-slate-100 transition-all font-bold text-xs text-slate-700">
                  <Github size={14} /> GitHub
                </button>
              </div>

              <div className="mt-6 text-center">
                <p className="text-xs text-slate-500">
                  {mode === 'login' ? "Don't have an account? " : "Already have an account? "}
                  <button
                    type="button"
                    onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
                    className="text-brand-navy font-bold hover:underline"
                  >
                    {mode === 'login' ? 'Register here' : 'Sign in here'}
                  </button>
                </p>
              </div>
            </div>

            {/* <div className="bg-slate-50 p-4 flex items-center justify-center gap-2">
               <ShieldCheck size={14} className="text-emerald-500" />
               <span className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.2em]">Encrypted Governance Secure Auth</span>
            </div> */}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default AuthModal;
