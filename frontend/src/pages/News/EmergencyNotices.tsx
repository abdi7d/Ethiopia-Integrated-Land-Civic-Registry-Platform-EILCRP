import { motion } from 'framer-motion';
import { AlertTriangle, Clock, Info, ExternalLink, Phone } from 'lucide-react';

const EmergencyNotices = () => {
  return (
    <div className="pb-20 bg-slate-50">
      <div className="container-custom">
        <div className="bg-red-600 rounded-[3rem] p-12 text-white mb-12 relative overflow-hidden">
           <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
              <div className="text-center md:text-left">
                 <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/20 backdrop-blur-md rounded-full border border-white/20 mb-6 font-black text-xs uppercase tracking-[0.2em]">
                    <AlertTriangle size={16} />
                    Active Emergency
                 </div>
                 <h1 className="text-5xl font-display font-black mb-4">Galan Safety Hub</h1>
                 <p className="text-red-100 text-xl max-w-xl">Real-time alerts, emergency protocols, and contact information for immediate assistance.</p>
              </div>
              <div className="p-8 bg-white/10 backdrop-blur-xl rounded-[2.5rem] border border-white/10 text-center flex flex-col items-center">
                 <p className="text-sm font-bold opacity-80 uppercase tracking-widest mb-2">Emergency Hotline</p>
                 <p className="text-5xl font-black mb-4">911 / 8080</p>
                 <button className="btn bg-white text-red-600 font-black w-full shadow-2xl">Call Now</button>
              </div>
           </div>
           <AlertTriangle size={300} className="absolute -bottom-20 -right-20 text-white/10 rotate-12" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
           <motion.div 
             initial={{ opacity: 0, scale: 0.95 }}
             animate={{ opacity: 1, scale: 1 }}
             className="bg-white p-10 rounded-[2.5rem] border-2 border-red-100 shadow-xl"
           >
              <h3 className="text-2xl font-display font-black text-[#003049] mb-8 flex items-center gap-3">
                 <AlertTriangle className="text-red-600" />
                 Urgent Notices
              </h3>
              <div className="space-y-6">
                 {[1, 2].map(i => (
                   <div key={i} className="p-6 rounded-2xl bg-red-50 border border-red-100 relative group cursor-pointer hover:bg-red-100 transition-colors">
                      <div className="flex justify-between items-start mb-2">
                         <span className="text-[10px] font-black text-red-600 uppercase tracking-widest">Severity: High</span>
                         <span className="text-[10px] font-bold text-slate-400">24 mins ago</span>
                      </div>
                      <h4 className="text-lg font-bold text-[#003049] mb-2">Heavy Rainfall Warning - Central Districts</h4>
                      <p className="text-sm text-slate-600 mb-4">Significant rainfall is expected over the next 6 hours. Residents in low-lying areas are advised to stay indoors...</p>
                      <button className="text-xs font-black text-red-600 flex items-center gap-2 group-hover:gap-3 transition-all">
                        Full Instructions <ExternalLink size={14} />
                      </button>
                   </div>
                 ))}
              </div>
           </motion.div>

           <div className="space-y-8">
              <div className="bg-white p-10 rounded-[2.5rem] border border-slate-100 shadow-sm">
                 <h3 className="text-2xl font-display font-black text-[#003049] mb-8 flex items-center gap-3">
                    <Info className="text-rose-600" />
                    Safety Protocols
                 </h3>
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {['Fire Safety', 'Flash Floods', 'Medical Crisis', 'Traffic Incidents'].map(protocol => (
                      <button key={protocol} className="p-5 rounded-2xl bg-slate-50 border border-slate-100 font-bold text-slate-700 hover:border-red-400 transition-all text-left flex items-center justify-between group">
                         {protocol}
                         <Clock size={16} className="text-slate-300 group-hover:text-red-600" />
                      </button>
                    ))}
                 </div>
              </div>

              <div className="bg-slate-900 p-10 rounded-[2.5rem] text-white overflow-hidden relative">
                 <h3 className="text-2xl font-display font-black mb-6">Contact Directory</h3>
                 <div className="space-y-6">
                    <div className="flex justify-between items-center bg-white/5 p-4 rounded-xl">
                       <span className="font-bold opacity-80">Fire Department</span>
                       <span className="text-red-400 font-black">901</span>
                    </div>
                    <div className="flex justify-between items-center bg-white/5 p-4 rounded-xl">
                       <span className="font-bold opacity-80">Ambulance Services</span>
                       <span className="text-red-400 font-black">902</span>
                    </div>
                    <div className="flex justify-between items-center bg-white/5 p-4 rounded-xl">
                       <span className="font-bold opacity-80">Police Response</span>
                       <span className="text-red-400 font-black">903</span>
                    </div>
                 </div>
                 <Phone size={150} className="absolute -bottom-10 -right-10 text-white/5" />
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default EmergencyNotices;
