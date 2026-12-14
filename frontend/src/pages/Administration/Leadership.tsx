import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Users, Building2, FileText, Target, FileBarChart,
  Search, Zap, Globe, ShieldCheck, Wifi, ChevronDown,
  ChevronRight, ChevronLeft, Building, Download, 
  TrendingUp, FileDigit, Activity, Database, Landmark,
  Compass, Cpu, ArrowRight, Stethoscope, RotateCcw, Filter,
  Eye, Lock, BarChart3, BookOpen, Scale
} from 'lucide-react';

const Leadership = () => {
  const [activeTab, setActiveTab] = useState('leadership');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFullMandate, setShowFullMandate] = useState(false);
  const [currentBureauPage, setCurrentBureauPage] = useState(1);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [time, setTime] = useState(new Date());

  const [currentPolicyPage, setCurrentPolicyPage] = useState(1);
  const [policySearch, setPolicySearch] = useState('');
  const [policyFilter, setPolicyFilter] = useState('ALL CATEGORIES');
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const tabs = [
    { id: 'leadership', label: 'Hierarchy', icon: Users },
    { id: 'departments', label: 'Bureaus', icon: Building2 },
    { id: 'policies', label: 'Policies', icon: FileText },
    { id: 'plans', label: 'Plans', icon: Target },
    { id: 'reports', label: 'Reports', icon: FileBarChart },
  ];

  const leadershipData = {
    executive: { id: 'L1', name: 'KEBEDE TESFAYE', role: 'EXECUTIVE MAYOR', image: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=800' },
    directors: [
      { id: 'L2-1', name: 'DR. SELAMAWIT ALEMU', role: 'PLANNING DIRECTOR', image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=400' },
      { id: 'L2-2', name: 'ABEBE BIKILA JR.', role: 'INFRASTRUCTURE', image: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=400' },
      { id: 'L2-3', name: 'FATUMA ROBA', role: 'FISCAL CHIEF', image: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=400' }
    ],
    chiefs: [
      { id: 'L3-1', name: 'YARED NEGU', role: 'REVENUE', image: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=400' },
      { id: 'L3-2', name: 'MULU TESHOME', role: 'SOCIAL', image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=400' },
      { id: 'L3-3', name: 'DAWIT GETACHEW', role: 'LAND', image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400' },
      { id: 'L3-4', name: 'HANNA BEKELE', role: 'URBAN', image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=400' }
    ],
    leads: [
      { id: 'L4-1', name: 'SARAH TEKLE', role: 'LOGISTICS', image: 'https://i.pravatar.cc/100?u=1' },
      { id: 'L4-2', name: 'SAMUEL KEBEDE', role: 'DATA', image: 'https://i.pravatar.cc/100?u=2' },
      { id: 'L4-3', name: 'LYDIA MERSHA', role: 'SERVICES', image: 'https://i.pravatar.cc/100?u=3' },
      { id: 'L4-4', name: 'ELIAS JIFAR', role: 'SECURITY', image: 'https://i.pravatar.cc/100?u=4' },
      { id: 'L4-5', name: 'BETHEL GIDEY', role: 'LEGAL', image: 'https://i.pravatar.cc/100?u=5' }
    ]
  };

  const bureaus = [
    { name: 'Health Bureau', id: 'GS-HLTH', sector: 'SOCIAL', perf: '98%', head: 'Dr. Selamawit' },
    { name: 'Urban Planning', id: 'GS-URBN', sector: 'INFRA', perf: '85%', head: 'Mulu Teshome' },
    { name: 'Public Safety', id: 'GS-SAFE', sector: 'SECURITY', perf: '100%', head: 'Fatuma Roba' },
    { name: 'Digital Hub', id: 'GS-TECH', sector: 'TECH', perf: '92%', head: 'Abebe Bikila' },
  ];

  const executiveDepartments = [
    {
      id: 'HW-902',
      name: 'HEALTH & WELLNESS',
      lead: 'Dr. Elias Thorne',
      leadRole: 'Chief Commissioner',
      leadImage: 'https://images.unsplash.com/photo-1559839734-2b71f1536750?auto=format&fit=crop&q=80&w=400',
      desc: 'Centralized oversight of regional healthcare infrastructure, emergency response protocols, and community health initiatives.',
      icon: Stethoscope,
      linkText: 'VIEW SCHEMATIC'
    },
    {
      id: 'UP-741',
      name: 'URBAN PLANNING',
      lead: 'Sarah Jenkins, RIBA',
      leadRole: 'Director of Architecture',
      leadImage: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=400',
      desc: 'Architectural oversight, zoning regulation enforcement, and sustainable infrastructure expansion for the 2030 subcity masterplan.',
      icon: Compass,
      linkText: 'VIEW PROJECTS'
    },
    {
      id: 'PS-330',
      name: 'PUBLIC SAFETY',
      lead: 'Cmdr. Marcus Vane',
      leadRole: 'Strategic Lead',
      leadImage: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=800',
      desc: 'Integrated security systems, civil defense coordination, and automated traffic safety monitoring within the subcity perimeter.',
      icon: ShieldCheck,
      linkText: 'VIEW SCHEMATIC'
    },
    {
      id: 'FN-115',
      name: 'FINANCE',
      lead: 'Helena Frost, CPA',
      leadRole: 'Fiscal Chief',
      leadImage: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=400',
      desc: 'Fiscal strategy, municipal auditing, and resource allocation management for the administrative quarterly budget cycle.',
      icon: Landmark,
      linkText: 'VIEW PROJECTS'
    },
    {
      id: 'IN-550',
      name: 'INNOVATION',
      lead: 'Dr. Aris Varma',
      leadRole: 'Technology Advisor',
      leadImage: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=400',
      desc: 'Research and development for digital government services, Smart Grid integration, and algorithmic administrative transparency.',
      icon: Cpu,
      linkText: 'VIEW SCHEMATIC'
    },
    {
      id: 'CA-208',
      name: 'COMMUNITY AFFAIRS',
      lead: 'Linda Zhao',
      leadRole: 'Engagement Lead',
      leadImage: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=400',
      desc: 'Stakeholder engagement, public inquiry resolution, and cultural heritage preservation within the metropolitan district.',
      icon: Users,
      linkText: 'VIEW PROJECTS'
    }
  ];

  const directives = [
    {
      id: 'DIR-2024-A',
      title: 'TECHNICAL DIRECTIVE 2024-A',
      date: 'Published Jan 12, 2024',
      icon: FileText
    },
    {
      id: 'DIR-14.2',
      title: 'OPERATIONAL STANDARD 14.2',
      date: 'Updated Oct 03, 2023',
      icon: TrendingUp
    }
  ];

  const policies = [
    {
      id: 'GSC-2024-DP-01',
      title: 'Data Privacy Regulation',
      updateInfo: 'Updated Sept 12, 2024 • Revision 4.2',
      category: 'INFORMATION SECURITY',
      status: 'Active'
    },
    {
      id: 'GSC-2024-LZ-12',
      title: 'Land Zoning Framework',
      updateInfo: 'Updated Aug 05, 2024 • Revision 2.1',
      category: 'URBAN PLANNING',
      status: 'Active'
    },
    {
      id: 'GSC-2023-CP-05',
      title: 'Citizen Interaction Protocol',
      updateInfo: 'Updated Dec 19, 2023 • Revision 1.0',
      category: 'PUBLIC SERVICE',
      status: 'Active'
    },
    {
      id: 'GSC-2024-EV-09',
      title: 'Environmental Sustainability Mandate',
      updateInfo: 'Updated Oct 01, 2024 • Revision 3.5',
      category: 'CLIMATE POLICY',
      status: 'Active'
    }
  ];

  const policyFooterCards = [
    {
      title: 'Legal Validity',
      desc: 'Documents hosted here represent the final legislative authority for all subcity jurisdictions and administrative procedures.',
      icon: ShieldCheck
    },
    {
      title: 'Real-time Updates',
      desc: 'The repository is synchronized daily with the Federal Registry to ensure immediate access to revised protocols.',
      icon: RotateCcw
    },
    {
      title: 'Transparency Act',
      desc: 'Provided under the Open Governance Initiative (OGI) to facilitate citizen awareness and corporate compliance standards.',
      icon: Landmark
    }
  ];

  const reports = [
    {
      id: 'GSC-AR-24',
      title: '2023-2024 Annual Administrative Report',
      date: 'OCT 12, 2023',
      format: 'PDF (12.4 MB)',
      icon: FileText
    },
    {
      id: 'GSC-FS-Q3',
      title: 'Consolidated Financial Statement (Q3)',
      date: 'JAN 05, 2024',
      format: 'XLSX (4.1 MB)',
      icon: Building
    },
    {
      id: 'GSC-IA-CSR',
      title: 'Infrastructure Audit & Civil Safety Review',
      date: 'DEC 20, 2023',
      format: 'PDF (45.8 MB)',
      icon: ShieldCheck
    }
  ];

  const strategicPillars = [
    {
      id: '01',
      category: 'INFRASTRUCTURE',
      title: 'Master Plan 2030',
      status: 'PHASE 2: EXECUTION',
      desc: 'A comprehensive architectural and social blueprint for urban densification, focusing on green-belt preservation and high-capacity transit corridors.',
      progress: 68,
      image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80&w=800'
    },
    {
      id: '02',
      category: 'FISCAL',
      title: 'Economic Reform',
      status: 'POLICY RATIFIED',
      desc: "Restructuring the subcity's fiscal framework to incentivize small-business growth and digital trade zones.",
      progress: 82,
      actionText: 'VIEW STRATEGY'
    }
  ];

  const resourceCards = [
    { title: 'Quarterly Review', desc: 'Internal auditing report for Q3 performance metrics and budget allocation.', icon: BarChart3 },
    { title: 'Civic Engagement', desc: 'Public forum results and feedback integration for Master Plan revisions.', icon: Globe },
    { title: 'Legal Compliance', desc: 'Certifications of adherence to architectural and ecological guidelines.', icon: Scale }
  ];

  const serviceTasks = [
    { label: 'Citizen Registry Sync', status: 'COMPLETE' },
    { label: 'API Integration Layer', status: 'IN PROGRESS' },
    { label: 'Mobile App Prototype', status: 'QUEUED' }
  ];

  const bulletins = [
    { title: 'Zoning Reform 2.1', date: 'JANUARY 2024' },
    { title: 'Waste Mgmt Policy', date: 'DECEMBER 2023' },
    { title: 'Revenue Directive', date: 'NOVEMBER 2023' }
  ];

  const itemsPerPage = 8;
  const currentBureaus = bureaus.slice((currentBureauPage - 1) * itemsPerPage, currentBureauPage * itemsPerPage);

  const filteredPolicies = useMemo(() => {
    return policies.filter(p => {
      const matchesSearch = p.title.toLowerCase().includes(policySearch.toLowerCase()) || p.id.toLowerCase().includes(policySearch.toLowerCase());
      const matchesFilter = policyFilter === 'ALL CATEGORIES' || p.category === policyFilter;
      return matchesSearch && matchesFilter;
    });
  }, [policies, policySearch, policyFilter]);

  const itemsPerPagePolicies = 3;
  const totalPolicyPages = Math.ceil(filteredPolicies.length / itemsPerPagePolicies) || 1;
  const currentPolicies = filteredPolicies.slice((currentPolicyPage - 1) * itemsPerPagePolicies, currentPolicyPage * itemsPerPagePolicies);

  return (
    <div className="min-h-screen bg-white pt-0 overflow-clip">
      <style>{`
        @keyframes scanline {
          0% { transform: translateY(-100%); opacity: 0; }
          50% { opacity: 0.15; }
          100% { transform: translateY(100vh); opacity: 0; }
        }
        .blueprint-scan {
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 200px;
          background: linear-gradient(to bottom, transparent, #c39849, transparent);
          pointer-events: none;
          animation: scanline 8s linear infinite;
        }
      `}</style>

      {/* 1. INSTITUTIONAL COMMAND HERO */}
      <section className="bg-brand-navy pt-8 pb-0 border-b border-brand-gold/20 relative overflow-hidden min-h-[50vh] flex flex-col justify-end">
        {/* RIGHT SIDE BACKGROUND ANIMATION (PATTERN) */}
        <div className="absolute top-0 right-0 w-full md:w-[70%] h-full overflow-hidden pointer-events-none z-10">
           <div className="absolute inset-0 bg-gradient-to-l from-transparent via-brand-navy/40 to-brand-navy z-10" />
           <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-brand-navy z-10" />
           <motion.div 
              className="absolute inset-[-100%] opacity-[0.8]"
              style={{
                backgroundImage: 'linear-gradient(#c39849 3px, transparent 3px), linear-gradient(90deg, #c39849 3px, transparent 3px)',
                backgroundSize: '60px 60px',
                transform: 'rotateX(60deg) rotateZ(-45deg) scale(1.5)'
              }}
              animate={{
                 backgroundPosition: ['0px 0px', '40px 40px']
              }}
              transition={{
                 duration: 2,
                 repeat: Infinity,
                 ease: "linear"
              }}
           />
        </div>

        {/* INSTITUTIONAL SKETCH WATERMARK */}
        <div 
          className="absolute inset-0 opacity-[0.2] grayscale invert brightness-[2] contrast-[1.5] pointer-events-none scale-110 z-0"
          style={{ 
            backgroundImage: `url('https://images.unsplash.com/photo-1503387762-592dea58ef23?auto=format&fit=crop&q=80&w=2070')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat'
          }}
        />

        {/* TECHNICAL SQUARE GRID */}
        <div 
          className="absolute inset-0 opacity-[0.2] pointer-events-none"
          style={{ 
            backgroundImage: `linear-gradient(rgba(255,255,255,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.15) 1px, transparent 1px)`,
            backgroundSize: '50px 50px'
          }}
        />

        {/* WATERMARK TEXT */}
        <div className="absolute inset-0 flex items-center justify-center opacity-[0.04] pointer-events-none select-none overflow-hidden">
           <h2 className="text-[12vw] font-black text-white uppercase tracking-[0.05em] leading-none whitespace-nowrap -rotate-6">
              GOVERNMENT LEADERSHIP
           </h2>
        </div>
        
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-brand-gold/5 blur-[120px] rounded-full pointer-events-none" />
        <div className="container-custom relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-12 border-b border-white/5 pb-4">
             <div className="flex items-center gap-4 bg-white/5 backdrop-blur-md py-2 px-4 rounded-sm border border-white/10 flex-1 max-w-2xl">
                <div className="flex items-center gap-2 text-brand-gold whitespace-nowrap border-r border-white/10 pr-4">
                   <Zap size={10} className="animate-pulse" />
                   <span className="text-[9px] font-black uppercase tracking-widest">Global Gazette Feed</span>
                </div>
                <div className="overflow-hidden flex-1 relative h-4">
                   <motion.p animate={{ y: [0, -20] }} transition={{ duration: 10, repeat: Infinity, ease: "linear" }} className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                      URGENT: Executive Council Directive GS-2026-X42 is now live.
                   </motion.p>
                </div>
             </div>
             <div className="flex items-center gap-6 px-4">
                <div className="text-right">
                   <p className="text-[10px] font-black text-white leading-none mb-1">{time.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}</p>
                   <p className="text-[7px] font-black text-brand-gold uppercase tracking-[0.2em]">{time.toLocaleDateString([], { month: 'short', day: '2-digit', year: 'numeric' })}</p>
                </div>
                <div className="h-8 w-px bg-white/10" />
                <div className="flex gap-4"><ShieldCheck size={14} className="text-emerald-500" /><Wifi size={14} className="text-brand-gold" /></div>
             </div>
          </div>

          <div className="flex flex-col gap-8 pb-16">
            <div className="max-w-4xl relative z-20">
              <div className="flex items-center gap-3 mb-6"><div className="w-8 h-px bg-brand-gold" /><p className="text-[9px] font-black text-brand-gold uppercase tracking-[0.4em]">Administrative Terminal</p></div>
              <h1 className="text-3xl md:text-5xl font-display font-black text-white uppercase tracking-tighter leading-tight mb-2">Executive Cabinet</h1>
            </div>
          </div>

          {/* Navigation moved to sidebar */}
        </div>
      </section>

      {/* ENHANCED HORIZONTAL NAVIGATION BAR */}
      <div className="sticky top-[88px] z-40 flex justify-center w-full transition-all py-4 pointer-events-none">
        <div className="bg-white/95 backdrop-blur-md border border-slate-200 shadow-[0_10px_30px_rgba(0,0,0,0.08)] rounded-2xl pointer-events-auto max-w-[95%]">
          <div className="flex items-center overflow-x-auto no-scrollbar gap-2 p-2">
            <div className="flex items-center gap-2 pr-4 border-r border-slate-200 shrink-0 ml-3">
               <span className="w-1.5 h-1.5 rounded-full bg-brand-gold animate-pulse" />
               <span className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Navigate Portal:</span>
            </div>
            {tabs.map((tab) => (
              <button 
                key={tab.id} 
                onClick={() => setActiveTab(tab.id)} 
                className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all relative whitespace-nowrap
                  ${activeTab === tab.id ? 'bg-brand-navy text-white shadow-sm' : 'text-slate-500 hover:bg-slate-50 hover:text-brand-navy'}
                `}
              >
                <tab.icon size={14} className={activeTab === tab.id ? 'text-brand-gold' : 'text-slate-400'} />
                <span className="text-[10px] font-black uppercase tracking-widest">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. DYNAMIC CONTENT AREA */}
      <section className="relative py-24 bg-white overflow-hidden min-h-screen">
        <div className="absolute inset-0 opacity-[0.04]" style={{ backgroundImage: 'linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
        <div className="blueprint-scan" />

        <div className="container-custom relative z-10 flex flex-col items-center">
          <div className="w-full">
            {/* CONTENT AREA */}
            <div className="w-full">
              <AnimatePresence mode="wait">
            {activeTab === 'leadership' && (
              <motion.div key="leadership" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center">
                
                {/* --- LEVEL 01: MAYOR --- */}
                <div className="relative mb-32 flex flex-col items-center w-full">
                   <motion.div 
                     onHoverStart={() => setHoveredNode('L1')} onHoverEnd={() => setHoveredNode(null)}
                     className="bg-white p-6 border border-slate-100 shadow-2xl w-[320px] text-center relative z-20 group transition-all"
                   >
                      <div className="aspect-[4/5] bg-slate-100 mb-6 overflow-hidden border-2 border-brand-gold/10 relative">
                         <img src={leadershipData.executive.image} alt="Mayor" className="w-full h-full object-cover grayscale brightness-95 group-hover:grayscale-0 transition-all duration-500" />
                      </div>
                      <h3 className="text-xl font-black text-brand-navy uppercase tracking-tight mb-1">{leadershipData.executive.name}</h3>
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{leadershipData.executive.role}</p>
                   </motion.div>
                   
                   <div className="absolute top-full left-1/2 -translate-x-1/2 w-full h-32 pointer-events-none z-0">
                      <svg width="100%" height="100%" viewBox="0 0 1200 128" fill="none" preserveAspectRatio="none">
                         <motion.path d="M600 0 V64" stroke="#c39849" strokeWidth="3" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} transition={{ duration: 0.3 }} />
                         <motion.path d="M600 0 V64" stroke="#c39849" strokeWidth="6" strokeDasharray="15 30" strokeLinecap="round" animate={{ strokeDashoffset: [-45, 0] }} transition={{ repeat: Infinity, duration: 0.8 }} />
                         <motion.path d="M200 64 H1000" stroke="#c39849" strokeWidth="2" strokeOpacity="0.4" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} transition={{ duration: 0.4, delay: 0.3 }} />
                         {[200, 600, 1000].map((x, i) => (
                           <React.Fragment key={i}>
                             <motion.path d={`M${x} 64 V128`} stroke="#c39849" strokeWidth="3" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} transition={{ duration: 0.3, delay: 0.7 }} />
                             <motion.path d={`M${x} 64 V128`} stroke="#c39849" strokeWidth="6" strokeDasharray="10 25" strokeLinecap="round" animate={{ strokeDashoffset: [-35, 0] }} transition={{ repeat: Infinity, duration: 0.8, delay: 0.7 }} />
                           </React.Fragment>
                         ))}
                      </svg>
                   </div>
                </div>

                {/* --- LEVEL 02: DIRECTORS --- */}
                <div className="relative w-full max-w-7xl mb-32">
                   <div className="grid grid-cols-3 gap-12">
                      {leadershipData.directors.map((m, i) => (
                        <motion.div key={i} onHoverStart={() => setHoveredNode(m.id)} onHoverEnd={() => setHoveredNode(null)} className="bg-white p-5 border border-slate-100 shadow-xl w-full text-center z-10 group transition-transform hover:-translate-y-1">
                           <div className="aspect-[4/3] bg-slate-50 mb-6 overflow-hidden"><img src={m.image} alt={m.name} className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all" /></div>
                           <h4 className="text-sm font-black text-brand-navy uppercase tracking-tight mb-1">{m.name}</h4>
                           <p className="text-[8px] font-bold text-brand-gold uppercase tracking-widest">{m.role}</p>
                        </motion.div>
                      ))}
                   </div>
                   <div className="absolute top-full left-1/2 -translate-x-1/2 w-full h-32 pointer-events-none z-0">
                      <svg width="100%" height="100%" viewBox="0 0 1200 128" fill="none" preserveAspectRatio="none">
                         {[200, 600, 1000].map((x, i) => (
                           <React.Fragment key={i}>
                             <motion.path d={`M${x} 0 V64`} stroke="#cbd5e1" strokeWidth="2" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} transition={{ duration: 0.3, delay: 1.2 }} />
                             <motion.path d={`M${x} 0 V64`} stroke="#c39849" strokeWidth="5" strokeDasharray="12 24" animate={{ strokeDashoffset: [-36, 0] }} transition={{ repeat: Infinity, duration: 1, delay: 1.2 }} />
                           </React.Fragment>
                         ))}
                         <motion.path d="M150 64 H1050" stroke="#cbd5e1" strokeWidth="2" strokeOpacity="0.3" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} transition={{ duration: 0.4, delay: 1.5 }} />
                         {[150, 450, 750, 1050].map((x, i) => (
                           <React.Fragment key={i}>
                             <motion.path d={`M${x} 64 V128`} stroke="#cbd5e1" strokeWidth="2" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} transition={{ duration: 0.3, delay: 1.9 }} />
                             <motion.path d={`M${x} 64 V128`} stroke="#c39849" strokeWidth="4" strokeDasharray="8 20" animate={{ strokeDashoffset: [-28, 0] }} transition={{ repeat: Infinity, duration: 1, delay: 1.9 }} />
                           </React.Fragment>
                         ))}
                      </svg>
                   </div>
                </div>

                {/* --- LEVEL 03: CHIEFS --- */}
                <div className="relative w-full max-w-7xl mb-12">
                   <div className="grid grid-cols-4 gap-8">
                      {leadershipData.chiefs.map((m, i) => (
                        <motion.div key={i} className="bg-white p-4 border border-slate-100 shadow-lg w-full z-10 group transition-transform hover:-translate-y-1">
                           <div className="aspect-video bg-slate-50 mb-4 overflow-hidden"><img src={m.image} alt={m.name} className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all" /></div>
                           <h5 className="text-[11px] font-black text-brand-navy uppercase mb-1">{m.name}</h5>
                           <p className="text-[8px] font-bold text-slate-300 uppercase tracking-widest">{m.role}</p>
                        </motion.div>
                      ))}
                   </div>
                </div>

                {/* --- COMMAND ACTION --- */}
                <div className="mb-12 relative flex flex-col items-center w-full">
                   <motion.button 
                     whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setShowFullMandate(!showFullMandate)} 
                     className="bg-brand-navy text-white text-[10px] font-black px-16 py-6 uppercase tracking-[0.3em] flex items-center gap-6 hover:bg-brand-gold transition-colors z-20 shadow-2xl"
                   >
                      {showFullMandate ? 'COLLAPSE MANDATE' : 'VIEW FULL ADMINISTRATIVE MANDATE'} 
                      <ChevronDown size={16} className={`transition-transform duration-500 ${showFullMandate ? 'rotate-180' : ''}`} />
                   </motion.button>
                   
                   <AnimatePresence>
                      {showFullMandate && (
                        <div className="absolute top-full left-1/2 -translate-x-1/2 w-full h-32 pointer-events-none z-0">
                           <svg width="100%" height="100%" viewBox="0 0 1200 128" fill="none" preserveAspectRatio="none">
                              <motion.path d="M600 0 V64" stroke="#c39849" strokeWidth="3" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.3 }} />
                              <motion.path d="M600 0 V64" stroke="#c39849" strokeWidth="6" strokeDasharray="15 30" animate={{ strokeDashoffset: [-45, 0] }} transition={{ repeat: Infinity, duration: 0.8 }} />
                              <motion.path d="M120 64 H1080" stroke="#c39849" strokeWidth="2" strokeOpacity="0.4" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.4, delay: 0.3 }} />
                              {[120, 360, 600, 840, 1080].map((x, i) => (
                                <React.Fragment key={i}>
                                  <motion.path d={`M${x} 64 V128`} stroke="#c39849" strokeWidth="3" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.3, delay: 0.7 }} />
                                  <motion.path d={`M${x} 64 V128`} stroke="#c39849" strokeWidth="6" strokeDasharray="10 25" animate={{ strokeDashoffset: [-35, 0] }} transition={{ repeat: Infinity, duration: 0.8, delay: 0.7 }} />
                                </React.Fragment>
                              ))}
                           </svg>
                        </div>
                      )}
                   </AnimatePresence>
                </div>

                {/* --- LEVEL 04: TECHNICAL LEADS --- */}
                <AnimatePresence>
                  {showFullMandate && (
                    <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} className="w-full max-w-7xl mb-12 mt-24">
                       <div className="grid grid-cols-5 gap-6">
                          {leadershipData.leads.map((m, i) => (
                            <motion.div key={i} whileHover={{ y: -5 }} className="bg-white p-4 border border-slate-100 shadow-sm w-full text-center flex flex-col items-center group">
                               <div className="w-14 h-14 rounded-full p-1 border border-slate-100 mb-3 group-hover:border-brand-gold transition-colors">
                                  <div className="w-full h-full rounded-full overflow-hidden grayscale group-hover:grayscale-0 transition-all"><img src={m.image} alt={m.name} className="w-full h-full object-cover" /></div>
                               </div>
                               <h6 className="text-[9px] font-black text-brand-navy uppercase mb-1">{m.name}</h6>
                               <p className="text-[7px] font-bold text-slate-300 uppercase leading-tight">{m.role}</p>
                            </motion.div>
                          ))}
                       </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}

            {activeTab === 'departments' && (
              <motion.div key="departments" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="w-full max-w-7xl mx-auto">
                <div className="mb-20 border-l-4 border-brand-gold pl-8">
                  <h2 className="text-4xl font-black text-brand-navy uppercase tracking-tight mb-4">EXECUTIVE DEPARTMENTS</h2>
                  <p className="text-slate-500 max-w-2xl font-medium leading-relaxed">
                    Access formal schematics, operational directives, and administrative leads for the six pillars of Gelan Subcity's executive governance.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-slate-100">
                  {executiveDepartments.map((dept, i) => (
                    <motion.div 
                      key={dept.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.1 }}
                      className="p-10 border-r border-b border-slate-100 group hover:bg-slate-50/50 transition-all duration-500 relative overflow-hidden bg-white"
                    >
                      <div className="flex justify-between items-start mb-12">
                        <div>
                          <p className="text-[10px] font-bold text-slate-300 uppercase tracking-[0.3em] font-mono mb-2">CODE: {dept.id}</p>
                          <h3 className="text-xl font-black text-brand-navy uppercase tracking-tight group-hover:translate-x-1 transition-transform">{dept.name}</h3>
                        </div>
                        <div className="w-14 h-14 bg-brand-gold/10 flex items-center justify-center text-brand-gold rounded-sm group-hover:bg-brand-gold group-hover:text-white transition-all duration-500">
                          <dept.icon size={24} />
                        </div>
                      </div>
                      
                      <div className="mb-10">
                        <p className="text-[11px] font-black text-slate-300 uppercase tracking-widest mb-6">LEAD OFFICIAL</p>
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-slate-100 overflow-hidden border border-slate-200">
                            <img src={dept.leadImage} alt={dept.lead} className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500" />
                          </div>
                          <div>
                            <p className="text-sm font-black text-brand-navy leading-none mb-1">{dept.lead}</p>
                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{dept.leadRole}</p>
                          </div>
                        </div>
                      </div>

                      <div className="mb-12">
                        <p className="text-[11px] font-black text-slate-300 uppercase tracking-widest mb-6">TECHNICAL SCOPE</p>
                        <p className="text-sm text-slate-500 leading-relaxed font-medium line-clamp-3 h-16">
                          {dept.desc}
                        </p>
                      </div>

                      <div className="pt-8 border-t border-slate-100">
                        <button onClick={() => navigate('/blank')} className="flex items-center gap-3 text-[10px] font-black text-brand-gold uppercase tracking-[0.2em] group/btn">
                          {dept.linkText}
                          <ArrowRight size={14} className="group-hover/btn:translate-x-2 transition-transform" />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Directives Section */}
                <div className="mt-32 grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
                   <div className="relative aspect-[4/3] overflow-hidden group">
                      <div className="absolute inset-0 bg-brand-navy/20 z-10 group-hover:bg-transparent transition-all duration-700" />
                      <img 
                        src="https://images.unsplash.com/photo-1554232456-8727aae0cfa4?auto=format&fit=crop&q=80&w=2070" 
                        alt="Government Building" 
                        className="w-full h-full object-cover grayscale brightness-90 group-hover:grayscale-0 group-hover:scale-105 transition-all duration-1000"
                      />
                      <div className="absolute top-0 left-0 w-full h-full border-[20px] border-white z-20 pointer-events-none" />
                   </div>

                   <div className="relative">
                      <div className="w-12 h-1 bg-brand-gold mb-8" />
                      <h2 className="text-4xl font-black text-brand-navy uppercase tracking-tight mb-8">DIRECTIVES & ALIGNMENT</h2>
                      <p className="text-slate-500 font-medium leading-relaxed mb-12">
                        The Gelan Executive Framework ensures that every department operates under a unified technical schematic. Our commitment to administrative excellence is documented through open-access plans and policy headers available for public verification.
                      </p>

                      <div className="space-y-4">
                        {directives.map((dir) => (
                          <div key={dir.id} className="flex items-center justify-between p-6 border border-slate-100 hover:border-brand-gold/30 hover:shadow-xl transition-all group cursor-pointer bg-white">
                            <div onClick={() => navigate('/blank')} className="flex items-center justify-between w-full">
                              <div className="flex items-center gap-6">
                                <div className="w-12 h-12 flex items-center justify-center bg-slate-50 text-brand-gold group-hover:bg-brand-gold group-hover:text-white transition-all">
                                  <dir.icon size={18} />
                                </div>
                                <div>
                                  <h4 className="text-[11px] font-black text-brand-navy uppercase tracking-widest">{dir.title}</h4>
                                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">{dir.date}</p>
                                </div>
                              </div>
                              <Download size={16} className="text-slate-300 group-hover:text-brand-gold transition-colors" />
                            </div>
                          </div>
                        ))}
                      </div>
                   </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'policies' && (
              <motion.div key="policies" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="w-full max-w-7xl mx-auto">
                <div className="text-center mb-20">
                  <div className="flex items-center justify-center gap-4 mb-6">
                    <div className="w-12 h-px bg-brand-gold" />
                    <span className="text-[10px] font-black text-brand-gold uppercase tracking-[0.4em]">Official Repository</span>
                    <div className="w-12 h-px bg-brand-gold" />
                  </div>
                  <h2 className="text-6xl font-black text-brand-navy uppercase tracking-tight mb-6">Policies & Regulations</h2>
                  <p className="text-slate-500 max-w-3xl mx-auto font-medium leading-relaxed">
                    Access the official regulatory framework governing Gelan Subcity. All documents are authorized versions provided for public transparency and administrative compliance.
                  </p>
                </div>

                {/* Critical Update Card */}
                <div className="bg-white border border-slate-100 flex flex-col md:flex-row mb-12 group hover:border-brand-gold/50 transition-all duration-500 shadow-sm">
                   <div className="flex-1 p-12">
                      <div className="inline-block px-3 py-1 bg-brand-gold/10 text-brand-gold text-[9px] font-black uppercase tracking-widest mb-8">
                         CRITICAL UPDATE
                      </div>
                      <h3 className="text-4xl font-black text-brand-navy uppercase tracking-tight mb-6">
                         Smart Subcity Data Privacy Policy
                      </h3>
                      <p className="text-slate-500 font-medium leading-relaxed mb-12 max-w-xl">
                         Standardized procedures for cross-departmental data encryption and citizen digital identity protection protocols within the Gelan Subcity framework.
                      </p>
                      
                      <div className="flex gap-12 pt-8 border-t border-slate-100">
                         <div>
                            <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-2">LAST REVISION</p>
                            <p className="text-sm font-black text-brand-navy uppercase">14 Oct 2023</p>
                         </div>
                         <div>
                            <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-2">STATUS</p>
                            <p className="text-sm font-black text-brand-gold uppercase tracking-widest">MANDATORY</p>
                         </div>
                      </div>
                   </div>
                   <div className="w-full md:w-[45%] relative overflow-hidden bg-brand-navy min-h-[300px]">
                      <img 
                        src="https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=800" 
                        alt="Data Privacy" 
                        className="w-full h-full object-cover grayscale opacity-60 group-hover:grayscale-0 group-hover:scale-105 group-hover:opacity-100 transition-all duration-1000"
                      />
                   </div>
                </div>

                {/* Filter Bar */}
                <div className="bg-white border border-slate-100 p-2 flex flex-col md:flex-row items-center gap-2 mb-12 shadow-sm">
                   <div className="flex-1 flex items-center gap-4 px-6 border-r border-slate-100 py-4">
                      <Search size={18} className="text-slate-400" />
                      <input 
                        type="text" 
                        placeholder="Search by policy name, ID, or keyword..." 
                        className="w-full bg-transparent text-sm font-medium focus:outline-none"
                        value={policySearch}
                        onChange={(e) => { setPolicySearch(e.target.value); setCurrentPolicyPage(1); }}
                      />
                   </div>
                   <div className="px-6 flex items-center gap-4 py-4 min-w-[200px]">
                      <Filter size={18} className="text-slate-400" />
                      <select 
                        className="bg-transparent text-[11px] font-black uppercase tracking-widest focus:outline-none cursor-pointer w-full"
                        value={policyFilter}
                        onChange={(e) => { setPolicyFilter(e.target.value); setCurrentPolicyPage(1); }}
                      >
                         <option>ALL CATEGORIES</option>
                         <option>URBAN PLANNING</option>
                         <option>PUBLIC SERVICE</option>
                         <option>INFORMATION SECURITY</option>
                         <option>CLIMATE POLICY</option>
                      </select>
                   </div>
                   <button className="bg-brand-navy text-white text-[11px] font-black px-12 py-5 uppercase tracking-[0.2em] hover:bg-brand-gold transition-colors">
                      FILTER
                   </button>
                </div>

                {/* Table */}
                <div className="bg-white border border-slate-100 shadow-xl overflow-hidden mb-12">
                   <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                      <h3 className="text-lg font-black text-brand-navy uppercase tracking-tight">Active Regulatory Instruments</h3>
                      <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">TOTAL ENTRIES: {filteredPolicies.length}</span>
                   </div>
                   
                   <div className="overflow-x-auto">
                      <table className="w-full text-left">
                         <thead>
                            <tr className="border-b border-slate-100">
                               <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">DOCUMENT ID</th>
                               <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">POLICY TITLE</th>
                               <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">CATEGORY</th>
                               <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">STATUS</th>
                               <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">ACTIONS</th>
                            </tr>
                         </thead>
                         <tbody className="divide-y divide-slate-100">
                            {currentPolicies.map((policy) => (
                               <tr key={policy.id} className="hover:bg-slate-50 transition-colors group">
                                  <td className="px-8 py-8 text-[11px] font-bold text-slate-400 font-mono">{policy.id}</td>
                                  <td className="px-8 py-8">
                                     <div className="flex items-start gap-4">
                                        <div className="w-1 h-6 bg-brand-gold mt-1" />
                                        <div>
                                           <h4 className="text-base font-black text-brand-navy uppercase tracking-tight mb-1">{policy.title}</h4>
                                           <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{policy.updateInfo}</p>
                                        </div>
                                     </div>
                                  </td>
                                  <td className="px-8 py-8">
                                     <span className="px-3 py-1 bg-brand-navy text-white text-[9px] font-black uppercase tracking-widest">
                                        {policy.category}
                                     </span>
                                  </td>
                                  <td className="px-8 py-8">
                                     <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-emerald-500" />
                                        <span className="px-4 py-1.5 bg-orange-100 text-orange-900 text-[10px] font-black uppercase tracking-widest rounded-full">
                                           {policy.status}
                                        </span>
                                     </div>
                                  </td>
                                  <td className="px-8 py-8 text-right">
                                     <button onClick={() => navigate('/blank')} className="flex items-center gap-3 text-[10px] font-black text-brand-navy uppercase tracking-widest hover:text-brand-gold transition-colors ml-auto group/dl">
                                        <Download size={14} className="group-hover/dl:translate-y-1 transition-transform" />
                                        DOWNLOAD PDF
                                     </button>
                                  </td>
                               </tr>
                            ))}
                         </tbody>
                      </table>
                   </div>

                   <div className="p-8 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        Showing {filteredPolicies.length === 0 ? 0 : (currentPolicyPage - 1) * itemsPerPagePolicies + 1} to {Math.min(currentPolicyPage * itemsPerPagePolicies, filteredPolicies.length)} of {filteredPolicies.length} entries
                      </p>
                      <div className="flex gap-2">
                         <button 
                           onClick={() => setCurrentPolicyPage(prev => Math.max(1, prev - 1))}
                           disabled={currentPolicyPage === 1}
                           className="px-6 py-3 border border-slate-200 text-[10px] font-black uppercase tracking-widest hover:bg-white transition-all disabled:opacity-50"
                         >PREVIOUS</button>
                         {Array.from({ length: totalPolicyPages }).map((_, i) => (
                           <button 
                             key={i}
                             onClick={() => setCurrentPolicyPage(i + 1)}
                             className={`px-6 py-3 ${currentPolicyPage === i + 1 ? 'bg-brand-navy text-white' : 'border border-slate-200 hover:bg-white'} text-[10px] font-black uppercase tracking-widest transition-all`}
                           >{i + 1}</button>
                         ))}
                         <button 
                           onClick={() => setCurrentPolicyPage(prev => Math.min(totalPolicyPages, prev + 1))}
                           disabled={currentPolicyPage === totalPolicyPages}
                           className="px-6 py-3 border border-slate-200 text-[10px] font-black uppercase tracking-widest hover:bg-white transition-all disabled:opacity-50"
                         >NEXT</button>
                      </div>
                   </div>
                </div>

                {/* Footer Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-24">
                   {policyFooterCards.map((card, i) => (
                      <div key={i} className="bg-white p-10 border border-slate-100 hover:border-brand-gold/30 hover:shadow-2xl transition-all group">
                         <div className="w-12 h-12 flex items-center justify-center text-brand-gold mb-8 group-hover:scale-110 transition-transform">
                            <card.icon size={32} strokeWidth={1.5} />
                         </div>
                         <h3 className="text-xl font-black text-brand-navy uppercase tracking-tight mb-6">{card.title}</h3>
                         <p className="text-sm text-slate-500 font-medium leading-relaxed">
                            {card.desc}
                         </p>
                      </div>
                   ))}
                </div>
              </motion.div>
            )}

            {activeTab === 'plans' && (
              <motion.div
                key="plans"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="w-full"
              >
                {/* Header */}
                <div className="mb-16">
                   <p className="text-[10px] font-black text-brand-gold uppercase tracking-[0.4em] mb-4">GOVERNANCE TRANSPARENCY FRAMEWORK</p>
                   <h2 className="text-5xl font-black text-brand-navy uppercase tracking-tight mb-6">Strategic Initiatives Dashboard</h2>
                   <p className="text-slate-500 max-w-2xl font-medium leading-relaxed">
                      Monitor the real-time progress of Subcity development pillars. Our 2024-2030 roadmap prioritizes sustainable infrastructure, economic resilience, and citizen-centric digital services.
                   </p>
                </div>

                {/* Pillars Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
                   {/* Pillar 01 - Large */}
                   <div className="lg:col-span-8 bg-white border border-slate-100 flex flex-col md:flex-row overflow-hidden group hover:border-brand-gold/30 transition-all">
                      <div className="md:w-1/2 relative overflow-hidden bg-brand-navy">
                         <img 
                           src={strategicPillars[0].image} 
                           alt="Infrastructure" 
                           className="w-full h-full object-cover grayscale opacity-60 group-hover:scale-105 group-hover:opacity-100 transition-all duration-1000"
                         />
                      </div>
                      <div className="md:w-1/2 p-10 flex flex-col justify-between">
                         <div>
                            <div className="flex items-center justify-between mb-8">
                               <span className="text-[9px] font-black text-brand-navy bg-slate-100 px-3 py-1 uppercase tracking-widest">PILLAR 01 / INFRASTRUCTURE</span>
                               <span className="text-[9px] font-black text-brand-gold uppercase tracking-widest">{strategicPillars[0].status}</span>
                            </div>
                            <h3 className="text-3xl font-black text-brand-navy uppercase tracking-tight mb-6">{strategicPillars[0].title}</h3>
                            <p className="text-sm text-slate-500 leading-relaxed mb-8">{strategicPillars[0].desc}</p>
                         </div>
                         <div>
                            <div className="mb-8">
                               <div className="flex justify-between items-end mb-2">
                                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">CUMULATIVE PROGRESS</span>
                                  <span className="text-xs font-black text-brand-navy">{strategicPillars[0].progress}%</span>
                               </div>
                               <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                                  <motion.div 
                                    initial={{ width: 0 }}
                                    whileInView={{ width: `${strategicPillars[0].progress}%` }}
                                    className="h-full bg-brand-gold"
                                  />
                               </div>
                            </div>
                            <button onClick={() => navigate('/blank')} className="flex items-center gap-3 text-[10px] font-black text-brand-navy uppercase tracking-widest group/btn">
                               VIEW BLUEPRINT <ArrowRight size={14} className="group-hover/btn:translate-x-1 transition-transform" />
                            </button>
                         </div>
                      </div>
                   </div>

                   {/* Pillar 02 */}
                   <div className="lg:col-span-4 bg-white border border-slate-100 p-10 flex flex-col justify-between hover:border-brand-gold/30 transition-all">
                      <div>
                         <span className="text-[9px] font-black text-brand-navy bg-slate-100 px-3 py-1 uppercase tracking-widest mb-8 inline-block">PILLAR 02 / FISCAL</span>
                         <h3 className="text-2xl font-black text-brand-navy uppercase tracking-tight mb-6">{strategicPillars[1].title}</h3>
                         <p className="text-sm text-slate-500 leading-relaxed mb-8">{strategicPillars[1].desc}</p>
                         <div className="bg-brand-navy/5 p-4 border-l-2 border-brand-gold flex items-center gap-3 mb-8">
                            <ShieldCheck size={18} className="text-brand-gold" />
                            <span className="text-[9px] font-black text-brand-navy uppercase tracking-widest">{strategicPillars[1].status}</span>
                         </div>
                      </div>
                      <div>
                         <div className="mb-8">
                            <div className="flex justify-between items-end mb-2">
                               <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">PHASE STATUS</span>
                               <span className="text-xs font-black text-brand-navy">{strategicPillars[1].progress}%</span>
                            </div>
                            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                               <motion.div 
                                 initial={{ width: 0 }}
                                 whileInView={{ width: `${strategicPillars[1].progress}%` }}
                                 className="h-full bg-brand-navy"
                               />
                            </div>
                         </div>
                         <button onClick={() => navigate('/blank')} className="w-full py-4 border border-slate-200 text-[10px] font-black text-brand-navy uppercase tracking-widest hover:border-brand-gold transition-colors">
                            {strategicPillars[1].actionText}
                         </button>
                      </div>
                   </div>
                </div>

                {/* Lower Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-24">
                   {/* Pillar 03 */}
                   <div className="lg:col-span-4 bg-white border border-slate-100 p-10 flex flex-col justify-between hover:border-brand-gold/30 transition-all">
                      <div>
                         <span className="text-[9px] font-black text-brand-navy bg-slate-100 px-3 py-1 uppercase tracking-widest mb-8 inline-block">PILLAR 03 / ECOLOGY</span>
                         <h3 className="text-2xl font-black text-brand-navy uppercase tracking-tight mb-6">Sustainable Mobility</h3>
                         <p className="text-sm text-slate-500 leading-relaxed mb-8">Deployment of the low-emission transit network and expansion of 15-minute neighborhood connectivity.</p>
                         
                         <div className="grid grid-cols-2 gap-4 mb-8">
                            <div className="bg-slate-50 p-6 text-center">
                               <p className="text-2xl font-black text-brand-navy mb-1">42km</p>
                               <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">BIKE LANES</p>
                            </div>
                            <div className="bg-slate-50 p-6 text-center">
                               <p className="text-2xl font-black text-brand-navy mb-1">12</p>
                               <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">EV STATIONS</p>
                            </div>
                         </div>
                      </div>
                      <div>
                         <div className="mb-8">
                            <div className="flex justify-between items-end mb-2">
                               <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">PILOT COMPLETION</span>
                               <span className="text-xs font-black text-brand-navy">45%</span>
                            </div>
                            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                               <motion.div 
                                 initial={{ width: 0 }}
                                 whileInView={{ width: '45%' }}
                                 className="h-full bg-emerald-500"
                               />
                            </div>
                         </div>
                         <button className="w-full py-4 border border-slate-200 text-[10px] font-black text-brand-navy uppercase tracking-widest hover:border-brand-gold transition-colors">
                            TRACK IMPACT
                         </button>
                      </div>
                   </div>

                   {/* Pillar 04 */}
                   <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-0 border border-slate-100 overflow-hidden">
                      <div className="p-10 bg-white flex flex-col justify-between">
                         <div>
                            <span className="text-[9px] font-black text-brand-navy bg-slate-100 px-3 py-1 uppercase tracking-widest mb-8 inline-block">PILLAR 04 / SERVICE</span>
                            <div className="space-y-6 mb-12">
                               {serviceTasks.map((task, idx) => (
                                  <div key={idx} className="flex justify-between items-center py-4 border-b border-slate-50">
                                     <span className="text-sm font-bold text-brand-navy">{task.label}</span>
                                     <span className={`text-[9px] font-black tracking-widest ${task.status === 'COMPLETE' ? 'text-emerald-500' : task.status === 'IN PROGRESS' ? 'text-brand-gold' : 'text-slate-300'}`}>
                                        {task.status}
                                     </span>
                                  </div>
                               ))}
                            </div>
                         </div>
                         <button className="flex items-center gap-3 text-[10px] font-black text-brand-navy uppercase tracking-widest group/arch">
                            EXPLORE ARCHITECTURE <ArrowRight size={14} className="group-hover/arch:translate-x-1 transition-transform" />
                         </button>
                      </div>
                      
                      {/* Dark Feature Card */}
                      <div className="bg-brand-navy p-12 relative overflow-hidden flex flex-col justify-between">
                         <div className="absolute top-0 right-0 w-32 h-32 opacity-10">
                            <Cpu size={128} className="text-white" />
                         </div>
                         <div>
                            <p className="text-[9px] font-black text-brand-gold uppercase tracking-[0.4em] mb-4">TECH STACK 2.4</p>
                            <h3 className="text-3xl font-black text-white uppercase tracking-tight mb-6">Digital One-Stop Governance</h3>
                            <p className="text-sm text-slate-400 leading-relaxed mb-12">Unifying all subcity services under a single, encrypted digital identity for seamless permit applications.</p>
                         </div>
                         <div className="flex gap-6">
                            <div className="w-10 h-10 border border-white/10 flex items-center justify-center text-slate-500 hover:text-brand-gold transition-colors">
                               <ShieldCheck size={18} />
                            </div>
                            <div className="w-10 h-10 border border-white/10 flex items-center justify-center text-slate-500 hover:text-brand-gold transition-colors">
                               <Globe size={18} />
                            </div>
                            <div className="w-10 h-10 border border-white/10 flex items-center justify-center text-slate-500 hover:text-brand-gold transition-colors">
                               <Database size={18} />
                            </div>
                         </div>
                      </div>
                   </div>
                </div>

                {/* Footer Section */}
                <div className="bg-slate-50/50 border border-slate-100 p-12">
                   <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                      <div className="lg:col-span-4">
                         <h4 className="text-[10px] font-black text-slate-300 uppercase tracking-[0.4em] mb-4">PLANNING RESOURCES</h4>
                         <p className="text-xs text-slate-500 leading-relaxed mb-6">All strategic documents are drafted in compliance with the Federal Administrative Act and undergo quarterly independent auditing.</p>
                         <button className="flex items-center gap-3 text-[10px] font-black text-brand-navy uppercase tracking-widest border-b border-brand-navy pb-1">
                            DOWNLOAD FULL PDFS <Download size={12} />
                         </button>
                      </div>
                      <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-6">
                         {resourceCards.map((card, idx) => (
                            <div key={idx} className="bg-white p-8 border border-slate-100 hover:shadow-lg transition-all">
                               <card.icon size={20} className="text-brand-gold mb-4" />
                               <h5 className="text-sm font-black text-brand-navy uppercase tracking-tight mb-2">{card.title}</h5>
                               <p className="text-[10px] text-slate-500 leading-relaxed">{card.desc}</p>
                            </div>
                         ))}
                      </div>
                   </div>
                </div>
              </motion.div>
            )}
            {activeTab === 'reports' && (
              <motion.div
                key="reports"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="w-full"
              >
                {/* Header */}
                <div className="mb-16 border-l-4 border-brand-gold pl-8 py-2">
                   <h2 className="text-4xl font-black text-brand-navy uppercase tracking-tight mb-4">Reports & Publications</h2>
                   <p className="text-slate-500 max-w-2xl font-medium leading-relaxed">
                      Official repository of the Gelan Subcity Government. Access audited financial statements, annual administrative reports, and strategic infrastructure blueprints for public review.
                   </p>
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center justify-between gap-6 mb-12 bg-slate-50/50 p-6 border border-slate-100 rounded-sm">
                   <div className="flex items-center gap-12">
                      <div>
                         <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">FISCAL YEAR</p>
                         <button className="flex items-center gap-3 text-sm font-black text-brand-navy uppercase tracking-tight">
                            2024 <ChevronDown size={14} className="text-brand-gold" />
                         </button>
                      </div>
                      <div className="h-10 w-px bg-slate-200" />
                      <div>
                         <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">DEPARTMENT</p>
                         <button className="flex items-center gap-3 text-sm font-black text-brand-navy uppercase tracking-tight">
                            All Divisions <ChevronDown size={14} className="text-brand-gold" />
                         </button>
                      </div>
                   </div>
                   <button className="flex items-center gap-3 px-6 py-3 bg-white border border-slate-200 text-[10px] font-black text-slate-400 uppercase tracking-widest hover:border-brand-gold hover:text-brand-navy transition-all">
                      <Filter size={14} />
                      ADVANCED FILTERS
                   </button>
                </div>

                {/* Core Administrative Documents */}
                <div className="mb-20">
                   <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.4em] mb-8">CORE ADMINISTRATIVE DOCUMENTS</p>
                   <div className="space-y-4">
                      {reports.map((report, idx) => (
                         <div key={idx} className="bg-white border border-slate-100 p-6 flex items-center justify-between group hover:border-brand-gold/30 hover:shadow-xl transition-all">
                            <div className="flex items-center gap-8">
                               <div className="w-14 h-14 bg-brand-navy flex items-center justify-center text-brand-gold shadow-lg group-hover:scale-110 transition-transform">
                                  <report.icon size={24} strokeWidth={1.5} />
                               </div>
                               <div>
                                  <h4 className="text-lg font-black text-brand-navy uppercase tracking-tight mb-1">{report.title}</h4>
                                  <div className="flex items-center gap-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                     <span>PUBLISHED: {report.date}</span>
                                     <span className="w-1 h-1 bg-slate-300 rounded-full" />
                                     <span>{report.format}</span>
                                     <span className="w-1 h-1 bg-slate-300 rounded-full" />
                                     <span>ID: {report.id}</span>
                                  </div>
                               </div>
                            </div>
                            <div className="flex items-center gap-8">
                               <button className="text-slate-300 hover:text-brand-navy transition-colors">
                                  <Eye size={20} />
                                </button>
                               <button className="flex items-center gap-3 px-8 py-4 bg-brand-navy text-white text-[10px] font-black uppercase tracking-widest hover:bg-brand-gold transition-colors">
                                  <Download size={14} />
                                  DOWNLOAD
                               </button>
                            </div>
                         </div>
                      ))}
                   </div>
                </div>

                {/* Mid Section Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-24">
                   {/* Strategic Plan Card */}
                   <div className="relative group overflow-hidden bg-brand-navy min-h-[400px] flex items-end p-12">
                      <img 
                        src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80&w=800" 
                        alt="Vision 2030" 
                        className="absolute inset-0 w-full h-full object-cover opacity-40 grayscale group-hover:scale-105 transition-transform duration-1000"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-brand-navy via-brand-navy/50 to-transparent" />
                      <div className="relative z-10 w-full">
                         <p className="text-[10px] font-black text-brand-gold uppercase tracking-[0.4em] mb-4">LATEST STRATEGIC PLAN</p>
                         <h3 className="text-4xl font-black text-white uppercase tracking-tight mb-8 max-w-md">Gelan Vision 2030: Urban Expansion</h3>
                         <button className="px-8 py-4 border border-white/20 text-[10px] font-black text-white uppercase tracking-widest hover:bg-white hover:text-brand-navy transition-all">
                            READ PUBLICATION
                         </button>
                      </div>
                   </div>

                   {/* Transparency Index */}
                   <div className="bg-slate-50 border border-slate-100 p-12">
                      <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-8">METADATA INSIGHTS</p>
                      <h3 className="text-2xl font-black text-brand-navy uppercase tracking-tight italic mb-6">Institutional Transparency Index</h3>
                      <p className="text-sm text-slate-500 font-medium leading-relaxed mb-12">
                         Our commitment to transparency ensures 98% of all subcity records are digitized and available for public download within 14 days of filing.
                      </p>
                      
                      <div className="relative pt-12 border-t border-slate-200">
                         <div className="flex justify-between items-end mb-4">
                            <div className="h-1 w-full bg-slate-200 rounded-full overflow-hidden">
                               <motion.div 
                                 initial={{ width: 0 }}
                                 whileInView={{ width: '98%' }}
                                 transition={{ duration: 1.5, ease: "easeOut" }}
                                 className="h-full bg-brand-gold"
                               />
                            </div>
                            <span className="ml-6 text-xs font-black text-brand-navy">98%</span>
                         </div>
                      </div>
                   </div>
                </div>

                {/* Policy Bulletins */}
                <div className="mb-32">
                   <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.4em] mb-8">QUARTERLY POLICY BULLETINS</p>
                   <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                      {bulletins.map((bulletin, idx) => (
                         <div key={idx} className="bg-white border border-slate-100 p-10 hover:border-brand-gold/30 transition-all group">
                            <h4 className="text-xl font-black text-brand-navy uppercase tracking-tight mb-2">{bulletin.title}</h4>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-8">{bulletin.date}</p>
                            <div className="w-10 h-10 bg-slate-50 flex items-center justify-center text-slate-300 group-hover:text-brand-gold transition-colors">
                               <FileText size={20} />
                            </div>
                         </div>
                      ))}
                   </div>
                </div>

                {/* Footer Cert Section */}
                <div className="border-t border-slate-100 pt-20 pb-12 flex flex-col items-center text-center">
                   <div className="w-12 h-12 bg-brand-gold/10 flex items-center justify-center text-brand-gold mb-8 rounded-full">
                      <ShieldCheck size={28} />
                   </div>
                   <h3 className="text-3xl font-black text-brand-navy uppercase tracking-tight mb-4">Certified Public Records</h3>
                   <p className="text-sm text-slate-400 font-medium mb-12 max-w-xl">
                      All publications on this portal are digitally signed and verifiable via the National Registry of Public Service.
                   </p>
                   <div className="flex items-center gap-12 text-slate-400">
                      <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest">
                         <Lock size={14} />
                         ENCRYPTED
                      </div>
                      <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest">
                         <BarChart3 size={14} />
                         AUTHENTICATED
                      </div>
                      <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest">
                         <Globe size={14} />
                         OPEN ACCESS
                      </div>
                   </div>
                </div>
              </motion.div>
            )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Leadership;
