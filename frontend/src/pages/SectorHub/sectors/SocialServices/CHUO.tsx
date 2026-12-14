import React from 'react';
import { motion } from 'framer-motion';
import { 
  HeartPulse, 
  Users, 
  MapPin, 
  Calendar, 
  UserPlus, 
  CheckCircle,
  Stethoscope,
  Smile,
  HandHelping,
  ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';

const CHUOPage = () => {
  return (
    <div className="min-h-screen bg-white overflow-hidden font-sans">
      {/* 1. Premium CHUO Hero */}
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
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-50 border border-indigo-100 mb-8">
                <div className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse"></div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700">Official Community Health Outreach</span>
              </div>
              <h1 className="text-7xl md:text-8xl font-black text-[#0d1f3c] mb-8 font-display tracking-tight leading-[0.9]">
                Health At <br />
                <span className="text-indigo-600 opacity-20">Doorstep</span>
              </h1>
              <div className="w-20 h-1 bg-indigo-600 mb-8"></div>
              <p className="text-slate-500 text-lg font-medium leading-relaxed mb-10">
                Bringing essential healthcare directly to our neighborhoods through home visits, community screenings, and volunteer-led initiatives.
              </p>
              <div className="flex flex-wrap gap-4">
                <button className="bg-[#0d1f3c] text-white px-8 py-4 font-black font-display uppercase tracking-widest text-[11px] hover:bg-indigo-700 transition-all flex items-center gap-2">
                  <UserPlus size={16} />
                  Become a Volunteer
                </button>
                <button className="border border-slate-200 text-[#0d1f3c] px-8 py-4 font-black font-display uppercase tracking-widest text-[11px] hover:bg-slate-50 transition-all flex items-center gap-2">
                  <Calendar size={16} />
                  View Events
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
                  src="https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?auto=format&fit=crop&q=80&w=1200" 
                  alt="Community Outreach" 
                  className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-1000"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Impact Stats - Minimalist Lines */}
      <section className="py-24 bg-slate-50 border-y border-slate-100">
        <div className="container-custom">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { val: '1,500+', label: 'Active Volunteers' },
              { val: '120k+', label: 'Home Visits' },
              { val: '40%', label: 'Awareness Increase' },
              { val: '10', label: 'Woreda Centers' },
            ].map((stat, i) => (
              <div key={i} className="text-center md:text-left">
                <p className="text-4xl font-black text-[#0d1f3c] mb-2 font-display">{stat.val}</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Community Programs - Structured Grid */}
      <section className="py-32 bg-white">
        <div className="container-custom">
          <div className="flex flex-col lg:flex-row justify-between items-start mb-24 gap-12">
            <div className="max-w-2xl">
              <h2 className="text-5xl font-black text-[#0d1f3c] mb-6 font-display tracking-tight leading-none">Community <br />Impact</h2>
              <p className="text-slate-500 text-lg leading-relaxed">
                Proactive health measures designed to build a stronger and more resilient Galan.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 border border-slate-100">
            {[
              { 
                title: 'Home Care for Seniors', 
                desc: 'Weekly visits to elderly residents for basic health checks and companionship.',
                color: 'border-rose-500'
              },
              { 
                title: 'Mother & Child Nutrition', 
                desc: 'Nutritional education and support for mothers and infants in underserved areas.',
                color: 'border-emerald-500'
              },
              { 
                title: 'Urban Sanitation Drives', 
                desc: 'Community-led initiatives to improve local sanitation and prevent diseases.',
                color: 'border-amber-500'
              },
              { 
                title: 'Mental Health Workshops', 
                desc: 'Safe spaces for community members to discuss and receive mental health support.',
                color: 'border-indigo-500'
              },
            ].map((prog, i) => (
              <div 
                key={i} 
                className={`p-12 border-slate-100 hover:bg-slate-50 transition-all group cursor-pointer border-b 
                ${i % 2 === 0 ? 'lg:border-r' : ''}`}
              >
                <div className={`w-8 h-1 mb-8 ${prog.color.replace('border-', 'bg-')}`}></div>
                <h4 className="text-2xl font-bold text-[#0d1f3c] mb-4 font-display">{prog.title}</h4>
                <p className="text-slate-500 text-sm leading-relaxed mb-10">{prog.desc}</p>
                <div className="text-[#0d1f3c] font-black text-[10px] uppercase tracking-widest flex items-center gap-2 group-hover:gap-4 transition-all">
                  Program Details <ArrowRight size={14} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Footer CTA */}
      <section className="py-32 bg-[#0d1f3c]">
        <div className="container-custom text-center">
          <h2 className="text-6xl font-black text-white mb-12 font-display leading-[0.8] tracking-tighter">Healthy Community, <br /><span className="opacity-20 text-white">Stronger City.</span></h2>
          <div className="flex flex-wrap justify-center gap-4">
            <button className="bg-white text-[#0d1f3c] px-10 py-5 font-black font-display uppercase tracking-widest text-[11px] hover:bg-indigo-600 hover:text-white transition-all">
              Become a Volunteer
            </button>
            <button className="border border-white/20 text-white px-10 py-5 font-black font-display uppercase tracking-widest text-[11px] hover:bg-white/10 transition-all">
              Request a Health Visit
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default CHUOPage;

