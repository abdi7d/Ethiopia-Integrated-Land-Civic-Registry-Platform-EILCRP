import React from 'react';
import { motion } from 'framer-motion';
import { 
  Scale, 
  Gavel, 
  FileText, 
  ShieldCheck, 
  Search, 
  Calendar,
  ExternalLink,
  MessageSquare,
  Lock,
  ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';

const CourtPage = () => {
  return (
    <div className="min-h-screen bg-white overflow-hidden font-sans text-[#003049]">
      {/* 1. Premium Judicial Hero */}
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
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-50 border border-amber-100 mb-8">
                <div className="w-2 h-2 rounded-full bg-amber-600 animate-pulse"></div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-700">Official Judicial Sector</span>
              </div>
              <h1 className="text-7xl md:text-8xl font-black text-[#0d1f3c] mb-8 font-display tracking-tight leading-[0.9]">
                Justice for <br />
                <span className="text-amber-600 opacity-20">Everyone</span>
              </h1>
              <div className="w-20 h-1 bg-amber-600 mb-8"></div>
              <p className="text-slate-500 text-lg font-medium leading-relaxed mb-10">
                Upholding the rule of law through transparent proceedings, impartial arbitration, and efficient digital case management.
              </p>
              <div className="flex flex-wrap gap-4">
                <button className="bg-[#0d1f3c] text-white px-8 py-4 font-black font-display uppercase tracking-widest text-[11px] hover:bg-amber-600 transition-all flex items-center gap-2">
                  <Search size={16} />
                  Find a Case
                </button>
                <button className="border border-slate-200 text-[#0d1f3c] px-8 py-4 font-black font-display uppercase tracking-widest text-[11px] hover:bg-slate-50 transition-all flex items-center gap-2">
                  Online Filings
                </button>
              </div>
            </motion.div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="relative"
            >
              <div className="absolute -top-4 -left-4 w-24 h-24 border-t-2 border-l-2 border-amber-600/20"></div>
              <div className="absolute -bottom-4 -right-4 w-24 h-24 border-b-2 border-r-2 border-amber-600/20"></div>
              <div className="relative aspect-video overflow-hidden border border-slate-200 p-2 bg-white shadow-2xl">
                <img 
                  src="https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&q=80&w=2000" 
                  alt="Judicial Authority" 
                  className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-1000"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Case Tracker - Document Style */}
      <section className="py-20 bg-slate-50 border-b border-slate-100">
        <div className="container-custom">
          <div className="max-w-4xl mx-auto bg-white border border-slate-200 p-8 shadow-xl relative overflow-hidden">
             <div className="absolute top-0 right-0 p-4 opacity-5">
                <Scale size={120} />
             </div>
             <div className="flex flex-col md:flex-row items-center gap-8 relative z-10">
                <div className="flex items-center gap-4 text-[#0d1f3c]">
                   <Gavel size={32} className="text-amber-600" />
                   <div>
                      <span className="block text-[10px] font-black uppercase tracking-widest text-slate-400">Judicial Portal</span>
                      <span className="font-bold font-display uppercase text-sm">Case Tracker</span>
                   </div>
                </div>
                <div className="flex-grow w-full">
                   <input 
                     type="text" 
                     placeholder="Enter Case Number (e.g., GSC-2026-001)..."
                     className="w-full px-6 py-4 bg-slate-50 border border-slate-200 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-amber-500 transition-all"
                   />
                </div>
                <button className="bg-[#0d1f3c] text-white px-8 py-4 font-black font-display uppercase tracking-widest text-[11px] hover:bg-amber-600 transition-all">
                   Check Status
                </button>
             </div>
          </div>
        </div>
      </section>

      {/* 3. Judicial Pillars - Structured Grid */}
      <section className="py-32 bg-white">
        <div className="container-custom">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-0 border border-slate-100">
            {[
              { title: 'Criminal Court', icon: ShieldCheck, desc: 'Adjudicating criminal offenses with a focus on public safety.' },
              { title: 'Civil & Family', icon: FileText, desc: 'Resolving disputes related to property, contracts, and family law.' },
              { title: 'Small Claims', icon: MessageSquare, desc: 'Efficient resolution of minor disputes and community mediation.' },
            ].map((pillar, i) => (
              <div 
                key={i} 
                className={`p-12 ${i !== 2 ? 'border-b md:border-b-0 md:border-r' : ''} border-slate-100 hover:bg-slate-50 transition-all group cursor-pointer`}
              >
                <pillar.icon size={32} strokeWidth={1} className="text-amber-600 mb-8 opacity-60 group-hover:opacity-100 transition-opacity" />
                <h4 className="text-xl font-bold text-[#0d1f3c] mb-4 font-display">{pillar.title}</h4>
                <p className="text-slate-500 text-xs leading-relaxed mb-8">{pillar.desc}</p>
                <div className="text-amber-600 font-black text-[10px] uppercase tracking-widest flex items-center gap-2 group-hover:gap-4 transition-all">
                  Details <ArrowRight size={14} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Notice Strip - High Visibility */}
      <section className="py-12 bg-amber-500 relative overflow-hidden">
        <div className="container-custom relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
           <div className="flex items-center gap-6">
              <Calendar className="text-[#003049] opacity-40" size={40} />
              <div>
                 <span className="block text-[10px] font-black uppercase tracking-widest text-[#003049]/40 mb-1">Judicial Notice</span>
                 <p className="text-[#0d1f3c] font-bold text-lg font-display">Annual Recess: July 1st - 15th, 2026</p>
              </div>
           </div>
           <button className="bg-slate-900 text-white px-8 py-4 font-black font-display uppercase tracking-widest text-[11px] hover:bg-slate-800 transition-all">
              View Recess Schedule
           </button>
        </div>
        <div className="absolute inset-0 opacity-10 bg-white grayscale pointer-events-none" style={{ backgroundImage: 'linear-gradient(90deg, #000 1px, transparent 1px)', backgroundSize: '60px 60px' }}></div>
      </section>

      {/* 5. e-Court Transparency - Structured Grid */}
      <section className="py-32 bg-white">
        <div className="container-custom">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-24 items-start">
            <div className="space-y-10">
              <div className="w-12 h-1 bg-amber-600"></div>
              <h2 className="text-5xl font-black text-[#0d1f3c] leading-tight font-display tracking-tight">e-Court <br />Transparency Portal</h2>
              <p className="text-lg text-slate-500 leading-relaxed max-w-xl font-medium">
                 Full digital access to public records, hearing schedules, and judicial statistics.
              </p>
              <div className="space-y-6">
                 {[
                   'Live Hearing Calendars',
                   'Archive of Past Judgments',
                   'Mediation Request Portal',
                   'Online Payment of Fees'
                 ].map((item, i) => (
                   <div key={i} className="flex items-center gap-4 text-[#0d1f3c] font-bold text-sm">
                      <div className="w-6 h-6 border border-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                         <Lock size={14} />
                      </div>
                      {item}
                   </div>
                 ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-0 border border-slate-100 shadow-2xl">
               {[
                 { val: '3,200', label: 'Cases Resolved' },
                 { val: '24', label: 'Active Judges' },
                 { val: '100%', label: 'Digital Records' },
                 { val: '15m', label: 'Avg. Hearing' },
               ].map((stat, i) => (
                 <div key={i} className={`p-12 text-center border-slate-100 ${i % 2 === 0 ? 'border-r' : ''} ${i < 2 ? 'border-b' : ''} hover:bg-slate-50 transition-all`}>
                    <p className="text-4xl font-black text-[#0d1f3c] mb-2 font-display">{stat.val}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{stat.label}</p>
                 </div>
               ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Footer CTA */}
      <section className="py-32 bg-[#0d1f3c]">
        <div className="container-custom text-center">
          <h2 className="text-6xl font-black text-white mb-12 font-display leading-[0.8] tracking-tighter">Upholding The <br /><span className="opacity-20 text-white">Rule of Law.</span></h2>
          <div className="flex flex-wrap justify-center gap-4">
            <button className="bg-white text-[#0d1f3c] px-10 py-5 font-black font-display uppercase tracking-widest text-[11px] hover:bg-amber-600 hover:text-white transition-all">
              Contact Judicial Clerk
            </button>
            <button className="border border-white/20 text-white px-10 py-5 font-black font-display uppercase tracking-widest text-[11px] hover:bg-white/10 transition-all">
              Official Legal Directory
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default CourtPage;

