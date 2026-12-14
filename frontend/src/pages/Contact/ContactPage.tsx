import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Phone, 
  Mail, 
  MapPin, 
  Clock, 
  Send,
  HelpCircle,
  Globe,
  ChevronRight,
  Upload,
  Building2,
  Shield,
  Landmark,
  ArrowUpRight,
  ExternalLink,
  MessageSquare,
  Search,
  CheckCircle2,
  Facebook,
  Twitter,
  Linkedin,
  ChevronDown
} from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';

const ContactPage = () => {
  const navigate = useNavigate();
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState('land');
  const [classification, setClassification] = useState('general');

  const faqs = [
    { 
      q: 'How do I renew my business license?', 
      a: 'Renewals can be processed through the Citizen Portal "Services" tab or at the Revenue Office. You will need your current license ID and valid identification.' 
    },
    { 
      q: 'Where is the nearest health center?', 
      a: 'The Gelan Primary Health Center is located in District 02, approximately 500m from the Central Administration Hub. It operates 24/7 for emergencies.' 
    },
    { 
      q: 'Timeline for property tax appeals?', 
      a: 'All property tax appeals must be formally submitted within 30 days of the assessment notice issuance date via the Official Inquiry form.' 
    },
    { 
      q: 'Grievance redressal mechanism?', 
      a: 'Formal grievances are routed through the Ombudsman Office. You can initiate a case by selecting "Citizen Feedback" in the inquiry classification below.' 
    }
  ];

  const departments = {
    land: [
      { name: 'Land Registry', desc: 'Title deeds and zoning.', link: '#' },
      { name: 'Urban Planning', desc: 'Building permits.', link: '#' },
      { name: 'Surveying Unit', desc: 'Mapping and boundaries.', link: '#' },
      { name: 'Legal Land Office', desc: 'Public easements.', link: '#' },
    ],
    revenue: [
      { name: 'Tax Assessment', desc: 'Evaluations.', link: '#' },
      { name: 'Collection Hub', desc: 'Payment processing.', link: '#' },
      { name: 'Audit Office', desc: 'Verification.', link: '#' },
    ],
    health: [
      { name: 'Public Health', desc: 'Clinic management.', link: '#' },
      { name: 'Sanitation', desc: 'Waste management.', link: '#' },
    ],
    social: [
      { name: 'Citizen Welfare', desc: 'Support programs.', link: '#' },
      { name: 'Education Dept', desc: 'School oversight.', link: '#' },
    ]
  };

  return (
    <div className="bg-white min-h-screen font-sans selection:bg-brand-gold selection:text-brand-navy">
      
      {/* 1. INSTITUTIONAL HERO SECTION */}
      <section className="pt-12 pb-16 border-b border-slate-100 relative overflow-hidden bg-white">
        {/* Technical Grid Background */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none z-0" 
             style={{ backgroundImage: 'linear-gradient(#112240 1px, transparent 1px), linear-gradient(90deg, #112240 1px, transparent 1px)', backgroundSize: '40px 40px' }}>
        </div>
        
        {/* Technical Background Accents */}
        <div className="absolute top-0 right-0 w-1/3 h-full bg-slate-50/50 -skew-x-12 translate-x-20 pointer-events-none"></div>
        <div className="absolute top-1/2 left-0 w-64 h-64 bg-brand-gold/5 blur-[120px] rounded-full pointer-events-none"></div>

        <div className="container-custom relative z-10">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-20">
            <div className="max-w-2xl">
              <motion.h1 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-4xl md:text-5xl font-display font-black text-brand-navy mb-6 leading-[1.1] tracking-tight"
              >
                Get in Touch with Gelan <br />
                <span className="text-brand-gold">Subcity Administration</span>
              </motion.h1>
              <div className="flex gap-4 items-start border-l-2 border-brand-gold pl-6">
                <p className="text-sm text-slate-500 max-w-2xl leading-relaxed font-medium">
                  Our administrative services are designed for absolute efficiency. Connect with our departments for support, inquiries, or regulatory assistance through our high-performance governance channels.
                </p>
              </div>
            </div>

            {/* CITIZEN RESPONSE HUB - CONTACT SPECIFIC */}
            <div className="relative w-full lg:w-[500px] h-[450px] hidden lg:block overflow-hidden group border-r-4 border-brand-gold">
               {/* Base Communication Image */}
               <div className="absolute inset-0 z-0">
                  <img 
                    src="https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=1200" 
                    alt="Administrative Support Center" 
                    className="w-full h-full object-cover grayscale brightness-[0.6] contrast-125 transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-brand-navy/40 mix-blend-multiply"></div>
               </div>

               {/* Technical Communication Grid */}
               <div className="absolute inset-0 z-10 opacity-30 pointer-events-none" 
                    style={{ backgroundImage: 'radial-gradient(#c39849 0.5px, transparent 0.5px)', backgroundSize: '20px 20px' }}>
               </div>

               {/* Live Channel Metrics Sidebar */}
               <div className="absolute right-0 top-0 bottom-0 w-28 bg-brand-navy/95 backdrop-blur-md z-20 p-5 flex flex-col justify-between border-l border-white/5">
                  <div className="space-y-8">
                     <div className="flex flex-col items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.5)]"></div>
                        <span className="text-[7px] font-black text-emerald-500 uppercase tracking-widest">Active</span>
                     </div>
                     <div className="space-y-6">
                        {[
                           { Icon: Phone, label: 'VOICE', val: '8080' },
                           { Icon: Mail, label: 'MAIL', val: '24H' },
                           { Icon: Send, label: 'DIRECT', val: 'LIVE' }
                        ].map((chan, i) => (
                           <div key={i} className="text-center">
                              <chan.Icon size={14} className="text-brand-gold mx-auto mb-2 opacity-60" />
                              <p className="text-[7px] font-bold text-white/40 uppercase mb-1">{chan.label}</p>
                              <p className="text-[9px] font-black text-white uppercase tracking-tighter">{chan.val}</p>
                           </div>
                        ))}
                     </div>
                  </div>
                  <div className="text-[7px] font-black text-brand-gold uppercase tracking-[0.3em] rotate-90 origin-right -translate-x-6 whitespace-nowrap opacity-40">
                     GELAN RESPONSE SYSTEM
                  </div>
               </div>

               {/* Support Status Badge */}
               <div className="absolute left-10 top-1/2 -translate-y-1/2 z-30">
                  <div className="bg-white/95 p-8 border-l-4 border-brand-gold shadow-2xl max-w-[220px]">
                     <p className="text-[9px] font-black text-brand-gold uppercase tracking-[0.4em] mb-3">Service Protocol</p>
                     <h3 className="text-sm font-black text-brand-navy uppercase tracking-widest leading-snug mb-4">
                        Citizen Response <br /> & Support Center
                     </h3>
                     <div className="flex items-center gap-2 text-[8px] font-bold text-slate-400 uppercase tracking-widest border-t border-slate-100 pt-3">
                        <Shield size={10} /> Certified Secure Hub
                     </div>
                  </div>
               </div>

               {/* Data Stream Animation */}
               <motion.div 
                 animate={{ opacity: [0.1, 0.3, 0.1] }}
                 transition={{ duration: 4, repeat: Infinity }}
                 className="absolute bottom-6 left-10 right-32 text-[7px] font-mono text-brand-gold uppercase tracking-[0.5em] z-40"
               >
                  {"&gt;&gt;&gt;"} ESTABLISHING SECURE CONNECTION ... CHANNEL_GS_ADMIN_ALPHA {"&gt;&gt;&gt;"}
               </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. OFFICIAL INFO CARDS */}
      <section className="py-16 bg-slate-50/30">
        <div className="container-custom">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Headquarters Card */}
            <motion.div 
              whileHover={{ y: -3 }}
              className="bg-white p-8 shadow-[0_4px_20px_rgba(0,0,0,0.03)] hover:shadow-premium transition-all relative group overflow-hidden"
            >
              <div className="w-10 h-10 bg-slate-50 flex items-center justify-center mb-6">
                <MapPin size={18} className="text-brand-navy" />
              </div>
              <h3 className="text-sm font-black text-brand-navy uppercase tracking-tight mb-2">Official Headquarters</h3>
              <p className="text-[12px] text-slate-500 leading-relaxed mb-6">
                123 Governance Way, Smart Hub District, <br />
                Gelan Subcity, Ethiopia.
              </p>
              <Link to="/blank" className="flex items-center gap-2 text-[9px] font-black text-brand-gold uppercase tracking-[0.2em] group-hover:gap-3 transition-all">
                View on Map <ArrowUpRight size={12} />
              </Link>
            </motion.div>

            {/* PR Card */}
            <motion.div 
              whileHover={{ y: -3 }}
              className="bg-white p-8 shadow-[0_4px_20px_rgba(0,0,0,0.03)] hover:shadow-premium transition-all relative group overflow-hidden"
            >
              <div className="w-10 h-10 bg-slate-50 flex items-center justify-center mb-6 font-display text-lg font-black text-brand-navy">@</div>
              <h3 className="text-sm font-black text-brand-navy uppercase tracking-tight mb-2">Public Relations</h3>
              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-3">
                  <Mail size={14} className="text-brand-gold" />
                  <span className="text-[12px] font-bold text-slate-600">info@gelancity.gov.et</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail size={14} className="text-brand-gold" />
                  <span className="text-[12px] font-bold text-slate-600">media@gelancity.gov.et</span>
                </div>
              </div>
            </motion.div>

            {/* Hotline Card */}
            <motion.div 
              whileHover={{ y: -3 }}
              className="bg-white p-8 shadow-[0_4px_20px_rgba(0,0,0,0.03)] hover:shadow-premium transition-all relative group"
            >
              <div className="absolute top-4 right-4 flex items-center gap-2 px-2 py-0.5 bg-emerald-50 border border-emerald-100">
                <div className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse"></div>
                <span className="text-[7px] font-black text-emerald-600 uppercase tracking-widest">Active</span>
              </div>
              <div className="w-10 h-10 bg-slate-50 flex items-center justify-center mb-6">
                <Phone size={18} className="text-brand-navy" />
              </div>
              <h3 className="text-sm font-black text-brand-navy uppercase tracking-tight mb-2">Citizen Hotline</h3>
              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-2xl font-black text-brand-navy">8080</span>
                <span className="text-[8px] font-bold text-brand-gold uppercase tracking-widest">[ Toll Free ]</span>
              </div>
              <p className="text-sm font-bold text-slate-400 tracking-tight">+251 112 345 678</p>
            </motion.div>

          </div>
        </div>
      </section>

      {/* 3. DEPARTMENTAL DIRECTORY */}
      <section className="py-20 border-t border-slate-100">
        <div className="container-custom">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <p className="text-brand-gold font-bold uppercase tracking-[0.5em] text-[9px] mb-3">Architectural Structure</p>
              <h2 className="text-2xl font-black text-brand-navy font-display uppercase tracking-tight">Departmental Directory</h2>
            </div>
            
            {/* Tabs */}
            <div className="flex bg-slate-50 p-1 rounded-sm border border-slate-100">
              {[
                { id: 'land', label: 'Land' },
                { id: 'revenue', label: 'Revenue' },
                { id: 'health', label: 'Health' },
                { id: 'social', label: 'Social' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-5 py-2 text-[9px] font-black uppercase tracking-widest transition-all ${
                    activeTab === tab.id 
                    ? 'bg-brand-navy text-white' 
                    : 'text-slate-400 hover:text-brand-navy'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div 
              key={activeTab}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.2 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
            >
              {departments[activeTab as keyof typeof departments].map((dept, i) => (
                <div key={i} className="bg-white border-b border-slate-50 p-6 hover:border-brand-gold/20 transition-all group shadow-[0_2px_15px_rgba(0,0,0,0.02)] hover:shadow-md">
                  <h4 className="text-xs font-bold text-brand-navy mb-2">{dept.name}</h4>
                  <p className="text-[10px] text-slate-500 leading-relaxed mb-4">
                    {dept.desc}
                  </p>
                  <Link to="/blank" className="flex items-center gap-2 text-[8px] font-black text-brand-gold uppercase tracking-widest">
                    Access <ArrowUpRight size={10} />
                  </Link>
                </div>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* 4. FAQ & INQUIRY FORM */}
      <section className="py-20 bg-slate-50 relative overflow-hidden">
        {/* Decorative Grid */}
        <div className="absolute inset-0 opacity-[0.02] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#112240 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>

        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
            
            {/* Left: FAQ Matrix */}
            <div className="lg:col-span-5 space-y-12">
              <div>
                <p className="text-brand-gold font-bold uppercase tracking-[0.5em] text-[9px] mb-3">Knowledge Matrix</p>
                <h2 className="text-2xl font-black text-brand-navy font-display uppercase tracking-tight mb-8">Frequently Asked Questions</h2>
                
                <div className="space-y-3">
                  {faqs.map((faq, i) => (
                    <div key={i} className="bg-white border border-slate-200 overflow-hidden">
                      <button 
                        onClick={() => setOpenFaq(openFaq === i ? null : i)}
                        className="w-full flex items-center justify-between p-4 text-left hover:bg-slate-50 transition-colors"
                      >
                        <span className="text-[13px] font-bold text-brand-navy leading-tight pr-4">{faq.q}</span>
                        <ChevronRight 
                          size={14} 
                          className={`text-brand-gold transition-transform duration-300 ${openFaq === i ? 'rotate-90' : ''}`} 
                        />
                      </button>
                      <AnimatePresence>
                        {openFaq === i && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="px-4 pb-4"
                          >
                            <p className="text-[12px] text-slate-500 leading-relaxed border-t border-slate-50 pt-3">
                              {faq.a}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ))}
                </div>
              </div>

              {/* Social Governance Hub */}
              <div className="pt-10 border-t border-slate-200">
                <div className="flex items-center gap-3 mb-6">
                   <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                   <p className="text-[10px] text-brand-navy font-black uppercase tracking-[0.3em]">Social Governance Hub</p>
                </div>
                
                <div className="flex gap-4">
                  {[
                    { Icon: Facebook, label: 'Facebook', color: 'text-[#1877F2]', hoverBg: 'hover:bg-[#1877F2]' },
                    { Icon: Twitter, label: 'Twitter / X', color: 'text-[#1DA1F2]', hoverBg: 'hover:bg-[#000000]' },
                    { Icon: Linkedin, label: 'LinkedIn', color: 'text-[#0A66C2]', hoverBg: 'hover:bg-[#0A66C2]' },
                    { Icon: Send, label: 'Telegram', color: 'text-[#0088cc]', hoverBg: 'hover:bg-[#0088cc]' }
                  ].map((social, i) => (
                    <motion.div 
                      key={i} 
                      whileHover={{ y: -5 }}
                      onClick={() => navigate('/blank')}
                      className={`w-12 h-12 bg-white flex flex-col items-center justify-center shadow-[0_2px_10px_rgba(0,0,0,0.02)] hover:shadow-md ${social.hoverBg} hover:text-white transition-all cursor-pointer group relative`}
                    >
                      <social.Icon size={20} className={`${social.color} group-hover:text-white transition-colors`} />
                      {/* Tooltip label */}
                      <span className="absolute -top-10 left-1/2 -translate-x-1/2 bg-brand-navy text-white text-[8px] font-black uppercase tracking-widest px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                        {social.label}
                      </span>
                    </motion.div>
                  ))}
                </div>
                <p className="mt-6 text-[9px] text-slate-400 font-bold uppercase tracking-widest italic">Connected Community: 50K+</p>
              </div>
            </div>

            {/* Right: Inquiry Form */}
            <div className="lg:col-span-7">
              <motion.div 
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                className="bg-white p-12 shadow-premium relative border-t-4 border-brand-gold"
              >
                <div className="flex items-center gap-4 mb-12">
                   <div className="w-1.5 h-8 bg-brand-gold"></div>
                   <h2 className="text-3xl font-black text-brand-navy font-display uppercase tracking-tight">Send an Official Inquiry</h2>
                </div>

                <form className="space-y-8" onSubmit={(e) => e.preventDefault()}>
                  {/* Row 1 */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-3">
                      <label className="text-[10px] font-black text-brand-navy uppercase tracking-widest">Full Legal Name</label>
                      <input type="text" className="w-full px-6 py-4 bg-white border-2 border-slate-200 rounded-xl focus:outline-none focus:border-brand-gold focus:ring-4 focus:ring-brand-gold/10 shadow-sm transition-all text-sm font-bold text-brand-navy placeholder:text-[10px]" placeholder="Ex: Abebe Bikila" />
                    </div>
                    <div className="space-y-3">
                      <label className="text-[10px] font-black text-brand-navy uppercase tracking-widest">Registry Email</label>
                      <input type="email" className="w-full px-6 py-4 bg-white border-2 border-slate-200 rounded-xl focus:outline-none focus:border-brand-gold focus:ring-4 focus:ring-brand-gold/10 shadow-sm transition-all text-sm font-bold text-brand-navy placeholder:text-[10px]" placeholder="name@domain.gov" />
                    </div>
                  </div>

                  {/* Row 2 */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-end">
                    <div className="space-y-3 relative">
                      <label className="text-[10px] font-black text-brand-navy uppercase tracking-widest">Target Department</label>
                      <div className="relative">
                        <select defaultValue="" className="w-full px-6 py-4 bg-white border-2 border-slate-200 rounded-xl focus:outline-none focus:border-brand-gold focus:ring-4 focus:ring-brand-gold/10 shadow-sm transition-all text-sm font-bold text-brand-navy appearance-none cursor-pointer">
                          <option value="" disabled className="text-[10px] font-medium text-slate-400">Select Administration Area</option>
                          <option value="land">Land Management</option>
                          <option value="revenue">Revenue Office</option>
                          <option value="health">Health Services</option>
                        </select>
                        <ChevronDown size={16} className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                      </div>
                    </div>
                    
                    {/* Radios */}
                    <div className="space-y-3">
                       <label className="text-[10px] font-black text-brand-navy uppercase tracking-widest block mb-4">Classification</label>
                       <div className="flex flex-wrap gap-6">
                          {['General Inquiry', 'Technical Support', 'Citizen Feedback', 'Investment Opportunities'].map((type) => (
                            <label key={type} className="flex items-center gap-3 cursor-pointer group">
                               <input 
                                 type="radio" 
                                 name="classification" 
                                 className="hidden peer"
                                 checked={classification === type.toLowerCase()}
                                 onChange={() => setClassification(type.toLowerCase())}
                               />
                               <div className="w-4 h-4 rounded-full border-2 border-slate-200 peer-checked:border-brand-gold peer-checked:bg-brand-gold transition-all flex items-center justify-center">
                                  <div className="w-1.5 h-1.5 rounded-full bg-white scale-0 peer-checked:scale-100 transition-transform"></div>
                               </div>
                               <span className="text-[10px] font-black text-slate-400 group-hover:text-brand-navy uppercase tracking-widest transition-colors peer-checked:text-brand-navy">
                                 {type}
                               </span>
                            </label>
                          ))}
                       </div>
                    </div>
                  </div>

                  {/* Textarea */}
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-brand-navy uppercase tracking-widest">Inquiry Parameters</label>
                    <textarea rows={5} className="w-full px-6 py-4 bg-white border-2 border-slate-200 rounded-xl focus:outline-none focus:border-brand-gold focus:ring-4 focus:ring-brand-gold/10 shadow-sm transition-all text-sm font-medium text-brand-navy leading-relaxed placeholder:text-[10px]" placeholder="Provide technical details of your request for efficient processing..."></textarea>
                  </div>

                  {/* Upload Zone */}
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-brand-navy uppercase tracking-widest">Verification Documents (Max 10MB)</label>
                    <div className="border-2 border-dashed border-slate-200 p-10 flex flex-col items-center justify-center text-center group hover:border-brand-gold transition-all cursor-pointer bg-slate-50/30">
                       <Upload size={32} className="text-slate-300 group-hover:text-brand-gold group-hover:-translate-y-1 transition-all mb-4" />
                       <p className="text-[11px] font-black text-brand-navy uppercase tracking-widest mb-2">Drop secure files or click to browse</p>
                       <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest italic leading-loose">Encrypted PDF / JPG Standard</p>
                    </div>
                  </div>

                  {/* Submit */}
                  <button className="w-full bg-brand-navy py-6 flex items-center justify-center gap-4 text-[11px] font-black text-white uppercase tracking-[0.4em] hover:bg-brand-navy-light transition-all shadow-xl group">
                    Transmit Inquiry <Send size={16} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-all" />
                  </button>
                </form>
              </motion.div>
            </div>

          </div>
        </div>
      </section>

      {/* 5. ADMINISTRATIVE HUB MAP (STRATEGIC) */}
      <section className="py-48 bg-slate-50 relative overflow-hidden">
        {/* Real Map Image Background with Technical Overlay */}
        <div className="absolute inset-0 z-0">
           <img 
              src="https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?auto=format&fit=crop&q=80&w=2000" 
              alt="Gelan Subcity Official Map" 
              className="w-full h-full object-cover opacity-80 brightness-[0.95] contrast-[1.1] grayscale"
           />
           <div className="absolute inset-0 bg-white/40 mix-blend-screen"></div>
           <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-white/60"></div>
        </div>

        {/* Background Grid Pattern with Coordinates */}
        <div className="absolute inset-0 opacity-[0.2] z-10" style={{ backgroundImage: 'linear-gradient(#cbd5e1 1px, transparent 1px), linear-gradient(90deg, #cbd5e1 1px, transparent 1px)', backgroundSize: '80px 80px' }}></div>
        
        {/* Coordinate Markers */}
        <div className="absolute inset-0 pointer-events-none opacity-40 text-[8px] font-black text-brand-navy uppercase tracking-[0.2em] p-10">
           <div className="absolute top-10 left-10">LAT: 8.8742° N</div>
           <div className="absolute top-10 right-10">LONG: 38.8315° E</div>
           <div className="absolute bottom-10 left-10">ALT: 2,400M</div>
           <div className="absolute bottom-10 right-10">SECTOR: GS-ADMIN</div>
        </div>

        {/* Strategic Jurisdictional Lines */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
           <svg className="w-[1400px] h-[700px] opacity-[0.08]" viewBox="0 0 1400 700">
              <motion.path 
                d="M200,100 L450,50 L750,200 L1100,120 L1300,350 L1100,600 L600,650 L150,550 Z" 
                fill="none" 
                stroke="#c39849" 
                strokeWidth="1.5" 
                strokeDasharray="20 10"
                initial={{ strokeDashoffset: 100 }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
              />
              <circle cx="700" cy="350" r="300" fill="none" stroke="#c39849" strokeWidth="0.5" strokeDasharray="5 5" />
           </svg>
        </div>

        {/* Scan Line Animation */}
        <motion.div 
          animate={{ top: ['0%', '100%', '0%'] }}
          transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
          className="absolute left-0 right-0 h-px bg-brand-gold/20 shadow-[0_0_15px_rgba(195,152,73,0.3)] z-10"
        />

        <div className="container-custom relative z-20 flex flex-col items-center">
           {/* Map Marker HUD popover */}
           <motion.div 
             initial={{ opacity: 0, y: 20 }}
             whileInView={{ opacity: 1, y: 0 }}
             viewport={{ once: true }}
             className="bg-white/95 backdrop-blur-md p-8 shadow-2xl relative mb-12 min-w-[320px] border-t-2 border-brand-gold group"
           >
              {/* Technical Corners */}
              <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-brand-navy/20"></div>
              <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-brand-navy/20"></div>
              <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-brand-navy/20"></div>
              <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-brand-navy/20"></div>

              <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-8 h-8 bg-white/95 backdrop-blur-md rotate-45 shadow-2xl border-b border-r border-brand-navy/5"></div>
              
              <div className="text-center relative z-10">
                 <div className="flex items-center justify-center gap-2 mb-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-[0.3em]">Operational Status: Active</span>
                 </div>
                 <h4 className="text-[13px] font-black text-brand-navy uppercase tracking-[0.2em] mb-2">Gelan Administrative Hub</h4>
                 <div className="h-px bg-slate-100 w-full my-4"></div>
                 <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="text-left border-r border-slate-100 pr-4">
                       <p className="text-[8px] font-bold text-slate-400 uppercase mb-1">Clearance</p>
                       <p className="text-[10px] font-black text-brand-navy">LEVEL 01</p>
                    </div>
                    <div className="text-left pl-2">
                       <p className="text-[8px] font-bold text-slate-400 uppercase mb-1">Capacity</p>
                       <p className="text-[10px] font-black text-brand-navy">HIGH-FREQ</p>
                    </div>
                 </div>
                 <button onClick={() => navigate('/blank')} className="w-full py-3 bg-brand-navy text-white text-[9px] font-black uppercase tracking-[0.3em] flex items-center justify-center gap-2 hover:bg-brand-gold hover:text-brand-navy transition-all group/btn">
                    Launch Navigation <ExternalLink size={12} className="group-hover/btn:scale-110 transition-transform" />
                 </button>
              </div>
           </motion.div>

           {/* The Hub Pin & Scanning Pulse */}
           <div className="relative">
              {/* Ripple Rings */}
              {[1, 2, 3].map((i) => (
                <motion.div
                  key={i}
                  animate={{ scale: [1, 3], opacity: [0.5, 0] }}
                  transition={{ duration: 3, repeat: Infinity, delay: i * 1, ease: "easeOut" }}
                  className="absolute inset-0 border border-brand-gold rounded-full pointer-events-none"
                />
              ))}
              
              <div className="absolute -inset-12 bg-brand-gold/10 rounded-full blur-3xl animate-pulse"></div>
              
              <motion.div 
                whileHover={{ scale: 1.1 }}
                className="w-16 h-16 bg-brand-navy border-2 border-brand-gold flex items-center justify-center rounded-full shadow-[0_0_30px_rgba(195,152,73,0.4)] relative z-10 cursor-pointer group"
              >
                 <MapPin size={28} className="text-brand-gold" fill="currentColor" />
                 {/* Inner Tech Ring */}
                 <div className="absolute inset-1 border border-brand-gold/20 rounded-full animate-[spin_10s_linear_infinite]"></div>
              </motion.div>
           </div>
        </div>
      </section>

    </div>
  );
};

export default ContactPage;
