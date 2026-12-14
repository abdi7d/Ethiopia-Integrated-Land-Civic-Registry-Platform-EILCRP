import React from 'react';
import { motion } from 'framer-motion';
import { 
  MessageCircle,
  Lightbulb,
  CheckCircle,
  Sparkles,
  UserPlus,
  Star,
  Shield,
  Briefcase,
  ArrowRight,
  Phone
} from 'lucide-react';
import { Link } from 'react-router-dom';

const WomenYouthPage = () => {
  return (
    <div className="min-h-screen bg-white overflow-hidden font-sans">
      {/* 1. Premium Sector Hero */}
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
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-rose-50 border border-rose-100 mb-8">
                <div className="w-2 h-2 rounded-full bg-rose-600 animate-pulse"></div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-rose-700">Official Social Sector</span>
              </div>
              <h1 className="text-7xl md:text-8xl font-black text-[#0d1f3c] mb-8 font-display tracking-tight leading-[0.9]">
                Our Strength, <br />
                <span className="text-rose-600 opacity-20">Our Future</span>
              </h1>
              <div className="w-20 h-1 bg-rose-600 mb-8"></div>
              <p className="text-slate-500 text-lg font-medium leading-relaxed mb-10">
                Dedicated to creating a safe, equitable, and empowering environment for our most vital citizens through protection and empowerment.
              </p>
              <div className="flex flex-wrap gap-4">
                <button className="bg-[#0d1f3c] text-white px-8 py-4 font-black font-display uppercase tracking-widest text-[11px] hover:bg-rose-700 transition-all flex items-center gap-2">
                  <UserPlus size={16} />
                  Join Youth Council
                </button>
                <button className="border border-slate-200 text-[#0d1f3c] px-8 py-4 font-black font-display uppercase tracking-widest text-[11px] hover:bg-rose-50 transition-all flex items-center gap-2">
                  <MessageCircle size={16} />
                  Get Support
                </button>
              </div>
            </motion.div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="relative"
            >
              <div className="absolute -top-4 -left-4 w-24 h-24 border-t-2 border-l-2 border-rose-600/20"></div>
              <div className="absolute -bottom-4 -right-4 w-24 h-24 border-b-2 border-r-2 border-rose-600/20"></div>
              <div className="relative aspect-[4/5] overflow-hidden border border-slate-200 p-2 bg-white shadow-2xl">
                <img 
                  src="https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&q=80&w=1200" 
                  alt="Women and Youth" 
                  className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-1000"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Pillars of Impact - Clean & Structured */}
      <section className="py-32 bg-white">
        <div className="container-custom">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-0 border border-slate-100">
            {[
              { title: 'Protection', icon: Shield, color: 'text-rose-600', desc: 'Comprehensive systems for child protection and legal support.' },
              { title: 'Economic Power', icon: Briefcase, color: 'text-[#0d1f3c]', desc: 'Micro-grants and vocational skill-building for women.' },
              { title: 'Leadership', icon: Lightbulb, color: 'text-amber-600', desc: 'Mentorship programs to develop the next generation of leaders.' },
            ].map((pillar, i) => (
              <div 
                key={i} 
                className={`p-12 ${i !== 2 ? 'border-b md:border-b-0 md:border-r' : ''} border-slate-100 hover:bg-slate-50 transition-all group`}
              >
                <pillar.icon size={32} strokeWidth={1} className={`${pillar.color} mb-8 opacity-60 group-hover:opacity-100 transition-opacity`} />
                <h4 className="text-xl font-bold text-[#0d1f3c] mb-4 font-display">{pillar.title}</h4>
                <p className="text-slate-500 text-xs leading-relaxed mb-8">{pillar.desc}</p>
                <div className={`${pillar.color} font-black text-[10px] uppercase tracking-widest flex items-center gap-2 group-hover:gap-4 transition-all`}>
                  Learn More <ArrowRight size={14} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Safety Strip - Minimalist & High Impact */}
      <section className="py-20 bg-rose-600 text-white relative overflow-hidden">
        <div className="container-custom relative z-10 flex flex-col lg:flex-row items-center justify-between gap-12">
          <div className="max-w-xl">
             <h3 className="text-4xl font-black mb-4 font-display leading-none">Need A Safe Space <br />To Talk?</h3>
             <p className="text-rose-100 text-sm font-medium opacity-80">Our specialized counselors are available 24/7. Completely confidential and free of charge.</p>
          </div>
          <div className="flex items-center gap-8 bg-white/10 backdrop-blur-xl px-12 py-8 border border-white/20">
             <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center text-rose-600 shadow-2xl">
                <Phone size={32} className="animate-pulse" />
             </div>
             <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-rose-100 block mb-1">Confidential Helpline</span>
                <span className="text-6xl font-black font-display tracking-tighter">8088</span>
             </div>
          </div>
        </div>
        <div className="absolute inset-0 bg-white opacity-5 grayscale pointer-events-none" style={{ backgroundImage: 'linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '100px 100px' }}></div>
      </section>

      {/* 4. Youth Hub Preview - Structured Grid */}
      <section className="py-32 bg-white">
        <div className="container-custom">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-24 items-center">
            <div className="relative order-2 lg:order-1">
              <div className="grid grid-cols-2 gap-4">
                 <div className="aspect-square bg-slate-100 overflow-hidden grayscale hover:grayscale-0 transition-all duration-700">
                    <img src="https://images.unsplash.com/photo-1523240715630-341e88f615f5?auto=format&fit=crop&q=80&w=600" className="w-full h-full object-cover" />
                 </div>
                 <div className="aspect-square bg-slate-100 overflow-hidden grayscale hover:grayscale-0 transition-all duration-700 mt-12">
                    <img src="https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&q=80&w=600" className="w-full h-full object-cover" />
                 </div>
                 <div className="aspect-square bg-slate-100 overflow-hidden grayscale hover:grayscale-0 transition-all duration-700 -mt-12">
                    <img src="https://images.unsplash.com/photo-1544333346-64e4fe18274b?auto=format&fit=crop&q=80&w=600" className="w-full h-full object-cover" />
                 </div>
                 <div className="aspect-square bg-slate-100 overflow-hidden grayscale hover:grayscale-0 transition-all duration-700">
                    <img src="https://images.unsplash.com/photo-1559023953-a1990974c204?auto=format&fit=crop&q=80&w=600" className="w-full h-full object-cover" />
                 </div>
              </div>
            </div>
            
            <div className="order-1 lg:order-2 space-y-10">
              <div className="w-12 h-1 bg-rose-600"></div>
              <h2 className="text-5xl font-black text-[#0d1f3c] leading-tight font-display tracking-tight">Digital Youth <br />Hub Initiative</h2>
              <p className="text-lg text-slate-500 leading-relaxed max-w-xl">
                 We are launching 12 new community hubs equipped with high-speed internet, mentorship spaces, and creative labs for the youth of Galan.
              </p>
              
              <div className="space-y-6">
                 {[
                   'Free Wi-Fi and Co-working Spaces',
                   'Skill-Up: Coding and Digital Marketing',
                   'Artistic Expression & Content Creation Labs',
                   'Career Counseling and Workshops'
                 ].map((item, i) => (
                   <div key={i} className="flex items-center gap-4 text-[#0d1f3c] font-bold text-sm">
                      <div className="w-6 h-6 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                         <CheckCircle size={14} />
                      </div>
                      {item}
                   </div>
                 ))}
              </div>
              
              <button className="bg-[#0d1f3c] text-white px-10 py-5 font-black font-display uppercase tracking-widest text-[11px] hover:bg-rose-600 transition-all">
                Find Nearest Hub
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Footer CTA */}
      <section className="py-32 bg-[#0d1f3c]">
        <div className="container-custom text-center">
          <h2 className="text-6xl font-black text-white mb-12 font-display leading-[0.8] tracking-tighter">Empowering <br /><span className="opacity-20 text-white">Our Future.</span></h2>
          <div className="flex flex-wrap justify-center gap-4">
            <button className="bg-white text-[#0d1f3c] px-10 py-5 font-black font-display uppercase tracking-widest text-[11px] hover:bg-rose-600 hover:text-white transition-all">
              Join Youth Council
            </button>
            <button className="border border-white/20 text-white px-10 py-5 font-black font-display uppercase tracking-widest text-[11px] hover:bg-white/10 transition-all">
              Volunteer Programs
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default WomenYouthPage;

