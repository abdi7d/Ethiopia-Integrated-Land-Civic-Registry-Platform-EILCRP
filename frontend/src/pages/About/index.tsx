import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin, Users, Calendar, Globe, Building2, CloudRain,
  Target, Compass, Zap, Shield, Heart, Quote,
  Facebook, Twitter, Linkedin, Mail, Landmark,
  Briefcase, Activity, Award, ArrowRight, Flag, Eye,
  Menu, X, Gavel, FileText, Scale, History, HelpCircle,
  FileSearch, UserCheck, LayoutDashboard
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { COLORS, FONTS, NAVY, SHADOWS, SPACING } from '@/styles/theme';

const About = () => {
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);

  // Helper for scrolling to sections
  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
      setIsSidebarOpen(false);
    }
  };

  const historyData = [
    { era: '2007', title: 'Town Administration', desc: 'Gelan is formally established as a town administration to manage rapid industrialization.', icon: Landmark },
    { era: '2015', title: 'Industrial Master Plan', desc: 'Strategic plan launched to prioritize manufacturing and logistics hubs.', icon: Globe },
    { era: '2024', title: 'Digital Transformation', desc: 'Implementation of the fully integrated E-Government service platform.', icon: Award },
  ];

  return (
    <div className="bg-white overflow-hidden font-sans relative">
      {/* 1. Step 1: Elite Governmental Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden bg-brand-navy">
        {/* Animated Building Watermark - Centered & Big */}
        <div className="absolute inset-0 pointer-events-none select-none overflow-hidden flex items-center justify-center">
          {/* Symmetrical Radial Fade for center focus */}
          <div
            className="absolute inset-0 z-10"
            style={{
              background: `radial-gradient(circle at center, transparent 0%, ${NAVY} 75%)`,
            }}
          />

          {/* Entrance fade-in + slow scale */}
          <motion.div
            className="relative w-[120%] h-[120%] flex items-center justify-center"
            initial={{ opacity: 0, scale: 1.1 }}
            animate={{ opacity: 0.4, scale: 1 }}
            transition={{ duration: 2, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Continuous slow float */}
            <motion.img
              src="/building.png"
              alt=""
              className="w-full h-full object-contain"
              style={{
                filter: 'brightness(1.8) contrast(0.9) grayscale(20%)',
              }}
              animate={{ y: [0, -15, 0], rotate: [0, 0.5, 0] }}
              transition={{
                duration: 12,
                ease: 'easeInOut',
                repeat: Infinity,
                repeatType: 'loop',
              }}
            />
          </motion.div>

          {/* Bottom vignette to ground the content */}
          <div
            className="absolute bottom-0 left-0 right-0 h-40 z-10"
            style={{
              background: `linear-gradient(to top, ${COLORS.navy} 0%, transparent 100%)`,
            }}
          />
        </div>

        {/* Hero Content */}
        <div className="container-custom relative z-10 text-center text-white py-12">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center"
          >
            {/* Top Official Label */}
            <div className="flex items-center gap-2 mb-4">
              <div className="h-[1px] w-6 bg-brand-gold/40"></div>
              <span className="text-[7px] font-bold uppercase tracking-[0.4em] text-brand-gold">Gelan Subcity Administrative Portal</span>
              <div className="h-[1px] w-6 bg-brand-gold/40"></div>
            </div>

            {/* Official Seal - Smaller */}
            <div className="w-16 h-16 mb-6 p-1 border border-brand-gold/20 rounded-full relative group">
              <div className="w-full h-full bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center shadow-lg relative z-10 overflow-hidden">
                <Landmark size={24} className="text-brand-navy" strokeWidth={1} />
              </div>
            </div>

            <h1 className="text-2xl md:text-3xl lg:text-4xl font-black mb-4 font-display tracking-tight leading-[1.0] text-white">
              Institutional Excellence, <br />
              <span className="text-brand-gold">National Pride.</span>
            </h1>

            <p className="text-[10px] md:text-xs text-slate-300 max-w-md mx-auto leading-relaxed font-medium mb-8 opacity-60">
              Gelan Subcity stands as a beacon of modern governance — where deep-rooted cultural heritage meets the efficiency of digital innovation.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={() => scrollToSection('mandate')}
                className="bg-brand-gold text-brand-navy px-6 py-3 font-bold uppercase tracking-widest text-[7px] hover:bg-white transition-all shadow-premium"
              >
                The Executive Mandate
              </button>
              <button
                onClick={() => scrollToSection('jurisdiction')}
                className="border border-brand-gold text-brand-gold px-6 py-3 font-bold uppercase tracking-widest text-[7px] hover:bg-brand-gold hover:text-brand-navy transition-all"
              >
                Geographical Reach
              </button>
            </div>
          </motion.div>
        </div>


        {/* Bottom Corner Document ID */}
        <div className="absolute bottom-12 right-12 text-[9px] text-slate-400 font-bold uppercase tracking-widest opacity-40">
          Ref: GS/ADM/ABOUT/2026-X
        </div>
      </section>

      {/* Step 2: Executive Mandate & Civic Foundation */}
      <section id="mandate" className="py-12 bg-white relative overflow-hidden">
        {/* Subtle Background Pattern */}
        <div className="absolute inset-0 opacity-[0.02] pointer-events-none"
          style={{ backgroundImage: `radial-gradient(${COLORS.gold} 1px, transparent 1px)`, backgroundSize: '16px 16px' }}>
        </div>

        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

            {/* Left: Executive Mandate */}
            <div className="lg:col-span-7 bg-white p-6 border border-slate-100 shadow-premium relative overflow-hidden group">
              {/* Official Seal Watermark */}
              <div className="absolute inset-0 flex items-center justify-center opacity-[0.01] pointer-events-none grayscale">
                <img src="/seal.png" alt="Seal Watermark" className="w-[200px] h-[200px] object-contain" />
              </div>

              {/* Fancy Technical Accents - Bold Animated Chain */}
              <div className="absolute top-0 left-0 w-8 h-full pointer-events-none flex flex-col items-center justify-around py-12">
                {[...Array(10)].map((_, i) => (
                  <motion.div
                    key={i}
                    className="w-3 h-5 border-2 border-brand-gold rounded-full bg-brand-gold/10 relative z-10 shadow-[0_0_10px_rgba(195,152,73,0.3)]"
                    animate={{
                      scale: [1, 1.2, 1],
                      backgroundColor: ['rgba(195,152,73,0.1)', 'rgba(195,152,73,0.4)', 'rgba(195,152,73,0.1)'],
                      borderColor: ['#c39849', '#ffffff', '#c39849'],
                    }}
                    transition={{
                      duration: 1.5,
                      repeat: Infinity,
                      delay: i * 0.15
                    }}
                  />
                ))}
                {/* Thicker Connecting Line */}
                <div className="absolute inset-y-0 left-1/2 w-[2px] bg-brand-gold/20 -translate-x-1/2"></div>
              </div>

              {/* More prominent pulsing glow behind the photo area */}
              <div className="absolute top-12 left-12 w-80 h-96 bg-brand-gold/10 blur-[120px] rounded-full animate-pulse"></div>

              {/* Official Watermark Placeholder */}
              <div className="absolute top-8 right-8 opacity-[0.05]">
                <Landmark size={120} className="text-brand-navy" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-5 gap-12 relative z-10">
                <div className="md:col-span-2">
                  <div className="aspect-[3/4] bg-slate-100 overflow-hidden border-4 border-white shadow-xl grayscale mb-6">
                    <img
                      src="https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=800"
                      alt="Kebede Tesfaye"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="text-center md:text-left">
                    <h3 className="text-lg font-bold text-brand-navy font-display mb-1">Kebede Tesfaye</h3>
                    <p className="text-[10px] text-brand-gold font-bold uppercase tracking-widest">Lord Mayor of Galan</p>
                  </div>
                </div>

                <div className="md:col-span-3 space-y-8">
                  <div>
                    <h2 className="text-3xl font-black text-brand-navy font-display leading-tight uppercase tracking-tighter">
                      Executive <br /> Mandate
                    </h2>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.3em] mt-2">
                      Office of the City Administration
                    </p>
                  </div>

                  <div className="space-y-6">
                    <p className="text-xl font-medium text-brand-navy italic leading-relaxed font-display border-l-2 border-brand-gold pl-6">
                      "Our vision for Galan is not just about building roads and buildings; it is about building a future where every individual can thrive."
                    </p>
                    <p className="text-sm text-slate-500 leading-relaxed">
                      We are committed to pioneering digital-first solutions for modern urban living, ensuring that our subcity serves as a model of excellence for the entire nation of Ethiopia. Through transparency and accountability, we forge a path toward prosperity.
                    </p>
                  </div>

                  {/* Signature Section */}
                  <div className="pt-12 flex justify-between items-end border-t border-slate-50">
                    <div className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">
                      Authenticated On <br />
                      <span className="text-brand-navy">December 2024</span>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-2xl text-brand-navy mb-0 leading-none">Kebede</p>
                      <p className="font-display text-2xl text-brand-navy leading-none">Tesfaye</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Civic Foundation & Hierarchy */}
            <div className="lg:col-span-5 space-y-12">

              {/* Civic Foundation Stats */}
              <div className="relative pl-4 border-l-2 border-brand-gold">
                <h2 className="text-xl font-black text-brand-navy font-display mb-4 uppercase tracking-tight">
                  Civic Foundation
                </h2>
                <div className="grid grid-cols-2 gap-y-4 gap-x-6">
                  {[
                    { label: 'Year Founded', value: '2007' },
                    { label: 'Total Population', value: '70k+' },
                    { label: 'Jurisdiction Area', value: '145 km²' },
                    { label: 'Mean Climate', value: '24°C' },
                  ].map((stat, i) => (
                    <div key={i}>
                      <p className="text-lg font-black text-brand-navy mb-0.5">{stat.value}</p>
                      <p className="text-[8px] text-slate-400 font-bold uppercase tracking-widest">{stat.label}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Protocol Hierarchy */}
              <div className="bg-slate-50 p-12 border border-slate-100">
                <p className="text-center text-[10px] font-bold text-slate-400 uppercase tracking-[0.4em] mb-12">
                  Protocol Hierarchy
                </p>
                <div className="flex flex-col items-center space-y-6">
                  {['Federal Government of Ethiopia', 'Oromia Regional State', 'Oromia Special Zone'].map((level, i) => (
                    <div key={i} className="flex flex-col items-center w-full">
                      <div className="bg-white border border-brand-gold/30 p-4 w-full text-center shadow-sm">
                        <p className="text-[10px] font-black text-brand-navy uppercase tracking-widest">{level}</p>
                      </div>
                      <div className="w-px h-6 bg-slate-200"></div>
                    </div>
                  ))}
                  <div className="grid grid-cols-3 gap-2 w-full items-center">
                    <div className="h-px bg-slate-200"></div>
                    <div className="bg-brand-navy p-4 text-center shadow-lg">
                      <p className="text-[10px] font-black text-white uppercase tracking-widest">Mayor</p>
                    </div>
                    <div className="h-px bg-slate-200"></div>
                  </div>
                  <div className="grid grid-cols-3 gap-4 w-full pt-4">
                    {['Depts', '', 'Depts'].map((label, i) => (
                      label ? (
                        <div key={i} className="bg-white border border-slate-100 p-2 text-center">
                          <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{label}</p>
                        </div>
                      ) : <div key={i}></div>
                    ))}
                  </div>
                </div>
              </div>

            </div>

          </div>
        </div>
      </section>

      {/* Step 3: Mission, Vision & Values (Bento Grid) */}
      <section id="archive" className="py-16 bg-brand-navy-dark relative overflow-hidden">
        {/* Archival Note */}
        <div className="absolute top-8 right-8 text-[6px] text-slate-600 font-bold uppercase tracking-[0.5em] rotate-90 origin-right">
          By Charter GS-2024-MVV
        </div>

        {/* Subtle glow accents */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-brand-gold/5 blur-[120px] rounded-full"></div>
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-brand-navy/20 blur-[120px] rounded-full"></div>

        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            {/* Mission Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="lg:col-span-2 bg-brand-navy-light/30 backdrop-blur-sm border border-slate-800 p-12 relative overflow-hidden group"
            >
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-brand-gold scale-x-0 group-hover:scale-x-100 transition-transform duration-700 origin-left"></div>
              <div className="w-12 h-12 bg-brand-gold/10 flex items-center justify-center mb-8">
                <Flag size={24} className="text-brand-gold" />
              </div>
              <p className="text-[10px] text-brand-gold font-bold uppercase tracking-[0.3em] mb-4">Our Mission</p>
              <h2 className="text-2xl md:text-3xl font-black text-white font-display leading-tight max-w-xl">
                To serve as the industrial engine of the Oromia region through efficient digital services and transparent town leadership.
              </h2>
            </motion.div>

            {/* Vision Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="bg-brand-navy-light/30 backdrop-blur-sm border border-slate-800 p-12 flex flex-col items-center text-center justify-center group"
            >
              <div className="w-12 h-12 bg-brand-gold/10 flex items-center justify-center mb-8 group-hover:scale-110 transition-transform">
                <Eye size={24} className="text-brand-gold" />
              </div>
              <p className="text-[10px] text-brand-gold font-bold uppercase tracking-[0.3em] mb-4">Our Vision</p>
              <p className="text-lg font-bold text-white font-display leading-relaxed">
                To be the premier industrial and digital smart-hub in the Oromia Special Zone by 2030.
              </p>
            </motion.div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { title: 'Integrity', desc: 'Open and honest governance at every level.', icon: Shield },
              { title: 'Transparency', desc: 'Transparency in every action and decision.', icon: Activity },
              { title: 'Inclusivity', desc: 'A subcity that leaves no one behind.', icon: Users },
              { title: 'Innovation', desc: 'Embracing smart solutions for complex challenges.', icon: Zap },
            ].map((val, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2 + (idx * 0.1) }}
                className="bg-brand-navy-light/20 border border-slate-800/50 p-8 hover:bg-brand-navy-light/40 hover:border-brand-gold/30 transition-all group"
              >
                <div className="w-8 h-8 flex items-center justify-center mb-6 opacity-50 group-hover:opacity-100 transition-opacity">
                  <val.icon size={20} className="text-brand-gold" />
                </div>
                <h3 className="text-sm font-bold text-white uppercase tracking-widest mb-3 font-display">{val.title}</h3>
                <p className="text-[11px] text-slate-400 leading-relaxed group-hover:text-slate-300 transition-colors">
                  {val.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Enhanced Governance Framework */}
      <section id="governance" className="py-12 bg-white relative">
        <div className="container-custom relative z-10">
          <div className="text-center max-w-lg mx-auto mb-10">
            <p className="text-brand-gold font-bold uppercase tracking-[0.4em] text-[7px] mb-2">Official Hierarchy</p>
            <h2 className="text-2xl font-black text-brand-navy mb-2 font-display tracking-tight">Governance Framework</h2>
            <p className="text-slate-500 text-[10px] font-medium leading-relaxed opacity-60">
              A transparent view into the administrative layers and executive departments that drive Galan Subcity's excellence.
            </p>
          </div>

          <div className="flex flex-col items-center">
            {/* High Level Protocol Flow */}
            <div className="w-full max-w-5xl mb-32 relative">
              {/* Animated SVG Path for the "Fancy" Factor */}
              <svg className="absolute left-1/2 top-0 bottom-0 w-32 -translate-x-1/2 opacity-20 hidden md:block" viewBox="0 0 100 800" preserveAspectRatio="none">
                <motion.path
                  d="M50,0 L50,800"
                  stroke="#c39849"
                  strokeWidth="2"
                  strokeDasharray="10 10"
                  initial={{ strokeDashoffset: 100 }}
                  animate={{ strokeDashoffset: 0 }}
                  transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                />
              </svg>

              <div className="space-y-20 relative z-10">
                {[
                  { title: 'Federal Government of Ethiopia', subtitle: 'National Sovereign Authority', icon: Landmark, type: 'national' },
                  { title: 'Oromia Regional State', subtitle: 'Regional Government', icon: Building2, type: 'regional' },
                  { title: 'Oromia Special Zone', subtitle: 'Zonal Administration', icon: Shield, type: 'zonal' },
                ].map((level, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, scale: 0.95 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1 }}
                    className="flex flex-col items-center"
                  >
                    <div className="bg-white/80 backdrop-blur-md border border-slate-200 p-8 w-full max-w-lg text-center shadow-premium relative group hover:border-brand-gold/50 transition-all">
                      <div className="absolute -inset-px bg-gradient-to-r from-brand-gold/0 via-brand-gold/10 to-brand-gold/0 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                      <div className="w-10 h-10 bg-brand-navy/5 flex items-center justify-center mx-auto mb-4 rounded-full">
                        <level.icon size={18} className="text-brand-navy" />
                      </div>
                      <h4 className="text-base font-black text-brand-navy uppercase tracking-[0.2em]">{level.title}</h4>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.3em] mt-2">{level.subtitle}</p>
                    </div>
                  </motion.div>
                ))}

                {/* The Mayor - The Elite Centerpiece */}
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  className="flex flex-col items-center py-8"
                >
                  <div className="relative group">
                    {/* Animated Glow Behind */}
                    <div className="absolute -inset-4 bg-brand-gold/20 blur-2xl rounded-full opacity-50 group-hover:opacity-80 transition-opacity animate-pulse"></div>

                    <div className="bg-brand-navy p-12 w-full max-w-2xl text-center shadow-2xl border-2 border-brand-gold relative z-10 overflow-hidden">
                      {/* Inner Technical Accents */}
                      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-brand-gold to-transparent"></div>
                      <div className="absolute -right-12 -bottom-12 w-48 h-48 bg-brand-gold/5 rounded-full border border-brand-gold/10"></div>

                      <p className="text-brand-gold text-[10px] font-bold uppercase tracking-[0.6em] mb-4">Core Executive Power</p>
                      <h3 className="text-3xl font-black text-white font-display uppercase tracking-[0.1em] mb-2">Gelan Subcity Administration</h3>
                      <p className="text-slate-400 text-xs font-medium tracking-widest italic">Led by the Chief Executive Officer</p>
                    </div>
                  </div>
                </motion.div>

                {/* Woreda Administrative Units */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  className="flex flex-col items-center"
                >
                  <div className="bg-slate-50 border border-dashed border-slate-300 p-6 w-full max-w-md text-center opacity-80">
                    <p className="text-[10px] text-slate-500 font-black uppercase tracking-[0.4em]">Local Woreda Units</p>
                    <p className="text-[9px] text-slate-400 mt-2 font-medium">Decentralized Service Delivery Hubs</p>
                  </div>
                </motion.div>
              </div>
            </div>

            {/* Departmental Network */}
            <div className="w-full">
              <div className="flex items-center justify-center gap-8 mb-16">
                <div className="h-px flex-1 bg-slate-100"></div>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.5em] whitespace-nowrap">Executive Departments</p>
                <div className="h-px flex-1 bg-slate-100"></div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
                {[
                  { name: 'Health', icon: Activity },
                  { name: 'Finance', icon: Landmark },
                  { name: 'Security', icon: Shield },
                  { name: 'Transport', icon: Zap },
                  { name: 'Education', icon: Award },
                  { name: 'Land', icon: Globe },
                ].map((dept, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1 }}
                    className="bg-slate-50 border border-slate-100 p-8 text-center hover:bg-brand-navy hover:text-white transition-all group cursor-default"
                  >
                    <dept.icon size={24} className="text-brand-gold mb-4 mx-auto group-hover:scale-110 transition-transform" strokeWidth={1.5} />
                    <p className="text-[10px] font-bold uppercase tracking-widest">{dept.name}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Step 5: Official Symbols & Historical Roots */}
      <section id="roots" className="py-24 bg-slate-50">
        <div className="container-custom">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-24 items-center">
            {/* Official Symbols Card */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="bg-white p-12 border-t-8 border-brand-gold shadow-premium rounded-xl"
            >
              <h2 className="text-3xl font-black text-brand-navy mb-12 font-display">Official Symbols</h2>

              <div className="space-y-12">
                <div className="flex gap-8 items-start">
                  <div className="w-20 h-20 bg-slate-50 flex items-center justify-center shrink-0">
                    <Landmark size={32} className="text-brand-gold" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-brand-navy mb-2">The Seal</h3>
                    <p className="text-xs text-slate-500 leading-relaxed italic">
                      Representing the balanced scales of justice and the flourishing coffee branches of our local economy.
                    </p>
                  </div>
                </div>

                <div className="flex gap-8 items-start">
                  <div className="w-20 h-20 bg-brand-navy flex items-center justify-center shrink-0 relative overflow-hidden">
                    {/* Abstract Flag Pattern */}
                    <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'repeating-linear-gradient(45deg, #c39849 0, #c39849 2px, transparent 0, transparent 8px)' }}></div>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-brand-navy mb-2">The Flag</h3>
                    <p className="text-xs text-slate-500 leading-relaxed italic">
                      A composition of deep navy, metallic gold, and federal green, symbolizing resilience, wealth, and natural abundance.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Right: Historical Roots Content */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-12"
            >
              <div className="relative">
                {/* Official Label Accent */}
                <div className="absolute -left-12 top-0 h-full w-[1px] bg-slate-200"></div>

                <p className="text-brand-gold font-bold uppercase tracking-[0.5em] text-[9px] mb-4">Archival Reference: GS/HIST</p>
                <h2 className="text-4xl font-black text-brand-navy mb-6 font-display leading-[1.2] tracking-tighter">
                  Preserving the Soul <br /> of Gelan
                </h2>
                <div className="space-y-4">
                  <p className="text-base text-brand-navy font-bold italic leading-relaxed opacity-80">
                    "Gelan's heritage is not merely in its architecture, but in the collective memory of its people."
                  </p>
                  <p className="text-sm text-slate-500 leading-relaxed max-w-lg">
                    We actively invest in the restoration of historical sites while documenting our oral histories to ensure the "Spirit of Gelan" remains vibrant in the digital age.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4">
                <div className="aspect-square rounded-xl overflow-hidden shadow-lg grayscale hover:grayscale-0 transition-all duration-700">
                  <img src="https://images.unsplash.com/photo-1542332213-31f87348057f?auto=format&fit=crop&q=80&w=600" alt="Historical Gelan" className="w-full h-full object-cover" />
                </div>
                <div className="aspect-square rounded-xl overflow-hidden shadow-lg">
                  <img src="https://images.unsplash.com/photo-1577495508048-b635879837f1?auto=format&fit=crop&q=80&w=600" alt="Modern Gelan" className="w-full h-full object-cover" />
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Step 6: Jurisdictional Reach (Administrative Map) */}
      <section id="jurisdiction" className="py-24 bg-white">
        <div className="container-custom">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">

            {/* Left: Reach Info */}
            <div className="lg:col-span-5 space-y-12">
              <div>
                <p className="text-brand-gold font-bold uppercase tracking-[0.4em] text-[10px] mb-4">Administrative Map</p>
                <h2 className="text-4xl font-black text-brand-navy mb-2 font-display uppercase tracking-tight">Jurisdictional Reach</h2>
              </div>

              <div className="bg-slate-50 p-8 border-l-4 border-brand-gold relative">
                <div className="flex gap-4 items-start">
                  <MapPin size={24} className="text-brand-gold mt-1" />
                  <div>
                    <h3 className="font-black text-brand-navy uppercase tracking-widest text-sm mb-2">12 Administrative Woredas</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Gelan is divided into twelve efficient administrative units for localized governance.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {[
                  { id: '01', name: 'Central' },
                  { id: '02', name: 'Eastern' },
                  { id: '03', name: 'Northern' },
                  { id: '04', name: 'Industrial' },
                  { id: '05', name: 'Residential' },
                  { id: '06', name: 'Riverside' },
                ].map((woreda) => (
                  <div key={woreda.id} className="bg-white border border-slate-100 p-4 flex items-center gap-3 group hover:border-brand-gold transition-all">
                    <div className="w-1.5 h-1.5 rounded-full bg-brand-gold"></div>
                    <span className="text-[10px] font-bold text-brand-navy uppercase tracking-widest">
                      Woreda {woreda.id} <span className="text-slate-400 font-medium lowercase">({woreda.name})</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Real Map Visualization */}
            <div className="lg:col-span-7">
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                className="aspect-[4/3] bg-slate-50 rounded-2xl shadow-premium relative overflow-hidden border border-slate-200 group"
              >
                {/* Stylized "Real" Map Image (Gelan/Akaki Region) */}
                <img
                  src="https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&q=80&w=1200"
                  alt="Official Gelan Jurisdictional Map"
                  className="w-full h-full object-cover opacity-40 grayscale brightness-110"
                />

                {/* Floating District Markers (EXACTLY AS SCREENSHOT) */}
                <div className="absolute inset-0 p-8">
                  <motion.div
                    className="absolute top-[20%] left-[5%] bg-white/95 backdrop-blur-sm p-5 border border-brand-gold/40 shadow-xl min-w-[200px]"
                  >
                    <p className="text-[10px] font-black text-brand-navy uppercase tracking-widest text-center">District 01 - Heritage</p>
                  </motion.div>

                  <motion.div
                    className="absolute top-[20%] left-[38%] bg-white/95 backdrop-blur-sm p-5 border border-brand-gold/40 shadow-xl min-w-[200px]"
                  >
                    <p className="text-[10px] font-black text-brand-navy uppercase tracking-widest text-center">District 02 - Admin</p>
                  </motion.div>

                  <motion.div
                    className="absolute top-[20%] left-[71%] bg-white/95 backdrop-blur-sm p-5 border border-brand-gold/40 shadow-xl min-w-[200px]"
                  >
                    <p className="text-[10px] font-black text-brand-navy uppercase tracking-widest text-center">District 03 - Tech Hub</p>
                  </motion.div>

                  {/* Legend Box - Exactly as screenshot */}
                  <div className="absolute bottom-12 right-12 bg-brand-navy p-6 shadow-2xl space-y-4 min-w-[220px]">
                    <div className="flex items-center gap-4">
                      <div className="w-5 h-5 bg-brand-gold"></div>
                      <span className="text-[9px] font-black text-white uppercase tracking-widest">Primary Admin Zone</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-[9px] font-black text-white uppercase tracking-widest ml-9">Strategic Landmark</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>

          </div>
        </div>
      </section>
      <section id="journey" className="py-32 bg-brand-navy-dark relative overflow-hidden">
        {/* Decorative background elements */}
        <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-brand-gold/20 to-transparent"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-brand-navy/10 rounded-full blur-[160px]"></div>

        <div className="container-custom relative z-10">
          <div className="text-center mb-32">
            <p className="text-brand-gold font-bold uppercase tracking-[0.4em] text-[10px] mb-4">Historical Legacy</p>
            <h2 className="text-5xl font-black text-white mb-6 font-display tracking-tight">A Century of Progress</h2>
            <div className="w-20 h-1 bg-brand-gold mx-auto"></div>
          </div>

          <div className="relative">
            {/* Center Vertical Line */}
            <div className="absolute left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-brand-gold via-brand-gold/20 to-transparent -translate-x-1/2"></div>

            <div className="space-y-48">
              {[
                {
                  year: '2007',
                  title: 'Town Administration',
                  desc: 'Gelan is formally established as a distinct town administration, marking the beginning of its journey toward urban excellence.',
                  img: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80&w=800'
                },
                {
                  year: '2015',
                  title: 'Industrial Master Plan',
                  desc: 'A comprehensive master plan is launched, establishing Gelan as a primary hub for manufacturing and regional logistics.',
                  img: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&q=80&w=800'
                },
                {
                  year: '2024',
                  title: 'Digital Sovereignty',
                  desc: 'Transitioning to a fully integrated e-government platform serving the entire Gelan industrial and residential community.',
                  img: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=800'
                },
              ].map((item, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 50 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.8, delay: idx * 0.1 }}
                  className={`flex flex-col ${idx % 2 === 0 ? 'lg:flex-row' : 'lg:flex-row-reverse'} items-center gap-12 lg:gap-24 relative`}
                >
                  {/* Timeline Marker */}
                  <div className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 w-4 h-4 bg-brand-navy border-2 border-brand-gold rounded-full z-20 shadow-[0_0_15px_rgba(195,152,73,0.5)]"></div>

                  {/* Content */}
                  <div className={`flex-1 ${idx % 2 === 0 ? 'text-center lg:text-right' : 'text-center lg:text-left'} space-y-4`}>
                    <span className="text-4xl font-black text-brand-gold/30 font-display tracking-tighter">{item.year}</span>
                    <h3 className="text-2xl font-black text-white font-display uppercase tracking-widest">{item.title}</h3>
                    <p className="text-slate-400 text-sm leading-relaxed max-w-md mx-auto lg:mx-0 lg:ml-auto">
                      {item.desc}
                    </p>
                  </div>

                  {/* Image */}
                  <div className="flex-1 w-full max-w-xl group">
                    <div className="relative aspect-video overflow-hidden rounded-sm border border-slate-800 shadow-2xl">
                      <img
                        src={item.img}
                        alt={item.title}
                        className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-1000 scale-100 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-brand-navy/20 group-hover:bg-transparent transition-colors duration-700"></div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>      {/* Footer CTA - Refined */}
      <section className="py-16 bg-white relative">
        <div className="container-custom text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-50 border border-slate-200 mb-5 mx-auto">
            <div className="w-1 h-1 rounded-full bg-brand-gold animate-pulse"></div>
            <span className="text-[8px] font-bold uppercase tracking-widest text-brand-navy">Future Forward</span>
          </div>
          <h2 className="text-3xl md:text-4xl font-black text-brand-navy mb-8 font-display tracking-tight leading-tight max-w-2xl mx-auto">
            Building the Digital Future of Gelan <span className="text-brand-gold">Together.</span>
          </h2>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <button
              onClick={() => navigate('/dashboard')}
              className="bg-brand-navy text-white px-7 py-3.5 font-bold uppercase tracking-widest text-[9px] hover:bg-brand-navy-light transition-all shadow-xl"
            >
              Citizen Portal
            </button>
            <button
              onClick={() => navigate('/blank')}
              className="border-2 border-brand-navy text-brand-navy px-7 py-3.5 font-bold uppercase tracking-widest text-[9px] hover:bg-brand-navy hover:text-white transition-all"
            >
              Governance Contact
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default About;
