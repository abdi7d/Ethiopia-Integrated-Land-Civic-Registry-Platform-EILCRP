import React from 'react';
import { motion } from 'framer-motion';
import { 
  Wallet, 
  BarChart3, 
  PieChart, 
  TrendingUp, 
  CheckCircle2, 
  FileText,
  CreditCard,
  Building,
  Info,
  Calendar,
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import { Link } from 'react-router-dom';

const RevenuePage = () => {
  return (
    <div className="min-h-screen bg-white overflow-hidden font-sans">
      {/* 1. Premium Revenue Hero */}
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
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 border border-emerald-100 mb-8">
                <div className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-700">Official Economic Sector</span>
              </div>
              <h1 className="text-7xl md:text-8xl font-black text-[#0d1f3c] mb-8 font-display tracking-tight leading-[0.9]">
                Financing <br />
                <span className="text-emerald-600 opacity-20">Growth</span>
              </h1>
              <div className="w-20 h-1 bg-emerald-600 mb-8"></div>
              <p className="text-slate-500 text-lg font-medium leading-relaxed mb-10">
                Ensuring a sustainable future for Galan Subcity through transparent revenue collection, tax compliance, and fiscal accountability.
              </p>
              <div className="flex flex-wrap gap-4">
                <button className="bg-[#0d1f3c] text-white px-8 py-4 font-black font-display uppercase tracking-widest text-[11px] hover:bg-emerald-700 transition-all flex items-center gap-2">
                  <FileText size={16} />
                  E-Tax Filing
                </button>
                <button className="border border-slate-200 text-[#0d1f3c] px-8 py-4 font-black font-display uppercase tracking-widest text-[11px] hover:bg-slate-50 transition-all flex items-center gap-2">
                  <PieChart size={16} />
                  Annual Reports
                </button>
              </div>
            </motion.div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="relative p-10 bg-slate-50 border border-slate-200 shadow-2xl"
            >
               <div className="flex justify-between items-start mb-12">
                  <div>
                     <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">Total Revenue Collected (2026)</p>
                     <p className="text-5xl font-black text-[#0d1f3c] font-display">1.2B <span className="text-lg text-slate-400 font-medium">ETB</span></p>
                  </div>
                  <div className="w-12 h-12 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-emerald-600 shadow-sm">
                     <BarChart3 size={24} />
                  </div>
               </div>
               
               <div className="space-y-6">
                  {[
                    { label: 'Business Tax', val: '450M', p: 70 },
                    { label: 'Customs & Duties', val: '320M', p: 55 },
                    { label: 'Service Fees', val: '180M', p: 30 },
                  ].map((item, i) => (
                    <div key={i}>
                       <div className="flex justify-between text-[10px] font-black uppercase tracking-wider mb-2 text-slate-500">
                          <span>{item.label}</span>
                          <span className="text-[#0d1f3c]">{item.val}</span>
                       </div>
                       <div className="h-1.5 bg-white border border-slate-100 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${item.p}%` }}
                            transition={{ duration: 1.5, delay: 0.5 }}
                            className="h-full bg-emerald-600"
                          />
                       </div>
                    </div>
                  ))}
               </div>

               <div className="mt-12 pt-10 border-t border-slate-200 flex gap-4">
                  <div className="flex-1 p-4 bg-white border border-slate-100">
                     <p className="text-[10px] font-black text-slate-400 uppercase mb-2">Next Filing</p>
                     <p className="font-bold text-[#0d1f3c] text-sm font-display">May 15, 2026</p>
                  </div>
                  <div className="flex-1 p-4 bg-emerald-50 border border-emerald-100">
                     <p className="text-[10px] font-black text-emerald-700 uppercase mb-2">Audit Status</p>
                     <p className="font-bold text-emerald-800 text-sm font-display">Verified 2026</p>
                  </div>
               </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Services Grid - Clean & Minimalist */}
      <section className="py-32 bg-white">
        <div className="container-custom">
          <div className="flex flex-col lg:flex-row justify-between items-start mb-24 gap-12">
            <div className="max-w-2xl">
              <h2 className="text-5xl font-black text-[#0d1f3c] mb-6 font-display tracking-tight leading-none">Fiscal <br />Services</h2>
              <p className="text-slate-500 text-lg leading-relaxed">
                Streamlined digital processes for compliance, registration, and reporting.
              </p>
            </div>
            <div className="p-6 bg-amber-50 border border-amber-100 flex items-center gap-4 max-w-md">
              <Info size={24} className="text-amber-600 shrink-0" />
              <p className="text-xs font-bold text-amber-900 leading-relaxed">Important: New fiscal regulations regarding digital commerce are in effect as of June 1st.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-0 border border-slate-100">
            {[
              { title: 'TIN Registration', icon: CheckCircle2, desc: 'Official application for Taxpayer Identification Number.' },
              { title: 'Payment Portal', icon: CreditCard, desc: 'Securely pay taxes and fees online through e-Birr.' },
              { title: 'Business Licensing', icon: Building, desc: 'Revenue verification and trade license renewals.' },
              { title: 'Tax Calculator', icon: Wallet, desc: 'Estimate annual income tax based on current laws.' },
              { title: 'Compliance Audit', icon: ShieldCheck, desc: 'Request formal financial audits or compliance certificates.' },
              { title: 'Fiscal Calendar', icon: Calendar, desc: 'Important dates for filing, payments, and exemptions.' },
            ].map((item, i) => (
              <div 
                key={i} 
                className={`p-12 border-slate-100 hover:bg-slate-50 transition-all group cursor-pointer border-b 
                ${(i + 1) % 3 !== 0 ? 'lg:border-r' : ''} 
                ${i < 3 ? 'md:border-b' : ''}`}
              >
                <item.icon size={32} strokeWidth={1} className="text-emerald-600 mb-8 opacity-60 group-hover:opacity-100 transition-opacity" />
                <h4 className="text-xl font-bold text-[#0d1f3c] mb-4 font-display">{item.title}</h4>
                <p className="text-slate-500 text-xs leading-relaxed mb-8">{item.desc}</p>
                <div className="text-emerald-600 font-black text-[10px] uppercase tracking-widest flex items-center gap-2 group-hover:gap-4 transition-all">
                  Launch Service <ArrowRight size={14} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Trust & Transparency - Structured Lines */}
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
              <h2 className="text-5xl font-black mb-8 font-display leading-[0.9]">Transparent <br /><span className="text-emerald-500">Governance</span></h2>
              <p className="text-slate-400 text-lg mb-12 max-w-xl leading-relaxed">
                Every Birr collected is reinvested into the subcity’s infrastructure, education, and health. We maintain a live audit trail for all public funds.
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
                <div>
                  <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-2">Digital Audit</p>
                  <p className="text-4xl font-black text-emerald-500 font-display tracking-tight">100%</p>
                </div>
                <div>
                  <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-2">Policy Rating</p>
                  <p className="text-4xl font-black text-white font-display tracking-tight">AAA</p>
                </div>
                <div>
                  <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-2">Open Data</p>
                  <p className="text-4xl font-black text-white font-display tracking-tight">Live</p>
                </div>
              </div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="relative aspect-video bg-white/5 border border-white/10 p-2 overflow-hidden"
            >
               <div className="w-full h-full bg-slate-800 flex flex-col items-center justify-center relative overflow-hidden group">
                  <div className="absolute inset-0 opacity-10 grayscale">
                    <img src="https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&q=80&w=1000" alt="Finance" className="w-full h-full object-cover" />
                  </div>
                  <ShieldCheck size={64} className="text-emerald-500/50 mb-8 group-hover:scale-110 transition-transform duration-700" />
                  <p className="text-white font-black tracking-widest uppercase text-xs mb-4">Certified Fiscal Reporting</p>
                  <p className="text-slate-500 text-[10px] text-center max-w-[200px]">Audited by the Subcity Financial Oversight Committee.</p>
               </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 4. Footer CTA */}
      <section className="py-32 bg-white">
        <div className="container-custom text-center">
          <h2 className="text-6xl font-black text-[#0d1f3c] mb-12 font-display leading-[0.8] tracking-tighter">Secure Your <br /><span className="opacity-20">Financial Future.</span></h2>
          <div className="flex flex-wrap justify-center gap-4">
            <button className="bg-[#0d1f3c] text-white px-10 py-5 font-black font-display uppercase tracking-widest text-[11px] hover:bg-emerald-600 transition-all">
              Launch E-Tax Filing
            </button>
            <button className="border border-slate-200 text-[#0d1f3c] px-10 py-5 font-black font-display uppercase tracking-widest text-[11px] hover:bg-slate-50 transition-all">
              Contact Revenue Office
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default RevenuePage;

