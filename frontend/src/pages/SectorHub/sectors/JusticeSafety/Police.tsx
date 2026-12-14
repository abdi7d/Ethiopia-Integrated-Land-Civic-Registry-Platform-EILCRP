import React from 'react';
import { motion } from 'framer-motion';
import { 
  ShieldCheck, 
  MapPin, 
  PhoneCall, 
  AlertTriangle, 
  Siren,
  Search,
  Users,
  FileText,
  Lock,
  ArrowRight,
  ShieldAlert
} from 'lucide-react';
import { Link } from 'react-router-dom';

const PolicePage = () => {
  return (
    <div className="min-h-screen bg-white overflow-hidden font-sans">
      {/* 1. Premium Police Hero */}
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
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-100 mb-8">
                <div className="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-blue-700">Official Justice & Safety Sector</span>
              </div>
              <h1 className="text-7xl md:text-8xl font-black text-[#0d1f3c] mb-8 font-display tracking-tight leading-[0.9]">
                Protect <br />
                <span className="text-blue-600 opacity-20">& Serve</span>
              </h1>
              <div className="w-20 h-1 bg-blue-600 mb-8"></div>
              <p className="text-slate-500 text-lg font-medium leading-relaxed mb-10">
                Galan Subcity's commitment to public safety. We ensure a secure environment through professional policing and high-tech emergency response.
              </p>
              <div className="flex flex-wrap gap-4">
                <button className="bg-[#0d1f3c] text-white px-8 py-4 font-black font-display uppercase tracking-widest text-[11px] hover:bg-blue-700 transition-all flex items-center gap-2">
                  <AlertTriangle size={16} />
                  Report Incident
                </button>
                <button className="border border-slate-200 text-[#0d1f3c] px-8 py-4 font-black font-display uppercase tracking-widest text-[11px] hover:bg-slate-50 transition-all flex items-center gap-2">
                  <MapPin size={16} />
                  Safety Map
                </button>
              </div>
            </motion.div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="relative"
            >
              <div className="absolute -top-4 -left-4 w-24 h-24 border-t-2 border-l-2 border-blue-600/20"></div>
              <div className="absolute -bottom-4 -right-4 w-24 h-24 border-b-2 border-r-2 border-blue-600/20"></div>
              <div className="relative aspect-video overflow-hidden border border-slate-200 p-2 bg-white shadow-2xl">
                <img 
                  src="https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&q=80&w=2000" 
                  alt="Police" 
                  className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-1000"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Dispatch Status - Clean Floating Strip */}
      <section className="relative -mt-12 z-20 pb-24">
        <div className="container-custom">
          <div className="bg-[#0d1f3c] p-6 text-white flex flex-wrap justify-between items-center border border-white/10 shadow-xl">
            <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-widest">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
              <span>Active Dispatch: Online</span>
            </div>
            <div className="flex items-center gap-8 text-[10px] font-black uppercase tracking-widest text-slate-400">
               <span>Officers on Duty: 124</span>
               <div className="w-1 h-1 rounded-full bg-white/20 hidden md:block"></div>
               <span className="hidden md:inline">Patrol Units: 12</span>
               <div className="w-1 h-1 rounded-full bg-white/20 hidden lg:block"></div>
               <span className="hidden lg:inline">Response Time: 4.5m</span>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Quick Access - Clean & Structured */}
      <section className="py-24 bg-white">
        <div className="container-custom">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-0 border border-slate-100">
            {[
              { title: 'Identity Verification', icon: ShieldCheck, desc: 'Official background checks and ID verification services.' },
              { title: 'Station Finder', icon: Search, desc: 'Locate the nearest police outpost or woreda station.' },
              { title: 'Lost & Found', icon: Users, desc: 'Digital registry for lost property and found items.' },
              { title: 'Clearance Letters', icon: FileText, desc: 'Apply for police clearance for employment or travel.' },
            ].map((item, i) => (
              <div 
                key={i} 
                className={`p-12 ${i !== 3 ? 'border-b md:border-b-0 md:border-r' : ''} border-slate-100 hover:bg-slate-50 transition-all group cursor-pointer`}
              >
                <item.icon size={32} strokeWidth={1} className="text-blue-600 mb-8 opacity-60 group-hover:opacity-100 transition-opacity" />
                <h4 className="text-xl font-bold text-[#0d1f3c] mb-4 font-display">{item.title}</h4>
                <p className="text-slate-500 text-xs leading-relaxed mb-8">{item.desc}</p>
                <div className="text-blue-600 font-black text-[10px] uppercase tracking-widest flex items-center gap-2 group-hover:gap-4 transition-all">
                  Proceed <ArrowRight size={14} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. SOS Emergency Section */}
      <section className="py-32 bg-[#0d1f3c] text-white relative overflow-hidden">
        <div className="absolute inset-0 z-0 opacity-5" 
             style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '60px 60px' }}>
        </div>
        
        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-24 items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <div className="w-16 h-16 rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-500 mb-8">
                <Siren size={32} className="animate-pulse" />
              </div>
              <h2 className="text-5xl font-black mb-8 font-display leading-[0.9]">Emergency <br /><span className="text-blue-600">SOS Hub</span></h2>
              <p className="text-slate-400 text-lg mb-12 max-w-xl leading-relaxed">
                Connect directly to our command center. Our dispatch system ensures priority handling for critical safety incidents.
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-12">
                <div>
                  <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-2">Police Dispatch</p>
                  <p className="text-5xl font-black text-blue-600 font-display tracking-tight">911</p>
                </div>
                <div>
                  <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-2">Emergency Medical</p>
                  <p className="text-5xl font-black text-white font-display tracking-tight">8080</p>
                </div>
              </div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="relative aspect-square bg-white/5 border border-white/10 p-2"
            >
               <div className="w-full h-full bg-slate-800 flex flex-col items-center justify-center relative overflow-hidden group">
                  <div className="absolute inset-0 opacity-10 grayscale">
                    <img src="https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&q=80&w=1000" alt="Pattern" className="w-full h-full object-cover" />
                  </div>
                  <Lock size={64} className="text-blue-500/50 mb-8 group-hover:scale-110 transition-transform duration-700" />
                  <p className="text-white font-black tracking-widest uppercase text-xs mb-4">Encrypted Incident Portal</p>
                  <p className="text-slate-500 text-[10px] text-center max-w-[200px]">All digital reports are secure and anonymized for public protection.</p>
               </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 5. Security Stats - Minimalist */}
      <section className="py-32 bg-white">
        <div className="container-custom">
          <div className="flex flex-col lg:flex-row gap-24 items-start mb-24">
            <div className="space-y-8">
              <h2 className="text-5xl font-black text-[#0d1f3c] leading-tight font-display tracking-tight">Security <br />Performance</h2>
              <p className="text-lg text-slate-500 leading-relaxed max-w-xl">
                Galan Subcity utilizes data-driven policing to maintain one of the highest safety ratings in the region.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 flex-grow">
              {[
                { label: 'Crime Reduction', val: '15%', desc: 'Reduction in reported incidents since 2025.' },
                { label: 'Community Trust', val: '92%', desc: 'Public satisfaction rating of community units.' },
              ].map((stat, i) => (
                <div key={i} className="flex items-center justify-between p-8 border border-slate-50 hover:border-slate-200 transition-all">
                  <div>
                    <p className="text-sm font-black text-[#0d1f3c] uppercase tracking-wider mb-1">{stat.label}</p>
                    <p className="text-xs text-slate-400">{stat.desc}</p>
                  </div>
                  <span className="text-4xl font-black text-blue-600 font-display">{stat.val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Footer CTA */}
      <section className="py-32 bg-[#0d1f3c]">
        <div className="container-custom text-center">
          <h2 className="text-6xl font-black text-white mb-12 font-display leading-[0.8] tracking-tighter">Securing <br /><span className="opacity-20 text-white">The City.</span></h2>
          <div className="flex flex-wrap justify-center gap-4">
            <button className="bg-white text-[#0d1f3c] px-10 py-5 font-black font-display uppercase tracking-widest text-[11px] hover:bg-blue-600 hover:text-white transition-all">
              Join The Force
            </button>
            <button className="border border-white/20 text-white px-10 py-5 font-black font-display uppercase tracking-widest text-[11px] hover:bg-white/10 transition-all">
              Station Directory
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default PolicePage;

