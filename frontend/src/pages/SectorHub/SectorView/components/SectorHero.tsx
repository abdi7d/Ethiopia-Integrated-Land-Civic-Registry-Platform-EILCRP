import React from 'react';
import { motion } from 'framer-motion';
import { ExternalLink, ArrowRight } from 'lucide-react';

interface SectorHeroProps {
  name: string;
  description: string;
  image: string;
  icon: React.ElementType;
}

const SectorHero: React.FC<SectorHeroProps> = ({ name, description, image, icon: Icon }) => {
  return (
    <section className="relative min-h-[80vh] flex items-center bg-white border-b border-slate-100 overflow-hidden pt-32 pb-20">
      {/* Structural Grid Lines */}
      <div 
        className="absolute inset-0 z-0 opacity-[0.03]" 
        style={{ 
          backgroundImage: 'linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)', 
          backgroundSize: '40px 40px' 
        }}
      ></div>
      
      <div className="container-custom relative z-10 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div 
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            className="max-w-2xl"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-50 border border-slate-200 mb-8">
              <div className="w-2 h-2 rounded-full bg-brand-navy-light"></div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-brand-navy-light">Official Subcity Sector</span>
            </div>
            
            <div className="flex items-center gap-6 mb-8">
              <div className="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center text-brand-navy-light shadow-sm">
                <Icon size={32} />
              </div>
              <div className="h-12 w-px bg-slate-200"></div>
              <h1 className="text-5xl md:text-7xl font-black text-brand-navy font-display tracking-tight leading-[0.9] uppercase">
                {name.split(' ').map((word, i) => (
                  <React.Fragment key={i}>
                    {i === 1 ? <br /> : ''}
                    <span className={i === 1 ? 'text-brand-navy-light opacity-20' : ''}>{word} </span>
                  </React.Fragment>
                ))}
              </h1>
            </div>

            <div className="w-20 h-1 bg-brand-navy-light mb-8"></div>
            
            <p className="text-slate-500 text-lg md:text-xl font-medium leading-relaxed mb-10 max-w-xl">
              {description}
            </p>

            <div className="flex flex-wrap gap-4">
              <button className="bg-brand-navy text-white px-8 py-4 font-black font-display uppercase tracking-widest text-[11px] hover:bg-brand-navy-light transition-all flex items-center gap-2">
                Access Services
                <ExternalLink size={16} />
              </button>
              <button className="border border-slate-200 text-brand-navy px-8 py-4 font-black font-display uppercase tracking-widest text-[11px] hover:bg-slate-50 transition-all flex items-center gap-2">
                Contact Department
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
            <div className="absolute -top-4 -left-4 w-24 h-24 border-t-2 border-l-2 border-brand-navy-light/20"></div>
            <div className="absolute -bottom-4 -right-4 w-24 h-24 border-b-2 border-r-2 border-brand-navy-light/20"></div>
            <div className="relative aspect-[4/3] overflow-hidden border border-slate-200 p-2 bg-white shadow-2xl">
              <img 
                src={image} 
                alt={name} 
                className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-1000"
              />
            </div>
            
            {/* Decorative structural lines */}
            <div className="absolute -z-10 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] border border-slate-100 rounded-full opacity-50"></div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default SectorHero;

