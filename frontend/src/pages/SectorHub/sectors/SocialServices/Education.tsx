import React from 'react';
import { motion } from 'framer-motion';
import { 
  GraduationCap, 
  BookOpen, 
  School, 
  Users, 
  Search,
  Star,
  Download,
  Calendar,
  Sparkles,
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import { Link } from 'react-router-dom';

const EducationPage = () => {
  return (
    <div className="min-h-screen bg-white overflow-hidden font-sans">
      {/* 1. Premium Education Hero */}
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
                <div className="w-2 h-2 rounded-full bg-brand-navy"></div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-brand-navy">Official Education Sector</span>
              </div>
              <h1 className="text-7xl md:text-8xl font-black text-brand-navy mb-8 font-display tracking-tight leading-[0.9] uppercase">
                Learning <br />
                <span className="text-brand-navy opacity-20">Hub</span>
              </h1>
              <div className="w-20 h-1 bg-brand-navy mb-8"></div>
              <p className="text-slate-500 text-lg font-medium leading-relaxed mb-10">
                Transforming the future of Galan through digital innovation, inclusive curricula, and world-class teacher development.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4 max-w-lg">
                <div className="relative flex-grow">
                   <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                   <input 
                     type="text" 
                     placeholder="Search for schools..."
                     className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-navy/10 transition-all"
                   />
                </div>
                <button className="bg-brand-navy text-white px-8 py-4 font-black font-display uppercase tracking-widest text-[11px] hover:bg-brand-navy-light transition-all">
                  Find Schools
                </button>
              </div>
            </motion.div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="relative"
            >
              <div className="absolute -top-4 -left-4 w-24 h-24 border-t-2 border-l-2 border-[#1a3a6e]/20"></div>
              <div className="absolute -bottom-4 -right-4 w-24 h-24 border-b-2 border-r-2 border-[#1a3a6e]/20"></div>
              <div className="relative aspect-video overflow-hidden border border-slate-200 p-2 bg-white shadow-2xl">
                <img 
                  src="https://images.unsplash.com/photo-1523050338691-89119d571690?auto=format&fit=crop&q=80&w=1200" 
                  alt="Education" 
                  className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-1000"
                />
              </div>
              
              {/* Floating Stat - Cleaned up */}
              <motion.div 
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -bottom-8 -left-8 bg-white p-6 border border-slate-100 shadow-xl hidden md:block"
              >
                <div className="flex items-center gap-4">
                   <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100">
                      <Star className="fill-amber-600" size={18} />
                   </div>
                   <div>
                      <p className="text-xl font-black text-brand-navy">120+</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Premium Schools</p>
                   </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Portal Blocks - Clean & Structured (Value style) */}
      <section className="py-32 bg-white">
        <div className="container-custom">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-0 border border-slate-100">
            {[
              { 
                icon: GraduationCap, 
                title: 'Student Hub', 
                desc: 'Digital textbooks, examination schedules, and scholarship applications.', 
                color: 'text-[#1a3a6e]' 
              },
              { 
                icon: BookOpen, 
                title: 'Educator Central', 
                desc: 'Professional development, curriculum guidelines, and teacher registration.', 
                color: 'text-emerald-600' 
              },
              { 
                icon: School, 
                title: 'Admin Dashboard', 
                desc: 'Statistical monitoring, infrastructure requests, and administrative tools.', 
                color: 'text-amber-600' 
              },
            ].map((block, i) => (
              <div 
                key={i} 
                className={`p-12 ${i !== 2 ? 'border-b md:border-b-0 md:border-r' : ''} border-slate-100 hover:bg-slate-50 transition-all group`}
              >
                <block.icon size={40} strokeWidth={1} className={`${block.color} mb-8 opacity-60 group-hover:opacity-100 transition-opacity`} />
                <h3 className="text-2xl font-black text-brand-navy mb-4 font-display">{block.title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed mb-8">{block.desc}</p>
                <button className="flex items-center gap-2 text-brand-navy font-black text-[10px] uppercase tracking-widest hover:gap-4 transition-all">
                  Access Portal <ArrowRight size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Stats Section - Structured Lines */}
      <section className="py-24 bg-slate-50 border-y border-slate-100">
        <div className="container-custom">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { val: '45k+', label: 'Active Students' },
              { val: '1,200', label: 'Certified Teachers' },
              { val: '96%', label: 'Literacy Rate' },
              { val: '18', label: 'Digital Labs' },
            ].map((stat, i) => (
              <div key={i} className="text-center md:text-left">
                <p className="text-4xl font-black text-brand-navy mb-2 font-display">{stat.val}</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Resources Section - Clean & Professional */}
      <section className="py-32 bg-white">
        <div className="container-custom">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-24 items-start">
            <div className="lg:col-span-1">
              <div className="w-12 h-1 bg-brand-navy mb-8"></div>
              <h2 className="text-4xl font-black text-brand-navy mb-6 font-display leading-tight uppercase">Official <br />Resources</h2>
              <p className="text-slate-500 text-lg leading-relaxed mb-10">
                Access official curriculum frameworks, term calendars, and institutional guidelines.
              </p>
              <button className="bg-brand-navy text-white px-8 py-4 font-black font-display uppercase tracking-widest text-[11px] hover:bg-brand-navy-light transition-all">
                Browse Archives
              </button>
            </div>
            
            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { title: 'Academic Calendar 2026', type: 'PDF • 2.4 MB', icon: Calendar },
                { title: 'Enrollment Guide', type: 'PDF • 5.1 MB', icon: Users },
                { title: 'Digital Literacy Policy', type: 'DOCX • 1.2 MB', icon: ShieldCheck },
                { title: 'Education Report 2025', type: 'PDF • 12 MB', icon: Download },
              ].map((doc, i) => (
                <div key={i} className="flex items-center justify-between p-8 bg-slate-50 border border-transparent hover:border-slate-200 hover:bg-white transition-all cursor-pointer group">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-lg bg-white border border-slate-100 text-brand-navy flex items-center justify-center group-hover:bg-brand-navy group-hover:text-white transition-all">
                      <doc.icon size={20} strokeWidth={1.5} />
                    </div>
                    <div>
                      <p className="font-bold text-brand-navy text-sm font-display">{doc.title}</p>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">{doc.type}</p>
                    </div>
                  </div>
                  <Download size={18} className="text-slate-200 group-hover:text-brand-navy transition-colors" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Footer CTA */}
      <section className="py-32 bg-brand-navy">
        <div className="container-custom text-center">
          <h2 className="text-6xl font-black text-white mb-12 font-display leading-[0.8] tracking-tighter uppercase">Empowering <br /><span className="opacity-20 text-white">The Future.</span></h2>
          <div className="flex flex-wrap justify-center gap-4">
            <button className="bg-white text-brand-navy px-10 py-5 font-black font-display uppercase tracking-widest text-[11px] hover:bg-slate-100 transition-all">
              Join Our Faculty
            </button>
            <button className="border border-white/20 text-white px-10 py-5 font-black font-display uppercase tracking-widest text-[11px] hover:bg-white/10 transition-all">
              School Directory
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default EducationPage;

