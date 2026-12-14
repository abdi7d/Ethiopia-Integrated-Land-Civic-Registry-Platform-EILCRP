import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles, type LucideProps } from 'lucide-react';

export type LucideIcon = React.ComponentType<LucideProps>;

export type SectorConfig = {
  name: string;
  id: string;
  tagline: string;
  description: string;
  heroImage: string;
  themeColor: string;
  secondaryColor: string;
  icon: LucideIcon;
  stats: { label: string; value: string; desc?: string }[];
  pillars: { title: string; desc: string; icon: LucideIcon }[];
  ctaText?: string;
  accentGradient?: string;
}

const ModularSectorPage: React.FC<{ config: SectorConfig }> = ({ config }) => {
  const { icon: HeroIcon } = config;

  return (
    <div className="min-h-screen bg-white overflow-hidden font-sans">
      {/* 1. Premium Modular Hero */}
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
                <div className={`w-2 h-2 rounded-full ${config.secondaryColor.replace('text-', 'bg-')}`}></div>
                <span className={`text-[10px] font-bold uppercase tracking-widest ${config.secondaryColor}`}>{config.tagline}</span>
              </div>
              <h1 className="text-7xl md:text-8xl font-black text-brand-navy mb-8 font-display tracking-tight leading-[0.9] uppercase">
                {config.name.split(' ').map((word, i) => (
                  <React.Fragment key={i}>
                    {i === 1 ? <span className="opacity-20">{word} </span> : word + ' '}
                    {i === 1 && <br />}
                  </React.Fragment>
                ))}
              </h1>
              <div className={`w-20 h-1 ${config.secondaryColor.replace('text-', 'bg-')} mb-8`}></div>
              <p className="text-slate-500 text-lg font-medium leading-relaxed mb-10">
                {config.description}
              </p>
              <div className="flex flex-wrap gap-4">
                <button className="bg-brand-navy text-white px-8 py-4 font-black font-display uppercase tracking-widest text-[11px] hover:opacity-90 transition-all flex items-center gap-2">
                  {config.ctaText || 'Access Services'}
                  <ArrowRight size={16} />
                </button>
              </div>
            </motion.div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="relative"
            >
              <div className={`absolute -top-4 -left-4 w-24 h-24 border-t-2 border-l-2 ${config.secondaryColor.replace('text-', 'border-')}/20`}></div>
              <div className={`absolute -bottom-4 -right-4 w-24 h-24 border-b-2 border-r-2 ${config.secondaryColor.replace('text-', 'border-')}/20`}></div>
              <div className="relative aspect-video overflow-hidden border border-slate-200 p-2 bg-white shadow-2xl">
                <img 
                  src={config.heroImage} 
                  alt={config.name} 
                  className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-1000"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Stats Section - Clean & Minimalist */}
      <section className="py-24 bg-slate-50 border-y border-slate-100">
         <div className="container-custom">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
               {config.stats.map((stat, i) => (
                 <div key={i} className="text-center md:text-left">
                    <p className={`text-4xl font-black ${config.secondaryColor} mb-2 font-display`}>{stat.value}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">{stat.label}</p>
                    {stat.desc && <p className="text-[10px] text-slate-500 mt-1 max-w-[150px]">{stat.desc}</p>}
                 </div>
               ))}
            </div>
         </div>
      </section>

      {/* 3. Pillars Section - Structured Grid */}
      <section className="py-32 bg-white">
         <div className="container-custom">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-0 border border-slate-100">
               {config.pillars.map((pillar, i) => (
                 <div 
                   key={i} 
                   className={`p-12 ${i !== 2 ? 'border-b lg:border-b-0 lg:border-r' : ''} border-slate-100 hover:bg-slate-50 transition-all group`}
                 >
                    <div className={`w-12 h-12 ${config.secondaryColor} mb-10 group-hover:scale-110 transition-transform`}>
                       <pillar.icon size={40} strokeWidth={1} />
                    </div>
                    <h4 className="text-2xl font-black text-brand-navy mb-4 font-display">{pillar.title}</h4>
                    <p className="text-slate-500 text-sm leading-relaxed">{pillar.desc}</p>
                 </div>
               ))}
            </div>
         </div>
      </section>

      {/* 4. Modular Footer CTA */}
      <section className="py-32 bg-brand-navy">
         <div className="container-custom text-center">
            <h2 className="text-6xl font-black text-white mb-12 font-display leading-[0.8] tracking-tighter uppercase">Building A Better <br /><span className="opacity-20 text-white">Galan City.</span></h2>
            <div className="flex flex-wrap justify-center gap-4">
              <button className="bg-white text-brand-navy px-10 py-5 font-black font-display uppercase tracking-widest text-[11px] hover:bg-slate-100 transition-all">
                Submit Inquiry
              </button>
              <button className="border border-white/20 text-white px-10 py-5 font-black font-display uppercase tracking-widest text-[11px] hover:bg-white/10 transition-all">
                Official Directory
              </button>
            </div>
         </div>
      </section>
    </div>
  );
};

export default ModularSectorPage;

