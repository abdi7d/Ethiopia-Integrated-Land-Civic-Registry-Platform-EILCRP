import React from 'react';
import { motion } from 'framer-motion';
import { 
  Heart, 
  PlusCircle, 
  PhoneCall, 
  MapPin, 
  Activity, 
  Clock,
  ShieldPlus,
  Stethoscope,
  Hospital,
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import { Link } from 'react-router-dom';

const HealthPage = () => {
  return (
    <div className="min-h-screen bg-white overflow-hidden font-sans">
      {/* 1. Premium Hero for Health */}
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
                <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-700">Official Health Sector</span>
              </div>
              <h1 className="text-7xl md:text-8xl font-black text-brand-navy mb-8 font-display tracking-tight leading-[0.9] uppercase">
                Health <br />
                <span className="text-emerald-600 opacity-20">& Safety</span>
              </h1>
              <div className="w-20 h-1 bg-emerald-600 mb-8"></div>
              <p className="text-slate-500 text-lg font-medium leading-relaxed mb-10">
                Galan Subcity's commitment to universal healthcare. We prioritize preventative care, rapid emergency response, and modern medical infrastructure.
              </p>
              <div className="flex flex-wrap gap-4">
                <button className="bg-brand-navy text-white px-8 py-4 font-black font-display uppercase tracking-widest text-[11px] hover:bg-emerald-700 transition-all flex items-center gap-2">
                  <PlusCircle size={16} />
                  Find a Clinic
                </button>
                <button className="border border-slate-200 text-brand-navy px-8 py-4 font-black font-display uppercase tracking-widest text-[11px] hover:bg-slate-50 transition-all">
                  Medical Records
                </button>
              </div>
            </motion.div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="relative"
            >
              <div className="absolute -top-4 -left-4 w-24 h-24 border-t-2 border-l-2 border-emerald-600/20"></div>
              <div className="absolute -bottom-4 -right-4 w-24 h-24 border-b-2 border-r-2 border-emerald-600/20"></div>
              <div className="relative aspect-video overflow-hidden border border-slate-200 p-2 bg-white shadow-2xl">
                <img 
                  src="https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&q=80&w=2000" 
                  alt="Healthcare" 
                  className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-1000"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Live Hospital Status - Clean Boxes */}
      <section className="relative -mt-16 z-20 pb-24">
        <div className="container-custom">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { name: 'Galan General Hospital', status: 'Optimal', waiting: '15 min', color: 'bg-emerald-500' },
              { name: 'Woreda 3 Health Center', status: 'Busy', waiting: '45 min', color: 'bg-amber-500' },
              { name: 'Subcity Childrens Clinic', status: 'Optimal', waiting: '10 min', color: 'bg-emerald-500' },
            ].map((h, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                viewport={{ once: true }}
                className="bg-white p-8 border border-slate-100 flex flex-col group hover:border-emerald-600 transition-all shadow-sm"
              >
                <div className="flex justify-between items-start mb-6">
                  <div className={`w-3 h-3 rounded-full ${h.color} animate-pulse`}></div>
                  <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">Live Capacity</p>
                </div>
                <h4 className="text-xl font-black text-brand-navy mb-2 font-display">{h.name}</h4>
                <div className="flex items-center gap-2 text-slate-400 text-sm mb-6">
                  <Clock size={14} />
                  <span className="font-medium">Est. Wait: <span className="text-brand-navy font-bold">{h.waiting}</span></span>
                </div>
                <div className="mt-auto pt-6 border-t border-slate-50 flex justify-between items-center">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{h.status}</span>
                  <Link to="#" className="text-emerald-600 font-bold text-xs flex items-center gap-1 group-hover:gap-2 transition-all">
                    Directions <ArrowRight size={12} />
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Emergency Section - High Impact & Structured */}
      <section className="py-32 bg-brand-navy text-white relative overflow-hidden">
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
              <div className="w-16 h-16 rounded-2xl bg-rose-600/20 border border-rose-500/30 flex items-center justify-center text-rose-500 mb-8">
                <PhoneCall size={32} />
              </div>
              <h2 className="text-5xl font-black mb-8 font-display leading-[0.9]">Emergency <br /><span className="text-rose-500">Rapid Response</span></h2>
              <p className="text-slate-400 text-lg mb-12 max-w-xl leading-relaxed">
                Our 24/7 rapid response team is always on standby. We utilize digital tracking to ensure the nearest unit reaches you in record time.
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-12">
                <div>
                  <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-2">Ambulance Hotline</p>
                  <p className="text-5xl font-black text-rose-500 font-display tracking-tight">8080</p>
                </div>
                <div>
                  <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-2">General Dispatch</p>
                  <p className="text-5xl font-black text-white font-display tracking-tight">911</p>
                </div>
              </div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="relative aspect-square bg-white/5 border border-white/10 p-2 overflow-hidden"
            >
               <div className="w-full h-full bg-slate-800 flex items-center justify-center relative">
                  <div className="absolute inset-0 opacity-10 grayscale">
                    <img src="https://images.unsplash.com/photo-1582719471384-894fbb16e074?auto=format&fit=crop&q=80&w=1000" alt="Map" className="w-full h-full object-cover" />
                  </div>
                  <div className="relative z-10 flex flex-col items-center">
                    <MapPin size={48} className="text-rose-500 animate-bounce mb-6" />
                    <p className="text-white font-black tracking-widest uppercase text-xs">Live Unit Tracking</p>
                  </div>
                  <div className="absolute bottom-6 left-6 right-6 p-6 bg-brand-navy/90 backdrop-blur-xl border border-white/10">
                    <p className="text-xs font-bold text-white mb-1">Active Response Units: 24</p>
                    <p className="text-[10px] text-slate-400">Average response time: 7.4 minutes</p>
                  </div>
               </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 4. Services Grid - Clean & Minimalist */}
      <section className="py-32 bg-white">
        <div className="container-custom">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-24 items-start mb-24">
            <div className="space-y-8">
              <h2 className="text-5xl font-black text-brand-navy leading-tight font-display tracking-tight uppercase">Comprehensive <br />Medical Services</h2>
              <p className="text-lg text-slate-500 leading-relaxed max-w-xl">
                The Health Office provides a wide range of medical services tailored to the needs of our diverse population.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4">
              <div className="flex items-center gap-4 p-6 border border-slate-50 hover:border-slate-200 transition-all">
                <ShieldCheck size={20} className="text-emerald-600" />
                <span className="font-bold text-brand-navy text-sm font-display uppercase tracking-wider">Accredited Health Centers</span>
              </div>
              <div className="flex items-center gap-4 p-6 border border-slate-50 hover:border-slate-200 transition-all">
                <ShieldPlus size={20} className="text-emerald-600" />
                <span className="font-bold text-brand-navy text-sm font-display uppercase tracking-wider">Universal Vaccine Coverage</span>
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon: Hospital, title: 'Primary Care', desc: 'Routine checkups and preventative health screenings.' },
              { icon: ShieldPlus, title: 'Vaccinations', desc: 'Universal immunization programs for children and adults.' },
              { icon: Stethoscope, title: 'Specialist Referral', desc: 'Direct access to city-wide specialized medical experts.' },
              { icon: Activity, title: 'Mental Health', desc: 'Confidential counseling and psychological support services.' },
            ].map((s, i) => (
              <div key={i} className="bg-slate-50 p-10 border border-transparent hover:border-slate-200 hover:bg-white transition-all">
                <s.icon size={32} strokeWidth={1.5} className="text-emerald-600 mb-8" />
                <h3 className="text-lg font-bold text-brand-navy mb-4 font-display">{s.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Footer CTA - Matching About Page */}
      <section className="py-32 bg-brand-navy">
        <div className="container-custom text-center">
          <h2 className="text-6xl font-black text-white mb-12 font-display leading-[0.8] tracking-tighter uppercase">Your Health, <br /><span className="opacity-20 text-white">Our Priority.</span></h2>
          <div className="flex flex-wrap justify-center gap-4">
            <button className="bg-white text-brand-navy px-8 py-4 font-black font-display uppercase tracking-widest text-[11px] hover:bg-emerald-500 hover:text-white transition-all">
              Consult a Specialist
            </button>
            <button className="border border-white/20 text-white px-8 py-4 font-black font-display uppercase tracking-widest text-[11px] hover:bg-white/10 transition-all">
              View All Facilities
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HealthPage;

