import React from 'react';
import { motion } from 'framer-motion';
import { 
  Cpu, 
  Rocket, 
  Globe, 
  Zap, 
  ShieldCheck, 
  Lightbulb, 
  Code,
  Network,
  Radio,
  ArrowRight,
  Sparkles
} from 'lucide-react';
import { Link } from 'react-router-dom';

const ScienceTechPage = () => {
  return (
    <div className="min-h-screen bg-white overflow-hidden font-sans">
      {/* 1. Premium Sci-Tech Hero */}
      <section className="relative h-[80vh] flex items-center bg-white border-b border-slate-100 overflow-hidden pt-20">
        {/* Structural Grid Lines */}
        <div className="absolute inset-0 z-0 opacity-[0.03]" 
             style={{ backgroundImage: 'linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)', backgroundSize: '40px 40px' }}>
        </div>
        
        <div className="container-custom relative z-10 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <motion.div 
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              className="max-w-xl"
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-50 border border-slate-200 mb-8">
                <div className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse"></div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700">Official Science & Innovation</span>
              </div>
              <h1 className="text-7xl md:text-8xl font-black text-[#0d1f3c] mb-8 font-display tracking-tight leading-[0.9]">
                Future <br />
                <span className="text-indigo-600 opacity-20">Unlimited</span>
              </h1>
              <div className="w-20 h-1 bg-indigo-600 mb-8"></div>
              <p className="text-slate-500 text-lg font-medium leading-relaxed mb-10">
                Driving the evolution of Galan through scientific research, digital transformation, and a world-class technology ecosystem.
              </p>
              <div className="flex flex-wrap gap-4">
                <button className="bg-[#0d1f3c] text-white px-8 py-4 font-black font-display uppercase tracking-widest text-[11px] hover:bg-indigo-700 transition-all flex items-center gap-2">
                  <Rocket size={16} />
                  Innovation Lab
                </button>
                <button className="border border-slate-200 text-[#0d1f3c] px-8 py-4 font-black font-display uppercase tracking-widest text-[11px] hover:bg-slate-50 transition-all flex items-center gap-2">
                  <Globe size={16} />
                  Smart City Portal
                </button>
              </div>
            </motion.div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="relative"
            >
              <div className="absolute -top-4 -left-4 w-24 h-24 border-t-2 border-l-2 border-indigo-600/20"></div>
              <div className="absolute -bottom-4 -right-4 w-24 h-24 border-b-2 border-r-2 border-indigo-600/20"></div>
              <div className="relative aspect-video overflow-hidden border border-slate-200 p-2 bg-white shadow-2xl">
                <img 
                  src="https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=1200" 
                  alt="Technology" 
                  className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-1000"
                />
              </div>
              
              {/* Floating Code Card - Cleaned up */}
              <motion.div 
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -bottom-8 -right-8 bg-[#0d1f3c] p-6 border border-white/10 shadow-2xl hidden md:block"
              >
                 <div className="font-mono text-[10px] text-indigo-400">
                    <p className="mb-1"><span className="text-white">const</span> city = <span className="text-emerald-400">new</span> SmartCity();</p>
                    <p className="mb-1">city.optimize();</p>
                    <p className="text-slate-500 opacity-50">// System: Ready</p>
                 </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Innovation Pillars - Clean & Structured */}
      <section className="py-32 bg-white">
        <div className="container-custom">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-0 border border-slate-100">
            {[
              { title: 'Digital Infra', icon: Network, desc: 'Expanding high-speed fiber and public Wi-Fi networks.' },
              { title: 'R&D Grants', icon: Lightbulb, desc: 'Financial support for local scientific research projects.' },
              { title: 'E-Governance', icon: ShieldCheck, desc: 'Digitizing all services for a frictionless experience.' },
              { title: 'STEM Talent', icon: Code, desc: 'Building the next generation of technological talent.' },
            ].map((item, i) => (
              <div 
                key={i} 
                className={`p-12 ${i !== 3 ? 'border-b md:border-b-0 md:border-r' : ''} border-slate-100 hover:bg-slate-50 transition-all group cursor-pointer`}
              >
                <item.icon size={32} strokeWidth={1} className="text-indigo-600 mb-8 opacity-60 group-hover:opacity-100 transition-opacity" />
                <h4 className="text-xl font-bold text-[#0d1f3c] mb-4 font-display">{item.title}</h4>
                <p className="text-slate-500 text-xs leading-relaxed mb-8">{item.desc}</p>
                <div className="text-indigo-600 font-black text-[10px] uppercase tracking-widest flex items-center gap-2 group-hover:gap-4 transition-all">
                  Details <ArrowRight size={14} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Tech Stats - Minimalist Lines */}
      <section className="py-24 bg-slate-50 border-y border-slate-100">
        <div className="container-custom">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { val: '45', label: 'Startups Incubated' },
              { val: '90%', label: 'Internet Coverage' },
              { val: '18', label: 'E-Services' },
              { val: '5k+', label: 'Skills Graduates' },
            ].map((stat, i) => (
              <div key={i} className="text-center md:text-left">
                <p className="text-4xl font-black text-[#0d1f3c] mb-2 font-display">{stat.val}</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Smart City Initiative - Structured Content */}
      <section className="py-32 bg-white">
        <div className="container-custom">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-24 items-start">
            <div className="space-y-10">
              <div className="w-12 h-1 bg-indigo-600"></div>
              <h2 className="text-5xl font-black text-[#0d1f3c] leading-tight font-display tracking-tight">Smart Galan <br />2030 Initiative</h2>
              <p className="text-lg text-slate-500 leading-relaxed max-w-xl">
                We are integrating AI, IoT, and Big Data into our urban infrastructure to optimize city management and public safety.
              </p>
              
              <div className="grid grid-cols-1 gap-8">
                 <div className="flex gap-6 p-8 border border-slate-50 hover:border-slate-100 transition-all group">
                    <div className="w-12 h-12 bg-slate-50 text-indigo-600 flex items-center justify-center border border-slate-100 group-hover:bg-indigo-600 group-hover:text-white transition-all shrink-0">
                       <Radio size={20} strokeWidth={1.5} />
                    </div>
                    <div>
                       <h4 className="font-bold text-[#0d1f3c] mb-2 font-display uppercase text-sm tracking-wide">IoT Traffic Sensors</h4>
                       <p className="text-xs text-slate-500 leading-relaxed">Real-time monitoring to reduce congestion by 25% by 2027.</p>
                    </div>
                 </div>
                 <div className="flex gap-6 p-8 border border-slate-50 hover:border-slate-100 transition-all group">
                    <div className="w-12 h-12 bg-slate-50 text-indigo-600 flex items-center justify-center border border-slate-100 group-hover:bg-indigo-600 group-hover:text-white transition-all shrink-0">
                       <Cpu size={20} strokeWidth={1.5} />
                    </div>
                    <div>
                       <h4 className="font-bold text-[#0d1f3c] mb-2 font-display uppercase text-sm tracking-wide">Edge Computing</h4>
                       <p className="text-xs text-slate-500 leading-relaxed">Processing data at the source for faster emergency responses.</p>
                    </div>
                 </div>
              </div>
            </div>

            <div className="relative">
              <div className="absolute -top-12 -right-12 w-64 h-64 bg-indigo-50 rounded-full blur-[100px] opacity-50"></div>
              <div className="relative aspect-[4/5] overflow-hidden border border-slate-200 p-2 bg-white shadow-2xl">
                 <img 
                    src="https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=1000" 
                    alt="Innovation" 
                    className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-1000"
                 />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Footer CTA */}
      <section className="py-32 bg-[#0d1f3c]">
        <div className="container-custom text-center">
          <h2 className="text-6xl font-black text-white mb-12 font-display leading-[0.8] tracking-tighter">Innovating <br /><span className="opacity-20 text-white">The Future.</span></h2>
          <div className="flex flex-wrap justify-center gap-4">
            <button className="bg-white text-[#0d1f3c] px-10 py-5 font-black font-display uppercase tracking-widest text-[11px] hover:bg-indigo-600 hover:text-white transition-all">
              Apply for R&D Grant
            </button>
            <button className="border border-white/20 text-white px-10 py-5 font-black font-display uppercase tracking-widest text-[11px] hover:bg-white/10 transition-all">
              Technology Roadmap
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default ScienceTechPage;

